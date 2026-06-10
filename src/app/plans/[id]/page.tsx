import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { WorkoutPlanModel } from "@/lib/models";
import { serializePlan } from "@/lib/plans";
import { NavBar } from "@/components/NavBar";
import { PlanDetailsClient } from "@/components/PlanDetailsClient";
import mongoose from "mongoose";

export const metadata = { title: "Plan Details - IRON.FIT" };
export const dynamic = "force-dynamic";
export const revalidate = 0;

type Props = { params: Promise<{ id: string }> };

export default async function PlanDetailsPage({ params }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;
  await connectDB();
  const userObjectId = mongoose.Types.ObjectId.isValid(session.user.id)
    ? new mongoose.Types.ObjectId(session.user.id)
    : session.user.id;
  const plan = await WorkoutPlanModel.findOne({
    _id: id,
    userId: { $in: [session.user.id, userObjectId] },
  });
  if (!plan) notFound();

  return (
    <main className="min-h-screen bg-iron-dark">
      <NavBar user={session.user} />
      <PlanDetailsClient initialPlan={serializePlan(plan)} />
    </main>
  );
}
