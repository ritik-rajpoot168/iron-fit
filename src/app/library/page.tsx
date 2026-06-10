import { auth } from "@/lib/auth";
import { NavBar } from "@/components/NavBar";
import { Footer } from "@/components/Footer";
import { LibraryClient } from "@/components/LibraryClient";
import { connectDB } from "@/lib/db";
import { WorkoutPlanModel } from "@/lib/models";
import { serializePlan } from "@/lib/plans";
import type { SavedPlan } from "@/types";
import mongoose from "mongoose";

export const metadata = { title: "Library - IRON.FIT" };
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function LibraryPage() {
  const session = await auth();
  let plans: SavedPlan[] = [];

  if (session?.user?.id) {
    await connectDB();
    const userObjectId = mongoose.Types.ObjectId.isValid(session.user.id)
      ? new mongoose.Types.ObjectId(session.user.id)
      : session.user.id;
    const rawPlans = await WorkoutPlanModel.find({
      userId: { $in: [session.user.id, userObjectId] },
    })
      .sort({ createdAt: -1 })
      .limit(250);
    plans = rawPlans.map(serializePlan);
  }

  return (
    <main className="min-h-screen bg-iron-dark flex flex-col">
      <NavBar user={session?.user ?? null} />
      <LibraryClient plans={plans} signedIn={Boolean(session?.user?.id)} />
      <Footer />
    </main>
  );
}
