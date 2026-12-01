import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ImportForm } from "./ImportForm";

interface Props {
  params: Promise<{ familienBereichId: string }>;
}

export default async function ImportPage({ params }: Props) {
  const { familienBereichId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;

  const member = await db.familieMitglied.findFirst({
    where: { userId: session.user.id, familienBereichId },
    select: { rolle: true, familienBereich: { select: { name: true } } },
  });

  if (!member) notFound();

  if (member.rolle === "BETRACHTER") {
    return (
      <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        Deine Rolle erlaubt keinen Datenimport.
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href={`/${familienBereichId}`} className="text-sm font-medium text-teal hover:underline">
          ← Zurück zur Übersicht
        </Link>
        <p className="mt-3 text-sm font-medium text-teal">{member.familienBereich.name}</p>
        <h1 className="mt-1 text-2xl font-semibold text-stone-900">GEDCOM-Datei importieren</h1>
        <p className="mt-1 text-sm text-stone-500">
          Importiere Stammbaumdaten aus einer GEDCOM-Datei (.ged) in deinen Familienbereich.
        </p>
      </div>
      <ImportForm familienBereichId={familienBereichId} />
    </div>
  );
}
