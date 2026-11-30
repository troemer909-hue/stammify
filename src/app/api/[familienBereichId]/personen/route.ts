import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

interface PersonPayload {
  vorname?: unknown;
  nachname?: unknown;
  geburtsname?: unknown;
  geburtsdatum?: unknown;
  geburtsort?: unknown;
  sterbedatum?: unknown;
  elternteilId?: unknown;
}

function optionalText(value: unknown) {
  return typeof value === "string" ? value.trim() || null : null;
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function POST(request: Request, { params }: { params: Promise<{ familienBereichId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Bitte melde dich an." }, { status: 401 });
  const userId = session.user.id;

  const { familienBereichId } = await params;
  const mitglied = await db.familieMitglied.findFirst({
    where: { userId: session.user.id, familienBereichId },
    select: { rolle: true },
  });
  if (!mitglied) return NextResponse.json({ error: "Familienbereich nicht gefunden." }, { status: 404 });
  if (mitglied.rolle === "BETRACHTER") return NextResponse.json({ error: "Du darfst in diesem Familienbereich keine Personen anlegen." }, { status: 403 });

  let payload: PersonPayload;
  try {
    payload = await request.json() as PersonPayload;
  } catch {
    return NextResponse.json({ error: "Die Anfrage enthält keine gültigen JSON-Daten." }, { status: 400 });
  }

  const vorname = typeof payload.vorname === "string" ? payload.vorname.trim() : "";
  if (!vorname) return NextResponse.json({ error: "Bitte gib einen Vornamen ein." }, { status: 400 });
  if (vorname.length > 100) return NextResponse.json({ error: "Der Vorname darf höchstens 100 Zeichen lang sein." }, { status: 400 });

  const nachname = optionalText(payload.nachname);
  const geburtsname = optionalText(payload.geburtsname);
  const geburtsort = optionalText(payload.geburtsort);
  const elternteilId = optionalText(payload.elternteilId);
  if ([nachname, geburtsname, geburtsort].some((value) => value && value.length > 200)) {
    return NextResponse.json({ error: "Nachname, Geburtsname und Geburtsort dürfen höchstens 200 Zeichen lang sein." }, { status: 400 });
  }

  for (const field of ["geburtsdatum", "sterbedatum"] as const) {
    const value = payload[field];
    if (value !== undefined && value !== null && value !== "" && !isValidIsoDate(value)) {
      return NextResponse.json({ error: "Bitte gib ein gültiges Datum im Format JJJJ-MM-TT ein." }, { status: 400 });
    }
  }

  const geburtsdatum = payload.geburtsdatum ? payload.geburtsdatum as string : null;
  const sterbedatum = payload.sterbedatum ? payload.sterbedatum as string : null;
  if (geburtsdatum && sterbedatum && sterbedatum < geburtsdatum) {
    return NextResponse.json({ error: "Das Sterbedatum darf nicht vor dem Geburtsdatum liegen." }, { status: 400 });
  }

  if (elternteilId) {
    const elternteil = await db.person.findFirst({ where: { id: elternteilId, familienBereichId }, select: { id: true } });
    if (!elternteil) return NextResponse.json({ error: "Der ausgewählte Elternteil gehört nicht zu diesem Familienbereich." }, { status: 400 });
  }

  const person = await db.$transaction(async (tx) => {
    const created = await tx.person.create({
      data: {
        vorname,
        nachname,
        familienBereichId,
        lebt: !sterbedatum,
        datenpunkte: {
          create: [
            ...(geburtsdatum ? [{ feld: "geburtsdatum", wert: geburtsdatum, ersteltVon: { connect: { id: userId } }, sicherheit: "BESTAETIGT" as const }] : []),
            ...(geburtsname ? [{ feld: "geburtsname", wert: geburtsname, ersteltVon: { connect: { id: userId } }, sicherheit: "BESTAETIGT" as const }] : []),
            ...(geburtsort ? [{ feld: "geburtsort", wert: geburtsort, ersteltVon: { connect: { id: userId } }, sicherheit: "BESTAETIGT" as const }] : []),
            ...(sterbedatum ? [{ feld: "sterbedatum", wert: sterbedatum, ersteltVon: { connect: { id: userId } }, sicherheit: "BESTAETIGT" as const }] : []),
          ],
        },
      },
      include: { datenpunkte: true },
    });
    if (elternteilId) await tx.beziehung.create({ data: { elternteilId, kindId: created.id } });
    return created;
  });

  return NextResponse.json({ person }, { status: 201 });
}
