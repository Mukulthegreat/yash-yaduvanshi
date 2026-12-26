"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function ResetInner() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const d = (await res.json()) as { message?: string; error?: string };
    setMsg(res.ok ? d.message || "Password updated!" : d.error || "Failed");
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="glass-panel rounded-3xl p-8">
        <h1 className="text-2xl font-bold text-white">Choose New Password</h1>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 8 chars)"
            className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white"
          />
          <button
            type="submit"
            disabled={loading || !token}
            className="w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {loading ? "Updating..." : "Update Password"}
          </button>
          {msg && <p className="text-xs text-sky-300">{msg}</p>}
        </form>
        <Link
          href="/login"
          className="mt-5 block text-center text-xs text-sky-400 hover:underline"
        >
          Proceed to Sign In →
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm">Loading...</div>}>
      <ResetInner />
    </Suspense>
  );
}
