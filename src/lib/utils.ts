import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDatum(datum: Date | string | null | undefined): string {
  if (!datum) return "–";
  return new Date(datum).toLocaleDateString("de-DE", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatJahr(datum: Date | string | null | undefined): string {
  if (!datum) return "–";
  return new Date(datum).getFullYear().toString();
}

export function vollname(vorname: string, nachname?: string | null): string {
  return [vorname, nachname].filter(Boolean).join(" ");
}
