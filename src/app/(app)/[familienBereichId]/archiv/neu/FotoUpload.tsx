"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2, Upload } from "lucide-react";

interface SelectedPhoto { file: File; preview: string }

export function FotoUpload({ familienBereichId }: { familienBereichId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewsRef = useRef(new Set<string>());
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [beschreibung, setBeschreibung] = useState("");
  const [datumText, setDatumText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedCount, setUploadedCount] = useState(0);

  useEffect(() => () => previewsRef.current.forEach((preview) => URL.revokeObjectURL(preview)), []);

  function addFiles(files: FileList | File[]) {
    setError(null);
    const available = 10 - photos.length;
    const incoming = Array.from(files).filter((file) => file.type.startsWith("image/")).slice(0, available);
    if (incoming.length < files.length) setError("Es können bis zu zehn unterstützte Bilddateien ausgewählt werden.");
    const selected = incoming.map((file) => {
      const preview = URL.createObjectURL(file);
      previewsRef.current.add(preview);
      return { file, preview };
    });
    setPhotos((current) => [...current, ...selected]);
  }

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) addFiles(event.target.files);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  function removePhoto(index: number) {
    setPhotos((current) => {
      const removed = current[index];
      if (removed) {
        URL.revokeObjectURL(removed.preview);
        previewsRef.current.delete(removed.preview);
      }
      return current.filter((_, currentIndex) => currentIndex !== index);
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (photos.length === 0) { setError("Wähle mindestens ein Foto aus."); return; }
    setBusy(true);
    setError(null);
    const form = new FormData();
    photos.forEach(({ file }) => form.append("files", file));
    form.set("beschreibung", beschreibung);
    form.set("datumText", datumText);
    try {
      const response = await fetch(`/api/${familienBereichId}/fotos`, { method: "POST", body: form });
      const result = await response.json() as { fotos?: unknown[]; error?: string };
      if (!response.ok || !result.fotos) { setError(result.error ?? "Die Fotos konnten nicht hochgeladen werden."); return; }
      setUploadedCount(result.fotos.length);
      photos.forEach(({ preview }) => {
        URL.revokeObjectURL(preview);
        previewsRef.current.delete(preview);
      });
      setPhotos([]);
      router.refresh();
    } catch {
      setError("Die Verbindung ist fehlgeschlagen. Bitte versuche es erneut.");
    } finally {
      setBusy(false);
    }
  }

  if (uploadedCount > 0) return <div className="rounded-2xl border border-green-200 bg-green-50 p-7 text-center"><span className="mx-auto grid size-12 place-items-center rounded-full bg-green-100 text-green-700"><Upload size={22} aria-hidden="true" /></span><h2 className="mt-4 text-xl font-semibold text-stone-900">{uploadedCount} {uploadedCount === 1 ? "Foto wurde" : "Fotos wurden"} hochgeladen</h2><Link href={`/${familienBereichId}/archiv`} className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-teal px-5 py-2.5 text-sm font-semibold text-white">Zum Archiv</Link></div>;

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={handleInput} className="sr-only" aria-label="Fotos auswählen" />
      <div onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }} onDrop={handleDrop} className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors sm:p-12 ${dragging ? "border-coral bg-coral/5" : "border-stone-300 bg-stone-50"}`}>
        <ImagePlus className="mx-auto text-teal" size={34} aria-hidden="true" />
        <p className="mt-3 font-medium text-stone-900">Fotos hier ablegen</p><p className="mt-1 text-sm text-stone-500">JPG, PNG, WebP oder GIF · bis zu zehn Fotos, 20 MB je Datei</p>
        <button type="button" onClick={() => inputRef.current?.click()} className="mt-4 min-h-10 rounded-lg border border-teal px-4 py-2 text-sm font-semibold text-teal hover:bg-teal/5">Dateien wählen</button>
      </div>

      {photos.length > 0 && <section><h2 className="mb-3 text-sm font-medium text-stone-700">Vorschau ({photos.length})</h2><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{photos.map(({ file, preview }, index) => <div key={`${file.name}-${file.size}-${index}`} className="relative overflow-hidden rounded-lg border border-stone-200 bg-stone-50"><div className="relative aspect-square"><Image src={preview} alt={file.name} fill unoptimized className="object-cover" /></div><p className="truncate px-2 py-1.5 text-xs text-stone-600">{file.name}</p><button type="button" onClick={() => removePhoto(index)} aria-label={`${file.name} entfernen`} className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-white/90 text-stone-700 shadow hover:bg-red-50 hover:text-red-700"><Trash2 size={15} aria-hidden="true" /></button></div>)}</div></section>}

      <div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-1.5 text-sm font-medium text-stone-700">Beschreibung (optional)<input value={beschreibung} onChange={(event) => setBeschreibung(event.target.value)} maxLength={500} className="min-h-11 rounded-lg border border-stone-300 px-3 font-normal text-stone-900 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20" /></label><label className="grid gap-1.5 text-sm font-medium text-stone-700">Datum / Zeitraum (optional)<input value={datumText} onChange={(event) => setDatumText(event.target.value)} maxLength={160} placeholder="z. B. Sommer 1987" className="min-h-11 rounded-lg border border-stone-300 px-3 font-normal text-stone-900 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20" /></label></div>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      <button type="submit" disabled={busy || photos.length === 0} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-coral px-5 py-2.5 text-sm font-semibold text-white hover:bg-coral/90 disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Wird hochgeladen …" : <><Upload size={17} aria-hidden="true" />{photos.length > 1 ? `${photos.length} Fotos hochladen` : "Foto hochladen"}</>}</button>
    </form>
  );
}
