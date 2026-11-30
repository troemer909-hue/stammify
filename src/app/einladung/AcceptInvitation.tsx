"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function AcceptInvitation({ token, familienBereichId }: { token: string; familienBereichId: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function accept() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/einladungen/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      const result = await response.json() as { familienBereichId?: string; error?: string };
      if (!response.ok || !result.familienBereichId) { setError(result.error ?? "Einladung konnte nicht angenommen werden."); return; }
      router.push(`/${result.familienBereichId}`); router.refresh();
    } catch { setError("Die Verbindung ist fehlgeschlagen."); }
    finally { setBusy(false); }
  }
  return <div className="mt-6 space-y-3"><button onClick={accept} disabled={busy} className="min-h-11 w-full rounded-lg bg-coral px-5 font-semibold text-white disabled:opacity-50">{busy ? "Wird angenommen …" : "Einladung annehmen"}</button>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<Link href={`/${familienBereichId}`} className="block text-center text-sm text-stone-500 hover:underline">Zum Familienbereich</Link></div>;
}
