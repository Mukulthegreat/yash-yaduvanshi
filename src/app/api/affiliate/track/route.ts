import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { affiliateClicks, affiliates } from "@/db/schema";
import { getClientIp, hashIp } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      referralCode?: string;
      landingPath?: string;
    };
    const code = body.referralCode?.trim().toUpperCase();
    if (!code) return NextResponse.json({ ok: false });

    const db = await ensureDbReady();
    const rows = await db
      .select()
      .from(affiliates)
      .where(and(eq(affiliates.referralCode, code), eq(affiliates.status, "APPROVED")))
      .limit(1);

    if (rows[0]) {
      await db.insert(affiliateClicks).values({
        affiliateId: rows[0].id,
        landingPath: body.landingPath?.slice(0, 200) || "/",
        referrer: req.headers.get("referer")?.slice(0, 200) || null,
        ipHash: hashIp(getClientIp(req)),
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false });
  }
}
