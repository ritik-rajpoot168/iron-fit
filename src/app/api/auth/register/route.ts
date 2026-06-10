// src/app/api/auth/register/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/lib/models";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = rateLimit(`register:${ip}`, 5, 60_000);
    if (limit.limited) {
      return NextResponse.json({ error: "Too many signup attempts. Try again shortly." }, { status: 429 });
    }

    const parsed = registerSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid email and a password with at least 8 characters." }, { status: 400 });
    }

    const { name, email, password } = parsed.data;
    await connectDB();

    const existing = await UserModel.findOne({ email });
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 12);
    const user = await UserModel.create({
      name: name || undefined,
      email,
      password: hashed,
    });

    return NextResponse.json({ user: { id: user._id.toString(), name: user.name, email: user.email } });
  } catch {
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
