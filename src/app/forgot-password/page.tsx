"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const d = (await res.json()) as { message?: string; error?: string };
    setMsg(d.message || d.error || "Request processed.");
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="glass-panel rounded-3xl p-8">
        <h1 className="text-2xl font-bold text-white">Reset Password</h1>
        <p className="mt-1 text-xs text-slate-400">
          Enter your email to receive a secure 1-hour password reset link.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
          {msg && <p className="text-xs text-sky-300">{msg}</p>}
        </form>
        <Link
          href="/login"
          className="mt-5 block text-center text-xs text-slate-400 hover:text-white"
        >
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
