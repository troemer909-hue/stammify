import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Bitte melde dich an." }, { status: 401 });
  const userId = session.user.id;

  const body = await request.json().catch(() => null) as { familienName?: unknown; vorname?: unknown; nachname?: unknown } | null;
  const familienName = typeof body?.familienName === "string" ? body.familienName.trim().slice(0, 120) : "";
  const vorname = typeof body?.vorname === "string" ? body.vorname.trim().slice(0, 80) : "";
  const nachname = typeof body?.nachname === "string" ? body.nachname.trim().slice(0, 80) : "";
  if (!familienName || !vorname) return NextResponse.json({ error: "Familienname und dein Vorname werden benötigt." }, { status: 400 });

  const existing = await db.familieMitglied.findFirst({ where: { userId }, select: { familienBereichId: true } });
  if (existing) return NextResponse.json({ familienBereichId: existing.familienBereichId });

  const family = await db.$transaction(async (tx) => {
    const created = await tx.familienBereich.create({ data: { name: familienName } });
    await tx.familieMitglied.create({ data: { userId, familienBereichId: created.id, rolle: "ADMINISTRATOR" } });
    await tx.person.create({ data: { familienBereichId: created.id, benutzerId: userId, vorname, nachname: nachname || null } });
    return created;
  });
  return NextResponse.json({ familienBereichId: family.id }, { status: 201 });
}
