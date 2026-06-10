// src/app/api/plans/[id]/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { WorkoutPlanModel } from "@/lib/models";
import { serializePlan } from "@/lib/plans";
import { planNameSchema, progressSchema } from "@/lib/validation";
import mongoose from "mongoose";

type RouteContext = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

function userScope(userId: string) {
  const objectId = mongoose.Types.ObjectId.isValid(userId)
    ? new mongoose.Types.ObjectId(userId)
    : userId;
  return { $in: [userId, objectId] };
}

export async function GET(
  _req: Request,
  context: RouteContext
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    await connectDB();
    const plan = await WorkoutPlanModel.findOne({
      _id: id,
      userId: userScope(session.user.id),
    });
    if (!plan) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ plan: serializePlan(plan) });
  } catch {
    return NextResponse.json({ error: "Failed to fetch plan" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: RouteContext
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    await connectDB();
    const deleted = await WorkoutPlanModel.findOneAndDelete({
      _id: id,
      userId: userScope(session.user.id),
    });
    if (!deleted) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete plan" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: RouteContext
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const parsed = planNameSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }
    const { id } = await context.params;
    await connectDB();
    const updated = await WorkoutPlanModel.findOneAndUpdate(
      { _id: id, userId: userScope(session.user.id) },
      { name: parsed.data.name },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ plan: serializePlan(updated) });
  } catch {
    return NextResponse.json({ error: "Failed to update plan" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  context: RouteContext
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const parsed = progressSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid progress payload" }, { status: 400 });
    }
    const { id } = await context.params;
    await connectDB();
    const updated = await WorkoutPlanModel.findOneAndUpdate(
      { _id: id, userId: userScope(session.user.id) },
      {
        progress: {
          completedDays: parsed.data.completedDays ?? [],
          notes: parsed.data.notes ?? "",
          lastUpdatedAt: new Date(),
        },
      },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ plan: serializePlan(updated) });
  } catch {
    return NextResponse.json({ error: "Failed to update progress" }, { status: 500 });
  }
}
