"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { bearbeitePerson } from "./actions";

interface InitialDaten {
  vorname: string;
  nachname: string | null;
  geburtsdatum: string;
  geburtsort: string;
  sterbedatum: string;
  sterbeort: string;
  beruf: string;
}

export function PersonBearbeitenForm({
  personId,
  familienBereichId,
  initial,
}: {
  personId: string;
  familienBereichId: string;
  initial: InitialDaten;
}) {
  const router = useRouter();
  const [fehler, setFehler] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      setFehler(null);
      const result = await bearbeitePerson(personId, familienBereichId, null, formData);
      if (result.erfolg) {
        router.push(`/${familienBereichId}/personen/${personId}`);
        router.refresh();
      } else {
        setFehler(result.fehler ?? "Beim Speichern ist ein Fehler aufgetreten.");
      }
    });
  }

  return (
    <form action={handleSubmit} className="space-y-5 rounded-xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Vorname" name="vorname" required defaultValue={initial.vorname} />
        <Field label="Nachname" name="nachname" defaultValue={initial.nachname ?? ""} />
        <Field label="Geburtsdatum" name="geburtsdatum" defaultValue={initial.geburtsdatum} placeholder="z. B. 15 JAN 1850 oder 1850" />
        <Field label="Geburtsort" name="geburtsort" defaultValue={initial.geburtsort} />
        <Field label="Sterbedatum" name="sterbedatum" defaultValue={initial.sterbedatum} placeholder="z. B. 03 MAR 1920 oder 1920" />
        <Field label="Sterbeort" name="sterbeort" defaultValue={initial.sterbeort} />
      </div>
      <Field label="Beruf" name="beruf" defaultValue={initial.beruf} />

      {fehler && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{fehler}</p>}

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => router.back()}
          className="min-h-11 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
        >
          Abbrechen
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 rounded-lg bg-coral px-5 py-2 text-sm font-semibold text-white hover:bg-coral/90 disabled:cursor-wait disabled:opacity-60"
        >
          {isPending ? "Wird gespeichert …" : "Änderungen speichern"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  required = false,
  defaultValue = "",
  placeholder,
}: {
  label: string;
  name: string;
  required?: boolean;
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-stone-700">
      {label}
      {required && <span className="sr-only"> (Pflichtfeld)</span>}
      <input
        name={name}
        type="text"
        required={required}
        defaultValue={defaultValue}
        placeholder={placeholder}
        maxLength={200}
        className="min-h-11 rounded-lg border border-stone-300 px-3 font-normal text-stone-900 placeholder:text-stone-400 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
      />
    </label>
  );
}
