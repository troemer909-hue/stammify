import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { TreeView } from "./TreeView";
import type { TreePerson } from "./treeLayout";

interface Props {
  params: Promise<{ familienBereichId: string }>;
}

export default async function BaumPage({ params }: Props) {
  const { familienBereichId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;

  const bereich = await db.familienBereich.findFirst({
    where: {
      id: familienBereichId,
      mitglieder: { some: { userId: session.user.id } },
    },
    select: { id: true, name: true },
  });
  if (!bereich) notFound();

  const records = await db.person.findMany({
    where: { familienBereichId },
    include: {
      kindVon: { select: { elternteilId: true } },
      elternteilVon: { select: { kindId: true } },
      partnerIn: { select: { partner2Id: true } },
      partnerMit: { select: { partner1Id: true } },
      datenpunkte: { where: { feld: { in: ["geburtsdatum", "sterbedatum", "geburtsort"] } }, select: { feld: true, wert: true } },
      fotoZuordnungen: { take: 1, select: { foto: { select: { url: true } } } },
      _count: { select: { geschichten: true } },
    },
    orderBy: [{ nachname: "asc" }, { vorname: "asc" }],
  });

  const personen: TreePerson[] = records.map((person) => ({
    id: person.id,
    vorname: person.vorname,
    nachname: person.nachname,
    lebt: person.lebt,
    geburtsdatum: person.datenpunkte.find((punkt) => punkt.feld === "geburtsdatum")?.wert ?? null,
    sterbedatum: person.datenpunkte.find((punkt) => punkt.feld === "sterbedatum")?.wert ?? null,
    geburtsort: person.datenpunkte.find((punkt) => punkt.feld === "geburtsort")?.wert ?? null,
    fotoUrl: person.fotoZuordnungen[0]?.foto.url ?? null,
    geschichtenCount: person._count.geschichten,
    createdAt: person.createdAt.toISOString(),
    parentIds: person.kindVon.map((relationship) => relationship.elternteilId),
    childIds: person.elternteilVon.map((relationship) => relationship.kindId),
    partnerIds: [...person.partnerIn.map((relationship) => relationship.partner2Id), ...person.partnerMit.map((relationship) => relationship.partner1Id)],
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href={`/${familienBereichId}`} className="text-sm font-medium text-teal hover:underline">{bereich.name}</Link>
          <h1 className="mt-1 text-2xl font-semibold text-stone-900">Stammbaum</h1>
          <p className="mt-1 text-stone-500">{personen.length} {personen.length === 1 ? "Person" : "Personen"}</p>
        </div>
        <Link href={`/${familienBereichId}/baum/neu`} className="inline-flex min-h-10 items-center justify-center rounded-lg bg-coral px-4 py-2 text-sm font-medium text-white transition hover:bg-coral/90">+ Person hinzufügen</Link>
      </div>
      <TreeView familienBereichId={familienBereichId} personen={personen} />
    </div>
  );
}
