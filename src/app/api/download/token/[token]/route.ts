import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { downloadEntitlements } from "@/db/schema";
import { getClientIp, sha256 } from "@/lib/security";
import { checkRateLimit } from "@/lib/rate-limit";
import { serveProtectedWatermarkedDownload } from "@/lib/downloads/delivery";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`dl_token:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Download rate limit exceeded. Please pause briefly." },
      { status: 429 }
    );
  }

  const { token } = await params;
  if (!token || token.length < 16) {
    return NextResponse.json(
      { error: "Invalid download token." },
      { status: 400 }
    );
  }

  const db = await ensureDbReady();
  const tokenHash = sha256(token);
  const rows = await db
    .select({ id: downloadEntitlements.id })
    .from(downloadEntitlements)
    .where(eq(downloadEntitlements.downloadTokenHash, tokenHash))
    .limit(1);

  if (!rows[0]) {
    return NextResponse.json(
      { error: "Download link is invalid or expired." },
      { status: 404 }
    );
  }

  return serveProtectedWatermarkedDownload({
    entitlementId: rows[0].id,
    deliveryMethod: "EMAIL_TOKEN",
    ipAddress: ip,
    userAgent: req.headers.get("user-agent") || "unknown",
  });
}
