import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

interface PatchPayload { personId?: unknown; ereignisText?: unknown }

export async function PATCH(request: Request, { params }: { params: Promise<{ familienBereichId: string; fotoId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Bitte melde dich an." }, { status: 401 });
  const { familienBereichId, fotoId } = await params;

  const member = await db.familieMitglied.findFirst({ where: { userId: session.user.id, familienBereichId }, select: { rolle: true } });
  if (!member) return NextResponse.json({ error: "Familienbereich nicht gefunden." }, { status: 404 });
  if (member.rolle === "BETRACHTER") return NextResponse.json({ error: "Du darfst Medien in diesem Familienbereich nicht ändern." }, { status: 403 });

  let payload: PatchPayload;
  try { payload = await request.json() as PatchPayload; }
  catch { return NextResponse.json({ error: "Die Anfrage enthält keine gültigen JSON-Daten." }, { status: 400 }); }

  const personId = typeof payload.personId === "string" ? payload.personId : "";
  const ereignisText = typeof payload.ereignisText === "string" ? payload.ereignisText.trim() : "";
  if (!personId) return NextResponse.json({ error: "Bitte wähle eine Person aus." }, { status: 400 });
  if (ereignisText.length > 300) return NextResponse.json({ error: "Das Ereignis darf höchstens 300 Zeichen lang sein." }, { status: 400 });

  const [foto, person] = await Promise.all([
    db.foto.findFirst({ where: { id: fotoId, OR: [{ familienBereichId }, { zuordnungen: { some: { person: { familienBereichId } } } }] }, select: { id: true } }),
    db.person.findFirst({ where: { id: personId, familienBereichId }, select: { id: true } }),
  ]);
  if (!foto) return NextResponse.json({ error: "Foto nicht gefunden." }, { status: 404 });
  if (!person) return NextResponse.json({ error: "Die ausgewählte Person gehört nicht zu diesem Familienbereich." }, { status: 400 });

  const [, updated] = await db.$transaction([
    db.fotoZuordnung.upsert({ where: { fotoId_personId: { fotoId, personId } }, create: { fotoId, personId }, update: {} }),
    db.foto.update({ where: { id: fotoId }, data: { ereignisText: ereignisText || null } }),
  ]);
  return NextResponse.json({ foto: updated });
}
