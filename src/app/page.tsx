import Link from "next/link";
import Image from "next/image";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await auth();
  if (session) redirect("/familie");

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 bg-cream">
      <div className="max-w-2xl w-full text-center space-y-8">
        <div className="space-y-6">
          <div className="flex justify-center">
            <Image
              src="/logo.webp"
              alt="Stammify"
              width={240}
              height={72}
              className="h-16 w-auto"
              priority
            />
          </div>
          <p className="text-xl text-stone-500">
            Menschen verbinden. Erinnerungen sichern. Herkunft belegen.
          </p>
        </div>

        <p className="text-stone-600 max-w-md mx-auto leading-relaxed">
          Jedes Jahr gehen Geschichten verloren. Stammify hilft deiner Familie,
          Erinnerungen festzuhalten, bevor es zu spät ist.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/anmelden"
            className="px-6 py-3 bg-coral text-white rounded-lg hover:opacity-90 transition-opacity font-medium"
          >
            Jetzt starten
          </Link>
          <Link
            href="/anmelden"
            className="px-6 py-3 border border-navy/20 text-navy rounded-lg hover:bg-navy/5 transition-colors font-medium"
          >
            Anmelden
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 text-left">
          {[
            {
              icon: "🎙",
              titel: "Geschichten aufnehmen",
              text: "Geführte Interviews sichern Erinnerungen als Audio oder Text.",
            },
            {
              icon: "📜",
              titel: "Quellenbasiert",
              text: "Jeder Datenpunkt ist mit seiner Herkunft verknüpft – Urkunde, Brief oder mündliche Aussage.",
            },
            {
              icon: "🌳",
              titel: "Familienchronik",
              text: "Aus Stammbaum, Fotos und Geschichten entsteht eine Chronik zum Teilen.",
            },
          ].map((item) => (
            <div key={item.titel} className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
              <div className="text-2xl mb-2">{item.icon}</div>
              <h3 className="font-medium text-navy mb-1">{item.titel}</h3>
              <p className="text-sm text-stone-500 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
