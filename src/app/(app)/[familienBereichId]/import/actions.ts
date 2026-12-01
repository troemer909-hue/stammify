"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseGedcom } from "@/lib/gedcom-parser";

export interface ImportResult {
  erfolg: boolean;
  personenErstellt: number;
  familienErstellt: number;
  fehler?: string;
}

export async function importGedcom(familienBereichId: string, formData: FormData): Promise<ImportResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { erfolg: false, personenErstellt: 0, familienErstellt: 0, fehler: "Nicht angemeldet." };
  }

  const member = await db.familieMitglied.findFirst({
    where: { userId: session.user.id, familienBereichId },
    select: { rolle: true },
  });

  if (!member) {
    return { erfolg: false, personenErstellt: 0, familienErstellt: 0, fehler: "Kein Zugriff auf diesen Familienbereich." };
  }
  if (member.rolle === "BETRACHTER") {
    return { erfolg: false, personenErstellt: 0, familienErstellt: 0, fehler: "Du hast keine Berechtigung, Daten zu importieren." };
  }

  const datei = formData.get("datei");
  if (!(datei instanceof File) || datei.size === 0) {
    return { erfolg: false, personenErstellt: 0, familienErstellt: 0, fehler: "Keine Datei ausgewählt." };
  }
  if (datei.size > 10 * 1024 * 1024) {
    return { erfolg: false, personenErstellt: 0, familienErstellt: 0, fehler: "Die Datei ist zu groß (max. 10 MB)." };
  }

  const content = await datei.text();

  let parsed;
  try {
    parsed = parseGedcom(content);
  } catch {
    return { erfolg: false, personenErstellt: 0, familienErstellt: 0, fehler: "Die GEDCOM-Datei konnte nicht gelesen werden." };
  }

  if (parsed.personen.length === 0) {
    return { erfolg: false, personenErstellt: 0, familienErstellt: 0, fehler: "Keine Personen in der Datei gefunden." };
  }

  const idMap = new Map<string, string>();
  let personenErstellt = 0;
  let familienErstellt = 0;

  for (const person of parsed.personen) {
    const dbPerson = await db.person.create({
      data: {
        familienBereichId,
        vorname: person.vorname,
        nachname: person.nachname ?? null,
        lebt: person.lebt,
      },
    });
    idMap.set(person.gedId, dbPerson.id);
    personenErstellt++;

    for (const dp of person.datenpunkte) {
      await db.datenpunkt.create({
        data: {
          personId: dbPerson.id,
          ersteltVonId: session.user.id,
          feld: dp.feld,
          wert: dp.wert,
          sicherheit: "BESTAETIGT",
        },
      });
    }
  }

  for (const familie of parsed.familien) {
    const p1Id = familie.mannId ? idMap.get(familie.mannId) : undefined;
    const p2Id = familie.frauId ? idMap.get(familie.frauId) : undefined;

    if (p1Id && p2Id) {
      await db.partnerschaft.create({
        data: {
          partner1Id: p1Id,
          partner2Id: p2Id,
          heiratsdatum: familie.heiratsdatum ?? null,
          trennungsdatum: familie.trennungsdatum ?? null,
          verheiratet: familie.verheiratet,
        },
      });
      familienErstellt++;
    }

    const elternIds = [p1Id, p2Id].filter((id): id is string => id !== undefined);
    for (const kindGedId of familie.kinder) {
      const kindId = idMap.get(kindGedId);
      if (!kindId) continue;
      for (const elternteilId of elternIds) {
        await db.beziehung.create({ data: { elternteilId, kindId } }).catch(() => {});
      }
    }
  }

  return { erfolg: true, personenErstellt, familienErstellt };
}
