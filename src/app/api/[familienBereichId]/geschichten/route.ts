import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { findeFrage } from "@/data/interviewFragen";

const storyTypes = ["TEXT", "AUDIO", "INTERVIEW"] as const;
const sourceTypes = ["URKUNDE", "KIRCHENBUCH", "BRIEF", "FOTO", "MUENDLICH", "ZEITUNGSARTIKEL", "SONSTIGES"] as const;
type StoryType = typeof storyTypes[number];
type SourceType = typeof sourceTypes[number];
interface SourceInput { typ?: unknown; beschreibung?: unknown; url?: unknown }
interface StoryPayload { titel?: unknown; typ?: unknown; personId?: unknown; inhalt?: unknown; audioUrl?: unknown; datumText?: unknown; ereignisText?: unknown; frageId?: unknown; quellen?: unknown }

function optionalText(value: unknown, max: number) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text ? text.slice(0, max) : null;
}

function safeSourceUrl(value: unknown) {
  const candidate = optionalText(value, 2_000);
  if (!candidate) return null;
  if (candidate.startsWith("/uploads/") && !candidate.includes("..")) return candidate;
  try {
    const url = new URL(candidate);
    return ["http:", "https:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ familienBereichId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Bitte melde dich an." }, { status: 401 });
  const { familienBereichId } = await params;

  const member = await db.familieMitglied.findFirst({ where: { userId: session.user.id, familienBereichId }, select: { rolle: true } });
  if (!member) return NextResponse.json({ error: "Familienbereich nicht gefunden." }, { status: 404 });
  if (member.rolle === "BETRACHTER") return NextResponse.json({ error: "Du darfst in diesem Familienbereich keine Geschichten anlegen." }, { status: 403 });

  let payload: StoryPayload;
  try { payload = await request.json() as StoryPayload; }
  catch { return NextResponse.json({ error: "Die Anfrage enthält keine gültigen JSON-Daten." }, { status: 400 }); }

  const frageId = typeof payload.frageId === "string" ? payload.frageId : "";
  const frage = frageId ? findeFrage(frageId) : null;
  if (frageId && !frage) return NextResponse.json({ error: "Diese Interviewfrage gibt es nicht." }, { status: 400 });

  const requestedType = typeof payload.typ === "string" ? payload.typ : frage ? "INTERVIEW" : "TEXT";
  if (!storyTypes.includes(requestedType as StoryType)) return NextResponse.json({ error: "Dieser Geschichtentyp wird nicht unterstützt." }, { status: 400 });
  const typ = requestedType as StoryType;
  const titel = optionalText(payload.titel, 180) ?? frage?.text ?? "";
  const personId = typeof payload.personId === "string" ? payload.personId : "";
  if (typeof payload.inhalt === "string" && payload.inhalt.length > 20_000) return NextResponse.json({ error: "Der Inhalt darf höchstens 20.000 Zeichen lang sein." }, { status: 400 });
  const inhalt = optionalText(payload.inhalt, 20_000);
  const audioUrl = typeof payload.audioUrl === "string" ? payload.audioUrl : "";
  const datumText = optionalText(payload.datumText, 160);
  const ereignisText = optionalText(payload.ereignisText, 300);
  if (!titel) return NextResponse.json({ error: "Bitte gib einen Titel ein." }, { status: 400 });
  if (!personId) return NextResponse.json({ error: "Bitte wähle eine Person aus." }, { status: 400 });
  if (typ !== "AUDIO" && (!inhalt || inhalt.length < 2)) return NextResponse.json({ error: "Bitte gib einen Inhalt ein." }, { status: 400 });
  if (typ === "AUDIO" && !/^\/uploads\/[a-f0-9-]+\.(webm|m4a|ogg|wav|mp3)$/.test(audioUrl)) return NextResponse.json({ error: "Bitte lade zuerst eine gültige Audioaufnahme hoch." }, { status: 400 });

  const person = await db.person.findFirst({ where: { id: personId, familienBereichId }, select: { id: true } });
  if (!person) return NextResponse.json({ error: "Die ausgewählte Person gehört nicht zu diesem Familienbereich." }, { status: 400 });

  if (payload.quellen !== undefined && !Array.isArray(payload.quellen)) return NextResponse.json({ error: "Die Quellenliste ist ungültig." }, { status: 400 });
  const rawSources = Array.isArray(payload.quellen) ? payload.quellen as SourceInput[] : [];
  if (rawSources.length > 20) return NextResponse.json({ error: "Es können höchstens 20 Quellen hinzugefügt werden." }, { status: 400 });
  const sources: { typ: SourceType; beschreibung: string | null; dateiUrl: string | null; titel: string }[] = [];
  for (const source of rawSources) {
    if (!source || typeof source !== "object") return NextResponse.json({ error: "Eine Quelle ist ungültig." }, { status: 400 });
    if (!sourceTypes.includes(source.typ as SourceType)) return NextResponse.json({ error: "Ein Quellentyp ist ungültig." }, { status: 400 });
    const beschreibung = optionalText(source.beschreibung, 500);
    const rawUrl = optionalText(source.url, 2_000);
    const dateiUrl = safeSourceUrl(source.url);
    if (rawUrl && !dateiUrl) return NextResponse.json({ error: "Quellenlinks müssen gültige HTTP- oder HTTPS-URLs sein." }, { status: 400 });
    if (!beschreibung && !dateiUrl) continue;
    const sourceType = source.typ as SourceType;
    sources.push({ typ: sourceType, titel: beschreibung ?? sourceType, beschreibung, dateiUrl });
  }

  const geschichte = await db.geschichte.create({
    data: {
      titel,
      typ,
      inhalt,
      audioUrl: audioUrl || null,
      datumText,
      ereignisText,
      personId,
      autorId: session.user.id,
      quellen: { create: sources },
    },
    include: { person: true, autor: true, quellen: true },
  });
  return NextResponse.json({ geschichte }, { status: 201 });
}
