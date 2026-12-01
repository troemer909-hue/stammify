import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDatum, vollname } from "@/lib/utils";

interface Props { params: Promise<{ familienBereichId: string; personId: string }> }
const safety: Record<string, { label: string; style: string }> = {
  BESTAETIGT: { label: "Belegt", style: "bg-green-100 text-green-800" },
  VERMUTUNG: { label: "Vermutung", style: "bg-amber-100 text-amber-900" },
  UNGEKLAERT: { label: "Ungeklärt", style: "bg-stone-100 text-stone-700" },
};
const fieldLabels: Record<string, string> = { geburtsdatum: "Geboren", sterbedatum: "Gestorben", geburtsjahr: "Geburtsjahr", geburtsort: "Geburtsort", wohnort: "Wohnort", beruf: "Beruf", heiratsdatum: "Heirat", sterbeort: "Sterbeort" };

export default async function PersonDetailPage({ params }: Props) {
  const { familienBereichId, personId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;
  const membership = await db.familieMitglied.findFirst({ where: { userId: session.user.id, familienBereichId }, select: { id: true, rolle: true } });
  if (!membership) notFound();
  const kannBearbeiten = membership.rolle !== "BETRACHTER";

  const person = await db.person.findFirst({
    where: { id: personId, familienBereichId },
    include: {
      datenpunkte: { include: { quellen: { orderBy: { createdAt: "asc" } } }, orderBy: { createdAt: "desc" } },
      kindVon: { include: { elternteil: { select: { id: true, familienBereichId: true, vorname: true, nachname: true } } } },
      elternteilVon: { include: { kind: { select: { id: true, familienBereichId: true, vorname: true, nachname: true } } } },
      partnerIn: { include: { partner2: { select: { id: true, familienBereichId: true, vorname: true, nachname: true } } } },
      partnerMit: { include: { partner1: { select: { id: true, familienBereichId: true, vorname: true, nachname: true } } } },
      geschichten: { select: { id: true, titel: true, ereignisText: true, datumText: true, createdAt: true }, orderBy: { createdAt: "desc" } },
      fotoZuordnungen: { include: { foto: { select: { id: true, url: true, beschreibung: true, datumText: true, aufnahmeJahr: true } } }, orderBy: { foto: { createdAt: "desc" } } },
    },
  });
  if (!person) notFound();

  const parents = person.kindVon.map(({ elternteil }) => elternteil).filter((related) => related.familienBereichId === familienBereichId);
  const children = person.elternteilVon.map(({ kind }) => kind).filter((related) => related.familienBereichId === familienBereichId);
  const partners = [...person.partnerIn.map(({ partner2 }) => partner2), ...person.partnerMit.map(({ partner1 }) => partner1)].filter((related) => related.familienBereichId === familienBereichId);
  const relation = (people: typeof parents) => people.length ? <ul className="mt-3 space-y-2">{people.map((other) => <li key={other.id}><Link href={`/${familienBereichId}/personen/${other.id}`} className="text-sm font-medium text-teal hover:underline">{vollname(other.vorname, other.nachname)}</Link></li>)}</ul> : <p className="mt-2 text-sm text-stone-500">Noch keine Angaben.</p>;

  return <article className="mx-auto max-w-4xl space-y-6">
    <Link href={`/${familienBereichId}/baum`} className="text-sm font-medium text-teal hover:underline">← Zurück zum Stammbaum</Link>
    <header className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm text-teal">Person im Stammbaum</p><h1 className="mt-1 text-3xl font-semibold text-stone-900">{vollname(person.vorname, person.nachname)}</h1>{person.rufname && <p className="mt-1 text-stone-600">Rufname: {person.rufname}</p>}<p className="mt-2 text-sm text-stone-500">{person.lebt ? "Lebt" : "Verstorben"} · {person.datenpunkte.length} {person.datenpunkte.length === 1 ? "Angabe" : "Angaben"}</p></div><div className="flex flex-wrap gap-2">{kannBearbeiten && <Link href={`/${familienBereichId}/personen/${person.id}/bearbeiten`} className="inline-flex min-h-10 items-center rounded-lg border border-stone-300 px-4 text-sm font-medium text-stone-700 hover:bg-stone-50">Bearbeiten</Link>}<Link href={`/${familienBereichId}/geschichten/neu?personId=${person.id}`} className="inline-flex min-h-10 items-center rounded-lg bg-coral px-4 text-sm font-semibold text-white">Geschichte hinzufügen</Link></div></div></header>
    <section className="rounded-2xl border border-stone-200 bg-white p-6"><h2 className="text-lg font-semibold text-stone-900">Angaben und Quellen</h2>{person.datenpunkte.length ? <ul className="mt-4 divide-y divide-stone-100">{person.datenpunkte.map((point) => <li key={point.id} className="py-4 first:pt-0 last:pb-0"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-medium uppercase tracking-wide text-stone-500">{fieldLabels[point.feld] ?? point.feld}</p><p className="mt-1 text-stone-900">{point.wert}</p></div><span className={`rounded-full px-3 py-1 text-xs font-medium ${safety[point.sicherheit]?.style ?? safety.UNGEKLAERT.style}`}>{safety[point.sicherheit]?.label ?? "Ungeklärt"}</span></div>{point.notiz && <p className="mt-2 text-sm text-stone-600">{point.notiz}</p>}{point.quellen.length > 0 && <ul className="mt-3 space-y-2">{point.quellen.map((source) => <li key={source.id} className="rounded-lg bg-stone-50 p-3"><p className="text-xs font-medium text-teal">{source.typ.replaceAll("_", " ")}</p><p className="mt-1 text-sm font-medium text-stone-800">{source.titel}</p>{source.beschreibung && <p className="mt-1 text-sm text-stone-600">{source.beschreibung}</p>}{source.dateiUrl && <a href={source.dateiUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-teal hover:underline">Beleg öffnen</a>}</li>)}</ul>}</li>)}</ul> : <p className="mt-3 text-sm text-stone-500">Für diese Person wurden noch keine Angaben erfasst.</p>}</section>
    <section className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-stone-200 bg-white p-5"><h2 className="font-semibold text-stone-900">Eltern</h2>{relation(parents)}</div><div className="rounded-2xl border border-stone-200 bg-white p-5"><h2 className="font-semibold text-stone-900">Partner:innen</h2>{relation(partners)}</div><div className="rounded-2xl border border-stone-200 bg-white p-5"><h2 className="font-semibold text-stone-900">Kinder</h2>{relation(children)}</div></section>
    <section className="rounded-2xl border border-stone-200 bg-white p-6"><div className="flex items-baseline justify-between gap-3"><h2 className="text-lg font-semibold text-stone-900">Geschichten</h2><Link href={`/${familienBereichId}/geschichten`} className="text-sm font-medium text-teal hover:underline">Alle Geschichten</Link></div>{person.geschichten.length ? <ul className="mt-4 divide-y divide-stone-100">{person.geschichten.map((story) => <li key={story.id} className="py-3 first:pt-0 last:pb-0"><Link href={`/${familienBereichId}/geschichten/${story.id}`} className="font-medium text-teal hover:underline">{story.titel}</Link>{(story.datumText || story.ereignisText) && <p className="mt-1 text-sm text-stone-500">{[story.datumText, story.ereignisText].filter(Boolean).join(" · ")}</p>}</li>)}</ul> : <p className="mt-3 text-sm text-stone-500">Noch keine Geschichten zugeordnet.</p>}</section>
    <section className="rounded-2xl border border-stone-200 bg-white p-6"><h2 className="text-lg font-semibold text-stone-900">Fotos</h2>{person.fotoZuordnungen.length ? <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{person.fotoZuordnungen.map(({ foto }) => <li key={foto.id} className="overflow-hidden rounded-lg border border-stone-200"><Image src={foto.url} alt={foto.beschreibung ?? "Familienfoto"} width={500} height={350} className="aspect-[4/3] w-full object-cover" unoptimized /><p className="p-2 text-sm text-stone-700">{foto.beschreibung ?? foto.datumText ?? (foto.aufnahmeJahr ? String(foto.aufnahmeJahr) : "Familienfoto")}</p></li>)}</ul> : <p className="mt-3 text-sm text-stone-500">Noch keine Fotos zugeordnet.</p>}</section>
  </article>;
}
