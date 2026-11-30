import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { findeFrage } from "@/data/interviewFragen";

interface InterviewPayload { frageId?: unknown; personId?: unknown; inhalt?: unknown; typ?: unknown; audioUrl?: unknown }

export async function POST(request: Request, { params }: { params: Promise<{ familienBereichId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Bitte melde dich an." }, { status: 401 });

  const { familienBereichId } = await params;
  const mitglied = await db.familieMitglied.findFirst({ where: { userId: session.user.id, familienBereichId }, select: { rolle: true } });
  if (!mitglied) return NextResponse.json({ error: "Familienbereich nicht gefunden." }, { status: 404 });
  if (mitglied.rolle === "BETRACHTER") return NextResponse.json({ error: "Du darfst in diesem Familienbereich keine Geschichten anlegen." }, { status: 403 });

  let payload: InterviewPayload;
  try {
    payload = await request.json() as InterviewPayload;
  } catch {
    return NextResponse.json({ error: "Die Anfrage enthält keine gültigen JSON-Daten." }, { status: 400 });
  }

  const frageId = typeof payload.frageId === "string" ? payload.frageId : "";
  const personId = typeof payload.personId === "string" ? payload.personId : "";
  const inhalt = typeof payload.inhalt === "string" ? payload.inhalt.trim() : "";
  const audioUrl = typeof payload.audioUrl === "string" ? payload.audioUrl : "";
  const typ = payload.typ === "AUDIO" ? "AUDIO" : "INTERVIEW";
  const frage = findeFrage(frageId);
  if (!frage) return NextResponse.json({ error: "Diese Interviewfrage gibt es nicht." }, { status: 400 });
  if (!personId) return NextResponse.json({ error: "Bitte wähle eine Person aus." }, { status: 400 });
  if (typ === "AUDIO" && !/^\/uploads\/[a-f0-9-]+\.(webm|m4a|ogg|wav|mp3)$/.test(audioUrl)) return NextResponse.json({ error: "Bitte lade zuerst eine gültige Audioaufnahme hoch." }, { status: 400 });
  if (typ !== "AUDIO" && inhalt.length < 2) return NextResponse.json({ error: "Die Antwort ist zu kurz." }, { status: 400 });
  if (inhalt.length > 20_000) return NextResponse.json({ error: "Die Antwort darf höchstens 20.000 Zeichen lang sein." }, { status: 400 });

  const person = await db.person.findFirst({ where: { id: personId, familienBereichId }, select: { id: true } });
  if (!person) return NextResponse.json({ error: "Die ausgewählte Person gehört nicht zu diesem Familienbereich." }, { status: 400 });

  const geschichte = await db.geschichte.create({
    data: { personId, autorId: session.user.id, titel: frage.text, inhalt: inhalt || null, audioUrl: audioUrl || null, typ },
  });
  return NextResponse.json({ geschichte }, { status: 201 });
}
