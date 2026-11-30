"use client";

import { useEffect, useState } from "react";
import { Link2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ArchiveItem, ArchivePerson } from "./types";

export function ErinnerungVerknuepfenPanel({
  familienBereichId,
  personen,
  item,
  onClose,
}: {
  familienBereichId: string;
  personen: ArchivePerson[];
  item: ArchiveItem | null;
  onClose?: () => void;
}) {
  const router = useRouter();
  const [personId, setPersonId] = useState("");
  const [ereignisText, setEreignisText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setPersonId(item?.person?.id ?? personen[0]?.id ?? "");
    setEreignisText(item?.eventText ?? "");
    setSaved(false);
    setError(null);
  }, [item, personen]);

  async function submit() {
    if (!item || item.kind === "dokument") return;
    if (!personId) { setError("Bitte wähle eine Person aus."); return; }
    setSaving(true);
    setError(null);
    try {
      const resource = item.kind === "foto" ? "fotos" : "geschichten";
      const response = await fetch(`/api/${familienBereichId}/${resource}/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personId, ereignisText }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) { setError(result.error ?? "Die Verknüpfung konnte nicht gespeichert werden."); return; }
      setSaved(true);
      router.refresh();
    } catch {
      setError("Die Verbindung ist fehlgeschlagen. Bitte versuche es erneut.");
    } finally {
      setSaving(false);
    }
  }

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-xs font-medium uppercase tracking-wide text-teal">Erinnerung verknüpfen</p><h2 className="mt-1 line-clamp-2 font-semibold text-stone-900">{item?.title ?? "Medium auswählen"}</h2></div>
        {onClose && <button type="button" onClick={onClose} aria-label="Panel schließen" className="rounded-full p-2 text-stone-500 hover:bg-stone-100"><X size={18} /></button>}
      </div>
      {!item ? <p className="mt-5 text-sm text-stone-500">Wähle ein Foto oder eine Geschichte aus dem Archiv aus.</p> : item.kind === "dokument" ? <p className="mt-5 rounded-lg bg-stone-50 p-3 text-sm text-stone-600">Dokumente sind über die zugehörige Quelle und Person einsortiert.</p> : (
        <div className="mt-5 space-y-4">
          <label className="grid gap-1.5 text-sm font-medium text-stone-700">Person
            <select value={personId} onChange={(event) => setPersonId(event.target.value)} className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 font-normal text-stone-900 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20">
              {personen.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-stone-700">Ereignis
            <input value={ereignisText} onChange={(event) => setEreignisText(event.target.value)} maxLength={300} placeholder="z. B. Familientreffen 1987" className="min-h-11 rounded-lg border border-stone-300 px-3 font-normal text-stone-900 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20" />
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {saved && <p role="status" className="text-sm font-medium text-green-700">Verknüpfung gespeichert ✓</p>}
          <button type="button" onClick={submit} disabled={saving || personen.length === 0} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-coral px-4 py-2.5 text-sm font-semibold text-white hover:bg-coral/90 disabled:opacity-50"><Link2 size={17} aria-hidden="true" />{saving ? "Wird gespeichert …" : "Verknüpfen"}</button>
        </div>
      )}
    </>
  );

  return (
    <>
      <aside className="sticky top-6 hidden h-fit rounded-xl border border-stone-200 bg-white p-5 shadow-sm lg:block">{content}</aside>
      {item && onClose && <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
        <section role="dialog" aria-modal="true" aria-label="Erinnerung verknüpfen" className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-auto rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl">{content}</section>
      </div>}
    </>
  );
}
