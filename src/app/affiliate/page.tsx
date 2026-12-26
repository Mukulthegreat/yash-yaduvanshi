"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, TrendingUp, Users } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatMinorPrice, SupportedCurrency } from "@/lib/currency";

type AffiliateProfile = {
  id: string;
  referralCode: string;
  commissionPercent: number;
  payoutDetails: string | null;
  status: string;
};

type CommissionRow = {
  id: string;
  orderTotalMinor: number;
  currency: SupportedCurrency;
  commissionMinor: number;
  status: string;
  createdAt: string;
};

export default function AffiliateProgramPage() {
  const { user, userLoading } = useStore();
  const [affiliate, setAffiliate] = useState<AffiliateProfile | null>(null);
  const [clicksCount, setClicksCount] = useState(0);
  const [commissions, setCommissions] = useState<CommissionRow[]>([]);
  const [referralCode, setReferralCode] = useState("");
  const [payoutDetails, setPayoutDetails] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    fetch("/api/affiliate/apply")
      .then((r) => r.json())
      .then(
        (d: {
          affiliate?: AffiliateProfile | null;
          clicksCount?: number;
          commissions?: CommissionRow[];
        }) => {
          setAffiliate(d.affiliate ?? null);
          setClicksCount(d.clicksCount ?? 0);
          setCommissions(d.commissions ?? []);
        }
      );
  }, [user]);

  async function apply(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/affiliate/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ referralCode, payoutDetails }),
    });
    const d = (await res.json()) as {
      affiliate?: AffiliateProfile;
      message?: string;
      error?: string;
    };
    if (res.ok && d.affiliate) {
      setAffiliate(d.affiliate);
      setMsg(d.message || "Submitted!");
    } else {
      setMsg(d.error || "Application failed.");
    }
  }

  const shareUrl =
    typeof window !== "undefined" && affiliate
      ? `${window.location.origin}/store?ref=${affiliate.referralCode}`
      : "";

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="border-b border-white/10 pb-8">
        <span className="text-xs font-semibold uppercase tracking-widest text-purple-400">
          Partner With Us
        </span>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
          Yash Yaduvanshi Affiliate Program
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Share digital books and courses with your audience and earn transparent commissions on every verified purchase made via your referral link.
        </p>
      </div>

      {!userLoading && !user ? (
        <div className="glass-panel mt-8 rounded-3xl p-8 text-center">
          <Users className="mx-auto h-9 w-9 text-sky-400" />
          <p className="mt-3 text-base font-bold text-white">
            Sign in to apply or access your Affiliate Dashboard
          </p>
          <Link
            href="/login"
            className="mt-5 inline-block rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-xs font-semibold text-white"
          >
            Sign In / Register
          </Link>
        </div>
      ) : affiliate ? (
        <div className="mt-8 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="glass-panel rounded-2xl p-5">
              <p className="text-xs text-slate-400">Status</p>
              <p className="mt-1 text-lg font-bold text-sky-300">
                {affiliate.status}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Commission: {affiliate.commissionPercent}%
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <p className="text-xs text-slate-400">Referral Link Clicks</p>
              <p className="mt-1 text-2xl font-bold text-white">{clicksCount}</p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <p className="text-xs text-slate-400">Verified Conversions</p>
              <p className="mt-1 text-2xl font-bold text-emerald-300">
                {commissions.length}
              </p>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white">Your Referral Link</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 font-mono text-xs text-sky-300"
              />
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(shareUrl)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white"
              >
                <Copy className="h-3.5 w-3.5" /> Copy
              </button>
            </div>
          </div>

          {commissions.length > 0 && (
            <div className="glass-panel overflow-x-auto rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                <TrendingUp className="h-4 w-4 text-emerald-400" /> Commission History
              </h2>
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="border-b border-white/10 text-slate-400">
                  <tr>
                    <th className="py-2">Date</th>
                    <th className="py-2">Order Value</th>
                    <th className="py-2">Commission</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {commissions.map((c) => (
                    <tr key={c.id} className="border-b border-white/5">
                      <td className="py-2.5">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5">
                        {formatMinorPrice(c.orderTotalMinor, c.currency)}
                      </td>
                      <td className="py-2.5 font-bold text-emerald-300">
                        {formatMinorPrice(c.commissionMinor, c.currency)}
                      </td>
                      <td className="py-2.5">{c.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <form
          onSubmit={apply}
          className="glass-panel mt-8 max-w-xl space-y-4 rounded-3xl p-6 sm:p-8"
        >
          <h2 className="text-lg font-bold text-white">
            Apply to Become an Affiliate
          </h2>
          <div>
            <label className="block text-xs text-slate-300">
              Choose Referral Code (e.g. YASH20)
            </label>
            <input
              type="text"
              required
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
              placeholder="CREATOR20"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm uppercase text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">
              UPI ID / Bank / PayPal Payout Details
            </label>
            <input
              type="text"
              required
              value={payoutDetails}
              onChange={(e) => setPayoutDetails(e.target.value)}
              placeholder="yourname@upi or PayPal email"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-xs font-semibold text-white"
          >
            Submit Affiliate Application
          </button>
          {msg && <p className="text-xs text-sky-300">{msg}</p>}
        </form>
      )}
    </div>
  );
}
