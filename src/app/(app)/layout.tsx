import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/layout/AppHeader";
import { BottomNavigation } from "@/components/layout/BottomNavigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/anmelden");
  if (!session.user.id) redirect("/anmelden");
  const membership = await db.familieMitglied.findFirst({ where: { userId: session.user.id }, select: { id: true } });
  if (!membership) redirect("/onboarding");

  return (
    <div className="min-h-screen bg-[#F5F0EB]">
      <Sidebar user={session.user} />
      <div className="min-h-screen md:ml-64">
        <AppHeader userName={session.user.name} />
        <main className="mx-auto max-w-6xl px-4 py-6 pb-24 md:px-8 md:py-8">{children}</main>
      </div>
      <BottomNavigation />
    </div>
  );
}
