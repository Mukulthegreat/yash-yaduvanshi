"use client";

import React from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Sparkles, Check } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  formatMinorPrice,
  formatProductPrice,
  getProductOriginalPriceMinor,
  getProductPriceMinor,
} from "@/lib/currency";

export type StoreProductCardData = {
  id: string;
  title: string;
  slug: string;
  subtitle?: string | null;
  author: string;
  shortDescription: string;
  productType: string;
  categoryName?: string | null;
  categorySlug?: string | null;
  priceInr: number;
  originalPriceInr?: number | null;
  priceUsdCents: number;
  originalPriceUsdCents?: number | null;
  pagesCount?: number;
  coverAccentColor?: string;
  coverSecondaryColor?: string;
  isFeatured?: boolean;
  isBestseller?: boolean;
  isNewArrival?: boolean;
  isDemo?: boolean;
};

export function ProductCard({ product }: { product: StoreProductCardData }) {
  const { currency, cart, addToCart, wishlistIds, toggleWishlist } = useStore();
  const inCart = cart.some(
    (item) => item.id === product.id && item.kind === "PRODUCT"
  );
  const inWishlist = wishlistIds.includes(product.id);

  const priceMinor = getProductPriceMinor(product, currency);
  const origMinor = getProductOriginalPriceMinor(product, currency);
  const discountPct =
    origMinor && origMinor > priceMinor
      ? Math.round(((origMinor - priceMinor) / origMinor) * 100)
      : 0;

  const accent = product.coverAccentColor || "#2563eb";
  const secondary = product.coverSecondaryColor || "#7c3aed";

  return (
    <article className="glass-panel glass-card-hover group relative flex flex-col justify-between overflow-hidden rounded-2xl p-4 sm:p-5">
      {/* Top Badges & Wishlist */}
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {product.isBestseller && (
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300 ring-1 ring-amber-400/30">
              Bestseller
            </span>
          )}
          {product.isNewArrival && (
            <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300 ring-1 ring-sky-400/30">
              New
            </span>
          )}
          {product.productType !== "EBOOK" && (
            <span className="rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-purple-300 ring-1 ring-purple-400/30">
              {product.productType}
            </span>
          )}
          {product.isDemo && (
            <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-400 ring-1 ring-white/10">
              Demo Catalog
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
          className={`rounded-full p-2 transition ${
            inWishlist
              ? "bg-rose-500/20 text-rose-400 ring-1 ring-rose-400/40"
              : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Heart className={`h-4 w-4 ${inWishlist ? "fill-current" : ""}`} />
        </button>
      </div>

      {/* 3D CSS Book Presentation */}
      <Link
        href={`/books/${product.slug}`}
        className="relative my-2 block py-2"
        style={{ perspective: "900px" }}
      >
        <div
          className="pointer-events-none absolute inset-x-8 top-4 bottom-2 rounded-full opacity-35 blur-2xl transition duration-500 group-hover:opacity-65"
          style={{
            background: `radial-gradient(circle, ${accent}, ${secondary})`,
          }}
        />
        <div
          className="relative mx-auto aspect-[3/4.1] w-36 rounded-r-xl rounded-l-sm transition-transform duration-500 group-hover:[transform:rotateY(-10deg)_rotateX(3deg)_translateY(-5px)]"
          style={{
            transform: "rotateY(-18deg) rotateX(4deg)",
            transformStyle: "preserve-3d",
            background: `linear-gradient(150deg, #090e20 0%, ${accent}40 55%, ${secondary}50 100%)`,
            border: "1px solid rgba(255,255,255,0.16)",
            boxShadow: `-10px 18px 34px rgba(0,0,0,0.65)`,
          }}
        >
          <div
            className="absolute inset-y-0 left-0 w-2.5 rounded-l-sm"
            style={{
              background: `linear-gradient(180deg, ${accent}, ${secondary})`,
            }}
          />
          <div className="flex h-full flex-col justify-between p-4 pl-5">
            <span className="text-[8px] font-semibold uppercase tracking-[0.2em] text-sky-300/85">
              {product.categoryName || "Digital Edition"}
            </span>
            <div className="space-y-1.5">
              <div
                className="h-0.5 w-7 rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${accent}, ${secondary})`,
                }}
              />
              <h4 className="line-clamp-3 text-xs font-bold leading-snug text-white">
                {product.title}
              </h4>
            </div>
            <span className="text-[9px] text-slate-300/90">{product.author}</span>
          </div>
        </div>
      </Link>

      {/* Info */}
      <div className="mt-4 flex flex-1 flex-col">
        {product.categoryName && (
          <Link
            href={
              product.categorySlug
                ? `/categories/${product.categorySlug}`
                : "/categories"
            }
            className="text-[11px] font-medium text-sky-400 hover:underline"
          >
            {product.categoryName}
          </Link>
        )}
        <Link href={`/books/${product.slug}`} className="mt-1 block">
          <h3 className="line-clamp-2 text-base font-bold text-white transition group-hover:text-sky-300">
            {product.title}
          </h3>
        </Link>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
          {product.shortDescription}
        </p>

        {/* Price + Actions */}
        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2 border-t border-white/10 pt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-white">
                {formatProductPrice(product, currency)}
              </span>
              {origMinor && origMinor > priceMinor && (
                <span className="text-xs text-slate-500 line-through">
                  {formatMinorPrice(origMinor, currency)}
                </span>
              )}
            </div>
            {discountPct > 0 && (
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                {discountPct}% OFF
              </span>
            )}
          </div>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() =>
                addToCart({
                  kind: "PRODUCT",
                  id: product.id,
                  slug: product.slug,
                  title: product.title,
                  subtitle: product.subtitle,
                  author: product.author,
                  priceInr: product.priceInr,
                  priceUsdCents: product.priceUsdCents,
                  coverAccentColor: accent,
                  coverSecondaryColor: secondary,
                  isDemo: product.isDemo,
                })
              }
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                inCart
                  ? "bg-emerald-600/20 text-emerald-300 ring-1 ring-emerald-500/40"
                  : "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md shadow-blue-600/20 hover:brightness-110"
              }`}
            >
              {inCart ? (
                <>
                  <Check className="h-3.5 w-3.5" /> In Cart
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" /> Add to Cart
                </>
              )}
            </button>
            <Link
              href={`/books/${product.slug}`}
              className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
