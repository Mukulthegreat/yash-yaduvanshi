import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Download,
  Gift,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import {
  getActiveCampaigns,
  getActiveCategories,
  getPublishedBundles,
  queryPublishedProducts,
} from "@/lib/catalog";
import { ensureDbReady } from "@/db";
import { reviews, products, users } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import {
  HomeFaqAccordion,
  HomeHero,
  HomeNewsletterBlock,
} from "@/components/home/HomeClientBlocks";
import { ProductCard } from "@/components/store/ProductCard";
import { CountdownTimer } from "@/components/store/CountdownTimer";
import { BundleAddButton } from "@/components/store/BundleAddButton";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await ensureDbReady();

  const [
    featured,
    bestsellers,
    newArrivals,
    courses,
    resources,
    allCategories,
    activeCampaigns,
    bundlesList,
    verifiedReviews,
  ] = await Promise.all([
    queryPublishedProducts({ featuredOnly: true, limit: 4 }),
    queryPublishedProducts({ bestsellersOnly: true, limit: 4 }),
    queryPublishedProducts({ newArrivalsOnly: true, limit: 4 }),
    queryPublishedProducts({ productType: "COURSE", limit: 4 }),
    queryPublishedProducts({ limit: 8 }),
    getActiveCategories(),
    getActiveCampaigns(),
    getPublishedBundles(),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        title: reviews.title,
        comment: reviews.comment,
        reviewerName: users.name,
        productTitle: products.title,
        productSlug: products.slug,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .innerJoin(products, eq(reviews.productId, products.id))
      .where(and(eq(reviews.moderationStatus, "APPROVED")))
      .orderBy(desc(reviews.createdAt))
      .limit(3),
  ]);

  const digitalCollection = resources.filter((p) =>
    ["RESOURCE", "TEMPLATE", "GUIDE"].includes(p.productType)
  );
  const activeOffer = activeCampaigns[0];

  return (
    <div className="pb-10">
      {/* 1. Hero Section */}
      <HomeHero featuredBooks={featured.length > 0 ? featured : resources.slice(0, 3)} />

      {/* 2. Featured Books */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
              Curated Showcase
            </span>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
              Featured Digital Editions
            </h2>
          </div>
          <Link
            href="/store"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
          >
            Explore All Store <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 3. Bestselling E-books */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-amber-400">
              Reader Favorites
            </span>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
              Bestselling E-Books
            </h2>
          </div>
          <Link
            href="/bestsellers"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
          >
            View Bestsellers <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {bestsellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 4. Explore Categories */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-purple-400">
              Knowledge Domains
            </span>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
              Explore Categories
            </h2>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
          >
            All Categories <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {allCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="glass-panel glass-card-hover group rounded-2xl p-5"
            >
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                style={{
                  background: `linear-gradient(135deg, ${cat.accentColor}, #7c3aed)`,
                }}
              >
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-bold text-white group-hover:text-sky-300">
                {cat.name}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                {cat.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
              Freshly Released
            </span>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
              New Arrivals
            </h2>
          </div>
          <Link
            href="/new-arrivals"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
          >
            See All New Releases <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 6. Special Offers & Bundles */}
      {(activeOffer || bundlesList.length > 0) && (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
          <div className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-10">
            <div className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" />
            <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                {activeOffer && (
                  <>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-purple-200 ring-1 ring-purple-400/35">
                      <Zap className="h-3.5 w-3.5 text-amber-300" />
                      {activeOffer.badgeText}
                    </span>
                    <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
                      {activeOffer.title}
                    </h2>
                    <p className="mt-2 max-w-xl text-sm text-slate-300">
                      {activeOffer.description}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-4">
                      <CountdownTimer
                        endsAtIso={activeOffer.endsAt.toISOString()}
                      />
                      <Link
                        href="/offers"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-xs font-semibold text-white"
                      >
                        View Special Offers <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </>
                )}
              </div>

              {bundlesList[0] && (
                <div className="rounded-2xl border border-white/15 bg-black/35 p-5 lg:col-span-5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                    Multi-Book Value Bundle
                  </span>
                  <h3 className="mt-1 text-lg font-bold text-white">
                    {bundlesList[0].title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-300">
                    {bundlesList[0].description}
                  </p>
                  <ul className="mt-3 space-y-1 text-xs text-slate-400">
                    {bundlesList[0].items.map((bi) => (
                      <li key={bi.id}>• {bi.title}</li>
                    ))}
                  </ul>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <BundleAddButton bundle={bundlesList[0]} />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 7. Featured Courses */}
      {courses.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-purple-400">
                Deep Structured Learning
              </span>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
                Featured Courses & Cohorts
              </h2>
            </div>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
            >
              Browse Courses <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {courses.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 8. Digital Resource Collection */}
      {digitalCollection.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                Templates, Study Notes & Guides
              </span>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
                Digital Resource Collection
              </h2>
            </div>
            <Link
              href="/resources"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
            >
              Explore All Resources <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {digitalCollection.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 9. Why Choose Us */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Production-Grade Publishing
          </span>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
            Why Readers Trust Yash Yaduvanshi
          </h2>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Download,
              title: "Instant Protected Delivery",
              desc: "Immediate download access upon payment verification, emailed securely and stored in your Digital Library.",
            },
            {
              icon: Lock,
              title: "Personalized Watermarking",
              desc: "Every PDF carries a crisp buyer email & order license stamp while keeping page clarity pristine.",
            },
            {
              icon: ShieldCheck,
              title: "Verified Indian & Global Pay",
              desc: "Server-verified Razorpay (UPI, Cards, NetBanking) and international USD card support.",
            },
            {
              icon: Gift,
              title: "Gift Any E-Book",
              desc: "Send digital books directly to friends or teammates with a personal message and private claim link.",
            },
          ].map((item) => (
            <div key={item.title} className="glass-panel rounded-2xl p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/20 text-sky-400 ring-1 ring-blue-500/30">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">{item.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. Customer Testimonials (Strictly Real Verified Purchases Only) */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              100% Authentic Feedback
            </span>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
              Verified Reader Testimonials
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <Award className="h-3.5 w-3.5" /> Zero Fake Reviews Policy
          </span>
        </div>

        {verifiedReviews.length > 0 ? (
          <div className="mt-7 grid gap-5 md:grid-cols-3">
            {verifiedReviews.map((rev) => (
              <div key={rev.id} className="glass-panel rounded-2xl p-6">
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <h3 className="mt-3 text-sm font-bold text-white">{rev.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  &ldquo;{rev.comment}&rdquo;
                </p>
                <div className="mt-4 border-t border-white/10 pt-3 text-xs text-slate-400">
                  <span className="font-semibold text-white">
                    {rev.reviewerName}
                  </span>{" "}
                  • Verified Buyer of{" "}
                  <Link
                    href={`/books/${rev.productSlug}`}
                    className="text-sky-400 hover:underline"
                  >
                    {rev.productTitle}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-panel mt-7 flex flex-col items-center justify-between gap-4 rounded-2xl p-6 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-emerald-500/15 p-3 text-emerald-300">
                <BookOpen className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Only Verified Buyers Can Leave Reviews
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  We never fabricate testimonials. Real reader reviews appear automatically here once verified buyers rate their purchased books and pass moderation.
                </p>
              </div>
            </div>
            <Link
              href="/store"
              className="shrink-0 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              Browse Catalog
            </Link>
          </div>
        )}
      </section>

      {/* 11. Newsletter Subscription */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <HomeNewsletterBlock />
      </section>

      {/* 12. Frequently Asked Questions */}
      <section className="mx-auto max-w-4xl px-4 pt-20 sm:px-6">
        <div className="mb-8 text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Quick Answers
          </span>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
            Frequently Asked Questions
          </h2>
        </div>
        <HomeFaqAccordion />
        <div className="mt-6 text-center">
          <Link
            href="/faq"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:underline"
          >
            View All FAQs <Sparkles className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
