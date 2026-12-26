import { NextRequest, NextResponse } from "next/server";
import { destroyCurrentSession } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  await destroyCurrentSession();
  return NextResponse.json({ ok: true });
}
