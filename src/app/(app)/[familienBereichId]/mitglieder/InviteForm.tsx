"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function InviteForm({ familienBereichId }: { familienBereichId: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [rolle, setRolle] = useState("BETRACHTER");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setStatus("");
    try {
      const response = await fetch(`/api/${familienBereichId}/einladungen`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, rolle }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) { setStatus(result.error ?? "Einladung fehlgeschlagen."); return; }
      setEmail(""); setStatus("Einladung wurde per E-Mail gesendet."); router.refresh();
    } catch { setStatus("Die Verbindung ist fehlgeschlagen."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="grid gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_auto_auto]"><label className="sr-only" htmlFor="invite-email">E-Mail-Adresse</label><input id="invite-email" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@beispiel.de" className="min-h-11 rounded-lg border border-stone-300 px-3 text-sm"/><label className="sr-only" htmlFor="invite-role">Rolle</label><select id="invite-role" value={rolle} onChange={(event) => setRolle(event.target.value)} className="min-h-11 rounded-lg border border-stone-300 px-3 text-sm"><option value="BETRACHTER">Betrachter:in</option><option value="ERGAENZER">Ergänzer:in</option><option value="BEARBEITER">Bearbeiter:in</option></select><button disabled={busy} className="min-h-11 rounded-lg bg-coral px-4 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Sende …" : "Einladen"}</button>{status && <p role="status" className="text-sm text-stone-600 sm:col-span-3">{status}</p>}</form>;
}
