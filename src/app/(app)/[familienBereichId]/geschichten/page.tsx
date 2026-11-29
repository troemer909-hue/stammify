import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { vollname, formatDatum } from "@/lib/utils";
import type { GeschichteTyp } from "@/types";

const typLabel: Record<GeschichteTyp, string> = {
  TEXT: "Text",
  AUDIO: "Audio",
  VIDEO: "Video",
  INTERVIEW: "Interview",
};

interface Props {
  params: Promise<{ familienBereichId: string }>;
}

export default async function GeschichtenPage({ params }: Props) {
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

  const geschichten = await db.geschichte.findMany({
    where: { person: { familienBereichId } },
    include: { person: true, autor: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">Geschichten</h1>
          <p className="text-stone-500 mt-0.5">{geschichten.length} Einträge</p>
        </div>
        <Link
          href={`/${familienBereichId}/geschichten/neu`}
          className="px-4 py-2 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
        >
          + Geschichte aufnehmen
        </Link>
      </div>

      {geschichten.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-4">
          <p className="text-stone-500">Noch keine Geschichten aufgezeichnet.</p>
          <Link
            href={`/${familienBereichId}/geschichten/neu`}
            className="inline-block px-5 py-2.5 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
          >
            Erste Geschichte aufnehmen
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {geschichten.map((g) => (
            <Link
              key={g.id}
              href={`/${familienBereichId}/geschichten/${g.id}`}
              className="block bg-white border border-stone-200 rounded-xl p-5 hover:border-stone-400 hover:shadow-sm transition-all group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="font-medium text-stone-900 group-hover:text-stone-700">
                    {g.titel}
                  </p>
                  <p className="text-sm text-stone-400">
                    {vollname(g.person.vorname, g.person.nachname)} · {formatDatum(g.createdAt)}
                  </p>
                  {g.inhalt && (
                    <p className="text-sm text-stone-500 line-clamp-2 mt-1">{g.inhalt}</p>
                  )}
                </div>
                <span className="shrink-0 text-xs bg-stone-100 text-stone-500 px-2 py-1 rounded-full">
                  {typLabel[g.typ as GeschichteTyp]}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
