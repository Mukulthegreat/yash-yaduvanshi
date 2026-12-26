import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Tag, Zap, Package } from "lucide-react";
import {
  getActiveCampaigns,
  getPublishedBundles,
  queryPublishedProducts,
} from "@/lib/catalog";
import { ensureDbReady } from "@/db";
import { coupons } from "@/db/schema";
import { eq } from "drizzle-orm";
import { CountdownTimer } from "@/components/store/CountdownTimer";
import { BundleAddButton } from "@/components/store/BundleAddButton";
import { ProductCard } from "@/components/store/ProductCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Special Offers & Bundles",
  description:
    "Genuine limited-time campaigns, coupon codes, and multi-book digital bundles.",
};

export default async function SpecialOffersPage() {
  const db = await ensureDbReady();
  const [activeCampaigns, bundlesList, allProducts, activeCoupons] =
    await Promise.all([
      getActiveCampaigns(),
      getPublishedBundles(),
      queryPublishedProducts({}),
      db.select().from(coupons).where(eq(coupons.isActive, true)),
    ]);

  const discountedProducts = allProducts.filter(
    (p) => p.originalPriceInr && p.originalPriceInr > p.priceInr
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="border-b border-white/10 pb-8">
        <span className="text-xs font-semibold uppercase tracking-widest text-purple-400">
          Verified Promotions
        </span>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
          Special Offers & E-Book Bundles
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Save with genuine time-limited campaigns, official checkout coupon codes, and curated multi-book bundles.
        </p>
      </div>

      {/* Active Campaigns */}
      {activeCampaigns.length > 0 && (
        <section className="mt-8 grid gap-5 md:grid-cols-2">
          {activeCampaigns.map((camp) => (
            <div
              key={camp.id}
              className="glass-panel relative overflow-hidden rounded-3xl p-6"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-purple-200">
                <Zap className="h-3.5 w-3.5 text-amber-300" />
                {camp.badgeText}
              </span>
              <h2 className="mt-3 text-xl font-bold text-white">{camp.title}</h2>
              <p className="mt-2 text-sm text-slate-300">{camp.description}</p>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <CountdownTimer endsAtIso={camp.endsAt.toISOString()} />
                <Link
                  href="/store"
                  className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  Shop Collection
                </Link>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Official Coupons */}
      {activeCoupons.length > 0 && (
        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Tag className="h-5 w-5 text-sky-400" /> Active Checkout Coupons
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeCoupons.map((c) => (
              <div
                key={c.id}
                className="glass-panel flex items-center justify-between gap-4 rounded-2xl p-4"
              >
                <div>
                  <p className="font-mono text-base font-bold text-sky-300">
                    {c.code}
                  </p>
                  <p className="mt-1 text-xs text-slate-300">{c.description}</p>
                </div>
                <span className="rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-200">
                  {c.discountType === "PERCENT"
                    ? `${c.discountValue}% OFF`
                    : `₹${c.discountValue} OFF`}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bundles */}
      {bundlesList.length > 0 && (
        <section className="mt-12">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Package className="h-5 w-5 text-purple-400" /> Multi-Book Bundles
          </h2>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            {bundlesList.map((bundle) => (
              <div
                key={bundle.id}
                className="glass-panel flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <span className="rounded-full bg-purple-500/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-purple-300">
                    Value Bundle • {bundle.items.length} Books Included
                  </span>
                  <h3 className="mt-3 text-xl font-bold text-white">
                    {bundle.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300">
                    {bundle.description}
                  </p>
                  <ul className="mt-4 space-y-1.5 text-xs text-slate-300">
                    {bundle.items.map((item) => (
                      <li key={item.id}>
                        •{" "}
                        <Link
                          href={`/books/${item.slug}`}
                          className="hover:text-sky-300 hover:underline"
                        >
                          {item.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-6 border-t border-white/10 pt-4">
                  <BundleAddButton bundle={bundle} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Discounted Individual Titles */}
      {discountedProducts.length > 0 && (
        <section className="mt-14">
          <h2 className="text-lg font-bold text-white">
            Discounted Digital Editions
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {discountedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
