"use client";

import Image from "next/image";
import { useState } from "react";
import { FileText, ImageIcon, Mic, X } from "lucide-react";
import { AudioPlayer } from "@/components/audio/AudioPlayer";
import { formatDatum } from "@/lib/utils";
import type { ArchiveItem } from "./types";

export function ArchiveGrid({ items, onSelect }: { items: ArchiveItem[]; onSelect?: (item: ArchiveItem) => void }) {
  const [selected, setSelected] = useState<ArchiveItem | null>(null);
  const selectItem = (item: ArchiveItem) => onSelect ? onSelect(item) : setSelected(item);
  if (items.length === 0) {
    return <div className="rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center"><ImageIcon className="mx-auto text-teal" size={30} aria-hidden="true" /><p className="mt-3 font-medium text-stone-900">Für diesen Filter gibt es noch keine Medien.</p><p className="mt-1 text-sm text-stone-500">Probiere einen anderen Filter oder eine andere Suche.</p></div>;
  }

  return (
    <>
      <div className="columns-2 gap-4 lg:columns-3">
        {items.map((item) => <article key={`${item.kind}-${item.id}`} className="mb-4 inline-block w-full break-inside-avoid overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
          {item.kind === "foto" ? (
            <button type="button" onClick={() => selectItem(item)} className="block w-full text-left">
              <div className="relative aspect-[4/3] w-full bg-cream">
                <Image src={item.url} alt={item.title} fill unoptimized sizes="(max-width: 1024px) 50vw, 33vw" className={`object-cover ${item.year && item.year < 1960 ? "sepia" : ""}`} />
              </div>
              <Caption title={item.title} subtitle={item.eventText || item.person?.name || item.location || "Familienfoto"} createdAt={item.createdAt} />
            </button>
          ) : item.kind === "audio" ? (
            <div className="p-4"><div className="mb-3 grid size-11 place-items-center rounded-full bg-coral/10 text-coral"><Mic size={20} aria-hidden="true" /></div><p className="mb-1 font-medium text-stone-900">{item.title}</p><p className="mb-3 text-xs text-stone-500">{item.person?.name ?? "Familiengeschichte"} · {formatDatum(item.createdAt)}</p>{item.audioUrl ? <AudioPlayer src={item.audioUrl} title="Aufnahme" /> : <p className="rounded-lg bg-stone-50 p-3 text-sm text-stone-500">Keine Audiodatei hinterlegt.</p>}<button type="button" onClick={() => selectItem(item)} className="mt-3 text-xs font-medium text-teal hover:underline">Verknüpfen / Details</button></div>
          ) : item.kind === "dokument" ? (
            <button type="button" onClick={() => selectItem(item)} className="block w-full p-4 text-left">
              <div className="grid aspect-[4/3] place-items-center rounded-lg bg-amber-400/15 text-amber-700"><FileText size={48} strokeWidth={1.5} aria-hidden="true" /></div>
              <Caption title={item.title} subtitle={`${item.documentType} · ${item.person?.name ?? item.factLabel}`} createdAt={item.createdAt} />
            </button>
          ) : (
            <button type="button" onClick={() => selectItem(item)} className="block w-full p-4 text-left">
              <div className="grid aspect-[4/3] place-items-center rounded-lg bg-cream text-teal"><FileText size={38} strokeWidth={1.5} aria-hidden="true" /></div>
              <Caption title={item.title} subtitle={item.person?.name ?? "Familiengeschichte"} createdAt={item.createdAt} />
              {item.content && <p className="line-clamp-3 px-3 pb-3 text-sm text-stone-600">{item.content}</p>}
            </button>
          )}
        </article>)}
      </div>

      {!onSelect && selected && <div className="fixed inset-0 z-50 grid items-end bg-black/40 sm:items-center sm:justify-center sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }} role="presentation">
        <section role="dialog" aria-modal="true" aria-labelledby="archive-detail-title" className="max-h-[90vh] w-full overflow-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-xl sm:rounded-2xl sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4"><div><p className="text-xs font-medium uppercase tracking-wide text-teal">{kindLabel(selected.kind)}</p><h2 id="archive-detail-title" className="mt-1 text-xl font-semibold text-stone-900">{selected.title}</h2></div><button type="button" aria-label="Details schließen" onClick={() => setSelected(null)} className="rounded-full p-2 text-stone-500 hover:bg-stone-100"><X size={18} /></button></div>
          <p className="mb-2 text-sm text-stone-500">{selected.person?.name ?? "Familie"} · {formatDatum(selected.createdAt)}</p>{selected.eventText && <p className="mb-4 text-sm text-teal">Ereignis: {selected.eventText}</p>}
          {selected.kind === "foto" && <div className="relative max-h-[60vh] min-h-48 overflow-hidden rounded-lg bg-cream"><Image src={selected.url} alt={selected.title} width={960} height={720} unoptimized className="max-h-[60vh] w-full object-contain" /></div>}
          {selected.kind === "audio" && selected.audioUrl && <AudioPlayer src={selected.audioUrl} title={selected.title} />}
          {selected.kind === "geschichte" && selected.content && <p className="whitespace-pre-wrap text-sm leading-relaxed text-stone-700">{selected.content}</p>}
          {selected.kind === "dokument" && <div className="space-y-2 rounded-lg bg-stone-50 p-4 text-sm"><p><span className="text-stone-500">Typ: </span>{selected.documentType}</p><p><span className="text-stone-500">{selected.factLabel}: </span>{selected.factValue}</p>{selected.description && <p className="text-stone-700">{selected.description}</p>}{selected.url && <a href={selected.url} target="_blank" rel="noreferrer" className="inline-block font-medium text-teal hover:underline">Dokument öffnen</a>}</div>}
        </section>
      </div>}
    </>
  );
}

function Caption({ title, subtitle, createdAt }: { title: string; subtitle: string; createdAt: string }) {
  return <div className="p-3"><p className="truncate font-medium text-stone-900">{title}</p><p className="mt-1 truncate text-xs text-stone-500">{subtitle}</p><p className="mt-1 text-xs text-stone-400">{formatDatum(createdAt)}</p></div>;
}

function kindLabel(kind: ArchiveItem["kind"]) {
  if (kind === "foto") return "Foto";
  if (kind === "audio") return "Audio";
  if (kind === "dokument") return "Dokument";
  return "Geschichte";
}
