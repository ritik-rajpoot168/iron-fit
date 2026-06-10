import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { ProgressRecordModel, UserModel } from "@/lib/models";
import { calculateBmi, serializeProgressRecord } from "@/lib/fitness";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { progressRecordSchema } from "@/lib/validation";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

function userScope(userId: string) {
  const objectId = mongoose.Types.ObjectId.isValid(userId) ? new mongoose.Types.ObjectId(userId) : userId;
  return { $in: [userId, objectId] };
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    await connectDB();
    const records = await ProgressRecordModel.find({ userId: userScope(session.user.id) })
      .sort({ date: -1, createdAt: -1 })
      .limit(100);
    return NextResponse.json({ records: records.map(serializeProgressRecord) });
  } catch {
    return NextResponse.json({ error: "Failed to fetch progress" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const limit = rateLimit(`progress:${getClientIp(req)}:${session.user.id}`, 30, 60_000);
    if (limit.limited) return NextResponse.json({ error: "Too many progress updates. Try again shortly." }, { status: 429 });

    const parsed = progressRecordSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid progress payload" }, { status: 400 });

    await connectDB();
    const user = await UserModel.findById(session.user.id).lean();
    const height = String(user?.fitnessProfile?.height ?? "175");
    const record = await ProgressRecordModel.create({
      userId: session.user.id,
      ...parsed.data,
      bmi: calculateBmi(parsed.data.weight, height),
    });
    return NextResponse.json({ record: serializeProgressRecord(record) });
  } catch {
    return NextResponse.json({ error: "Failed to save progress" }, { status: 500 });
  }
}
