"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Download, History, Library, Lock } from "lucide-react";
import { useStore } from "@/context/StoreContext";

type EntitlementRow = {
  id: string;
  orderNumber: string;
  paidAt: string | null;
  productTitle: string;
  productSlug: string;
  author: string;
  fileFormat: string;
  coverAccentColor: string;
  coverSecondaryColor: string;
  downloadCount: number;
  maxDownloads: number;
  expiresAt: string;
  isRevoked: boolean;
  revokedReason: string | null;
};

type DownloadHistoryRow = {
  id: string;
  productTitle: string | null;
  deliveryMethod: string;
  watermarkId: string;
  downloadedAt: string;
};

export default function DigitalLibraryPage() {
  const { user, userLoading } = useStore();
  const [entitlements, setEntitlements] = useState<EntitlementRow[]>([]);
  const [history, setHistory] = useState<DownloadHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    fetch("/api/account/orders")
      .then((r) => r.json())
      .then(
        (d: {
          entitlements?: EntitlementRow[];
          downloadHistory?: DownloadHistoryRow[];
        }) => {
          setEntitlements(d.entitlements ?? []);
          setHistory(d.downloadHistory ?? []);
        }
      )
      .finally(() => setLoading(false));
  }, [user, userLoading]);

  if (!userLoading && !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-10">
          <Library className="mx-auto h-10 w-10 text-sky-400" />
          <h1 className="mt-4 text-2xl font-bold text-white">
            My Digital Library
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in to access your purchased e-books, courses, and personalized watermarked downloads.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-sm font-semibold text-white"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-white/15 px-6 py-3 text-sm font-semibold text-white"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Personal Vault
          </span>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-bold text-white">
            My Digital Library
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Verified digital editions owned by {user?.email}.
          </p>
        </div>
        <Link
          href="/orders"
          className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
        >
          View Order History
        </Link>
      </div>

      {loading ? (
        <p className="mt-8 text-sm text-slate-400">Loading your library...</p>
      ) : entitlements.length === 0 ? (
        <div className="glass-panel mt-8 rounded-3xl p-12 text-center">
          <Library className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-lg font-bold text-white">
            No purchased digital books yet
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Once you complete a purchase (or claim a gift), your watermarked PDFs appear here automatically.
          </p>
          <Link
            href="/store"
            className="mt-5 inline-block rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-xs font-semibold text-white"
          >
            Explore Books
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {entitlements.map((ent) => {
            const expired = new Date(ent.expiresAt) <= new Date();
            const exhausted = ent.downloadCount >= ent.maxDownloads;
            const disabled = ent.isRevoked || expired || exhausted;

            return (
              <div
                key={ent.id}
                className="glass-panel flex flex-col justify-between rounded-3xl p-5"
              >
                <div className="flex gap-4">
                  <div
                    className="h-24 w-16 shrink-0 rounded-lg border border-white/15 shadow-lg"
                    style={{
                      background: `linear-gradient(150deg, ${ent.coverAccentColor}, ${ent.coverSecondaryColor})`,
                    }}
                  />
                  <div className="min-w-0">
                    <Link
                      href={`/books/${ent.productSlug}`}
                      className="line-clamp-2 text-base font-bold text-white hover:text-sky-300"
                    >
                      {ent.productTitle}
                    </Link>
                    <p className="mt-1 text-xs text-slate-400">
                      By {ent.author} • {ent.fileFormat}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-sky-400">
                      Order #{ent.orderNumber}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-xs text-slate-400">
                  <div className="flex justify-between">
                    <span>Downloads</span>
                    <span className="font-semibold text-white">
                      {ent.downloadCount} / {ent.maxDownloads}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Valid Until</span>
                    <span>{new Date(ent.expiresAt).toLocaleDateString()}</span>
                  </div>
                  {ent.paidAt && (
                    <div className="flex justify-between">
                      <span>Purchased</span>
                      <span>{new Date(ent.paidAt).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4">
                  {disabled ? (
                    <div className="flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300">
                      <Lock className="h-3.5 w-3.5" />
                      {ent.isRevoked
                        ? ent.revokedReason || "Access Revoked"
                        : expired
                          ? "Link Expired"
                          : "Download Limit Reached"}
                    </div>
                  ) : (
                    <a
                      href={`/api/download/entitlement/${ent.id}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110"
                    >
                      <Download className="h-4 w-4" /> Download Watermarked PDF
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {history.length > 0 && (
        <section className="mt-14 border-t border-white/10 pt-8">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <History className="h-5 w-5 text-sky-400" /> Download Activity Log
          </h2>
          <div className="glass-panel mt-4 overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Edition</th>
                  <th className="px-4 py-3">Delivery Channel</th>
                  <th className="px-4 py-3">Watermark Stamp</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-3 font-medium text-white">
                      {h.productTitle || "Digital Product"}
                    </td>
                    <td className="px-4 py-3">{h.deliveryMethod}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-sky-300">
                      {h.watermarkId}
                    </td>
                    <td className="px-4 py-3">
                      {new Date(h.downloadedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
