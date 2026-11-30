"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import type { User } from "next-auth";
import { cn } from "@/lib/utils";

interface NavigationProps {
  user: User & { id?: string };
}

export function Navigation({ user }: NavigationProps) {
  const pathname = usePathname();

  const match = pathname.match(/^\/([^/]+)/);
  const bereichId = match?.[1] !== "familie" ? match?.[1] : null;

  const navLinks = bereichId
    ? [
        { href: `/${bereichId}`, label: "Übersicht" },
        { href: `/${bereichId}/baum`, label: "Stammbaum" },
        { href: `/${bereichId}/geschichten`, label: "Geschichten" },
        { href: `/${bereichId}/archiv`, label: "Archiv" },
        { href: `/${bereichId}/aufgaben`, label: "Aufgaben" },
      ]
    : [];

  return (
    <header className="bg-white border-b border-stone-200">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <Link href="/familie" className="shrink-0 flex items-center">
            <Image
              src="/logo.webp"
              alt="Stammify"
              width={120}
              height={36}
              className="h-8 w-auto"
              priority
            />
          </Link>
          {navLinks.length > 0 && (
            <nav className="flex items-center gap-1 overflow-x-auto">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "px-3 py-1.5 rounded-md text-sm transition-colors whitespace-nowrap",
                    (link.label === "Übersicht" ? pathname === link.href : pathname.startsWith(link.href))
                      ? "bg-navy/10 text-navy font-medium"
                      : "text-stone-500 hover:text-navy hover:bg-stone-50"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
        </div>

        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="text-sm text-stone-400 hover:text-navy transition-colors shrink-0"
        >
          Abmelden
        </button>
      </div>
    </header>
  );
}
