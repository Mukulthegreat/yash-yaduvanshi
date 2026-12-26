import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { products } from "@/db/schema";
import { getObjectBytes } from "@/lib/storage";
import { extractSamplePdfBytes } from "@/lib/pdf-watermark";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const db = await ensureDbReady();

  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.isPublished, true)))
    .limit(1);

  const product = rows[0];
  if (!product) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  let sampleBytes: Uint8Array | Buffer | null = null;

  if (product.samplePdfKey) {
    sampleBytes = await getObjectBytes({
      visibility: "private",
      key: product.samplePdfKey,
    });
  }

  // Fallback: dynamically extract ONLY previewPageLimit pages from private master PDF
  if (!sampleBytes && product.privatePdfKey) {
    const fullBytes = await getObjectBytes({
      visibility: "private",
      key: product.privatePdfKey,
    });
    if (fullBytes) {
      sampleBytes = await extractSamplePdfBytes(
        fullBytes,
        product.previewPageLimit
      );
    }
  }

  if (!sampleBytes) {
    return NextResponse.json(
      { error: "Sample preview is not yet uploaded for this edition." },
      { status: 404 }
    );
  }

  return new NextResponse(Buffer.from(sampleBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${product.slug}-sample.pdf"`,
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
