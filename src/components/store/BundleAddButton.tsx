"use client";

import React from "react";
import { ShoppingBag, Check } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatMinorPrice } from "@/lib/currency";

export function BundleAddButton({
  bundle,
}: {
  bundle: {
    id: string;
    slug: string;
    title: string;
    accentColor: string;
    bundlePriceInr: number;
    bundlePriceUsdCents: number;
    isDemo: boolean;
  };
}) {
  const { currency, cart, addToCart } = useStore();
  const inCart = cart.some(
    (c) => c.id === bundle.id && c.kind === "BUNDLE"
  );
  const priceLabel =
    currency === "USD"
      ? formatMinorPrice(bundle.bundlePriceUsdCents, "USD")
      : formatMinorPrice(bundle.bundlePriceInr * 100, "INR");

  return (
    <div className="flex w-full items-center justify-between gap-3">
      <div>
        <span className="text-xs text-slate-400">Bundle Price</span>
        <p className="text-lg font-bold text-white">{priceLabel}</p>
      </div>
      <button
        type="button"
        onClick={() =>
          addToCart({
            kind: "BUNDLE",
            id: bundle.id,
            slug: bundle.slug,
            title: bundle.title,
            priceInr: bundle.bundlePriceInr,
            priceUsdCents: bundle.bundlePriceUsdCents,
            coverAccentColor: bundle.accentColor,
            coverSecondaryColor: "#2563eb",
            isDemo: bundle.isDemo,
          })
        }
        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
          inCart
            ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
            : "bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:brightness-110"
        }`}
      >
        {inCart ? (
          <>
            <Check className="h-3.5 w-3.5" /> Bundle in Cart
          </>
        ) : (
          <>
            <ShoppingBag className="h-3.5 w-3.5" /> Add Bundle
          </>
        )}
      </button>
    </div>
  );
}
