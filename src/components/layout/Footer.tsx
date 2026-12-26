"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, Mail, ShieldCheck } from "lucide-react";

export function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "footer" }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      setStatus(
        res.ok
          ? data.message || "Subscribed successfully!"
          : data.error || "Failed to subscribe"
      );
      if (res.ok) setEmail("");
    } catch {
      setStatus("Network error while subscribing.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <footer className="mt-20 border-t border-white/10 bg-[#04060c]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand + Newsletter */}
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600">
                <BookOpen className="h-5 w-5 text-white" />
              </div>
              <div>
                <span className="block text-base font-bold tracking-wider text-white">
                  YASH YADUVANSHI
                </span>
                <span className="block text-[10px] uppercase tracking-[0.2em] text-sky-400">
                  Digital Publishing Platform
                </span>
              </div>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Premium e-books, engineering playbooks, study notes, and digital courses built for ambitious readers across India and worldwide.
            </p>

            <form onSubmit={handleSubscribe} className="mt-5 max-w-md">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Subscribe to New Releases & Offers
              </label>
              <div className="mt-2 flex gap-2">
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
                >
                  {loading ? "..." : "Subscribe"}
                </button>
              </div>
              {status && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-sky-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {status}
                </p>
              )}
            </form>
          </div>

          {/* Store Links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Storefront
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-400">
              <li><Link href="/store" className="hover:text-sky-300">Explore Store</Link></li>
              <li><Link href="/books" className="hover:text-sky-300">All Books</Link></li>
              <li><Link href="/categories" className="hover:text-sky-300">Book Categories</Link></li>
              <li><Link href="/bestsellers" className="hover:text-sky-300">Bestsellers</Link></li>
              <li><Link href="/new-arrivals" className="hover:text-sky-300">New Arrivals</Link></li>
              <li><Link href="/courses" className="hover:text-sky-300">Courses</Link></li>
              <li><Link href="/resources" className="hover:text-sky-300">Digital Resources</Link></li>
              <li><Link href="/offers" className="hover:text-sky-300">Special Offers & Bundles</Link></li>
            </ul>
          </div>

          {/* Customer & Growth */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Reader & Company
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-400">
              <li><Link href="/library" className="hover:text-sky-300">My Digital Library</Link></li>
              <li><Link href="/account" className="hover:text-sky-300">My Account</Link></li>
              <li><Link href="/orders" className="hover:text-sky-300">Order History</Link></li>
              <li><Link href="/ai-finder" className="hover:text-sky-300">AI Book Finder</Link></li>
              <li><Link href="/affiliate" className="hover:text-sky-300">Affiliate Program</Link></li>
              <li><Link href="/blog" className="hover:text-sky-300">Blog & Insights</Link></li>
              <li><Link href="/about" className="hover:text-sky-300">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-sky-300">Contact Us</Link></li>
              <li><Link href="/faq" className="hover:text-sky-300">FAQ</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Policies & Trust
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-400">
              <li><Link href="/refund-policy" className="hover:text-sky-300">Refund Policy</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-sky-300">Privacy Policy</Link></li>
              <li><Link href="/terms-and-conditions" className="hover:text-sky-300">Terms & Conditions</Link></li>
              <li><Link href="/digital-delivery-policy" className="hover:text-sky-300">Digital Delivery Policy</Link></li>
              <li><Link href="/copyright-policy" className="hover:text-sky-300">Copyright Policy</Link></li>
              <li><Link href="/disclaimer" className="hover:text-sky-300">Disclaimer</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Yash Yaduvanshi Digital Publishing. All rights reserved.
          </p>
          <p className="inline-flex items-center gap-1.5 text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Server-Verified Checkout • Private PDF Vault • Personalized Watermarking
          </p>
        </div>
      </div>
    </footer>
  );
}
