import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { AudioPlayer } from "@/components/audio/AudioPlayer";
import { formatDatum, vollname } from "@/lib/utils";

interface Props { params: Promise<{ familienBereichId: string; geschichteId: string }> }
const typeLabels = { TEXT: "Text", AUDIO: "Audio", VIDEO: "Video", INTERVIEW: "Interview" } as const;

export default async function GeschichteDetailPage({ params }: Props) {
  const { familienBereichId, geschichteId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;
  const membership = await db.familieMitglied.findFirst({ where: { userId: session.user.id, familienBereichId }, select: { id: true } });
  if (!membership) notFound();

  const geschichte = await db.geschichte.findFirst({
    where: { id: geschichteId, person: { familienBereichId } },
    include: { person: { select: { vorname: true, nachname: true } }, autor: { select: { name: true, email: true } }, quellen: { orderBy: { createdAt: "asc" } } },
  });
  if (!geschichte) notFound();

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link href={`/${familienBereichId}/geschichten`} className="text-sm font-medium text-teal hover:underline">← Zu den Geschichten</Link>
      <header className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap gap-2"><span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-medium text-teal">{typeLabels[geschichte.typ]}</span>{geschichte.datumText && <span className="rounded-full bg-cream px-3 py-1 text-xs text-stone-600">{geschichte.datumText}</span>}</div>
        <h1 className="mt-4 text-3xl font-semibold text-stone-900">{geschichte.titel}</h1>
        <p className="mt-2 text-sm text-stone-500">{vollname(geschichte.person.vorname, geschichte.person.nachname)} · {formatDatum(geschichte.createdAt)} · von {geschichte.autor.name ?? geschichte.autor.email ?? "Familienmitglied"}</p>
        {geschichte.ereignisText && <p className="mt-4 text-sm font-medium text-teal">Ereignis: {geschichte.ereignisText}</p>}
      </header>
      {geschichte.audioUrl && <AudioPlayer src={geschichte.audioUrl} title={geschichte.titel} />}
      {geschichte.inhalt && <section aria-label="Geschichte" className="whitespace-pre-wrap rounded-2xl border border-stone-200 bg-white p-6 leading-relaxed text-stone-700 sm:p-8">{geschichte.inhalt}</section>}
      {geschichte.quellen.length > 0 && <section className="rounded-2xl border border-stone-200 bg-white p-6"><h2 className="text-lg font-semibold text-stone-900">Quellen</h2><ul className="mt-4 space-y-3">{geschichte.quellen.map((quelle) => <li key={quelle.id} className="rounded-lg bg-stone-50 p-4"><p className="text-xs font-medium uppercase tracking-wide text-teal">{quelle.typ}</p><p className="mt-1 font-medium text-stone-900">{quelle.titel}</p>{quelle.beschreibung && <p className="mt-1 text-sm text-stone-600">{quelle.beschreibung}</p>}{quelle.dateiUrl && <a href={quelle.dateiUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-teal hover:underline">Quelle öffnen</a>}</li>)}</ul></section>}
    </article>
  );
}
