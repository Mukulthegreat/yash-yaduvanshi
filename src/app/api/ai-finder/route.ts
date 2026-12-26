import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { findBooksForUserGoal } from "@/lib/ai-finder";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";

const schema = z.object({
  query: z.string().trim().min(2, "Describe what you want to learn").max(400),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`ai_finder:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many AI requests. Please pause for a moment." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid query" },
        { status: 400 }
      );
    }

    const result = await findBooksForUserGoal(parsed.data.query);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to run recommendation search." },
      { status: 500 }
    );
  }
}
