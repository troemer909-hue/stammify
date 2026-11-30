import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const extensionByType: Record<string, string> = {
  "audio/webm": ".webm",
  "audio/mp4": ".m4a",
  "audio/ogg": ".ogg",
  "audio/wav": ".wav",
  "audio/mpeg": ".mp3",
};

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Bitte melde dich an." }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("file");
  const familienBereichId = formData.get("familienBereichId");
  if (!(file instanceof File)) return NextResponse.json({ error: "Keine Audiodatei übermittelt." }, { status: 400 });
  if (typeof familienBereichId !== "string" || !familienBereichId) return NextResponse.json({ error: "Familienbereich fehlt." }, { status: 400 });
  if (!file.type.startsWith("audio/")) return NextResponse.json({ error: "Nur Audiodateien sind erlaubt." }, { status: 415 });
  if (file.size === 0 || file.size > MAX_AUDIO_BYTES) return NextResponse.json({ error: "Die Audiodatei muss kleiner als 25 MB sein." }, { status: 413 });

  const membership = await db.familieMitglied.findFirst({ where: { userId: session.user.id, familienBereichId }, select: { rolle: true } });
  if (!membership) return NextResponse.json({ error: "Familienbereich nicht gefunden." }, { status: 404 });
  if (membership.rolle === "BETRACHTER") return NextResponse.json({ error: "Du darfst in diesem Familienbereich keine Dateien hochladen." }, { status: 403 });

  const mimeType = file.type.split(";")[0].toLowerCase();
  const extension = extensionByType[mimeType];
  if (!extension) return NextResponse.json({ error: "Dieses Audioformat wird nicht unterstützt." }, { status: 415 });

  const name = `${randomUUID()}${extension}`;
  const directory = path.join(process.cwd(), "public", "uploads");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, name), Buffer.from(await file.arrayBuffer()), { flag: "wx" });

  return NextResponse.json({ url: `/uploads/${name}` }, { status: 201 });
}
