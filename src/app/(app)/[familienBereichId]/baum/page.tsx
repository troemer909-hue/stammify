import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { vollname, formatDatum } from "@/lib/utils";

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
  });
  if (!bereich) notFound();

  const personen = await db.person.findMany({
    where: { familienBereichId },
    include: {
      datenpunkte: { where: { feld: { in: ["geburtsdatum", "sterbedatum", "geburtsort"] } } },
      _count: { select: { geschichten: true } },
    },
    orderBy: { nachname: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">{bereich.name}</h1>
          <p className="text-stone-500 mt-0.5">{personen.length} Personen</p>
        </div>
        <Link
          href={`/${familienBereichId}/baum/neu`}
          className="px-4 py-2 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
        >
          + Person hinzufügen
        </Link>
      </div>

      {personen.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-4">
          <p className="text-stone-500">Noch keine Personen im Stammbaum.</p>
          <Link
            href={`/${familienBereichId}/baum/neu`}
            className="inline-block px-5 py-2.5 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
          >
            Erste Person anlegen
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {personen.map((person) => {
            const geburt = person.datenpunkte.find((d) => d.feld === "geburtsdatum");
            const tod = person.datenpunkte.find((d) => d.feld === "sterbedatum");
            const ort = person.datenpunkte.find((d) => d.feld === "geburtsort");

            return (
              <Link
                key={person.id}
                href={`/${familienBereichId}/baum/${person.id}`}
                className="bg-white border border-stone-200 rounded-xl p-4 hover:border-stone-400 hover:shadow-sm transition-all group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-stone-900 group-hover:text-stone-700">
                      {vollname(person.vorname, person.nachname)}
                    </p>
                    {(geburt || ort) && (
                      <p className="text-sm text-stone-400 mt-0.5">
                        {geburt && `* ${formatDatum(geburt.wert)}`}
                        {tod && ` † ${formatDatum(tod.wert)}`}
                        {ort && ` · ${ort.wert}`}
                      </p>
                    )}
                  </div>
                  {!person.lebt && (
                    <span className="text-xs text-stone-400 mt-0.5 shrink-0">†</span>
                  )}
                </div>
                {person._count.geschichten > 0 && (
                  <p className="text-xs text-stone-400 mt-2">
                    {person._count.geschichten} {person._count.geschichten === 1 ? "Geschichte" : "Geschichten"}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
