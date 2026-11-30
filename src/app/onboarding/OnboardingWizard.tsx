"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Users } from "lucide-react";

export function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [familienName, setFamilienName] = useState("");
  const [vorname, setVorname] = useState("");
  const [nachname, setNachname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function finish(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/onboarding", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ familienName, vorname, nachname }) });
      const data = await response.json() as { familienBereichId?: string; error?: string };
      if (!response.ok || !data.familienBereichId) { setError(data.error ?? "Der Familienbereich konnte nicht erstellt werden."); return; }
      router.push(`/${data.familienBereichId}`);
      router.refresh();
    } catch { setError("Die Verbindung ist fehlgeschlagen. Bitte versuche es erneut."); }
    finally { setBusy(false); }
  }

  return <form onSubmit={finish} className="w-full max-w-xl rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-9">
    <div className="mb-8 flex items-center gap-2" aria-label={`Schritt ${step + 1} von 3`}>
      {["Familie", "Du", "Einladen"].map((label, index) => <div key={label} className="flex flex-1 items-center gap-2"><span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold ${index <= step ? "bg-teal text-white" : "bg-stone-100 text-stone-500"}`}>{index < step ? <Check size={16} /> : index + 1}</span><span className={`hidden text-xs sm:block ${index <= step ? "font-medium text-stone-800" : "text-stone-400"}`}>{label}</span>{index < 2 && <span className="h-px flex-1 bg-stone-200" />}</div>)}
    </div>
    {step === 0 && <section><h1 className="text-2xl font-semibold text-stone-900">Deine Familie beginnt hier</h1><p className="mt-2 text-sm text-stone-600">Gib dem gemeinsamen Familienbereich einen Namen.</p><label className="mt-6 grid gap-1.5 text-sm font-medium text-stone-700">Name des Familienbereichs<input autoFocus required maxLength={120} value={familienName} onChange={(event) => setFamilienName(event.target.value)} placeholder="z. B. Familie Müller" className="min-h-11 rounded-lg border border-stone-300 px-3 font-normal text-stone-900 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20" /></label><button type="button" disabled={!familienName.trim()} onClick={() => setStep(1)} className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-coral px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Weiter <ArrowRight size={17} /></button></section>}
    {step === 1 && <section><h1 className="text-2xl font-semibold text-stone-900">Wie heißt du?</h1><p className="mt-2 text-sm text-stone-600">Wir tragen dich als erste Person in den Stammbaum ein.</p><div className="mt-6 grid gap-4 sm:grid-cols-2"><label className="grid gap-1.5 text-sm font-medium text-stone-700">Vorname<input autoFocus required maxLength={80} value={vorname} onChange={(event) => setVorname(event.target.value)} className="min-h-11 rounded-lg border border-stone-300 px-3 font-normal text-stone-900" /></label><label className="grid gap-1.5 text-sm font-medium text-stone-700">Nachname<input maxLength={80} value={nachname} onChange={(event) => setNachname(event.target.value)} className="min-h-11 rounded-lg border border-stone-300 px-3 font-normal text-stone-900" /></label></div><div className="mt-6 flex gap-3"><button type="button" onClick={() => setStep(0)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 px-4 text-sm font-semibold text-stone-700"><ArrowLeft size={16} /> Zurück</button><button type="button" disabled={!vorname.trim()} onClick={() => setStep(2)} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-coral px-5 text-sm font-semibold text-white disabled:opacity-50">Weiter <ArrowRight size={17} /></button></div></section>}
    {step === 2 && <section><span className="mb-4 grid size-12 place-items-center rounded-full bg-teal/10 text-teal"><Users size={23} /></span><h1 className="text-2xl font-semibold text-stone-900">Gemeinsam erinnern</h1><p className="mt-2 text-sm leading-6 text-stone-600">Du wirst Administrator:in und kannst weitere Familienmitglieder einladen. Einladungen lassen sich jederzeit im Familienbereich versenden.</p><p className="mt-4 rounded-lg bg-stone-50 p-3 text-sm text-stone-600">Dein Bereich <strong className="text-stone-900">{familienName}</strong> startet mit deinem Eintrag für <strong className="text-stone-900">{[vorname, nachname].filter(Boolean).join(" ")}</strong>.</p>{error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}<div className="mt-6 flex gap-3"><button type="button" onClick={() => setStep(1)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 px-4 text-sm font-semibold text-stone-700"><ArrowLeft size={16} /> Zurück</button><button type="submit" disabled={busy} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-coral px-5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Wird erstellt …" : "Familienbereich erstellen"} <ArrowRight size={17} /></button></div></section>}
  </form>;
}
