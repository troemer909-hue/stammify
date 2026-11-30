import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { OnboardingWizard } from "./OnboardingWizard";

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/anmelden");
  const membership = await db.familieMitglied.findFirst({ where: { userId: session.user.id }, select: { familienBereichId: true } });
  if (membership) redirect(`/${membership.familienBereichId}`);
  return <main className="flex min-h-screen items-center justify-center bg-[#F5F0EB] p-4"><OnboardingWizard /></main>;
}
