import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

interface Props {
  params: Promise<{ familienBereichId: string }>;
}

export default async function ArchivPage({ params }: Props) {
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

  const fotos = await db.foto.findMany({
    where: { familienBereichId },
    include: {
      zuordnungen: { include: { person: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">Archiv</h1>
          <p className="text-stone-500 mt-0.5">{fotos.length} Fotos & Dokumente</p>
        </div>
        <Link
          href={`/${familienBereichId}/archiv/hochladen`}
          className="px-4 py-2 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
        >
          + Foto hochladen
        </Link>
      </div>

      {fotos.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-4">
          <p className="text-stone-500">Noch keine Fotos oder Dokumente im Archiv.</p>
          <Link
            href={`/${familienBereichId}/archiv/hochladen`}
            className="inline-block px-5 py-2.5 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
          >
            Erstes Foto hochladen
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {fotos.map((foto) => (
            <Link
              key={foto.id}
              href={`/${familienBereichId}/archiv/${foto.id}`}
              className="group block"
            >
              <div className="aspect-square bg-stone-100 rounded-xl overflow-hidden relative">
                <Image
                  src={foto.url}
                  alt={foto.beschreibung ?? "Familienfoto"}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
              </div>
              {(foto.aufnahmeJahr || foto.zuordnungen.length > 0) && (
                <div className="mt-1 px-1">
                  <p className="text-xs text-stone-500 truncate">
                    {foto.aufnahmeJahr && `${foto.aufnahmeJahr} · `}
                    {foto.zuordnungen.map((z) => z.person.vorname).join(", ")}
                  </p>
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
