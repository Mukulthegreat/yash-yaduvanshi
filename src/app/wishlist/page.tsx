"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProductCard, StoreProductCardData } from "@/components/store/ProductCard";

export default function WishlistPage() {
  const { wishlistIds } = useStore();
  const [products, setProducts] = useState<StoreProductCardData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((data: { products?: StoreProductCardData[] }) => {
        setProducts(data.products ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  const wishlisted = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="border-b border-white/10 pb-6">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">
          My Wishlist ({wishlisted.length})
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Saved digital books and resources you want to read next.
        </p>
      </div>

      {loading ? (
        <p className="mt-8 text-sm text-slate-400">Loading saved titles...</p>
      ) : wishlisted.length === 0 ? (
        <div className="glass-panel mt-8 rounded-3xl p-12 text-center">
          <Heart className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-base font-semibold text-white">
            Your wishlist is currently empty
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Tap the heart icon on any digital book to save it for later.
          </p>
          <Link
            href="/store"
            className="mt-5 inline-block rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-xs font-semibold text-white"
          >
            Explore Store
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {wishlisted.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
