import Link from "next/link";

export default function BestaetigungPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 bg-stone-50">
      <div className="max-w-sm w-full text-center space-y-4">
        <div className="text-4xl">✉️</div>
        <h1 className="text-xl font-semibold text-stone-900">Link gesendet</h1>
        <p className="text-stone-500">
          Klicke auf den Anmeldelink in deiner E-Mail, um fortzufahren.
        </p>
        <Link href="/anmelden" className="text-sm underline text-stone-500 hover:text-stone-700">
          Zurück zur Anmeldung
        </Link>
      </div>
    </main>
  );
}
