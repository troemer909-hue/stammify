import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { vollname } from "@/lib/utils";
import { PersonBearbeitenForm } from "./PersonBearbeitenForm";

interface Props {
  params: Promise<{ familienBereichId: string; personId: string }>;
}

export default async function PersonBearbeitenPage({ params }: Props) {
  const { familienBereichId, personId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;

  const mitglied = await db.familieMitglied.findFirst({
    where: { userId: session.user.id, familienBereichId },
    select: { rolle: true },
  });
  if (!mitglied) notFound();

  if (mitglied.rolle === "BETRACHTER") {
    return (
      <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        Deine Rolle erlaubt keine Bearbeitungen.
      </p>
    );
  }

  const person = await db.person.findFirst({
    where: { id: personId, familienBereichId },
    select: { id: true, vorname: true, nachname: true, datenpunkte: { select: { feld: true, wert: true }, orderBy: { createdAt: "asc" } } },
  });
  if (!person) notFound();

  function firstWert(feld: string) {
    return person!.datenpunkte.find((d) => d.feld === feld)?.wert ?? "";
  }

  const initial = {
    vorname: person.vorname,
    nachname: person.nachname,
    geburtsdatum: firstWert("geburtsdatum"),
    geburtsort: firstWert("geburtsort"),
    sterbedatum: firstWert("sterbedatum"),
    sterbeort: firstWert("sterbeort"),
    beruf: firstWert("beruf"),
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href={`/${familienBereichId}/personen/${personId}`} className="text-sm font-medium text-teal hover:underline">
          ← Zurück zur Person
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-stone-900">
          {vollname(person.vorname, person.nachname)} bearbeiten
        </h1>
      </div>
      <PersonBearbeitenForm personId={personId} familienBereichId={familienBereichId} initial={initial} />
    </div>
  );
}
