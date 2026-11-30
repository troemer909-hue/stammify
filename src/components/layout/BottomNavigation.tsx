"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Archive, Ellipsis, GitFork, House, Mic } from "lucide-react";
import { cn } from "@/lib/utils";
import { routeFor } from "@/components/layout/routes";

const items = [
  { label: "Start", target: "familie", icon: House },
  { label: "Stammbaum", target: "baum", icon: GitFork },
  { label: "Archiv", target: "archiv", icon: Archive },
  { label: "Interview", target: "interview", icon: Mic },
  { label: "Mehr", target: "aufgaben", icon: Ellipsis },
];

export function BottomNavigation() {
  const pathname = usePathname();
  return (
    <nav aria-label="Hauptnavigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {items.map(({ label, target, icon: Icon }) => {
          const href = routeFor(pathname, target);
          const active = target === "familie" ? pathname === "/familie" : pathname.startsWith(href);
          return (
            <li key={target}>
              <Link href={href} aria-current={active ? "page" : undefined} className={cn("flex min-h-14 flex-col items-center justify-center gap-1 text-[10px]", active ? "text-[#E8614A]" : "text-stone-500")}>
                <Icon aria-hidden="true" size={19} strokeWidth={active ? 2.4 : 1.8} />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
