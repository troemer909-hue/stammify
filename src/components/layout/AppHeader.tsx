"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Search } from "lucide-react";
import { WaveDecoration } from "@/components/ui/WaveDecoration";
import { familyBase } from "@/components/layout/routes";

function pageTitle(pathname: string) {
  const segments = pathname.split("/").filter(Boolean);
  const last = segments[segments.length - 1];
  const titles: Record<string, string> = { familie: "Übersicht", baum: "Stammbaum", archiv: "Archiv", geschichten: "Erinnerungen", aufgaben: "Aufgaben" };
  return (last && titles[last]) || "Stammify";
}

export function AppHeader({ userName }: { userName?: string | null }) {
  const pathname = usePathname();
  const base = familyBase(pathname);
  const initials = userName?.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "S";
  return (
    <header className="relative z-20 flex h-16 items-center justify-between overflow-hidden bg-[#1a3a4a] px-4 text-white md:h-20 md:bg-white md:px-8 md:text-stone-900 md:shadow-sm">
      <div className="pointer-events-none absolute -right-2 top-0 h-full w-32 opacity-35 md:hidden"><WaveDecoration className="h-full w-full" /></div>
      <div className="relative flex min-w-0 items-center gap-3">
        <Link href="/familie" className="md:hidden" aria-label="Stammify Startseite"><Image src="/logo.webp" alt="Stammify" width={96} height={30} className="h-7 w-auto brightness-0 invert" priority /></Link>
        <h1 className="hidden text-xl font-semibold md:block">{pageTitle(pathname)}</h1>
        <span className="truncate text-base font-semibold md:hidden">{pageTitle(pathname)}</span>
      </div>
      {/* TODO Issue #18: onChange an /api/[id]/suche?q= verdrahten. */}
      <label className="mx-8 hidden max-w-xl flex-1 items-center gap-3 rounded-lg bg-stone-100 px-4 text-stone-500 lg:flex">
        <Search aria-hidden="true" size={18} />
        <input aria-label="Personen, Orte und Quellen suchen" className="h-11 w-full bg-transparent text-sm text-stone-900 outline-none placeholder:text-stone-500" placeholder="Personen, Orte, Quellen suchen …" />
      </label>
      <div className="relative flex shrink-0 items-center gap-4">
        <Link href={base ? `${base}/aufgaben` : "/familie"} aria-label="Aufgaben und Erinnerungen" className="rounded-full p-2 hover:bg-white/10 md:hover:bg-stone-100"><Bell aria-hidden="true" size={20} /></Link>
        <span aria-label={`Profil ${userName ?? "Stammify"}`} className="flex size-9 items-center justify-center rounded-full bg-[#E8614A] text-xs font-semibold text-white">{initials}</span>
      </div>
    </header>
  );
}
