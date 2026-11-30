"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Search, X } from "lucide-react";

interface SearchResult { id: string; label: string; detail?: string; href: string }
interface SearchGroup { category: string; results: SearchResult[] }

export function SearchBar({ familienBereichId }: { familienBereichId: string | null }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [groups, setGroups] = useState<SearchGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const flatResults = useMemo(() => groups.flatMap((group) => group.results), [groups]);
  const showResults = focused && query.trim().length >= 2;

  useEffect(() => {
    if (!mobileOpen) return;
    inputRef.current?.focus();
  }, [mobileOpen]);

  useEffect(() => {
    const q = query.trim();
    if (!familienBereichId || q.length < 2) {
      setGroups([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/${familienBereichId}/suche?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (!response.ok) { setGroups([]); return; }
        const data = await response.json() as { groups?: SearchGroup[] };
        setGroups(data.groups ?? []);
        setActiveIndex(-1);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) setGroups([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, familienBereichId]);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setFocused(false); setMobileOpen(false); inputRef.current?.blur(); return; }
    if (event.key === "ArrowDown" && flatResults.length) { event.preventDefault(); setActiveIndex((index) => (index + 1) % flatResults.length); }
    if (event.key === "ArrowUp" && flatResults.length) { event.preventDefault(); setActiveIndex((index) => (index <= 0 ? flatResults.length - 1 : index - 1)); }
    if (event.key === "Enter" && activeIndex >= 0 && flatResults[activeIndex]) {
      event.preventDefault();
      router.push(flatResults[activeIndex].href);
      setFocused(false); setMobileOpen(false);
    }
  }

  return <div className="relative mx-2 min-w-0 flex-1 lg:mx-8 lg:max-w-xl">
    <button type="button" aria-label={mobileOpen ? "Suche schließen" : "Suche öffnen"} onClick={() => { setMobileOpen((open) => !open); setFocused(true); }} className="ml-auto grid size-10 place-items-center rounded-lg text-white hover:bg-white/10 lg:hidden"><Search aria-hidden="true" size={19} /></button>
    <div className={`${mobileOpen ? "absolute left-0 right-0 top-[-0.65rem] z-40 flex bg-white shadow-lg lg:static lg:shadow-none" : "hidden lg:flex"} items-center gap-2 rounded-lg border border-stone-200 bg-stone-100 px-3 text-stone-500 lg:px-4`}>
      <Search aria-hidden="true" size={18} className="shrink-0" />
      <input ref={inputRef} role="combobox" aria-label="Personen, Orte, Geschichten und Quellen suchen" aria-expanded={showResults} aria-controls="global-search-listbox" aria-activedescendant={activeIndex >= 0 ? `search-option-${activeIndex}` : undefined} aria-autocomplete="list" value={query} onChange={(event) => setQuery(event.target.value)} onFocus={() => setFocused(true)} onBlur={() => window.setTimeout(() => setFocused(false), 120)} onKeyDown={onKeyDown} className="h-11 min-w-0 w-full bg-transparent text-sm text-stone-900 outline-none placeholder:text-stone-500" placeholder="Personen, Orte, Geschichten suchen …" />
      {loading && <span className="sr-only" role="status">Suche läuft</span>}
      {mobileOpen && <button type="button" aria-label="Suche schließen" onClick={() => { setMobileOpen(false); setFocused(false); }} className="grid size-8 shrink-0 place-items-center rounded-md text-stone-500 hover:bg-stone-200 lg:hidden"><X size={17} /></button>}
    </div>
    {showResults && <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-stone-200 bg-white p-2 text-stone-900 shadow-xl" onMouseDown={(event) => event.preventDefault()}>
      {loading && flatResults.length === 0 ? <p className="px-3 py-4 text-sm text-stone-500">Wird gesucht …</p> : flatResults.length === 0 ? <p className="px-3 py-4 text-sm text-stone-500">Keine passenden Ergebnisse.</p> : <ul id="global-search-listbox" role="listbox" aria-label="Suchergebnisse" className="space-y-2">{groups.map((group) => <li key={group.category} role="group" aria-label={group.category}><h2 className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-stone-500">{group.category}</h2><ul>{group.results.map((result) => {
        const index = flatResults.findIndex((item) => item.id === result.id && item.href === result.href);
        return <li key={`${group.category}-${result.id}`}><Link id={`search-option-${index}`} role="option" aria-selected={activeIndex === index} href={result.href} onClick={() => { setFocused(false); setMobileOpen(false); }} className={`block rounded-lg px-3 py-2.5 ${activeIndex === index ? "bg-teal/10" : "hover:bg-stone-50"}`}><span className="block truncate text-sm font-medium">{result.label}</span>{result.detail && <span className="mt-0.5 block truncate text-xs text-stone-500">{result.detail}</span>}</Link></li>;
      })}</ul></li>)}</ul>}
      <p className="border-t border-stone-100 px-3 pb-1 pt-2 text-[11px] text-stone-400">↑↓ navigieren · Enter öffnen · Esc schließen</p>
    </div>}
  </div>;
}
