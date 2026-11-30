import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import nodemailer from "nodemailer";

export async function POST(request: Request, { params }: { params: Promise<{ familienBereichId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Bitte melde dich an." }, { status: 401 });
  const { familienBereichId } = await params;
  const membership = await db.familieMitglied.findFirst({ where: { userId: session.user.id, familienBereichId }, select: { rolle: true } });
  if (!membership) return NextResponse.json({ error: "Familienbereich nicht gefunden." }, { status: 404 });
  if (membership.rolle !== "ADMINISTRATOR") return NextResponse.json({ error: "Nur Administrator:innen können Mitglieder einladen." }, { status: 403 });

  const body = await request.json().catch(() => null) as { email?: unknown; rolle?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const rolle = body?.rolle === "BEARBEITER" || body?.rolle === "ERGAENZER" ? body.rolle : "BETRACHTER";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return NextResponse.json({ error: "Bitte gib eine gültige E-Mail-Adresse ein." }, { status: 400 });
  const family = await db.familienBereich.findUnique({ where: { id: familienBereichId }, select: { name: true } });
  if (!family) return NextResponse.json({ error: "Familienbereich nicht gefunden." }, { status: 404 });

  const token = randomBytes(32).toString("base64url");
  const invitation = await db.einladung.create({ data: { familienBereichId, email, token, rolle, laeuftAb: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } });
  if (!process.env.EMAIL_SERVER) {
    await db.einladung.delete({ where: { id: invitation.id } });
    return NextResponse.json({ error: "Der E-Mail-Versand ist noch nicht konfiguriert." }, { status: 503 });
  }
  const url = new URL(`/einladung?token=${encodeURIComponent(token)}`, process.env.NEXTAUTH_URL ?? new URL(request.url).origin).toString();
  try {
    const transporter = nodemailer.createTransport(process.env.EMAIL_SERVER);
    await transporter.sendMail({ from: process.env.EMAIL_FROM ?? "noreply@stammify.app", to: email, subject: `Einladung zu ${family.name} auf Stammify`, text: `Du wurdest eingeladen, dem Familienbereich „${family.name}“ auf Stammify beizutreten. Öffne diesen Link innerhalb von sieben Tagen: ${url}`, html: `<p>Du wurdest eingeladen, dem Familienbereich <strong>${family.name}</strong> auf Stammify beizutreten.</p><p><a href="${url}">Einladung annehmen</a> (7 Tage gültig)</p>` });
  } catch (error) {
    await db.einladung.delete({ where: { id: invitation.id } });
    console.error("Einladung konnte nicht gesendet werden", error);
    return NextResponse.json({ error: "Die Einladung konnte nicht per E-Mail gesendet werden." }, { status: 502 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
