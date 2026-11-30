import Image from "next/image";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { formatDatum, vollname } from "@/lib/utils";

interface Props {
  params: Promise<{ familienBereichId: string }>;
}

type Aktivitaet =
  | { art: "geschichte"; id: string; titel: string; text: string | null; person: string; erstelltAm: Date }
  | { art: "foto"; id: string; titel: string; text: string | null; url: string; erstelltAm: Date };

export default async function DashboardPage({ params }: Props) {
  const { familienBereichId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;

  const bereich = await db.familienBereich.findFirst({
    where: { id: familienBereichId, mitglieder: { some: { userId: session.user.id } } },
    select: { id: true, name: true },
  });
  if (!bereich) notFound();

  const [personenCount, geschichtenCount, fotosCount, letzteGeschichten, letzteFotos] = await Promise.all([
    db.person.count({ where: { familienBereichId } }),
    db.geschichte.count({ where: { person: { familienBereichId } } }),
    db.foto.count({ where: { OR: [{ familienBereichId }, { zuordnungen: { some: { person: { familienBereichId } } } }] } }),
    db.geschichte.findMany({
      where: { person: { familienBereichId } },
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { person: { select: { vorname: true, nachname: true } } },
    }),
    db.foto.findMany({
      where: { OR: [{ familienBereichId }, { zuordnungen: { some: { person: { familienBereichId } } } }] },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, url: true, beschreibung: true, aufnahmeOrt: true, createdAt: true },
    }),
  ]);

  const letzteAktivitaeten: Aktivitaet[] = [
    ...letzteGeschichten.map((geschichte) => ({
      art: "geschichte" as const,
      id: geschichte.id,
      titel: geschichte.titel,
      text: geschichte.inhalt,
      person: vollname(geschichte.person.vorname, geschichte.person.nachname),
      erstelltAm: geschichte.createdAt,
    })),
    ...letzteFotos.map((foto) => ({
      art: "foto" as const,
      id: foto.id,
      titel: foto.beschreibung || "Neues Familienfoto",
      text: foto.aufnahmeOrt,
      url: foto.url,
      erstelltAm: foto.createdAt,
    })),
  ].sort((a, b) => b.erstelltAm.getTime() - a.erstelltAm.getTime()).slice(0, 5);

  const vorname = session.user.name?.trim().split(/\s+/)[0];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium text-teal">{bereich.name}</p>
        <h1 className="mt-1 text-2xl font-semibold text-stone-900 sm:text-3xl">
          Willkommen{vorname ? `, ${vorname}` : ""} <span aria-hidden="true">👋</span>
        </h1>
        <p className="mt-1 text-stone-500">Schön, dass du eure Familiengeschichte weiter wachsen lässt.</p>
      </div>

      <section aria-label="Familien-Überblick" className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Personen" value={personenCount} />
        <StatCard label="Geschichten" value={geschichtenCount} />
        <StatCard label="Fotos" value={fotosCount} />
      </section>

      <section className="rounded-2xl bg-teal p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-white/75">Euer Stammbaum</p>
            <h2 className="mt-1 text-2xl font-semibold">{personenCount} {personenCount === 1 ? "Person" : "Personen"}</h2>
            <p className="mt-1 text-sm text-white/75">Entdecke, wie eure Familienzweige zusammengehören.</p>
          </div>
          <Link href={`/${familienBereichId}/baum`} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-teal transition-colors hover:bg-cream">
            Stammbaum ansehen
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">Zuletzt ergänzt</h2>
            <p className="text-sm text-stone-500">Neue Geschichten und Fotos aus eurer Familie</p>
          </div>
          <Link href={`/${familienBereichId}/archiv`} className="shrink-0 text-sm font-medium text-teal hover:underline">Zum Archiv</Link>
        </div>

        {letzteAktivitaeten.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center">
            <p className="font-medium text-stone-800">Hier ist noch Platz für Erinnerungen.</p>
            <p className="mt-1 text-sm text-stone-500">Ergänze eine Geschichte oder ein Foto, um loszulegen.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {letzteAktivitaeten.map((item) => (
              <li key={`${item.art}-${item.id}`} className="flex items-center gap-4 rounded-xl border border-stone-200 bg-white p-3 shadow-sm sm:p-4">
                {item.art === "foto" ? (
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-cream sm:size-20">
                    <Image src={item.url} alt="" fill sizes="80px" unoptimized className="object-cover" />
                  </div>
                ) : (
                  <div aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-lg bg-amber-100 text-2xl sm:size-20">📖</div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-stone-900">{item.titel}</p>
                  <p className="mt-1 truncate text-sm text-stone-500">{item.art === "geschichte" ? item.person : item.text || "Familienfoto"}</p>
                  <p className="mt-1 text-xs text-stone-400">{formatDatum(item.erstelltAm)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div>
        <Link href={`/${familienBereichId}/geschichten/neu`} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-green-500 px-5 py-2.5 text-sm font-semibold text-green-700 transition-colors hover:bg-green-50">
          + Erinnerung hinzufügen
        </Link>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-stone-900">{value}</p>
    </div>
  );
}
