"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, Send, X, ShoppingBag, ArrowRight, Loader2 } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatProductPrice } from "@/lib/currency";
import type { AiFinderResponse } from "@/lib/ai-finder";

const QUICK_GOALS = [
  "I want to build deep focus & beat procrastination",
  "How to launch a profitable digital product business",
  "Learn full-stack TypeScript, PostgreSQL & AI systems",
  "Improve study retention and exam scores",
];

export function AiBookFinderPanel({ onNavigate }: { onNavigate?: () => void }) {
  const { currency, addToCart } = useStore();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiFinderResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(goalText: string) {
    const trimmed = goalText.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai-finder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        throw new Error(d.error || "Could not analyze request");
      }
      const data = (await res.json()) as AiFinderResponse;
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSearch(query);
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Describe what you want to learn, your goals, or preferred topics..."
          className="flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          Find Books
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {QUICK_GOALS.map((goal) => (
          <button
            key={goal}
            type="button"
            onClick={() => {
              setQuery(goal);
              handleSearch(goal);
            }}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-400/50 hover:text-white"
          >
            {goal}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                {result.mode === "gemini"
                  ? "AI-Powered Catalog Assistant"
                  : "Smart Catalog Match"}
              </span>
              <span className="text-[11px] text-slate-400">
                100% Real Catalog Products
              </span>
            </div>
            <p className="mt-1.5 text-sm text-slate-200">{result.summary}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {result.recommendations.map(({ product, matchReason }) => (
              <div
                key={product.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-sky-400">
                      {product.categoryName}
                    </span>
                    <span className="text-sm font-bold text-white">
                      {formatProductPrice(product, currency)}
                    </span>
                  </div>
                  <Link
                    href={`/books/${product.slug}`}
                    onClick={onNavigate}
                    className="mt-1 block text-base font-bold text-white hover:text-sky-300"
                  >
                    {product.title}
                  </Link>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {matchReason}
                  </p>
                </div>

                <div className="mt-4 flex gap-2">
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
                        coverAccentColor: product.coverAccentColor,
                        coverSecondaryColor: product.coverSecondaryColor,
                        isDemo: product.isDemo,
                      })
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" /> Add to Cart
                  </button>
                  <Link
                    href={`/books/${product.slug}`}
                    onClick={onNavigate}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    Details <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function AiBookFinderModal() {
  const { aiFinderOpen, setAiFinderOpen } = useStore();

  return (
    <AnimatePresence>
      {aiFinderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAiFinderOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16 }}
            className="glass-panel relative z-10 max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-6 sm:p-8"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-purple-500/15 px-3 py-1 text-xs font-semibold text-purple-300 ring-1 ring-purple-400/30">
                  <Sparkles className="h-3.5 w-3.5" /> AI Book Finder
                </div>
                <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl">
                  Find Your Ideal Digital Book or Resource
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Matched exclusively against live products available in our catalog.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAiFinderOpen(false)}
                aria-label="Close AI Finder"
                className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <AiBookFinderPanel onNavigate={() => setAiFinderOpen(false)} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
