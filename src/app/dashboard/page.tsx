// src/app/dashboard/page.tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { NavBar } from "@/components/NavBar";
import { DashboardClient } from "@/components/DashboardClient";
import { connectDB } from "@/lib/db";
import { ProgressRecordModel, UserModel, WorkoutPlanModel } from "@/lib/models";
import { serializePlan } from "@/lib/plans";
import { serializeProgressRecord } from "@/lib/fitness";
import { calculateBmi } from "@/lib/fitness";
import mongoose from "mongoose";

export const metadata = { title: "Dashboard — IRON.FIT" };
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  await connectDB();
  const userObjectId = mongoose.Types.ObjectId.isValid(session.user.id)
    ? new mongoose.Types.ObjectId(session.user.id)
    : session.user.id;
  const userScope = { $in: [session.user.id, userObjectId] };
  const [rawPlans, rawProgress, user] = await Promise.all([
    WorkoutPlanModel.find({ userId: userScope }).sort({ createdAt: -1 }).limit(250),
    ProgressRecordModel.find({ userId: userScope }).sort({ date: -1, createdAt: -1 }).limit(30),
    UserModel.findById(session.user.id).lean(),
  ]);
  const plans = rawPlans.map(serializePlan);

  return (
    <main className="min-h-screen bg-iron-dark">
      <NavBar user={session.user} />
      <DashboardClient
        initialPlans={plans}
        userName={session.user.name ?? session.user.email ?? "Athlete"}
        initialProgress={rawProgress.map(serializeProgressRecord)}
        currentGoal={String(user?.fitnessProfile?.goal ?? plans[0]?.goal ?? "Not set")}
        currentBmi={calculateBmi(
          String(rawProgress[0]?.weight ?? user?.fitnessProfile?.weight ?? "0"),
          String(user?.fitnessProfile?.height ?? "0")
        )}
      />
    </main>
  );
}
