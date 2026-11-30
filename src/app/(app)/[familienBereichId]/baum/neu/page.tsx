import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { PersonForm } from "./PersonForm";

interface Props { params: Promise<{ familienBereichId: string }> }

export default async function NeuePersonPage({ params }: Props) {
  const { familienBereichId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;

  const mitglied = await db.familieMitglied.findFirst({
    where: { userId: session.user.id, familienBereichId },
    select: { rolle: true, familienBereich: { select: { name: true } } },
  });
  if (!mitglied) notFound();
  const personen = await db.person.findMany({
    where: { familienBereichId },
    select: { id: true, vorname: true, nachname: true },
    orderBy: [{ nachname: "asc" }, { vorname: "asc" }],
  });

  const darfAnlegen = mitglied.rolle !== "BETRACHTER";
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href={`/${familienBereichId}/baum`} className="text-sm font-medium text-teal hover:underline">← Zurück zum Stammbaum</Link>
        <h1 className="mt-3 text-2xl font-semibold text-stone-900">Person hinzufügen</h1>
        <p className="mt-1 text-stone-500">Neue Person in {mitglied.familienBereich.name} aufnehmen.</p>
      </div>
      {darfAnlegen ? <PersonForm familienBereichId={familienBereichId} personen={personen} /> : <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Deine Rolle erlaubt es nicht, Personen anzulegen.</p>}
    </div>
  );
}
