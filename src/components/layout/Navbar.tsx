"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Heart,
  Library,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatProductPrice } from "@/lib/currency";

type SearchSuggestion = {
  id: string;
  title: string;
  slug: string;
  productType: string;
  priceInr: number;
  priceUsdCents: number;
};

const NAV_LINKS = [
  { href: "/store", label: "Explore Store" },
  { href: "/books", label: "All Books" },
  { href: "/categories", label: "Categories" },
  { href: "/courses", label: "Courses" },
  { href: "/resources", label: "Resources" },
  { href: "/offers", label: "Offers" },
];

export function Navbar() {
  const router = useRouter();
  const {
    currency,
    setCurrency,
    cart,
    setCartOpen,
    setAiFinderOpen,
    wishlistIds,
    user,
  } = useStore();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const q = searchTerm.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/products?q=${encodeURIComponent(q)}&limit=5`
        );
        if (res.ok) {
          const data = (await res.json()) as { products?: SearchSuggestion[] };
          setSuggestions(data.products ?? []);
        }
      } catch {
        // ignore
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setShowSuggestions(false);
    if (searchTerm.trim()) {
      router.push(`/store?q=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      router.push("/store");
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05070e]/85 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        {/* Brand */}
        <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 shadow-lg shadow-blue-600/30 sm:h-9 sm:w-9">
            <BookOpen className="h-4 w-4 text-white sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0 leading-tight">
            <span className="block truncate text-xs font-bold tracking-wide text-white sm:text-base sm:tracking-wider">
              YASH YADUVANSHI
            </span>
            <span className="block truncate text-[9px] font-medium uppercase tracking-[0.14em] text-sky-400 sm:text-[10px] sm:tracking-[0.2em]">
              3D Digital Store
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-5 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-xs font-semibold tracking-wide text-slate-300 transition hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Smart Search */}
        <div className="relative hidden max-w-xs flex-1 md:block">
          <form onSubmit={handleSearchSubmit}>
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchTerm}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search books, topics, tags..."
              className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pr-3 pl-9 text-xs text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
            />
          </form>

          {showSuggestions && suggestions.length > 0 && (
            <div className="glass-panel absolute inset-x-0 top-full mt-2 overflow-hidden rounded-2xl p-1.5">
              {suggestions.map((s) => (
                <Link
                  key={s.id}
                  href={`/books/${s.slug}`}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs hover:bg-white/10"
                >
                  <span className="truncate font-medium text-white">
                    {s.title}
                  </span>
                  <span className="shrink-0 font-semibold text-sky-400">
                    {formatProductPrice(s, currency)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setAiFinderOpen(true)}
            className="hidden items-center gap-1.5 rounded-xl border border-purple-400/30 bg-purple-500/15 px-3 py-2 text-xs font-semibold text-purple-200 transition hover:bg-purple-500/25 sm:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5 text-purple-300" />
            AI Finder
          </button>

          {/* Currency Switcher */}
          <div className="flex shrink-0 rounded-xl border border-white/10 bg-white/5 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setCurrency("INR")}
              aria-label="Switch currency to INR"
              className={`whitespace-nowrap rounded-lg px-2 py-1 transition ${
                currency === "INR"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <span className="sm:hidden">₹</span>
              <span className="hidden sm:inline">₹ INR</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrency("USD")}
              aria-label="Switch currency to USD"
              className={`whitespace-nowrap rounded-lg px-2 py-1 transition ${
                currency === "USD"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <span className="sm:hidden">$</span>
              <span className="hidden sm:inline">$ USD</span>
            </button>
          </div>

          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="relative hidden rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white sm:inline-flex"
          >
            <Heart className="h-4 w-4" />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Shopping Cart"
            className="relative inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-slate-200 hover:bg-white/10"
          >
            <ShoppingBag className="h-4 w-4 text-sky-400" />
            <span className="text-xs font-bold">{cart.length}</span>
          </button>

          {user ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link
                href="/library"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/25 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
              >
                <Library className="h-3.5 w-3.5" /> Library
              </Link>
              {user.role === "ADMIN" ? (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-3 py-2 text-xs font-semibold text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Admin
                </Link>
              ) : (
                <Link
                  href="/account"
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <User className="h-3.5 w-3.5" /> Account
                </Link>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/20 hover:brightness-110 sm:inline-flex"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#070b17] px-4 py-4 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-3">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search books, guides, topics..."
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
            />
          </form>
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-slate-200"
              >
                {l.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setAiFinderOpen(true);
              }}
              className="rounded-xl border border-purple-400/30 bg-purple-500/15 px-3 py-2.5 text-left text-xs font-semibold text-purple-200"
            >
              ✨ AI Book Finder
            </button>
            <Link
              href="/library"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-sky-300"
            >
              My Digital Library
            </Link>
            <Link
              href={user ? "/account" : "/login"}
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-blue-600 px-3 py-2.5 text-center text-xs font-semibold text-white"
            >
              {user ? "My Account" : "Sign In / Register"}
            </Link>
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-purple-600 px-3 py-2.5 text-center text-xs font-semibold text-white"
              >
                Admin Panel
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
