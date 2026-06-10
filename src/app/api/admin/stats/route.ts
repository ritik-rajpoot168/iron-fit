import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { ProgressRecordModel, UserModel, WorkoutPlanModel } from "@/lib/models";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await connectDB();
    const [totalUsers, totalWorkoutPlans, totalProgressRecords] = await Promise.all([
      UserModel.countDocuments(),
      WorkoutPlanModel.countDocuments(),
      ProgressRecordModel.countDocuments(),
    ]);

    return NextResponse.json({
      stats: {
        totalUsers,
        totalWorkoutPlans,
        totalProgressRecords,
        averagePlansPerUser: totalUsers ? Number((totalWorkoutPlans / totalUsers).toFixed(2)) : 0,
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load admin stats" }, { status: 500 });
  }
}
