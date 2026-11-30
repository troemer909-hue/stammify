import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { frageDesTages } from "@/data/interviewFragen";

interface Props { params: Promise<{ familienBereichId: string }> }

export default async function InterviewStartPage({ params }: Props) {
  const { familienBereichId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;

  const mitglied = await db.familieMitglied.findFirst({
    where: { userId: session.user.id, familienBereichId },
    select: { familienBereich: { select: { name: true } } },
  });
  if (!mitglied) notFound();

  const frage = frageDesTages();
  return (
    <main className="mx-auto flex min-h-[65vh] max-w-2xl flex-col justify-center py-8">
      <div className="rounded-3xl bg-teal p-7 text-white shadow-sm sm:p-12">
        <div className="flex items-center gap-2 text-sm font-medium text-white/75"><Sparkles size={17} aria-hidden="true" />Eine Frage für die Familie</div>
        <p className="mt-2 text-sm text-white/65">{mitglied.familienBereich.name}</p>
        <blockquote className="mt-8 text-3xl font-semibold leading-tight sm:text-4xl">„{frage.text}“</blockquote>
        <p className="mt-4 text-white/75">Nimm dir einen Moment Zeit, um diese Erinnerung festzuhalten.</p>
        <Link href={`/${familienBereichId}/interview/${frage.id}`} className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-lg bg-coral px-5 py-3 font-semibold text-white transition hover:bg-coral/90">
          Interview starten <ArrowRight size={18} aria-hidden="true" />
        </Link>
        <p className="mt-4 text-xs text-white/60">Du kannst deine Antwort als Text festhalten. Audio-Aufnahmen folgen.</p>
      </div>
    </main>
  );
}
