"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function bearbeitePerson(
  personId: string,
  familienBereichId: string,
  _prevState: unknown,
  formData: FormData,
): Promise<{ erfolg: boolean; fehler?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { erfolg: false, fehler: "Bitte melde dich an." };
  const userId = session.user.id;

  const mitglied = await db.familieMitglied.findFirst({
    where: { userId, familienBereichId },
    select: { rolle: true },
  });
  if (!mitglied) return { erfolg: false, fehler: "Familienbereich nicht gefunden." };
  if (mitglied.rolle === "BETRACHTER") return { erfolg: false, fehler: "Du darfst in diesem Familienbereich keine Personen bearbeiten." };

  const exists = await db.person.findFirst({ where: { id: personId, familienBereichId }, select: { id: true } });
  if (!exists) return { erfolg: false, fehler: "Person nicht gefunden." };

  const vorname = (formData.get("vorname") as string ?? "").trim();
  if (!vorname) return { erfolg: false, fehler: "Bitte gib einen Vornamen ein." };
  if (vorname.length > 100) return { erfolg: false, fehler: "Der Vorname darf höchstens 100 Zeichen lang sein." };

  const nachname = (formData.get("nachname") as string ?? "").trim() || null;
  const felder = {
    geburtsdatum: (formData.get("geburtsdatum") as string ?? "").trim(),
    geburtsort: (formData.get("geburtsort") as string ?? "").trim(),
    sterbedatum: (formData.get("sterbedatum") as string ?? "").trim(),
    sterbeort: (formData.get("sterbeort") as string ?? "").trim(),
    beruf: (formData.get("beruf") as string ?? "").trim(),
  };

  await db.$transaction(async (tx) => {
    await tx.person.update({
      where: { id: personId },
      data: { vorname, nachname, lebt: !felder.sterbedatum },
    });

    for (const [feld, wert] of Object.entries(felder)) {
      const existing = await tx.datenpunkt.findFirst({ where: { personId, feld }, select: { id: true } });
      if (wert) {
        if (existing) {
          await tx.datenpunkt.update({ where: { id: existing.id }, data: { wert } });
        } else {
          await tx.datenpunkt.create({
            data: { feld, wert, person: { connect: { id: personId } }, ersteltVon: { connect: { id: userId } }, sicherheit: "BESTAETIGT" },
          });
        }
      } else if (existing) {
        await tx.datenpunkt.delete({ where: { id: existing.id } });
      }
    }
  });

  revalidatePath(`/${familienBereichId}/personen/${personId}`);
  return { erfolg: true };
}
