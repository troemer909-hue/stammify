"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Archive, GitFork, Minus, Plus, RotateCcw, X } from "lucide-react";
import { cn, formatDatum, vollname } from "@/lib/utils";
import { ancestorDistances, layoutTree, type TreePerson } from "./treeLayout";
import { TreeNode, type TreeRole } from "./TreeNode";

export function TreeView({ familienBereichId, personen }: { familienBereichId: string; personen: TreePerson[] }) {
  const newestPersonId = [...personen].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.id ?? "";
  const [focusId, setFocusId] = useState(newestPersonId);
  const [generationFilter, setGenerationFilter] = useState<"three" | "all" | "ancestors">("three");
  const [view, setView] = useState<"tree" | "list">("tree");
  const [zoom, setZoom] = useState(1);
  const [selected, setSelected] = useState<TreePerson | null>(null);
  const layout = useMemo(() => layoutTree(personen), [personen]);
  const ancestors = useMemo(() => ancestorDistances(personen, focusId), [personen, focusId]);

  const visiblePeople = personen.filter((person) => {
    if (generationFilter === "all") return true;
    const distance = ancestors.get(person.id);
    if (generationFilter === "ancestors") return distance !== undefined;
    return distance !== undefined && distance <= 2;
  });
  const visibleIds = new Set(visiblePeople.map((person) => person.id));
  const partnerEdges = new Set<string>();
  const roleFor = (id: string): TreeRole => {
    const distance = ancestors.get(id);
    if (distance === 0) return "self";
    if (distance === 1) return "parent";
    if (distance === 2) return "grandparent";
    return "other";
  };

  if (personen.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
        <GitFork className="mx-auto text-teal" size={32} aria-hidden="true" />
        <p className="mt-3 font-medium text-stone-900">Hier gibt es noch keinen Stammbaum.</p>
        <Link href={`/${familienBereichId}/baum/neu`} className="mt-4 inline-flex rounded-lg bg-coral px-4 py-2 text-sm font-medium text-white">Erste Person hinzufügen</Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-4">
        <label className="grid gap-1 text-xs font-medium text-stone-500">
          Fokusperson
          <select value={focusId} onChange={(event) => setFocusId(event.target.value)} className="h-10 min-w-48 rounded-lg border border-stone-200 px-3 text-sm text-stone-900">
            {personen.map((person) => <option key={person.id} value={person.id}>{vollname(person.vorname, person.nachname)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-medium text-stone-500">
          Generationen
          <select value={generationFilter} onChange={(event) => setGenerationFilter(event.target.value as typeof generationFilter)} className="h-10 min-w-40 rounded-lg border border-stone-200 px-3 text-sm text-stone-900">
            <option value="three">3 Generationen</option>
            <option value="all">Alle</option>
            <option value="ancestors">Vorfahren</option>
          </select>
        </label>
        <div className="ml-auto flex gap-1 rounded-lg bg-stone-100 p-1" aria-label="Ansicht">
          <button type="button" aria-pressed={view === "tree"} onClick={() => setView("tree")} className={cn("flex h-9 items-center gap-2 rounded-md px-3 text-sm", view === "tree" ? "bg-white text-teal shadow-sm" : "text-stone-500")}><GitFork size={16} aria-hidden="true" />Baum</button>
          <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")} className={cn("flex h-9 items-center gap-2 rounded-md px-3 text-sm", view === "list" ? "bg-white text-teal shadow-sm" : "text-stone-500")}><Archive size={16} aria-hidden="true" />Liste</button>
        </div>
      </div>

      {view === "list" ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePeople.map((person) => (
            <button type="button" key={person.id} onClick={() => setSelected(person)} className="rounded-xl border border-stone-200 bg-white p-4 text-left transition hover:border-teal/40 hover:shadow-sm">
              <span className="font-medium text-stone-900">{vollname(person.vorname, person.nachname)}</span>
              <span className="mt-1 block text-sm text-stone-500">{person.geburtsdatum ? `* ${formatDatum(person.geburtsdatum)}` : "Geburtsdatum nicht hinterlegt"}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="relative max-h-[72vh] overflow-auto rounded-xl border border-stone-200 bg-white p-4 touch-pan-x touch-pan-y">
          <div className="mb-3 flex justify-end gap-1">
            <button aria-label="Verkleinern" type="button" onClick={() => setZoom((value) => Math.max(0.5, value - 0.15))} className="rounded-md border border-stone-200 p-2 text-stone-700"><Minus size={16} /></button>
            <button aria-label="Vergrößern" type="button" onClick={() => setZoom((value) => Math.min(2, value + 0.15))} className="rounded-md border border-stone-200 p-2 text-stone-700"><Plus size={16} /></button>
            <button aria-label="Zoom zurücksetzen" type="button" onClick={() => setZoom(1)} className="rounded-md border border-stone-200 p-2 text-stone-700"><RotateCcw size={16} /></button>
          </div>
          <svg role="img" aria-label="Interaktiver Stammbaum" width={layout.width * zoom} height={layout.height * zoom} viewBox={`0 0 ${layout.width} ${layout.height}`} className="mx-auto max-w-none">
            <g fill="none" strokeLinecap="round">
              {visiblePeople.map((person) => person.parentIds.filter((id) => visibleIds.has(id)).map((parentId) => {
                const parent = layout.positions.get(parentId);
                const child = layout.positions.get(person.id);
                if (!parent || !child) return null;
                return <path key={`${parentId}-${person.id}`} d={`M ${parent.x} ${parent.y + 42} C ${parent.x} ${parent.y + 80}, ${child.x} ${child.y - 80}, ${child.x} ${child.y - 42}`} stroke="var(--brand-green)" strokeWidth="3" />;
              }))}
              {visiblePeople.flatMap((person) => person.partnerIds.filter((partnerId) => visibleIds.has(partnerId)).map((partnerId) => {
                const key = [person.id, partnerId].sort().join(":");
                if (partnerEdges.has(key)) return null;
                partnerEdges.add(key);
                const first = layout.positions.get(person.id);
                const second = layout.positions.get(partnerId);
                if (!first || !second || first.generation !== second.generation) return null;
                return <line key={key} x1={first.x} y1={first.y} x2={second.x} y2={second.y} stroke="var(--brand-amber)" strokeWidth="3" strokeDasharray="5 4" />;
              }))}
            </g>
            {visiblePeople.map((person) => {
              const position = layout.positions.get(person.id);
              return position ? <TreeNode key={person.id} person={person} position={position} role={roleFor(person.id)} onSelect={setSelected} /> : null;
            })}
          </svg>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 grid items-end bg-black/40 sm:items-center sm:justify-center sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="person-title" className="w-full rounded-t-2xl bg-white p-6 shadow-xl sm:max-w-md sm:rounded-2xl">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-sm text-stone-500">{roleFor(selected.id) === "self" ? "Fokusperson" : roleFor(selected.id) === "parent" ? "Elternteil" : roleFor(selected.id) === "grandparent" ? "Großelternteil" : "Familienmitglied"}</p><h2 id="person-title" className="mt-1 text-xl font-semibold text-stone-900">{vollname(selected.vorname, selected.nachname)}</h2></div>
              <button type="button" aria-label="Details schließen" onClick={() => setSelected(null)} className="rounded-full p-2 text-stone-500 hover:bg-stone-100"><X size={18} /></button>
            </div>
            <dl className="mt-5 space-y-2 text-sm">
              {selected.geburtsdatum && <div className="flex justify-between gap-4"><dt className="text-stone-500">Geboren</dt><dd className="text-right text-stone-900">{formatDatum(selected.geburtsdatum)}</dd></div>}
              {selected.sterbedatum && <div className="flex justify-between gap-4"><dt className="text-stone-500">Verstorben</dt><dd className="text-right text-stone-900">{formatDatum(selected.sterbedatum)}</dd></div>}
              {selected.geburtsort && <div className="flex justify-between gap-4"><dt className="text-stone-500">Geburtsort</dt><dd className="text-right text-stone-900">{selected.geburtsort}</dd></div>}
              <div className="flex justify-between gap-4"><dt className="text-stone-500">Geschichten</dt><dd className="text-right text-stone-900">{selected.geschichtenCount}</dd></div>
            </dl>
            <Link href={`/${familienBereichId}/personen/${selected.id}`} className="mt-6 flex min-h-11 items-center justify-center rounded-lg border border-teal px-4 text-sm font-medium text-teal hover:bg-teal/5">Vollständiges Personenprofil</Link>
            <button type="button" onClick={() => setSelected(null)} className="mt-6 w-full rounded-lg bg-teal px-4 py-2.5 text-sm font-medium text-white">Schließen</button>
          </section>
        </div>
      )}
    </div>
  );
}
