"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Receipt, RefreshCw } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatMinorPrice, SupportedCurrency } from "@/lib/currency";

type OrderItemRow = { id: string; itemTitle: string; unitPriceMinor: number };
type OrderRow = {
  id: string;
  orderNumber: string;
  currency: SupportedCurrency;
  totalMinor: number;
  status: string;
  paymentGateway: string;
  createdAt: string;
  items: OrderItemRow[];
};

export default function OrderHistoryPage() {
  const { user, userLoading } = useStore();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refundOrderId, setRefundOrderId] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (userLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    fetch("/api/account/orders")
      .then((r) => r.json())
      .then((d: { orders?: OrderRow[] }) => setOrders(d.orders ?? []))
      .finally(() => setLoading(false));
  }, [user, userLoading]);

  async function submitRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!refundOrderId) return;
    const res = await fetch("/api/account/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: refundOrderId, reason: refundReason }),
    });
    const d = (await res.json()) as { message?: string; error?: string };
    setStatusMsg(res.ok ? d.message || "Submitted" : d.error || "Failed");
    if (res.ok) {
      setRefundOrderId(null);
      setRefundReason("");
    }
  }

  if (!userLoading && !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-10">
          <h1 className="text-2xl font-bold text-white">Order History</h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in with your purchase email to view orders and invoices.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-block rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">
            Order History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track payment statuses, invoices, and refund requests.
          </p>
        </div>
        <Link
          href="/library"
          className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
        >
          Go to Digital Library
        </Link>
      </div>

      {statusMsg && (
        <div className="mt-4 rounded-xl border border-sky-400/30 bg-sky-500/10 p-3 text-xs text-sky-200">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-slate-400">Loading order history...</p>
      ) : orders.length === 0 ? (
        <div className="glass-panel mt-8 rounded-3xl p-12 text-center">
          <Receipt className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-base font-semibold text-white">No orders yet</p>
          <Link
            href="/store"
            className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white"
          >
            Browse Books
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((ord) => (
            <div key={ord.id} className="glass-panel rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <span className="font-mono text-sm font-bold text-white">
                    #{ord.orderNumber}
                  </span>
                  <span className="ml-3 text-xs text-slate-400">
                    {new Date(ord.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      ord.status === "PAID"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : ord.status === "REFUNDED"
                          ? "bg-purple-500/20 text-purple-300"
                          : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {ord.status}
                  </span>
                  <span className="text-sm font-bold text-white">
                    {formatMinorPrice(ord.totalMinor, ord.currency)}
                  </span>
                </div>
              </div>

              <ul className="mt-3 space-y-1 text-xs text-slate-300">
                {ord.items.map((it) => (
                  <li key={it.id}>• {it.itemTitle}</li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/orders/${ord.orderNumber}/confirmation`}
                  className="text-xs font-semibold text-sky-400 hover:underline"
                >
                  View Confirmation & Downloads →
                </Link>
                {ord.status === "PAID" && (
                  <button
                    type="button"
                    onClick={() => setRefundOrderId(ord.id)}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-amber-300"
                  >
                    <RefreshCw className="h-3 w-3" /> Request Refund
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {refundOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={submitRefund}
            className="glass-panel w-full max-w-md space-y-4 rounded-3xl p-6"
          >
            <h2 className="text-lg font-bold text-white">Request Refund</h2>
            <p className="text-xs text-slate-400">
              Refunds are reviewed according to our Digital Refund Policy.
            </p>
            <textarea
              required
              minLength={10}
              rows={4}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="Explain why you are requesting a refund..."
              className="w-full rounded-xl border border-white/15 bg-white/5 p-3 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRefundOrderId(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
