import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import Link from "next/link";

export default async function FamiliePage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const bereiche = await db.familienBereich.findMany({
    where: {
      mitglieder: { some: { userId: session.user.id } },
    },
    include: {
      mitglieder: { include: { user: true } },
      _count: { select: { personen: true, aufgaben: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">
            Hallo{session.user.name ? `, ${session.user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="text-stone-500 mt-0.5">Deine Familienbereiche</p>
        </div>
        <Link
          href="/familie/neu"
          className="px-4 py-2 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
        >
          + Neuer Bereich
        </Link>
      </div>

      {bereiche.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-4">
          <p className="text-stone-500">Du bist noch keinem Familienbereich zugeordnet.</p>
          <Link
            href="/familie/neu"
            className="inline-block px-5 py-2.5 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
          >
            Ersten Bereich anlegen
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {bereiche.map((bereich) => (
            <Link
              key={bereich.id}
              href={`/${bereich.id}/baum`}
              className="bg-white border border-stone-200 rounded-xl p-5 hover:border-stone-400 hover:shadow-sm transition-all group space-y-3"
            >
              <h2 className="font-medium text-stone-900 group-hover:text-stone-700">
                {bereich.name}
              </h2>
              {bereich.beschreibung && (
                <p className="text-sm text-stone-500 line-clamp-2">{bereich.beschreibung}</p>
              )}
              <div className="flex gap-4 text-xs text-stone-400">
                <span>{bereich._count.personen} Personen</span>
                <span>{bereich.mitglieder.length} Mitglieder</span>
                {bereich._count.aufgaben > 0 && (
                  <span>{bereich._count.aufgaben} offene Aufgaben</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
