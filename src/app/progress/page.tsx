import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { NavBar } from "@/components/NavBar";
import { ProgressClient } from "@/components/ProgressClient";
import { connectDB } from "@/lib/db";
import { ProgressRecordModel, UserModel } from "@/lib/models";
import { serializeProgressRecord } from "@/lib/fitness";
import type { FitnessProfile } from "@/types";
import mongoose from "mongoose";

export const metadata = { title: "Progress - IRON.FIT" };
export const dynamic = "force-dynamic";
export const revalidate = 0;

const defaultFitnessProfile: FitnessProfile = {
  goal: "General Fitness",
  age: "25",
  weight: "75",
  height: "175",
  gender: "Male",
  level: "Intermediate",
  workoutType: "Strength",
  equipment: "Gym",
  workoutDaysPerWeek: "4",
};

function userScope(userId: string) {
  const objectId = mongoose.Types.ObjectId.isValid(userId) ? new mongoose.Types.ObjectId(userId) : userId;
  return { $in: [userId, objectId] };
}

export default async function ProgressPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  await connectDB();
  const [user, rawRecords] = await Promise.all([
    UserModel.findById(session.user.id).lean(),
    ProgressRecordModel.find({ userId: userScope(session.user.id) }).sort({ date: -1, createdAt: -1 }).limit(100),
  ]);

  return (
    <main className="min-h-screen bg-iron-dark">
      <NavBar user={session.user} />
      <ProgressClient
        initialRecords={rawRecords.map(serializeProgressRecord)}
        fitnessProfile={(user?.fitnessProfile ?? defaultFitnessProfile) as FitnessProfile}
      />
    </main>
  );
}
