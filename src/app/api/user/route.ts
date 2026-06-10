import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/lib/models";
import { fitnessProfileSchema } from "@/lib/validation";
import { z } from "zod";

const updateUserSchema = z.object({
  name: z.string().trim().min(1).max(80),
  fitnessProfile: fitnessProfileSchema.optional(),
});

export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = updateUserSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    await connectDB();
    const user = await UserModel.findByIdAndUpdate(
      session.user.id,
      {
        name: parsed.data.name,
        ...(parsed.data.fitnessProfile ? { fitnessProfile: parsed.data.fitnessProfile } : {}),
      },
      { new: true }
    );
    if (!user) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        fitnessProfile: user.fitnessProfile,
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
