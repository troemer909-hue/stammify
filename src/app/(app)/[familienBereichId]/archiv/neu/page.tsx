import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { FotoUpload } from "./FotoUpload";

interface Props { params: Promise<{ familienBereichId: string }> }

export default async function FotoUploadPage({ params }: Props) {
  const { familienBereichId } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;
  const membership = await db.familieMitglied.findFirst({ where: { userId: session.user.id, familienBereichId }, select: { rolle: true, familienBereich: { select: { name: true } } } });
  if (!membership) notFound();
  if (membership.rolle === "BETRACHTER") return <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">Deine Rolle erlaubt es nicht, Fotos hochzuladen.</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div><Link href={`/${familienBereichId}/archiv`} className="text-sm font-medium text-teal hover:underline">← Zurück zum Archiv</Link><p className="mt-3 text-sm font-medium text-teal">{membership.familienBereich.name}</p><h1 className="mt-1 text-2xl font-semibold text-stone-900">Fotos hochladen</h1><p className="mt-1 text-sm text-stone-500">Füge einzelne oder mehrere Fotos zum Familienarchiv hinzu.</p></div>
      <FotoUpload familienBereichId={familienBereichId} />
    </div>
  );
}
