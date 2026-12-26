"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatMinorPrice, getProductPriceMinor } from "@/lib/currency";

export default function CartPage() {
  const { cart, removeFromCart, clearCart, currency } = useStore();

  const subtotalMinor = cart.reduce(
    (sum, item) => sum + getProductPriceMinor(item, currency),
    0
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-6">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">
            Shopping Cart
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {cart.length} digital item{cart.length === 1 ? "" : "s"} ready for instant checkout.
          </p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-rose-400 hover:underline"
          >
            Clear Cart
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        <div className="glass-panel mt-8 rounded-3xl p-12 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-sky-400" />
          <h2 className="mt-4 text-xl font-bold text-white">
            Your shopping cart is empty
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Browse e-books, study guides, and toolkits in our 3D bookstore.
          </p>
          <Link
            href="/store"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-sm font-semibold text-white"
          >
            Explore Store <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {cart.map((item) => (
              <div
                key={`${item.kind}-${item.id}`}
                className="glass-panel flex items-center justify-between gap-4 rounded-2xl p-4"
              >
                <div className="flex items-center gap-4">
                  <div
                    className="h-16 w-12 shrink-0 rounded-lg border border-white/15"
                    style={{
                      background: `linear-gradient(150deg, ${
                        item.coverAccentColor || "#2563eb"
                      }, ${item.coverSecondaryColor || "#7c3aed"})`,
                    }}
                  />
                  <div>
                    <Link
                      href={item.kind === "BUNDLE" ? "/offers" : `/books/${item.slug}`}
                      className="text-base font-bold text-white hover:text-sky-300"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-slate-400">
                      {item.kind === "BUNDLE"
                        ? "Multi-Book Bundle Pack"
                        : `By ${item.author || "Yash Yaduvanshi"}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-base font-bold text-white">
                    {formatMinorPrice(getProductPriceMinor(item, currency), currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id, item.kind)}
                    aria-label="Remove item"
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="glass-panel h-fit rounded-3xl p-6 lg:col-span-4">
            <h2 className="text-lg font-bold text-white">Order Summary</h2>
            <div className="mt-4 space-y-2 border-b border-white/10 pb-4 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal ({currency})</span>
                <span className="font-bold text-white">
                  {formatMinorPrice(subtotalMinor, currency)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Shipping</span>
                <span className="text-emerald-400">Instant Digital (Free)</span>
              </div>
            </div>
            <Link
              href="/checkout"
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 hover:brightness-110"
            >
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
