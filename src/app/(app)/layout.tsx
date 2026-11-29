import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { Navigation } from "@/components/layout/Navigation";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/anmelden");

  if (!session.user) redirect("/anmelden");

  return (
    <div className="min-h-screen bg-stone-50">
      <Navigation user={session.user} />
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
