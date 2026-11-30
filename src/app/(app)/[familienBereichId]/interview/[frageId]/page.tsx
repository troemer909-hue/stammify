import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { fragen, findeFrage, frageDesTages } from "@/data/interviewFragen";
import { InterviewFlow } from "./InterviewFlow";

interface Props { params: Promise<{ familienBereichId: string; frageId: string }> }

export default async function InterviewQuestionPage({ params }: Props) {
  const { familienBereichId, frageId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;
  const frage = findeFrage(frageId);
  if (!frage) notFound();

  const mitglied = await db.familieMitglied.findFirst({
    where: { userId: session.user.id, familienBereichId },
    select: { familienBereich: { select: { name: true } } },
  });
  if (!mitglied) notFound();

  const personen = await db.person.findMany({
    where: { familienBereichId },
    select: { id: true, vorname: true, nachname: true },
    orderBy: [{ nachname: "asc" }, { vorname: "asc" }],
  });
  const startIndex = fragen.findIndex((item) => item.id === frage.id);
  const taeglicheFrage = frageDesTages();

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-3">
      <Link href={`/${familienBereichId}/interview`} className="text-sm font-medium text-teal hover:underline">← Zurück zum Interview</Link>
      <div>
        <p className="text-sm font-medium text-coral">{frage.kategorie} · {mitglied.familienBereich.name}</p>
        <h1 className="mt-2 text-2xl font-semibold text-stone-900 sm:text-3xl">Dein Interview</h1>
      </div>
      {personen.length === 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="font-medium text-amber-950">Füge zuerst eine Person hinzu, der die Erinnerung zugeordnet werden kann.</p>
          <Link href={`/${familienBereichId}/baum/neu`} className="mt-3 inline-block text-sm font-semibold text-teal hover:underline">Person anlegen →</Link>
        </div>
      ) : (
        <InterviewFlow familienBereichId={familienBereichId} personen={personen} fragen={fragen.map(({ id, kategorie, text }) => ({ id, kategorie, text }))} startIndex={startIndex} taeglicheFrageId={taeglicheFrage.id} />
      )}
    </div>
  );
}
