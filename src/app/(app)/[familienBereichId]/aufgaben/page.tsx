import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { vollname } from "@/lib/utils";
import type { AufgabeStatus } from "@/types";
import { cn } from "@/lib/utils";

const statusLabel: Record<AufgabeStatus, string> = {
  OFFEN: "Offen",
  IN_BEARBEITUNG: "In Bearbeitung",
  ERLEDIGT: "Erledigt",
};

const statusStyle: Record<AufgabeStatus, string> = {
  OFFEN: "bg-amber-50 text-amber-700",
  IN_BEARBEITUNG: "bg-blue-50 text-blue-700",
  ERLEDIGT: "bg-green-50 text-green-700",
};

interface Props {
  params: Promise<{ familienBereichId: string }>;
}

export default async function AufgabenPage({ params }: Props) {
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

  const aufgaben = await db.aufgabe.findMany({
    where: { familienBereichId },
    include: { person: true },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  const offen = aufgaben.filter((a) => a.status !== "ERLEDIGT");
  const erledigt = aufgaben.filter((a) => a.status === "ERLEDIGT");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">Aufgaben</h1>
          <p className="text-stone-500 mt-0.5">{offen.length} offen</p>
        </div>
        <Link
          href={`/${familienBereichId}/aufgaben/neu`}
          className="px-4 py-2 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
        >
          + Aufgabe anlegen
        </Link>
      </div>

      {aufgaben.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-4">
          <p className="text-stone-500">Noch keine Aufgaben.</p>
          <Link
            href={`/${familienBereichId}/aufgaben/neu`}
            className="inline-block px-5 py-2.5 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
          >
            Erste Aufgabe anlegen
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {offen.length > 0 && (
            <div className="space-y-2">
              {offen.map((aufgabe) => (
                <div
                  key={aufgabe.id}
                  className="bg-white border border-stone-200 rounded-xl p-4 flex items-start gap-4"
                >
                  <div className="flex-1 space-y-1 min-w-0">
                    <p className="font-medium text-stone-900">{aufgabe.titel}</p>
                    {aufgabe.beschreibung && (
                      <p className="text-sm text-stone-500 line-clamp-2">{aufgabe.beschreibung}</p>
                    )}
                    {aufgabe.person && (
                      <p className="text-xs text-stone-400">
                        → {vollname(aufgabe.person.vorname, aufgabe.person.nachname)}
                      </p>
                    )}
                  </div>
                  <span className={cn("shrink-0 text-xs px-2 py-1 rounded-full", statusStyle[aufgabe.status as AufgabeStatus])}>
                    {statusLabel[aufgabe.status as AufgabeStatus]}
                  </span>
                </div>
              ))}
            </div>
          )}

          {erledigt.length > 0 && (
            <details className="group">
              <summary className="cursor-pointer text-sm text-stone-400 hover:text-stone-600 select-none">
                {erledigt.length} erledigte Aufgaben anzeigen
              </summary>
              <div className="mt-2 space-y-2">
                {erledigt.map((aufgabe) => (
                  <div
                    key={aufgabe.id}
                    className="bg-stone-50 border border-stone-200 rounded-xl p-4 opacity-60"
                  >
                    <p className="text-sm text-stone-600 line-through">{aufgabe.titel}</p>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
