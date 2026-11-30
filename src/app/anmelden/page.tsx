"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";

export default function AnmeldenPage() {
  const [email, setEmail] = useState("");
  const [gesendet, setGesendet] = useState(false);
  const [laedt, setLaedt] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLaedt(true);
    const callbackUrl = new URLSearchParams(window.location.search).get("callbackUrl") || "/familie";
    await signIn("email", { email, callbackUrl, redirect: false });
    setGesendet(true);
    setLaedt(false);
  }

  if (gesendet) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4 bg-stone-50">
        <div className="max-w-sm w-full text-center space-y-4">
          <div className="text-4xl">✉️</div>
          <h1 className="text-xl font-semibold text-stone-900">Link gesendet</h1>
          <p className="text-stone-500">
            Wir haben dir einen Anmeldelink an{" "}
            <strong className="text-stone-700">{email}</strong> geschickt.
            Klicke auf den Link, um dich anzumelden.
          </p>
          <p className="text-sm text-stone-400">
            Kein E-Mail erhalten?{" "}
            <button
              onClick={() => setGesendet(false)}
              className="underline text-stone-500 hover:text-stone-700"
            >
              Erneut versuchen
            </button>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 bg-stone-50">
      <div className="max-w-sm w-full space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="text-2xl font-semibold text-stone-900">
            Stammify
          </Link>
          <p className="text-stone-500">Melde dich mit deiner E-Mail-Adresse an.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-stone-700 mb-1">
              E-Mail-Adresse
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="name@beispiel.de"
              className="w-full px-4 py-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-400 bg-white text-stone-900 placeholder:text-stone-400"
            />
          </div>
          <button
            type="submit"
            disabled={laedt}
            className="w-full px-4 py-2.5 bg-stone-900 text-white rounded-lg hover:bg-stone-800 transition-colors font-medium disabled:opacity-60"
          >
            {laedt ? "Wird gesendet…" : "Anmeldelink senden"}
          </button>
        </form>

        <p className="text-xs text-center text-stone-400">
          Du erhältst einen Link per E-Mail – kein Passwort nötig.
        </p>
      </div>
    </main>
  );
}
