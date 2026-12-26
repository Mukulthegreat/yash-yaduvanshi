"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Download, Gift, Library } from "lucide-react";
import { useStore } from "@/context/StoreContext";

type GiftDetails = {
  orderNumber: string;
  senderName: string;
  recipientName: string | null;
  recipientEmail: string | null;
  message: string | null;
  claimedAt: string | null;
  items: Array<{
    entitlementId: string;
    productTitle: string;
    productSlug: string;
    author: string;
    downloadCount: number;
    maxDownloads: number;
  }>;
};

export default function GiftClaimPage() {
  const params = useParams<{ token: string }>();
  const { user } = useStore();
  const [gift, setGift] = useState<GiftDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [claimMsg, setClaimMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/gift/${encodeURIComponent(params.token)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Gift unavailable");
        setGift(d.gift as GiftDetails);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Error loading gift"));
  }, [params.token]);

  async function saveToLibrary() {
    const res = await fetch(`/api/gift/${encodeURIComponent(params.token)}`, {
      method: "POST",
    });
    const d = (await res.json()) as { message?: string; error?: string };
    setClaimMsg(res.ok ? d.message || "Saved!" : d.error || "Could not save");
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-8">
          <h1 className="text-xl font-bold text-white">Gift Not Found</h1>
          <p className="mt-2 text-sm text-slate-400">{error}</p>
        </div>
      </div>
    );
  }

  if (!gift) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-sm text-slate-400">
        Loading your digital gift...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-purple-500/20 px-3 py-1 text-xs font-semibold text-purple-200">
          <Gift className="h-4 w-4" /> Digital Book Gift
        </div>
        <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
          {gift.senderName} Sent You a Gift!
        </h1>
        {gift.message && (
          <blockquote className="mt-4 rounded-2xl border-l-4 border-purple-500 bg-white/[0.03] p-4 text-sm italic text-slate-200">
            &ldquo;{gift.message}&rdquo;
          </blockquote>
        )}

        <div className="mt-6 space-y-3">
          {gift.items.map((item) => (
            <div
              key={item.entitlementId}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/30 p-4"
            >
              <div>
                <p className="text-sm font-bold text-white">{item.productTitle}</p>
                <p className="text-xs text-slate-400">
                  By {item.author} • Downloads: {item.downloadCount}/{item.maxDownloads}
                </p>
              </div>
              <a
                href={`/api/download/entitlement/${item.entitlementId}?giftToken=${encodeURIComponent(
                  params.token
                )}`}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-xs font-semibold text-white"
              >
                <Download className="h-4 w-4" /> Download Watermarked PDF
              </a>
            </div>
          ))}
        </div>

        <div className="mt-6 border-t border-white/10 pt-6">
          {user ? (
            <button
              type="button"
              onClick={saveToLibrary}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/15 px-4 py-2.5 text-xs font-semibold text-sky-200"
            >
              <Library className="h-4 w-4" /> Save to My Digital Library
            </button>
          ) : (
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-white"
            >
              Create Account ({gift.recipientEmail}) to Keep in Library
            </Link>
          )}
          {claimMsg && (
            <p className="mt-3 text-xs text-sky-300">{claimMsg}</p>
          )}
        </div>
      </div>
    </div>
  );
}
