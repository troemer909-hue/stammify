"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { AudioRecorder } from "@/components/audio/AudioRecorder";
import { AudioPlayer } from "@/components/audio/AudioPlayer";

interface PersonOption { id: string; name: string }
interface SourceRow { id: string; typ: string; beschreibung: string; url: string }
type StoryType = "TEXT" | "AUDIO" | "INTERVIEW";
const sourceTypes = ["URKUNDE", "KIRCHENBUCH", "BRIEF", "FOTO", "MUENDLICH", "ZEITUNGSARTIKEL", "SONSTIGES"];

export function GeschichteForm({ familienBereichId, personen, initialPersonId }: { familienBereichId: string; personen: PersonOption[]; initialPersonId?: string }) {
  const router = useRouter();
  const [typ, setTyp] = useState<StoryType>("TEXT");
  const [titel, setTitel] = useState("");
  const [personId, setPersonId] = useState(personen.some((person) => person.id === initialPersonId) ? initialPersonId! : personen[0]?.id ?? "");
  const [inhalt, setInhalt] = useState("");
  const [datumText, setDatumText] = useState("");
  const [ereignisText, setEreignisText] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function uploadAudio(recording: Blob) {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.set("file", recording, `geschichte.${recording.type.includes("mp4") ? "m4a" : recording.type.includes("ogg") ? "ogg" : "webm"}`);
      formData.set("familienBereichId", familienBereichId);
      const response = await fetch("/api/upload", { method: "POST", body: formData });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) { setError(result.error ?? "Die Aufnahme konnte nicht hochgeladen werden."); return; }
      setAudioUrl(result.url);
    } catch {
      setError("Der Upload ist fehlgeschlagen. Bitte versuche es erneut.");
    } finally {
      setUploading(false);
    }
  }

  function addSource() {
    setSources((current) => [...current, { id: crypto.randomUUID(), typ: "URKUNDE", beschreibung: "", url: "" }]);
  }

  function updateSource(id: string, field: "typ" | "beschreibung" | "url", value: string) {
    setSources((current) => current.map((source) => source.id === id ? { ...source, [field]: value } : source));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (typ === "AUDIO" && !audioUrl) { setError("Nimm eine Audiodatei auf, bevor du speicherst."); return; }
    setSaving(true);
    try {
      const response = await fetch(`/api/${familienBereichId}/geschichten`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titel, typ, personId, inhalt, audioUrl, datumText, ereignisText, quellen: sources.map(({ typ: sourceType, beschreibung, url }) => ({ typ: sourceType, beschreibung, url })) }),
      });
      const result = await response.json() as { geschichte?: { id: string }; error?: string };
      if (!response.ok || !result.geschichte) { setError(result.error ?? "Die Geschichte konnte nicht gespeichert werden."); return; }
      router.push(`/${familienBereichId}/geschichten/${result.geschichte.id}`);
      router.refresh();
    } catch {
      setError("Die Verbindung ist fehlgeschlagen. Deine Geschichte ist noch nicht gespeichert.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium text-stone-700 sm:col-span-2">Titel<input required maxLength={180} value={titel} onChange={(event) => setTitel(event.target.value)} placeholder="z. B. Omas Sommer am See" className="min-h-11 rounded-lg border border-stone-300 px-3 font-normal text-stone-900 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20" /></label>
        <label className="grid gap-1.5 text-sm font-medium text-stone-700">Person<select value={personId} onChange={(event) => setPersonId(event.target.value)} className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 font-normal text-stone-900">{personen.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        <label className="grid gap-1.5 text-sm font-medium text-stone-700">Typ<select value={typ} onChange={(event) => setTyp(event.target.value as StoryType)} className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 font-normal text-stone-900"><option value="TEXT">Text</option><option value="AUDIO">Audio</option><option value="INTERVIEW">Interview</option></select></label>
        <label className="grid gap-1.5 text-sm font-medium text-stone-700">Datum / Zeitraum<input value={datumText} onChange={(event) => setDatumText(event.target.value)} maxLength={160} placeholder="z. B. Sommer 1987" className="min-h-11 rounded-lg border border-stone-300 px-3 font-normal text-stone-900" /></label>
        <label className="grid gap-1.5 text-sm font-medium text-stone-700">Ereignis<input value={ereignisText} onChange={(event) => setEreignisText(event.target.value)} maxLength={300} placeholder="z. B. Familientreffen" className="min-h-11 rounded-lg border border-stone-300 px-3 font-normal text-stone-900" /></label>
      </div>

      {typ === "AUDIO" ? <div className="space-y-3"><h2 className="font-medium text-stone-900">Audioaufnahme</h2><AudioRecorder onComplete={uploadAudio} disabled={uploading || saving} />{uploading && <p role="status" className="text-sm text-stone-500">Aufnahme wird hochgeladen …</p>}{audioUrl && <AudioPlayer src={audioUrl} title={titel || "Vorschau der Aufnahme"} />}</div> : (
        <label className="grid gap-1.5 text-sm font-medium text-stone-700">{typ === "INTERVIEW" ? "Interview-Antwort" : "Inhalt"}<textarea required minLength={2} maxLength={20_000} rows={8} value={inhalt} onChange={(event) => setInhalt(event.target.value)} placeholder="Halte die Erinnerung in deinen Worten fest …" className="w-full resize-y rounded-lg border border-stone-300 p-3 text-base font-normal text-stone-900 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20" /></label>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3"><div><h2 className="font-medium text-stone-900">Quellen</h2><p className="text-xs text-stone-500">Belege, Briefe oder mündliche Hinweise festhalten</p></div><button type="button" onClick={addSource} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-teal px-3 text-sm font-medium text-teal hover:bg-teal/5"><Plus size={15} aria-hidden="true" />Quelle</button></div>
        {sources.map((source, index) => <div key={source.id} className="grid gap-2 rounded-lg bg-stone-50 p-3 sm:grid-cols-[150px_1fr_1fr_auto]">
          <label className="sr-only" htmlFor={`source-type-${source.id}`}>Quellentyp {index + 1}</label><select id={`source-type-${source.id}`} value={source.typ} onChange={(event) => updateSource(source.id, "typ", event.target.value)} className="min-h-10 rounded-md border border-stone-300 bg-white px-2 text-sm text-stone-800">{sourceTypes.map((sourceType) => <option key={sourceType} value={sourceType}>{sourceType}</option>)}</select>
          <label className="sr-only" htmlFor={`source-description-${source.id}`}>Beschreibung der Quelle {index + 1}</label><input id={`source-description-${source.id}`} value={source.beschreibung} onChange={(event) => updateSource(source.id, "beschreibung", event.target.value)} maxLength={500} placeholder="Beschreibung" className="min-h-10 min-w-0 rounded-md border border-stone-300 px-2 text-sm" />
          <label className="sr-only" htmlFor={`source-url-${source.id}`}>Link zur Quelle {index + 1}</label><input id={`source-url-${source.id}`} type="url" value={source.url} onChange={(event) => updateSource(source.id, "url", event.target.value)} maxLength={2000} placeholder="https://…" className="min-h-10 min-w-0 rounded-md border border-stone-300 px-2 text-sm" />
          <button type="button" aria-label={`Quelle ${index + 1} entfernen`} onClick={() => setSources((current) => current.filter((item) => item.id !== source.id))} className="grid size-10 place-items-center rounded-md text-stone-500 hover:bg-red-50 hover:text-red-700"><Trash2 size={17} aria-hidden="true" /></button>
        </div>)}
      </section>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Link href={`/${familienBereichId}/geschichten`} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-stone-300 px-4 text-sm font-medium text-stone-700">Abbrechen</Link><button type="submit" disabled={saving || uploading} className="min-h-11 rounded-lg bg-coral px-5 py-2.5 text-sm font-semibold text-white hover:bg-coral/90 disabled:opacity-50">{saving ? "Wird gespeichert …" : "Geschichte speichern"}</button></div>
    </form>
  );
}
