"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { AudioRecorder } from "@/components/audio/AudioRecorder";

interface Question { id: string; kategorie: string; text: string }
interface PersonOption { id: string; vorname: string; nachname: string | null }
const SESSION_LENGTH = 5;

export function InterviewFlow({
  familienBereichId,
  personen,
  fragen,
  startIndex,
  taeglicheFrageId,
}: {
  familienBereichId: string;
  personen: PersonOption[];
  fragen: Question[];
  startIndex: number;
  taeglicheFrageId: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [personId, setPersonId] = useState(personen[0]?.id ?? "");
  const [antwort, setAntwort] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [complete, setComplete] = useState(false);
  const question = fragen[(startIndex + step) % fragen.length];

  function advance() {
    if (step + 1 >= SESSION_LENGTH) {
      setComplete(true);
      router.refresh();
    } else {
      setStep((value) => value + 1);
      setAntwort("");
    }
  }

  async function saveRecording(recording: Blob) {
    if (!personId) { setError("Bitte wähle eine Person aus."); return; }
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData();
      formData.set("file", recording, `interview.${recording.type.includes("mp4") ? "m4a" : recording.type.includes("ogg") ? "ogg" : "webm"}`);
      formData.set("familienBereichId", familienBereichId);
      const uploadResponse = await fetch("/api/upload", { method: "POST", body: formData });
      const upload = await uploadResponse.json() as { url?: string; error?: string };
      if (!uploadResponse.ok || !upload.url) { setError(upload.error ?? "Die Audioaufnahme konnte nicht hochgeladen werden."); return; }

      const storyResponse = await fetch(`/api/${familienBereichId}/geschichten`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frageId: question.id, personId, typ: "AUDIO", audioUrl: upload.url }),
      });
      const story = await storyResponse.json() as { error?: string };
      if (!storyResponse.ok) { setError(story.error ?? "Die Aufnahme wurde hochgeladen, konnte aber nicht gespeichert werden."); return; }
      advance();
    } catch {
      setError("Die Verbindung ist fehlgeschlagen. Bitte versuche es erneut.");
    } finally {
      setSaving(false);
    }
  }

  async function continueInterview() {
    const text = antwort.trim();
    if (!personId) { setError("Bitte wähle eine Person aus."); return; }
    if (text.length < 2) { setError("Schreibe ein paar Worte zu deiner Erinnerung."); return; }
    if (text.length > 20_000) { setError("Deine Antwort darf höchstens 20.000 Zeichen lang sein."); return; }

    setError(null);
    setSaving(true);
    try {
      const response = await fetch(`/api/${familienBereichId}/geschichten`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frageId: question.id, personId, inhalt: text }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) { setError(result.error ?? "Die Antwort konnte nicht gespeichert werden."); return; }
      advance();
    } catch {
      setError("Die Verbindung ist fehlgeschlagen. Deine Antwort ist noch nicht gespeichert.");
    } finally {
      setSaving(false);
    }
  }

  if (complete) {
    return (
      <section className="rounded-2xl border border-green-200 bg-green-50 p-7 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-green-100 text-green-700"><Check size={24} aria-hidden="true" /></span>
        <h2 className="mt-4 text-xl font-semibold text-stone-900">Dein Interview ist gespeichert</h2>
        <p className="mt-2 text-sm text-stone-600">Fünf Antworten wurden als Geschichten festgehalten.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href={`/${familienBereichId}/geschichten`} className="rounded-lg bg-teal px-4 py-2.5 text-sm font-semibold text-white">Geschichten ansehen</Link>
          <Link href={`/${familienBereichId}/interview`} className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700">Neue Frage starten</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <Link href={`/${familienBereichId}/interview`} className="inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-teal"><ArrowLeft size={16} aria-hidden="true" /> Zurück</Link>
        <span className="text-sm font-medium text-stone-500">Frage {step + 1}/{SESSION_LENGTH}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-stone-100" aria-label={`Fortschritt ${step + 1} von ${SESSION_LENGTH}`}><div className="h-full rounded-full bg-coral transition-all" style={{ width: `${((step + 1) / SESSION_LENGTH) * 100}%` }} /></div>
      <div>
        <p className="text-sm font-medium text-coral">{question.kategorie}</p>
        <h1 className="mt-2 text-2xl font-semibold leading-snug text-stone-900">{question.text}</h1>
      </div>
      {step === 0 && taeglicheFrageId === question.id && <p className="text-xs text-stone-500">Das ist die heutige Frage für deine Familie.</p>}
      <label className="grid gap-1.5 text-sm font-medium text-stone-700">
        Für wen ist diese Erinnerung?
        <select value={personId} onChange={(event) => setPersonId(event.target.value)} className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 font-normal text-stone-900 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20">
          {personen.map((person) => <option key={person.id} value={person.id}>{[person.vorname, person.nachname].filter(Boolean).join(" ")}</option>)}
        </select>
      </label>
      <div className="space-y-2">
        <label htmlFor="interview-answer" className="text-sm font-medium text-stone-700">Oder als Text antworten</label>
        <textarea id="interview-answer" value={antwort} onChange={(event) => setAntwort(event.target.value)} maxLength={20_000} rows={7} placeholder="Erzähl deine Erinnerung …" className="w-full resize-y rounded-lg border border-stone-300 p-3 text-base text-stone-900 placeholder:text-stone-400 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20" />
        <p className="text-right text-xs text-stone-400">{antwort.length}/20.000</p>
      </div>
      <AudioRecorder onComplete={saveRecording} disabled={saving} />
      <div className="flex justify-end">
        <button type="button" disabled={saving} onClick={continueInterview} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-coral px-5 py-2.5 text-sm font-semibold text-white hover:bg-coral/90 disabled:cursor-wait disabled:opacity-60">{saving ? "Wird gespeichert …" : step + 1 === SESSION_LENGTH ? "Antwort speichern" : "Speichern & weiter"}<ArrowRight size={17} aria-hidden="true" /></button>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
    </section>
  );
}
