import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { products } from "@/db/schema";
import { requireAdminUser } from "@/lib/auth";
import { putObjectBytes } from "@/lib/storage";
import { extractSamplePdfBytes } from "@/lib/pdf-watermark";
import { verifyCsrfOrigin } from "@/lib/security";

const bookFieldsSchema = z.object({
  title: z.string().trim().min(2).max(200),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .regex(/^[a-z0-9-]+$/),
  subtitle: z.string().trim().max(260).optional().nullable(),
  author: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(8000),
  shortDescription: z.string().trim().min(10).max(500),
  productType: z.enum(["EBOOK", "COURSE", "RESOURCE", "TEMPLATE", "GUIDE"]),
  categoryId: z.string().uuid().optional().nullable(),
  priceInr: z.number().int().min(0),
  originalPriceInr: z.number().int().min(0).optional().nullable(),
  priceUsdCents: z.number().int().min(0),
  originalPriceUsdCents: z.number().int().min(0).optional().nullable(),
  language: z.string().trim(),
  pagesCount: z.number().int().min(1),
  fileFormat: z.string().trim(),
  coverAccentColor: z.string().trim(),
  coverSecondaryColor: z.string().trim(),
  previewPageLimit: z.number().int().min(1).max(30),
  maxDownloads: z.number().int().min(1).max(100),
  downloadExpiryDays: z.number().int().min(1).max(3650),
  tableOfContents: z.array(z.string()),
  highlights: z.array(z.string()),
  tags: z.array(z.string()),
  isFeatured: z.boolean(),
  isBestseller: z.boolean(),
  isNewArrival: z.boolean(),
  isPublished: z.boolean(),
  isDemo: z.boolean(),
});

const bookCreateSchema = bookFieldsSchema.extend({
  author: bookFieldsSchema.shape.author.default("Yash Yaduvanshi"),
  productType: bookFieldsSchema.shape.productType.default("EBOOK"),
  language: bookFieldsSchema.shape.language.default("English"),
  pagesCount: bookFieldsSchema.shape.pagesCount.default(100),
  fileFormat: bookFieldsSchema.shape.fileFormat.default("PDF"),
  coverAccentColor: bookFieldsSchema.shape.coverAccentColor.default("#2563eb"),
  coverSecondaryColor: bookFieldsSchema.shape.coverSecondaryColor.default("#7c3aed"),
  previewPageLimit: bookFieldsSchema.shape.previewPageLimit.default(3),
  maxDownloads: bookFieldsSchema.shape.maxDownloads.default(5),
  downloadExpiryDays: bookFieldsSchema.shape.downloadExpiryDays.default(365),
  tableOfContents: bookFieldsSchema.shape.tableOfContents.default([]),
  highlights: bookFieldsSchema.shape.highlights.default([]),
  tags: bookFieldsSchema.shape.tags.default([]),
  isFeatured: bookFieldsSchema.shape.isFeatured.default(false),
  isBestseller: bookFieldsSchema.shape.isBestseller.default(false),
  isNewArrival: bookFieldsSchema.shape.isNewArrival.default(false),
  isPublished: bookFieldsSchema.shape.isPublished.default(true),
  isDemo: bookFieldsSchema.shape.isDemo.default(false),
});

const bookUpdateSchema = bookFieldsSchema.partial().extend({
  id: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    const db = await ensureDbReady();

    // Handle Secure File Uploads (Original PDF, Sample PDF, Cover Image)
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const productId = String(formData.get("productId") || "");
      const fileKind = String(formData.get("fileKind") || "");
      const file = formData.get("file");

      if (!productId || !(file instanceof File)) {
        return NextResponse.json(
          { error: "productId and valid file are required." },
          { status: 400 }
        );
      }

      const prodRows = await db
        .select()
        .from(products)
        .where(eq(products.id, productId))
        .limit(1);
      const prod = prodRows[0];
      if (!prod) {
        return NextResponse.json({ error: "Product not found." }, { status: 404 });
      }

      const maxBytes = 50 * 1024 * 1024;
      if (file.size > maxBytes) {
        return NextResponse.json(
          { error: "File exceeds 50 MB limit." },
          { status: 400 }
        );
      }

      const bytes = Buffer.from(await file.arrayBuffer());

      if (fileKind === "ORIGINAL_PDF") {
        if (file.type !== "application/pdf") {
          return NextResponse.json(
            { error: "Original manuscript must be a valid PDF file." },
            { status: 400 }
          );
        }
        const privateKey = `pdfs/${prod.slug}-${Date.now()}.pdf`;
        await putObjectBytes({
          visibility: "private",
          key: privateKey,
          body: bytes,
          contentType: "application/pdf",
        });

        // Auto-extract clipped sample preview from the newly uploaded original PDF
        const sampleBytes = await extractSamplePdfBytes(
          bytes,
          prod.previewPageLimit
        );
        const sampleKey = `samples/${prod.slug}-sample-${Date.now()}.pdf`;
        await putObjectBytes({
          visibility: "private",
          key: sampleKey,
          body: sampleBytes,
          contentType: "application/pdf",
        });

        const fileSizeMb = `${(bytes.length / (1024 * 1024)).toFixed(1)} MB`;
        await db
          .update(products)
          .set({
            privatePdfKey: privateKey,
            samplePdfKey: sampleKey,
            fileSizeLabel: fileSizeMb,
            updatedAt: new Date(),
          })
          .where(eq(products.id, prod.id));

        return NextResponse.json({
          ok: true,
          message: "Original PDF uploaded to private vault & sample generated.",
        });
      }

      if (fileKind === "SAMPLE_PDF") {
        if (file.type !== "application/pdf") {
          return NextResponse.json(
            { error: "Sample preview must be a valid PDF." },
            { status: 400 }
          );
        }
        const sampleKey = `samples/${prod.slug}-custom-sample-${Date.now()}.pdf`;
        await putObjectBytes({
          visibility: "private",
          key: sampleKey,
          body: bytes,
          contentType: "application/pdf",
        });
        await db
          .update(products)
          .set({ samplePdfKey: sampleKey, updatedAt: new Date() })
          .where(eq(products.id, prod.id));
        return NextResponse.json({ ok: true, message: "Custom sample PDF saved." });
      }

      if (fileKind === "COVER_IMAGE") {
        const ext =
          file.type === "image/png"
            ? "png"
            : file.type === "image/webp"
              ? "webp"
              : file.type === "image/jpeg"
                ? "jpg"
                : null;
        if (!ext) {
          return NextResponse.json(
            { error: "Cover image must be PNG, JPEG, or WebP." },
            { status: 400 }
          );
        }
        const coverKey = `covers/${prod.slug}-${Date.now()}.${ext}`;
        const uploaded = await putObjectBytes({
          visibility: "public",
          key: coverKey,
          body: bytes,
          contentType: file.type,
        });
        await db
          .update(products)
          .set({
            coverImageUrl: uploaded.publicUrl || `/api/media/${coverKey}`,
            updatedAt: new Date(),
          })
          .where(eq(products.id, prod.id));
        return NextResponse.json({
          ok: true,
          coverImageUrl: uploaded.publicUrl || `/api/media/${coverKey}`,
        });
      }

      return NextResponse.json({ error: "Unknown fileKind" }, { status: 400 });
    }

    // Create or Update Book Metadata
    const raw = (await req.json()) as Record<string, unknown>;
    if (raw && typeof raw.id === "string" && raw.id.length > 0) {
      const parsedUpdate = bookUpdateSchema.safeParse(raw);
      if (!parsedUpdate.success) {
        return NextResponse.json(
          {
            error:
              parsedUpdate.error.issues[0]?.message ||
              "Invalid book update payload",
          },
          { status: 400 }
        );
      }
      const { id, ...rest } = parsedUpdate.data;
      const updated = await db
        .update(products)
        .set({
          ...rest,
          ...(rest.title ? { spineText: rest.title } : {}),
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();
      return NextResponse.json({ product: updated[0] });
    }

    const parsed = bookCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid book payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const created = await db
      .insert(products)
      .values({
        ...data,
        spineText: data.title,
      })
      .returning();

    return NextResponse.json({ product: created[0] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Book operation failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }
  const db = await ensureDbReady();
  await db.delete(products).where(eq(products.id, id));
  return NextResponse.json({ ok: true });
}
