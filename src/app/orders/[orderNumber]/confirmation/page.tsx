"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { CheckCircle2, Download, Library, Lock, ShieldCheck } from "lucide-react";
import { formatMinorPrice, SupportedCurrency } from "@/lib/currency";

type ConfirmationPayload = {
  order: {
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    currency: SupportedCurrency;
    totalMinor: number;
    status: string;
    isGift: boolean;
    giftRecipientEmail: string | null;
    paidAt: string | null;
  };
  items: Array<{ id: string; itemTitle: string; unitPriceMinor: number }>;
  entitlements: Array<{
    id: string;
    productTitle: string;
    productSlug: string;
    downloadCount: number;
    maxDownloads: number;
    expiresAt: string;
    isRevoked: boolean;
  }>;
  receiptSig: string;
};

function ConfirmationInner() {
  const params = useParams<{ orderNumber: string }>();
  const sp = useSearchParams();
  const sig = sp.get("sig") || "";
  const [data, setData] = useState<ConfirmationPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(
      `/api/orders/${encodeURIComponent(params.orderNumber)}?sig=${encodeURIComponent(sig)}`
    )
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Order unavailable");
        setData(json as ConfirmationPayload);
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Could not load order")
      );
  }, [params.orderNumber, sig]);

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-8">
          <Lock className="mx-auto h-8 w-8 text-amber-400" />
          <h1 className="mt-3 text-xl font-bold text-white">Access Restricted</h1>
          <p className="mt-2 text-sm text-slate-400">{error}</p>
          <Link
            href="/login"
            className="mt-5 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white"
          >
            Sign In to View Order
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-slate-400">
        Verifying order confirmation...
      </div>
    );
  }

  const { order, entitlements, receiptSig } = data;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-emerald-500/20 p-3 text-emerald-300">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Order {order.status}
              </p>
              <h1 className="text-2xl font-bold text-white">
                Order #{order.orderNumber}
              </h1>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs text-slate-400">Total Paid</p>
            <p className="text-xl font-bold text-white">
              {formatMinorPrice(order.totalMinor, order.currency)}
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-xs text-slate-300">
          <p>
            Receipt sent to <strong className="text-white">{order.customerEmail}</strong>.
            {order.isGift && order.giftRecipientEmail && (
              <span>
                {" "}
                Gift claim link dispatched to{" "}
                <strong className="text-purple-300">
                  {order.giftRecipientEmail}
                </strong>
                .
              </span>
            )}
          </p>
        </div>

        {order.status === "PAID" && !order.isGift && (
          <div className="mt-8">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <ShieldCheck className="h-5 w-5 text-sky-400" /> Your Protected Downloads
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Each download dynamically embeds your personalized buyer watermark ({order.customerEmail}).
            </p>
            <div className="mt-4 space-y-3">
              {entitlements.map((ent) => (
                <div
                  key={ent.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/30 p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-white">
                      {ent.productTitle}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Downloads used: {ent.downloadCount} / {ent.maxDownloads} • Expires{" "}
                      {new Date(ent.expiresAt).toLocaleDateString()}
                    </p>
                  </div>
                  <a
                    href={`/api/download/entitlement/${ent.id}?order=${encodeURIComponent(
                      order.orderNumber
                    )}&sig=${encodeURIComponent(receiptSig)}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110"
                  >
                    <Download className="h-4 w-4" /> Download Watermarked PDF
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3 border-t border-white/10 pt-6">
          <Link
            href="/library"
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/15"
          >
            <Library className="h-4 w-4 text-sky-400" /> Open My Digital Library
          </Link>
          <Link
            href="/store"
            className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/5"
          >
            Continue Exploring
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-slate-400">
          Loading confirmation...
        </div>
      }
    >
      <ConfirmationInner />
    </Suspense>
  );
}
