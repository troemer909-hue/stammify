import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AudioPlayer } from "@/components/audio/AudioPlayer";
import { vollname, formatDatum } from "@/lib/utils";
import type { GeschichteTyp } from "@prisma/client";

const typLabel: Record<GeschichteTyp, string> = { TEXT: "Text", AUDIO: "Audio", VIDEO: "Video", INTERVIEW: "Interview" };
interface Props { params: Promise<{ familienBereichId: string }> }

export default async function GeschichtenPage({ params }: Props) {
  const { familienBereichId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;
  const bereich = await db.familienBereich.findFirst({ where: { id: familienBereichId, mitglieder: { some: { userId: session.user.id } } }, select: { name: true } });
  if (!bereich) notFound();

  const geschichten = await db.geschichte.findMany({ where: { person: { familienBereichId } }, include: { person: true, autor: true }, orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-medium text-teal">{bereich.name}</p><h1 className="mt-1 text-2xl font-semibold text-stone-900">Geschichten</h1><p className="mt-1 text-sm text-stone-500">{geschichten.length} Einträge</p></div><Link href={`/${familienBereichId}/geschichten/neu`} className="inline-flex min-h-10 items-center rounded-lg bg-coral px-4 py-2 text-sm font-medium text-white hover:bg-coral/90">+ Geschichte aufnehmen</Link></div>
      {geschichten.length === 0 ? <div className="rounded-xl border border-stone-200 bg-white p-10 text-center"><p className="font-medium text-stone-900">Noch keine Geschichten aufgezeichnet.</p><p className="mt-1 text-sm text-stone-500">Halte die erste Erinnerung deiner Familie fest.</p><Link href={`/${familienBereichId}/geschichten/neu`} className="mt-4 inline-flex rounded-lg bg-coral px-4 py-2.5 text-sm font-medium text-white">Erste Geschichte aufnehmen</Link></div> : (
        <ul className="space-y-3">{geschichten.map((geschichte) => <li key={geschichte.id} className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-4"><div className="min-w-0"><Link href={`/${familienBereichId}/geschichten/${geschichte.id}`} className="font-medium text-stone-900 hover:text-teal hover:underline">{geschichte.titel}</Link><p className="mt-1 text-sm text-stone-500">{vollname(geschichte.person.vorname, geschichte.person.nachname)} · {geschichte.datumText ? `${geschichte.datumText} · ` : ""}{formatDatum(geschichte.createdAt)}</p>{geschichte.ereignisText && <p className="mt-1 text-xs text-teal">Ereignis: {geschichte.ereignisText}</p>}{geschichte.inhalt && <p className="mt-2 line-clamp-2 text-sm text-stone-600">{geschichte.inhalt}</p>}</div><span className="shrink-0 rounded-full bg-cream px-2.5 py-1 text-xs font-medium text-teal">{typLabel[geschichte.typ]}</span></div>
          {geschichte.audioUrl && <div className="mt-4"><AudioPlayer src={geschichte.audioUrl} title={geschichte.titel} /></div>}
        </li>)}</ul>
      )}
    </div>
  );
}
