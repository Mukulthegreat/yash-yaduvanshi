import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { newsletterSubscribers } from "@/db/schema";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return new NextResponse("Missing unsubscribe token.", { status: 400 });
  }

  const db = await ensureDbReady();
  const updated = await db
    .update(newsletterSubscribers)
    .set({ status: "UNSUBSCRIBED", unsubscribedAt: new Date() })
    .where(eq(newsletterSubscribers.unsubscribeToken, token))
    .returning();

  if (updated.length === 0) {
    return new NextResponse("Invalid unsubscribe link.", { status: 404 });
  }

  return new NextResponse(
    `<html><body style="background:#05070e;color:#f8fafc;font-family:sans-serif;padding:48px;text-align:center;">
      <h1>Unsubscribed Successfully</h1>
      <p style="color:#94a3b8;">${updated[0].email} has been removed from newsletter updates.</p>
      <a href="/" style="color:#38bdf8;">Return to Yash Yaduvanshi Store</a>
    </body></html>`,
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}
