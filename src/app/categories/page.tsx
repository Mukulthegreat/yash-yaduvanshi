import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { getActiveCategories, queryPublishedProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book Categories",
  description:
    "Explore curated digital book categories across technology, personal development, finance, business, and study notes.",
};

export default async function CategoriesPage() {
  const [cats, allProducts] = await Promise.all([
    getActiveCategories(),
    queryPublishedProducts({}),
  ]);

  const counts = new Map<string, number>();
  for (const p of allProducts) {
    if (p.categoryId) {
      counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="border-b border-white/10 pb-8">
        <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
          Curated Domains
        </span>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
          Book Categories
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Browse by subject area to find targeted e-books, engineering notes, and actionable digital guides.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cats.map((cat) => (
          <Link
            key={cat.id}
            href={`/categories/${cat.slug}`}
            className="glass-panel glass-card-hover group flex flex-col justify-between rounded-3xl p-6"
          >
            <div>
              <div className="flex items-center justify-between">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl text-white"
                  style={{
                    background: `linear-gradient(135deg, ${cat.accentColor}, #7c3aed)`,
                  }}
                >
                  <Layers className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
                  {counts.get(cat.id) ?? 0} titles
                </span>
              </div>
              <h2 className="mt-5 text-lg font-bold text-white group-hover:text-sky-300">
                {cat.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {cat.description}
              </p>
            </div>

            <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-sky-400">
              Explore Category <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
