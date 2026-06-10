import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { NavBar } from "@/components/NavBar";
import { SettingsClient } from "@/components/SettingsClient";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/lib/models";
import type { FitnessProfile } from "@/types";

export const metadata = { title: "Settings - IRON.FIT" };
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  await connectDB();
  const user = await UserModel.findById(session.user.id).lean();

  return (
    <main className="min-h-screen bg-iron-dark">
      <NavBar user={session.user} />
      <SettingsClient
        name={session.user.name ?? ""}
        email={session.user.email ?? ""}
        initialFitnessProfile={(user?.fitnessProfile ?? null) as FitnessProfile | null}
      />
    </main>
  );
}
