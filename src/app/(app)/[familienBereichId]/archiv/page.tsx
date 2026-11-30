import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArchiveWorkspace } from "@/components/archiv/ArchiveWorkspace";
import type { ArchiveCursor, ArchiveDocument, ArchiveItem, ArchivePhoto, ArchiveStory } from "@/components/archiv/types";

interface Props {
  params: Promise<{ familienBereichId: string }>;
  searchParams: Promise<{ tab?: string; q?: string; cursor?: string }>;
}

type Tab = "alle" | "fotos" | "dokumente" | "audio";
const validTabs: Tab[] = ["alle", "fotos", "dokumente", "audio"];
const documentTypes = ["URKUNDE", "KIRCHENBUCH", "BRIEF"] as const;

function decodeCursor(value?: string): ArchiveCursor | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as ArchiveCursor;
    if (!parsed.id || !Number.isFinite(Date.parse(parsed.createdAt))) return null;
    return parsed;
  } catch {
    return null;
  }
}

function encodeCursor(item: ArchiveItem) {
  return Buffer.from(JSON.stringify({ createdAt: item.createdAt, id: item.id })).toString("base64url");
}

function afterCursor(cursor: ArchiveCursor | null) {
  if (!cursor) return {};
  const date = new Date(cursor.createdAt);
  return { OR: [{ createdAt: { lt: date } }, { createdAt: date, id: { gt: cursor.id } }] };
}

function orderArchive<T extends { id: string; createdAt: Date }>(a: T, b: T) {
  return b.createdAt.getTime() - a.createdAt.getTime() || a.id.localeCompare(b.id);
}

export default async function ArchivPage({ params, searchParams }: Props) {
  const [{ familienBereichId }, query, session] = await Promise.all([params, searchParams, auth()]);
  if (!session?.user?.id) return null;

  const bereich = await db.familienBereich.findFirst({
    where: { id: familienBereichId, mitglieder: { some: { userId: session.user.id } } },
    select: { id: true, name: true },
  });
  if (!bereich) notFound();
  const personen = await db.person.findMany({ where: { familienBereichId }, select: { id: true, vorname: true, nachname: true }, orderBy: [{ nachname: "asc" }, { vorname: "asc" }] });

  const tab = validTabs.includes(query.tab as Tab) ? query.tab as Tab : "alle";
  const suchbegriff = query.q?.trim().slice(0, 100) ?? "";
  const cursor = decodeCursor(query.cursor);
  const cursorFilter = afterCursor(cursor);
  const familyPhotoFilter = { OR: [{ familienBereichId }, { zuordnungen: { some: { person: { familienBereichId } } } }] };
  const storySearch = suchbegriff ? { OR: [{ titel: { contains: suchbegriff, mode: "insensitive" as const } }, { inhalt: { contains: suchbegriff, mode: "insensitive" as const } }, { person: { vorname: { contains: suchbegriff, mode: "insensitive" as const } } }, { person: { nachname: { contains: suchbegriff, mode: "insensitive" as const } } }] } : {};
  const photoSearch = suchbegriff ? { OR: [{ beschreibung: { contains: suchbegriff, mode: "insensitive" as const } }, { aufnahmeOrt: { contains: suchbegriff, mode: "insensitive" as const } }, { zuordnungen: { some: { person: { OR: [{ vorname: { contains: suchbegriff, mode: "insensitive" as const } }, { nachname: { contains: suchbegriff, mode: "insensitive" as const } }] } } } }] } : {};
  const docSearch = suchbegriff ? { OR: [{ titel: { contains: suchbegriff, mode: "insensitive" as const } }, { beschreibung: { contains: suchbegriff, mode: "insensitive" as const } }, { datenpunkt: { person: { vorname: { contains: suchbegriff, mode: "insensitive" as const } } } }, { geschichte: { titel: { contains: suchbegriff, mode: "insensitive" as const } } }] } : {};

  const [fotos, geschichten, dokumente] = await Promise.all([
    tab === "alle" || tab === "fotos" ? db.foto.findMany({
      where: { AND: [familyPhotoFilter, photoSearch, cursorFilter] },
      include: { zuordnungen: { include: { person: { select: { id: true, vorname: true, nachname: true } } } } },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: 21,
    }) : Promise.resolve([]),
    tab === "alle" || tab === "audio" ? db.geschichte.findMany({
      where: { AND: [{ person: { familienBereichId } }, { typ: tab === "audio" ? "AUDIO" : { in: ["AUDIO", "TEXT"] } }, storySearch, cursorFilter] },
      include: { person: { select: { id: true, vorname: true, nachname: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: 21,
    }) : Promise.resolve([]),
    tab === "alle" || tab === "dokumente" ? db.quelle.findMany({
      where: { AND: [{ typ: { in: [...documentTypes] } }, { OR: [{ datenpunkt: { person: { familienBereichId } } }, { geschichte: { person: { familienBereichId } } }] }, docSearch, cursorFilter] },
      include: { datenpunkt: { include: { person: { select: { id: true, vorname: true, nachname: true } } } }, geschichte: { include: { person: { select: { id: true, vorname: true, nachname: true } } } } },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: 21,
    }) : Promise.resolve([]),
  ]);

  const items: ArchiveItem[] = [
    ...fotos.map((foto): ArchivePhoto => ({ kind: "foto", id: foto.id, title: foto.beschreibung || "Familienfoto", createdAt: foto.createdAt.toISOString(), url: foto.url, description: foto.beschreibung, location: foto.aufnahmeOrt, year: foto.aufnahmeJahr, eventText: foto.ereignisText, person: foto.zuordnungen[0] ? { id: foto.zuordnungen[0].person.id, name: [foto.zuordnungen[0].person.vorname, foto.zuordnungen[0].person.nachname].filter(Boolean).join(" ") } : null })),
    ...geschichten.map((story): ArchiveStory => ({ kind: story.typ === "AUDIO" ? "audio" : "geschichte", id: story.id, title: story.titel, createdAt: story.createdAt.toISOString(), content: story.inhalt, audioUrl: story.audioUrl, eventText: story.ereignisText, person: { id: story.person.id, name: [story.person.vorname, story.person.nachname].filter(Boolean).join(" ") } })),
    ...dokumente.map((document): ArchiveDocument => {
      const person = document.datenpunkt?.person ?? document.geschichte?.person ?? null;
      return { kind: "dokument", id: document.id, title: document.titel, createdAt: document.createdAt.toISOString(), description: document.beschreibung, url: document.dateiUrl, documentType: document.typ, factLabel: document.datenpunkt?.feld ?? "Geschichte", factValue: document.datenpunkt?.wert ?? document.geschichte?.titel ?? "", person: person ? { id: person.id, name: [person.vorname, person.nachname].filter(Boolean).join(" ") } : null };
    }),
  ].sort((a, b) => orderArchive({ ...a, createdAt: new Date(a.createdAt) }, { ...b, createdAt: new Date(b.createdAt) })).slice(0, 21);

  const hasMore = items.length > 20;
  const visibleItems = items.slice(0, 20);
  const nextCursor = hasMore && visibleItems.length ? encodeCursor(visibleItems[visibleItems.length - 1]) : null;
  const tabs: { id: Tab; label: string }[] = [{ id: "alle", label: "Alle Medien" }, { id: "fotos", label: "Fotos" }, { id: "dokumente", label: "Dokumente" }, { id: "audio", label: "Audio" }];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-medium text-teal">{bereich.name}</p><h1 className="mt-1 text-2xl font-semibold text-stone-900">Erinnerungsarchiv</h1><p className="mt-1 text-sm text-stone-500">Fotos, Dokumente und Geschichten an einem Ort</p></div>
        <Link href={`/${familienBereichId}/archiv/hochladen`} className="inline-flex min-h-10 items-center rounded-lg bg-coral px-4 py-2 text-sm font-medium text-white hover:bg-coral/90">+ Foto hochladen</Link>
      </div>
      <nav aria-label="Medien filtern" className="flex gap-2 overflow-x-auto border-b border-stone-200">
        {tabs.map((item) => <Link key={item.id} href={`?tab=${item.id}${suchbegriff ? `&q=${encodeURIComponent(suchbegriff)}` : ""}`} aria-current={tab === item.id ? "page" : undefined} className={`shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium ${tab === item.id ? "border-coral text-teal" : "border-transparent text-stone-500 hover:text-stone-800"}`}>{item.label}</Link>)}
      </nav>
      <form method="get" className="flex max-w-xl gap-2">
        <input type="hidden" name="tab" value={tab} />
        <input type="search" name="q" defaultValue={suchbegriff} placeholder="Personen, Orte, Quellen suchen …" aria-label="Archiv durchsuchen" className="min-h-11 min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20" />
        <button className="min-h-11 rounded-lg border border-teal px-4 text-sm font-medium text-teal hover:bg-teal/5">Suchen</button>
      </form>
      <ArchiveWorkspace items={visibleItems} personen={personen.map((person) => ({ id: person.id, name: [person.vorname, person.nachname].filter(Boolean).join(" ") }))} familienBereichId={familienBereichId} />
      {nextCursor && <div className="text-center"><Link href={`?tab=${tab}&cursor=${encodeURIComponent(nextCursor)}${suchbegriff ? `&q=${encodeURIComponent(suchbegriff)}` : ""}`} className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50">Weitere Medien laden</Link></div>}
    </div>
  );
}
