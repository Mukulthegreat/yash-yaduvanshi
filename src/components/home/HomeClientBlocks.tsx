"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Mail,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import type { HeroBookItem } from "@/components/three/Hero3DStage";
import { BookCssFallback } from "@/components/three/BookCssFallback";

const DynamicHero3DStage = dynamic(
  () => import("@/components/three/Hero3DStage").then((m) => m.Hero3DStage),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[420px] items-center justify-center sm:h-[500px]">
        <BookCssFallback
          title="Loading 3D Library"
          subtitle="Interactive WebGL Stage"
          badge="3D"
        />
      </div>
    ),
  }
);

export function HomeHero({ featuredBooks }: { featuredBooks: HeroBookItem[] }) {
  const { currency, setAiFinderOpen } = useStore();

  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-[#05070e]">
      {/* Cosmic Radial Glows */}
      <div className="pointer-events-none absolute inset-0 bg-cosmic-grid opacity-80" />
      <div className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute top-20 right-1/5 h-96 w-96 rounded-full bg-purple-600/20 blur-[130px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-300">
            <Sparkles className="h-3.5 w-3.5" />
            Yash Yaduvanshi • Futuristic 3D Digital Bookstore
          </div>

          <h1 className="mt-6 font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Discover Knowledge.{" "}
            <span className="bg-gradient-to-r from-sky-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
              Unlock Possibilities.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Explore premium e-books, powerful guides and digital resources designed to help you learn, grow and achieve more.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href="/books"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-blue-600/30 transition hover:brightness-110"
            >
              Explore Books <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/bestsellers"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/10"
            >
              Discover Bestsellers
            </Link>
            <button
              type="button"
              onClick={() => setAiFinderOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-purple-400/30 bg-purple-500/10 px-4 py-3.5 text-sm font-semibold text-purple-200 transition hover:bg-purple-500/20"
            >
              <Sparkles className="h-4 w-4 text-purple-300" /> AI Finder
            </button>
          </div>

          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-xs text-slate-400">
            <div>
              <p className="font-semibold text-white">Instant Delivery</p>
              <p className="mt-0.5">Auto-watermarked PDFs</p>
            </div>
            <div>
              <p className="font-semibold text-white">INR & USD Ready</p>
              <p className="mt-0.5">Razorpay + Global Cards</p>
            </div>
            <div>
              <p className="font-semibold text-white">Free Previews</p>
              <p className="mt-0.5">Sample pages before buying</p>
            </div>
          </div>
        </motion.div>

        <div className="lg:col-span-6">
          <DynamicHero3DStage books={featuredBooks} currency={currency} />
        </div>
      </div>
    </section>
  );
}

export function HomeNewsletterBlock() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "homepage_banner" }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      setMsg(res.ok ? data.message || "Subscribed!" : data.error || "Error");
      if (res.ok) setEmail("");
    } catch {
      setMsg("Could not subscribe right now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-panel relative overflow-hidden rounded-3xl p-8 sm:p-12">
      <div className="pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-purple-600/25 blur-3xl" />
      <div className="relative grid items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Reader Dispatch
          </span>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
            Get Early Access to New Digital Releases & Launch Coupons
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Join readers receiving new e-book drops, study cheat sheets, and member-only bundle offers. Unsubscribe in one click anytime.
          </p>
        </div>
        <form onSubmit={submit} className="lg:col-span-5">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full rounded-xl border border-white/15 bg-white/5 py-3 pr-4 pl-10 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
            >
              {loading ? "Joining..." : "Subscribe"}
            </button>
          </div>
          {msg && (
            <p className="mt-2.5 flex items-center gap-1.5 text-xs text-sky-300">
              <CheckCircle2 className="h-4 w-4" /> {msg}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

const HOME_FAQS = [
  {
    q: "How quickly do I get my e-book or digital resource after purchase?",
    a: "Immediately after payment verification, your order confirmation page reveals direct download buttons, an email with secure links is dispatched, and your item appears permanently in My Digital Library.",
  },
  {
    q: "Are paid PDFs protected and personalized?",
    a: "Yes. Original PDFs are stored strictly in private server storage. Upon verified purchase, our watermark engine stamps your buyer email, order ID, and purchase date unobtrusively onto every page.",
  },
  {
    q: "Can I gift an e-book to a friend or colleague?",
    a: "Yes! On checkout (or product pages), choose 'Gift this e-book' and enter the recipient's email and a personal message. They receive an encrypted claim link directly.",
  },
  {
    q: "Which currencies and payment methods are supported?",
    a: "Indian customers can pay in INR (₹) via UPI, Debit/Credit Cards, and Net Banking through Razorpay. International readers can switch to USD ($) and use global cards when Stripe is configured.",
  },
];

export function HomeFaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <div className="space-y-3">
      {HOME_FAQS.map((item, idx) => {
        const open = openIndex === idx;
        return (
          <div
            key={item.q}
            className="glass-panel overflow-hidden rounded-2xl transition"
          >
            <button
              type="button"
              onClick={() => setOpenIndex(open ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="text-sm font-semibold text-white sm:text-base">
                {item.q}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-sky-400 transition-transform ${
                  open ? "rotate-180" : ""
                }`}
              />
            </button>
            {open && (
              <div className="border-t border-white/10 px-5 py-4 text-sm leading-relaxed text-slate-300">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
