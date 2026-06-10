import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    name: "IRON.FIT API",
    status: "ok",
    message: "Backend API is running. Most endpoints require authentication.",
    routes: [
      "/api/auth/register",
      "/api/auth/[...nextauth]",
      "/api/generate",
      "/api/plans",
      "/api/plans/[id]",
      "/api/progress",
      "/api/user",
      "/api/admin/stats",
    ],
  });
}
