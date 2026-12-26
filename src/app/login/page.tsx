"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, LogIn } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        user?: { role: string };
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Invalid credentials");
      }
      await refreshUser();
      router.push(data.user?.role === "ADMIN" ? "/admin" : "/library");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="glass-panel rounded-3xl p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600/20 text-sky-400">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-bold text-white">
          Sign In
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Access your Digital Library, order history, and wishlist.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs text-slate-300">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs text-slate-400">
          <Link href="/forgot-password" className="text-sky-400 hover:underline">
            Forgot password?
          </Link>
          <Link href="/register" className="text-sky-400 hover:underline">
            Create account →
          </Link>
        </div>
      </div>
    </div>
  );
}
