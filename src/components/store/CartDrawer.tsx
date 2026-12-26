"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatMinorPrice, getProductPriceMinor } from "@/lib/currency";

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, removeFromCart, currency } = useStore();

  const subtotalMinor = cart.reduce(
    (sum, item) => sum + getProductPriceMinor(item, currency),
    0
  );

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-white/10 bg-[#080d1c]/95 backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-sky-400" />
                <h2 className="text-lg font-bold text-white">
                  Your Cart ({cart.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="rounded-2xl bg-blue-600/15 p-4 text-sky-400">
                    <ShoppingBag className="h-8 w-8" />
                  </div>
                  <p className="mt-4 text-base font-semibold text-white">
                    Your digital cart is empty
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Explore e-books, study guides, and digital toolkits to unlock instant watermarked downloads.
                  </p>
                  <Link
                    href="/store"
                    onClick={() => setCartOpen(false)}
                    className="mt-6 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    Explore Store
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3">
                  {cart.map((item) => (
                    <li
                      key={`${item.kind}-${item.id}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
                    >
                      <div
                        className="h-14 w-10 shrink-0 rounded-md border border-white/15"
                        style={{
                          background: `linear-gradient(150deg, ${
                            item.coverAccentColor || "#2563eb"
                          }, ${item.coverSecondaryColor || "#7c3aed"})`,
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={
                            item.kind === "BUNDLE"
                              ? "/offers"
                              : `/books/${item.slug}`
                          }
                          onClick={() => setCartOpen(false)}
                          className="block truncate text-sm font-semibold text-white hover:text-sky-300"
                        >
                          {item.title}
                        </Link>
                        <p className="text-xs text-slate-400">
                          {item.kind === "BUNDLE" ? "Bundle Pack" : "Digital Edition"}
                        </p>
                        <p className="mt-1 text-sm font-bold text-sky-300">
                          {formatMinorPrice(
                            getProductPriceMinor(item, currency),
                            currency
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id, item.kind)}
                        aria-label={`Remove ${item.title}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-white/10 bg-[#05070e]/90 p-6">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Subtotal ({currency})</span>
                  <span className="text-xl font-bold text-white">
                    {formatMinorPrice(subtotalMinor, currency)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Apply coupon codes & gift options at checkout.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <Link
                    href="/checkout"
                    onClick={() => setCartOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:brightness-110"
                  >
                    Proceed to Checkout <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/cart"
                    onClick={() => setCartOpen(false)}
                    className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-center text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    View Full Cart
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
