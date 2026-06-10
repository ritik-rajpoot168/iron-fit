// src/app/api/generate/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { generateWorkoutPlan } from "@/lib/ai";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { userProfileSchema } from "@/lib/validation";
import type { UserProfile } from "@/types";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = rateLimit(`generate:${ip}`, 12, 60_000);
    if (limit.limited) {
      return NextResponse.json({ error: "Too many generation requests. Try again shortly." }, { status: 429 });
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = userProfileSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Check your profile inputs and try again." }, { status: 400 });
    }

    const profile = parsed.data as UserProfile;
    const plan = await generateWorkoutPlan(profile);
    return NextResponse.json({ plan });
  } catch {
    return NextResponse.json({ error: "Failed to generate plan" }, { status: 500 });
  }
}
