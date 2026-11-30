import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { InviteForm } from "./InviteForm";

const labels: Record<string, string> = { ADMINISTRATOR: "Administrator:in", BEARBEITER: "Bearbeiter:in", ERGAENZER: "Ergänzer:in", BETRACHTER: "Betrachter:in" };
export default async function MitgliederPage({ params }: { params: Promise<{ familienBereichId: string }> }) {
  const { familienBereichId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;
  const membership = await db.familieMitglied.findFirst({ where: { userId: session.user.id, familienBereichId }, select: { rolle: true, familienBereich: { select: { name: true, mitglieder: { include: { user: { select: { name: true, email: true } } }, orderBy: { eingeladenAm: "asc" } }, einladungen: { where: { angenommenAm: null, laeuftAb: { gt: new Date() } }, orderBy: { erstelltAm: "desc" } } } } } });
  if (!membership) notFound();
  const family = membership.familienBereich;
  return <div className="mx-auto max-w-3xl space-y-7"><header><p className="text-sm text-teal">{family.name}</p><h1 className="mt-1 text-2xl font-semibold text-stone-900">Mitglieder</h1><p className="mt-1 text-sm text-stone-500">Verwalte, wer Zugriff auf diesen Familienbereich hat.</p></header>{membership.rolle === "ADMINISTRATOR" && <section className="space-y-3"><h2 className="font-semibold text-stone-900">Mitglied einladen</h2><InviteForm familienBereichId={familienBereichId} /></section>}<section className="space-y-3"><h2 className="font-semibold text-stone-900">Aktive Mitglieder ({family.mitglieder.length})</h2><div className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">{family.mitglieder.map((member) => <div key={member.id} className="flex items-center justify-between gap-4 p-4"><div className="min-w-0"><p className="truncate text-sm font-medium text-stone-900">{member.user.name ?? member.user.email ?? "Mitglied"}</p><p className="truncate text-xs text-stone-500">{member.user.email}</p></div><span className="shrink-0 rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700">{labels[member.rolle]}</span></div>)}</div></section>{membership.rolle === "ADMINISTRATOR" && family.einladungen.length > 0 && <section className="space-y-3"><h2 className="font-semibold text-stone-900">Offene Einladungen</h2><div className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">{family.einladungen.map((invite) => <div key={invite.id} className="flex justify-between p-4 text-sm"><span>{invite.email}</span><span className="text-stone-500">Läuft ab am {invite.laeuftAb.toLocaleDateString("de-DE")}</span></div>)}</div></section>}</div>;
}
