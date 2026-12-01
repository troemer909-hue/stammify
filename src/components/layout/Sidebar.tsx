"use client";

import Image from "next/image";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { Archive, BookHeart, GitFork, House, Mic, Settings, Upload, Users } from "lucide-react";
import type { User } from "next-auth";
import { cn } from "@/lib/utils";
import { routeFor } from "@/components/layout/routes";

const items = [
  { label: "Übersicht", target: "familie", icon: House },
  { label: "Stammbaum", target: "baum", icon: GitFork },
  { label: "Erinnerungen", target: "geschichten", icon: BookHeart },
  { label: "Interview", target: "interview", icon: Mic },
  { label: "Dokumente", target: "archiv", icon: Archive },
  { label: "Mitglieder", target: "mitglieder", icon: Users },
  { label: "Import", target: "import", icon: Upload },
  { label: "Einstellungen", target: "einstellungen", icon: Settings },
];

export function Sidebar({ user }: { user: User }) {
  const pathname = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#1a3a4a] px-4 py-6 text-white md:flex">
      <Link href="/familie" className="mb-10 flex items-center px-3" aria-label="Stammify Übersicht">
        <Image src="/logo.webp" alt="Stammify" width={140} height={42} className="h-9 w-auto brightness-0 invert" priority />
      </Link>
      <nav aria-label="Hauptnavigation" className="flex-1">
        <ul className="space-y-1">
          {items.map(({ label, target, icon: Icon }) => {
            const href = routeFor(pathname, target);
            const active = target === "familie" ? pathname === "/familie" : pathname.startsWith(href);
            return <li key={target}><Link href={href} aria-current={active ? "page" : undefined} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors", active ? "bg-white/15 font-medium text-white" : "text-white/75 hover:bg-white/10 hover:text-white")}><Icon aria-hidden="true" size={18} /><span>{label}</span></Link></li>;
          })}
        </ul>
      </nav>
      <div className="border-t border-white/15 pt-4">
        <p className="truncate px-3 text-sm font-medium">{user.name ?? user.email ?? "Mitglied"}</p>
        <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="mt-2 px-3 text-sm text-white/65 hover:text-white">Abmelden</button>
      </div>
    </aside>
  );
}
