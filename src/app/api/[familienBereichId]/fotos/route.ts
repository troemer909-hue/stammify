import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
const MAX_FILES = 10;
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const extensions: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" };

export async function POST(request: Request, { params }: { params: Promise<{ familienBereichId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Bitte melde dich an." }, { status: 401 });
  const { familienBereichId } = await params;
  const membership = await db.familieMitglied.findFirst({ where: { userId: session.user.id, familienBereichId }, select: { rolle: true } });
  if (!membership) return NextResponse.json({ error: "Familienbereich nicht gefunden." }, { status: 404 });
  if (membership.rolle === "BETRACHTER") return NextResponse.json({ error: "Du darfst in diesem Familienbereich keine Fotos hochladen." }, { status: 403 });

  let form: FormData;
  try { form = await request.formData(); }
  catch { return NextResponse.json({ error: "Die Upload-Daten konnten nicht gelesen werden." }, { status: 400 }); }
  const files = form.getAll("files").filter((value): value is File => value instanceof File);
  if (files.length === 0) return NextResponse.json({ error: "Wähle mindestens ein Bild aus." }, { status: 400 });
  if (files.length > MAX_FILES) return NextResponse.json({ error: `Du kannst höchstens ${MAX_FILES} Fotos auf einmal hochladen.` }, { status: 400 });

  const beschreibung = typeof form.get("beschreibung") === "string" ? String(form.get("beschreibung")).trim().slice(0, 500) : "";
  const datumText = typeof form.get("datumText") === "string" ? String(form.get("datumText")).trim().slice(0, 160) : "";
  const prepared = [] as { file: File; ext: string; name: string }[];
  for (const file of files) {
    const ext = extensions[file.type.toLowerCase()];
    if (!ext) return NextResponse.json({ error: `Das Format von „${file.name}“ wird nicht unterstützt. Erlaubt sind JPG, PNG, WebP und GIF.` }, { status: 415 });
    if (file.size === 0 || file.size > MAX_FILE_BYTES) return NextResponse.json({ error: `„${file.name}“ ist leer oder größer als 20 MB.` }, { status: 413 });
    prepared.push({ file, ext, name: `${randomUUID()}${ext}` });
  }

  const directory = path.join(process.cwd(), "public", "uploads");
  const written: string[] = [];
  try {
    await mkdir(directory, { recursive: true });
    for (const item of prepared) {
      const filePath = path.join(directory, item.name);
      await writeFile(filePath, Buffer.from(await item.file.arrayBuffer()), { flag: "wx" });
      written.push(filePath);
    }
    const photos = await db.$transaction(prepared.map(({ file, name }) => db.foto.create({
      data: {
        familienBereichId,
        url: `/uploads/${name}`,
        beschreibung: beschreibung || null,
        datumText: datumText || null,
        aufnahmeJahr: datumText.match(/^(\d{4})$/) ? Number(datumText) : null,
      },
    })));
    return NextResponse.json({ fotos: photos }, { status: 201 });
  } catch (error) {
    await Promise.all(written.map((filePath) => unlink(filePath).catch(() => undefined)));
    console.error("Foto-Upload fehlgeschlagen", error);
    return NextResponse.json({ error: "Die Fotos konnten nicht gespeichert werden." }, { status: 500 });
  }
}
