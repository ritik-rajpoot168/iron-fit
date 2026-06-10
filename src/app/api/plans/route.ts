// src/app/api/plans/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { WorkoutPlanModel } from "@/lib/models";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { serializePlan } from "@/lib/plans";
import { userProfileSchema } from "@/lib/validation";
import type { WorkoutPlan, UserProfile } from "@/types";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const userObjectId = mongoose.Types.ObjectId.isValid(session.user.id)
      ? new mongoose.Types.ObjectId(session.user.id)
      : session.user.id;
    const plans = await WorkoutPlanModel.find({
      userId: { $in: [session.user.id, userObjectId] },
    })
      .sort({ createdAt: -1 })
      .limit(250);
    return NextResponse.json({ plans: plans.map(serializePlan) });
  } catch {
    return NextResponse.json({ error: "Failed to fetch plans" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = rateLimit(`save-plan:${ip}`, 30, 60_000);
    if (limit.limited) {
      return NextResponse.json({ error: "Too many save attempts. Try again shortly." }, { status: 429 });
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as { plan: WorkoutPlan; profile: UserProfile };
    const { plan, profile } = body;
    const parsedProfile = userProfileSchema.safeParse(profile);
    if (!parsedProfile.success || !plan?.planName || !Array.isArray(plan.weeklySchedule)) {
      return NextResponse.json({ error: "Invalid plan payload" }, { status: 400 });
    }

    await connectDB();
    const saved = await WorkoutPlanModel.create({
      userId:      session.user.id,
      name:        plan.planName,
      goal:        parsedProfile.data.goal,
      level:       parsedProfile.data.level,
      workoutType: parsedProfile.data.workoutType,
      equipment:   parsedProfile.data.equipment,
      planData:    JSON.parse(JSON.stringify(plan)),
      profileData: JSON.parse(JSON.stringify(parsedProfile.data)),
    });
    return NextResponse.json({ plan: serializePlan(saved) });
  } catch {
    return NextResponse.json({ error: "Failed to save plan" }, { status: 500 });
  }
}
