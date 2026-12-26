"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Filter, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { ProductCard, StoreProductCardData } from "./ProductCard";
import { useStore } from "@/context/StoreContext";
import { formatProductPrice } from "@/lib/currency";

type CategoryOption = {
  id: string;
  name: string;
  slug: string;
};

export function CatalogExplorer({
  initialProducts,
  categories,
  initialQuery = "",
  initialCategory = "",
  initialType = "",
  heading,
  subheading,
}: {
  initialProducts: StoreProductCardData[];
  categories: CategoryOption[];
  initialQuery?: string;
  initialCategory?: string;
  initialType?: string;
  heading: string;
  subheading: string;
}) {
  const { currency, recentlyViewed, setAiFinderOpen } = useStore();
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedType, setSelectedType] = useState(initialType);
  const [priceBracket, setPriceBracket] = useState<
    "all" | "free" | "under500" | "500plus"
  >("all");
  const [sortBy, setSortBy] = useState<
    "featured" | "price_asc" | "price_desc" | "newest"
  >("featured");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = initialProducts.filter((p) => {
      if (selectedCategory && p.categorySlug !== selectedCategory) return false;
      if (selectedType && p.productType !== selectedType) return false;
      if (priceBracket === "free" && p.priceInr > 0) return false;
      if (priceBracket === "under500" && p.priceInr > 500) return false;
      if (priceBracket === "500plus" && p.priceInr < 500) return false;
      if (q) {
        const hay = `${p.title} ${p.subtitle || ""} ${p.author} ${p.shortDescription} ${p.categoryName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => a.priceInr - b.priceInr);
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => b.priceInr - a.priceInr);
    } else if (sortBy === "featured") {
      sorted.sort(
        (a, b) =>
          Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller)) ||
          Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured))
      );
    }
    return sorted;
  }, [
    initialProducts,
    query,
    selectedCategory,
    selectedType,
    priceBracket,
    sortBy,
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-8">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
            {heading}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">{subheading}</p>
        </div>
        <button
          type="button"
          onClick={() => setAiFinderOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-purple-400/35 bg-purple-500/15 px-4 py-2.5 text-xs font-semibold text-purple-200 hover:bg-purple-500/25"
        >
          <Sparkles className="h-4 w-4" /> Ask AI Book Finder
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="glass-panel mt-6 grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, author, keyword..."
            className="w-full rounded-xl border border-white/15 bg-white/5 py-2.5 pr-3 pl-9 text-xs text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label="Category filter"
          className="rounded-xl border border-white/15 bg-[#0b1124] px-3 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          aria-label="Product format filter"
          className="rounded-xl border border-white/15 bg-[#0b1124] px-3 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
        >
          <option value="">All Formats</option>
          <option value="EBOOK">E-Books</option>
          <option value="COURSE">Courses</option>
          <option value="GUIDE">Guides & Notes</option>
          <option value="TEMPLATE">Templates</option>
          <option value="RESOURCE">Digital Resources</option>
        </select>

        <div className="flex gap-2">
          <select
            value={priceBracket}
            onChange={(e) =>
              setPriceBracket(
                e.target.value as "all" | "free" | "under500" | "500plus"
              )
            }
            aria-label="Price filter"
            className="w-1/2 rounded-xl border border-white/15 bg-[#0b1124] px-2.5 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
          >
            <option value="all">Any Price</option>
            <option value="free">Free</option>
            <option value="under500">Under ₹500</option>
            <option value="500plus">₹500+</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as
                  | "featured"
                  | "price_asc"
                  | "price_desc"
                  | "newest"
              )
            }
            aria-label="Sort order"
            className="w-1/2 rounded-xl border border-white/15 bg-[#0b1124] px-2.5 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
          >
            <option value="featured">Featured</option>
            <option value="price_asc">Price: Low-High</option>
            <option value="price_desc">Price: High-Low</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      {/* Active Result Count */}
      <div className="mt-5 flex items-center justify-between text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" />
          Showing {filtered.length} digital product{filtered.length === 1 ? "" : "s"}
        </span>
        {(query || selectedCategory || selectedType || priceBracket !== "all") && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedCategory("");
              setSelectedType("");
              setPriceBracket("all");
            }}
            className="text-sky-400 hover:underline"
          >
            Reset Filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel mt-8 rounded-3xl p-12 text-center">
          <Filter className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-base font-semibold text-white">
            No matching digital products found
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Try clearing one of your filters or ask the AI Book Finder for a recommendation.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="mt-16 border-t border-white/10 pt-10">
          <h2 className="text-lg font-bold text-white">Recently Viewed</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewed.slice(0, 4).map((rv) => (
              <Link
                key={rv.id}
                href={`/books/${rv.slug}`}
                className="glass-panel flex items-center gap-3 rounded-2xl p-3 hover:border-sky-400/40"
              >
                <div
                  className="h-12 w-9 shrink-0 rounded-md"
                  style={{
                    background: `linear-gradient(150deg, ${rv.coverAccentColor}, ${rv.coverSecondaryColor})`,
                  }}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {rv.title}
                  </p>
                  <p className="text-xs font-bold text-sky-400">
                    {formatProductPrice(rv, currency)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
