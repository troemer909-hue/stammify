import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) return NextResponse.json({ error: "Bitte melde dich mit deiner E-Mail-Adresse an." }, { status: 401 });
  const body = await request.json().catch(() => null) as { token?: unknown } | null;
  const token = typeof body?.token === "string" ? body.token : "";
  if (!token) return NextResponse.json({ error: "Einladung nicht gefunden." }, { status: 404 });

  const result = await db.$transaction(async (tx) => {
    const invitation = await tx.einladung.findUnique({ where: { token }, include: { familienBereich: { select: { id: true } } } });
    if (!invitation || invitation.angenommenAm || invitation.laeuftAb <= new Date()) return { error: "Diese Einladung ist abgelaufen oder wurde bereits verwendet." as const };
    if (invitation.email.toLowerCase() !== session.user!.email!.toLowerCase()) return { error: "Melde dich mit der E-Mail-Adresse an, an die die Einladung gesendet wurde." as const };
    await tx.familieMitglied.upsert({ where: { userId_familienBereichId: { userId: session.user!.id!, familienBereichId: invitation.familienBereichId } }, create: { userId: session.user!.id!, familienBereichId: invitation.familienBereichId, rolle: invitation.rolle }, update: {} });
    await tx.einladung.update({ where: { id: invitation.id }, data: { angenommenAm: new Date() } });
    return { familienBereichId: invitation.familienBereich.id };
  });
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result);
}
