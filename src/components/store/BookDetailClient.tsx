"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Gift,
  Heart,
  Layers,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Star,
  Zap,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  formatMinorPrice,
  formatProductPrice,
  getProductOriginalPriceMinor,
  getProductPriceMinor,
} from "@/lib/currency";
import { PdfSampleModal } from "./PdfSampleModal";
import { ProductCard, StoreProductCardData } from "./ProductCard";
import { BookCssFallback } from "@/components/three/BookCssFallback";

const DynamicBook3DViewer = dynamic(
  () =>
    import("@/components/three/BookDetail3DViewer").then(
      (m) => m.BookDetail3DViewer
    ),
  {
    ssr: false,
    loading: () => (
      <div className="glass-panel flex h-[430px] items-center justify-center rounded-3xl">
        <BookCssFallback title="Loading 3D Edition" badge="3D" />
      </div>
    ),
  }
);

type ReviewRow = {
  id: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string | Date;
  reviewerName: string;
};

export function BookDetailClient({
  product,
  categoryName,
  categorySlug,
  reviews,
  related,
}: {
  product: {
    id: string;
    title: string;
    slug: string;
    subtitle: string | null;
    author: string;
    description: string;
    shortDescription: string;
    productType: string;
    priceInr: number;
    originalPriceInr: number | null;
    priceUsdCents: number;
    originalPriceUsdCents: number | null;
    language: string;
    pagesCount: number;
    fileFormat: string;
    fileSizeLabel: string;
    coverAccentColor: string;
    coverSecondaryColor: string;
    tableOfContents: string[];
    highlights: string[];
    specifications: Record<string, string>;
    tags: string[];
    previewPageLimit: number;
    maxDownloads: number;
    downloadExpiryDays: number;
    isDemo: boolean;
  };
  categoryName: string | null;
  categorySlug: string | null;
  reviews: ReviewRow[];
  related: StoreProductCardData[];
}) {
  const router = useRouter();
  const {
    currency,
    cart,
    addToCart,
    wishlistIds,
    toggleWishlist,
    recordView,
    user,
  } = useStore();

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewStatus, setReviewStatus] = useState<string | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);

  useEffect(() => {
    recordView({
      id: product.id,
      slug: product.slug,
      title: product.title,
      priceInr: product.priceInr,
      priceUsdCents: product.priceUsdCents,
      coverAccentColor: product.coverAccentColor,
      coverSecondaryColor: product.coverSecondaryColor,
    });
  }, [product, recordView]);

  const inCart = cart.some(
    (c) => c.id === product.id && c.kind === "PRODUCT"
  );
  const inWishlist = wishlistIds.includes(product.id);
  const priceMinor = getProductPriceMinor(product, currency);
  const origMinor = getProductOriginalPriceMinor(product, currency);

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        ).toFixed(1)
      : null;

  function addItemToCart(openDrawer: boolean) {
    addToCart(
      {
        kind: "PRODUCT",
        id: product.id,
        slug: product.slug,
        title: product.title,
        subtitle: product.subtitle,
        author: product.author,
        priceInr: product.priceInr,
        priceUsdCents: product.priceUsdCents,
        coverAccentColor: product.coverAccentColor,
        coverSecondaryColor: product.coverSecondaryColor,
        isDemo: product.isDemo,
      },
      openDrawer
    );
  }

  function handleBuyNow(giftMode = false) {
    addItemToCart(false);
    router.push(giftMode ? "/checkout?gift=1" : "/checkout");
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReviewLoading(true);
    setReviewStatus(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      setReviewStatus(
        res.ok
          ? data.message || "Submitted for admin moderation!"
          : data.error || "Unable to submit review"
      );
      if (res.ok) {
        setReviewTitle("");
        setReviewComment("");
      }
    } catch {
      setReviewStatus("Network error submitting review.");
    } finally {
      setReviewLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="hover:text-white">
          Home
        </Link>
        <span>/</span>
        <Link href="/store" className="hover:text-white">
          Store
        </Link>
        {categoryName && categorySlug && (
          <>
            <span>/</span>
            <Link href={`/categories/${categorySlug}`} className="text-sky-400 hover:underline">
              {categoryName}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-slate-200">{product.title}</span>
      </nav>

      {/* Main Split */}
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <DynamicBook3DViewer
            book={{
              title: product.title,
              subtitle: product.subtitle,
              author: product.author,
              accentColor: product.coverAccentColor,
              secondaryColor: product.coverSecondaryColor,
              categoryName: categoryName || product.productType,
              pagesCount: product.pagesCount,
            }}
          />
        </div>

        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-blue-600/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-300 ring-1 ring-sky-400/30">
              {product.productType}
            </span>
            {categoryName && (
              <span className="rounded-full bg-white/5 px-3 py-1 text-[11px] font-medium text-slate-300">
                {categoryName}
              </span>
            )}
            {product.isDemo && (
              <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-200">
                Demo Edition (Sample Catalog)
              </span>
            )}
          </div>

          <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
            {product.title}
          </h1>
          {product.subtitle && (
            <p className="mt-2 text-base text-slate-300">{product.subtitle}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span>
              By <strong className="text-white">{product.author}</strong>
            </span>
            <span>•</span>
            <span>{product.language}</span>
            <span>•</span>
            <span>{product.pagesCount} Pages</span>
            <span>•</span>
            <span>{product.fileFormat}</span>
            {avgRating && (
              <>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-current" /> {avgRating} (
                  {reviews.length})
                </span>
              </>
            )}
          </div>

          {/* Pricing Box */}
          <div className="glass-panel mt-6 rounded-2xl p-5">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold text-white">
                {formatProductPrice(product, currency)}
              </span>
              {origMinor && origMinor > priceMinor && (
                <span className="text-base text-slate-500 line-through">
                  {formatMinorPrice(origMinor, currency)}
                </span>
              )}
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                Instant Digital Access
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => addItemToCart(true)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:brightness-110"
              >
                {inCart ? (
                  <>
                    <Check className="h-4 w-4" /> Added to Cart
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" /> Add to Cart
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleBuyNow(false)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-sky-100"
              >
                <Zap className="h-4 w-4 text-blue-600" /> Buy Now
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-3.5 text-sm font-semibold transition ${
                  inWishlist
                    ? "border-rose-400/40 bg-rose-500/15 text-rose-300"
                    : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                }`}
              >
                <Heart className={`h-4 w-4 ${inWishlist ? "fill-current" : ""}`} />
                Wishlist
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <PdfSampleModal
                slug={product.slug}
                title={product.title}
                previewPageLimit={product.previewPageLimit}
              />
              <button
                type="button"
                onClick={() => handleBuyNow(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-purple-400/35 bg-purple-500/10 px-4 py-3 text-sm font-semibold text-purple-200 hover:bg-purple-500/20"
              >
                <Gift className="h-4 w-4" /> Gift This E-Book
              </button>
            </div>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-slate-300">
            {product.description}
          </p>

          {/* Highlights & Protection */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="glass-panel rounded-2xl p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                Key Highlights
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-slate-200">
                {product.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="glass-panel rounded-2xl p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                Book Specifications
              </h2>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Format</dt>
                  <dd className="font-medium text-white">{product.fileFormat}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">File Size</dt>
                  <dd className="font-medium text-white">{product.fileSizeLabel}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Download Limit</dt>
                  <dd className="font-medium text-white">
                    {product.maxDownloads} downloads / {product.downloadExpiryDays} days
                  </dd>
                </div>
                {Object.entries(product.specifications).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2">
                    <dt className="text-slate-400">{k}</dt>
                    <dd className="text-right font-medium text-white">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Table of Contents & Security Notice */}
      <div className="mt-14 grid gap-6 lg:grid-cols-12">
        <div className="glass-panel rounded-3xl p-6 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Layers className="h-5 w-5 text-sky-400" /> Table of Contents
          </h2>
          <ol className="mt-4 space-y-2.5 text-sm text-slate-300">
            {product.tableOfContents.map((ch, idx) => (
              <li
                key={ch}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-2.5"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-xs font-bold text-sky-300">
                  {idx + 1}
                </span>
                <span>{ch}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="glass-panel rounded-3xl p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <ShieldCheck className="h-5 w-5 text-emerald-400" /> Watermarked Digital License
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Your copy is generated dynamically upon payment verification with an unobtrusive personal watermark displaying your email address, order number, and purchase date.
          </p>
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4 text-xs text-slate-400">
            <p className="flex items-center gap-1.5 font-semibold text-white">
              <Lock className="h-3.5 w-3.5 text-sky-400" /> Private Vault Protected
            </p>
            <p className="mt-1">
              Original full PDFs are never exposed to public directories. Only authenticated or token-verified buyers can retrieve their personalized copy.
            </p>
          </div>
        </div>
      </div>

      {/* Verified Customer Reviews */}
      <section className="mt-14 border-t border-white/10 pt-10">
        <h2 className="text-xl font-bold text-white">
          Verified Reader Reviews ({reviews.length})
        </h2>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {reviews.length === 0 ? (
              <div className="glass-panel rounded-2xl p-6 text-sm text-slate-400">
                No verified reviews yet. Only customers who have purchased this digital edition can submit a verified review.
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                      Verified Buyer
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-white">{rev.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {rev.comment}
                  </p>
                  <p className="mt-3 text-[11px] text-slate-500">
                    {rev.reviewerName} • {new Date(rev.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
            <h3 className="text-base font-bold text-white">
              Write a Verified Review
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Requires a verified paid order for this title. All reviews are moderated by admin before appearing publicly.
            </p>
            {user ? (
              <form onSubmit={handleReviewSubmit} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs text-slate-300">Rating</label>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1124] px-3 py-2 text-xs text-white"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Star{n > 1 ? "s" : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Headline of your review"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs text-white"
                />
                <textarea
                  required
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share how this edition helped you..."
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={reviewLoading}
                  className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {reviewLoading ? "Submitting..." : "Submit Verified Review"}
                </button>
                {reviewStatus && (
                  <p className="text-xs text-sky-300">{reviewStatus}</p>
                )}
              </form>
            ) : (
              <div className="mt-4">
                <Link
                  href="/login"
                  className="inline-block rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15"
                >
                  Sign In to Review Purchase
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-white">Related Digital Editions</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
