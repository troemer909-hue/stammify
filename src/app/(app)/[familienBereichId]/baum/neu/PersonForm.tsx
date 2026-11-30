"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

interface ParentOption { id: string; vorname: string; nachname: string | null }

export function PersonForm({ familienBereichId, personen }: { familienBereichId: string; personen: ParentOption[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch(`/api/${familienBereichId}/personen`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Die Person konnte nicht gespeichert werden.");
        return;
      }
      router.push(`/${familienBereichId}/baum`);
      router.refresh();
    } catch {
      setError("Die Verbindung ist fehlgeschlagen. Bitte versuche es erneut.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Vorname" name="vorname" required autoComplete="given-name" />
        <Field label="Nachname" name="nachname" autoComplete="family-name" />
        <Field label="Geburtsname" name="geburtsname" />
        <Field label="Geburtsdatum" name="geburtsdatum" type="date" />
        <Field label="Geburtsort" name="geburtsort" />
        <Field label="Sterbedatum" name="sterbedatum" type="date" />
      </div>

      <label className="grid gap-1.5 text-sm font-medium text-stone-700">
        Elternteil (optional)
        <select name="elternteilId" defaultValue="" className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 font-normal text-stone-900 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20">
          <option value="">Kein Elternteil auswählen</option>
          {personen.map((person) => <option key={person.id} value={person.id}>{[person.vorname, person.nachname].filter(Boolean).join(" ")}</option>)}
        </select>
      </label>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={() => router.back()} className="min-h-11 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">Abbrechen</button>
        <button type="submit" disabled={saving} className="min-h-11 rounded-lg bg-coral px-5 py-2 text-sm font-semibold text-white hover:bg-coral/90 disabled:cursor-wait disabled:opacity-60">{saving ? "Wird gespeichert …" : "Person speichern"}</button>
      </div>
    </form>
  );
}

function Field({ label, name, type = "text", required = false, autoComplete }: { label: string; name: string; type?: string; required?: boolean; autoComplete?: string }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-stone-700">
      {label}{required && <span className="sr-only"> (Pflichtfeld)</span>}
      <input name={name} type={type} required={required} autoComplete={autoComplete} maxLength={type === "date" ? undefined : 200} className="min-h-11 rounded-lg border border-stone-300 px-3 font-normal text-stone-900 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20" />
    </label>
  );
}
