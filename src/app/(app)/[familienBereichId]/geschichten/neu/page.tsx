import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { GeschichteForm } from "./GeschichteForm";

interface Props { params: Promise<{ familienBereichId: string }>; searchParams: Promise<{ personId?: string }> }

export default async function NeueGeschichtePage({ params, searchParams }: Props) {
  const { familienBereichId } = await params;
  const { personId } = await searchParams;
  const session = await auth();
  if (!session?.user?.id) return null;
  const member = await db.familieMitglied.findFirst({
    where: { userId: session.user.id, familienBereichId },
    select: { rolle: true, familienBereich: { select: { name: true } } },
  });
  if (!member) notFound();
  const personen = await db.person.findMany({ where: { familienBereichId }, select: { id: true, vorname: true, nachname: true }, orderBy: [{ nachname: "asc" }, { vorname: "asc" }] });
  if (personen.length === 0) {
    return <div className="mx-auto max-w-xl rounded-xl border border-amber-200 bg-amber-50 p-6"><h1 className="text-xl font-semibold text-stone-900">Füge zuerst eine Person hinzu</h1><p className="mt-2 text-sm text-stone-600">Geschichten werden einer Person aus {member.familienBereich.name} zugeordnet.</p><Link href={`/${familienBereichId}/baum/neu`} className="mt-4 inline-flex rounded-lg bg-teal px-4 py-2.5 text-sm font-medium text-white">Person anlegen</Link></div>;
  }
  if (member.rolle === "BETRACHTER") return <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">Deine Rolle erlaubt es nicht, Geschichten anzulegen.</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div><Link href={`/${familienBereichId}/geschichten`} className="text-sm font-medium text-teal hover:underline">← Zu den Geschichten</Link><p className="mt-3 text-sm font-medium text-teal">{member.familienBereich.name}</p><h1 className="mt-1 text-2xl font-semibold text-stone-900">Erinnerung festhalten</h1><p className="mt-1 text-sm text-stone-500">Bewahre eine Geschichte, Aufnahme oder ein Interview für eure Familie.</p></div>
      <GeschichteForm familienBereichId={familienBereichId} initialPersonId={personId} personen={personen.map((person) => ({ id: person.id, name: [person.vorname, person.nachname].filter(Boolean).join(" ") }))} />
    </div>
  );
}
