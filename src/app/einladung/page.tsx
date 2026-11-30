import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { AcceptInvitation } from "./AcceptInvitation";

export default async function EinladungPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const invitation = token ? await db.einladung.findUnique({ where: { token }, include: { familienBereich: { select: { id: true, name: true } } } }) : null;
  const valid = invitation && !invitation.angenommenAm && invitation.laeuftAb > new Date();
  const session = await auth();
  const callback = `/einladung?token=${encodeURIComponent(token)}`;
  return <main className="flex min-h-screen items-center justify-center bg-[#F5F0EB] p-4"><section className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-7 text-center shadow-sm">
    {valid ? <><h1 className="text-2xl font-semibold text-stone-900">Einladung zu {invitation.familienBereich.name}</h1><p className="mt-3 text-sm leading-6 text-stone-600">Die Einladung wurde an <strong>{invitation.email}</strong> gesendet und ist sieben Tage gültig.</p>{session?.user?.id ? <AcceptInvitation token={token} familienBereichId={invitation.familienBereichId} /> : <Link href={`/anmelden?callbackUrl=${encodeURIComponent(callback)}`} className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-coral px-5 font-semibold text-white">Anmelden und Einladung annehmen</Link>}</> : <><h1 className="text-xl font-semibold text-stone-900">Einladung nicht verfügbar</h1><p className="mt-3 text-sm text-stone-600">Der Link ist ungültig, abgelaufen oder wurde bereits verwendet.</p></>}
  </section></main>;
}
