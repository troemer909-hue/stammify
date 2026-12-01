"use client";

import { useState, useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { importGedcom, type ImportResult } from "./actions";

export function ImportForm({ familienBereichId }: { familienBereichId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dateiname, setDateiname] = useState<string | null>(null);
  const [laden, setLaden] = useState(false);
  const [ergebnis, setErgebnis] = useState<ImportResult | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErgebnis(null);
    const formData = new FormData(event.currentTarget);
    const file = formData.get("datei");
    if (!(file instanceof File) || file.size === 0) return;
    setLaden(true);
    try {
      const result = await importGedcom(familienBereichId, formData);
      setErgebnis(result);
      if (result.erfolg) {
        router.refresh();
        if (inputRef.current) inputRef.current.value = "";
        setDateiname(null);
      }
    } catch {
      setErgebnis({ erfolg: false, personenErstellt: 0, familienErstellt: 0, fehler: "Der Import ist fehlgeschlagen. Bitte versuche es erneut." });
    } finally {
      setLaden(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="space-y-2">
        <p className="text-sm font-medium text-stone-700">GEDCOM-Datei (.ged)</p>
        <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 px-6 py-10 transition-colors hover:border-teal hover:bg-teal/5">
          <input
            ref={inputRef}
            type="file"
            name="datei"
            accept=".ged,.gedcom"
            required
            className="sr-only"
            onChange={(e) => setDateiname(e.target.files?.[0]?.name ?? null)}
          />
          <svg aria-hidden="true" className="size-10 text-stone-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
          </svg>
          {dateiname ? (
            <span className="text-sm font-medium text-teal">{dateiname}</span>
          ) : (
            <span className="text-sm text-stone-500">Datei auswählen oder hierher ziehen</span>
          )}
        </label>
      </div>

      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-600 space-y-1.5">
        <p className="font-medium text-stone-800">Was wird importiert?</p>
        <ul className="list-disc list-inside space-y-1">
          <li>Personen mit Vor- und Nachname</li>
          <li>Geburts- und Sterbedaten sowie -orte</li>
          <li>Geschlecht und Beruf</li>
          <li>Ehe- und Partnerschaftsbeziehungen</li>
          <li>Eltern-Kind-Beziehungen</li>
        </ul>
      </div>

      {ergebnis && (
        ergebnis.erfolg ? (
          <div role="status" className="rounded-xl border border-teal/30 bg-teal/5 p-4">
            <p className="font-medium text-teal">Import erfolgreich</p>
            <p className="mt-1 text-sm text-stone-600">
              {ergebnis.personenErstellt} {ergebnis.personenErstellt === 1 ? "Person" : "Personen"} und{" "}
              {ergebnis.familienErstellt} {ergebnis.familienErstellt === 1 ? "Partnerschaft" : "Partnerschaften"} wurden angelegt.
            </p>
          </div>
        ) : (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {ergebnis.fehler}
          </p>
        )
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="submit"
          disabled={laden}
          className="min-h-11 rounded-lg bg-teal px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal/90 disabled:opacity-50"
        >
          {laden ? "Wird importiert …" : "Importieren"}
        </button>
      </div>
    </form>
  );
}
