import { NextRequest, NextResponse } from "next/server";
import { queryPublishedProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q") || undefined;
  const categorySlug = sp.get("category") || undefined;
  const productType = sp.get("type") || undefined;
  const limit = sp.get("limit") ? Number(sp.get("limit")) : undefined;
  const sort = (sp.get("sort") as
    | "newest"
    | "price_asc"
    | "price_desc"
    | "bestseller"
    | null) || undefined;

  const list = await queryPublishedProducts({
    q,
    categorySlug,
    productType,
    sort,
    limit: Number.isFinite(limit) ? limit : undefined,
  });

  return NextResponse.json({ products: list });
}
