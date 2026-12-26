"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { SupportedCurrency } from "@/lib/currency";

export type CartItem = {
  kind: "PRODUCT" | "BUNDLE";
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  author?: string;
  priceInr: number;
  priceUsdCents: number;
  coverAccentColor?: string;
  coverSecondaryColor?: string;
  isDemo?: boolean;
};

export type RecentlyViewedItem = {
  id: string;
  slug: string;
  title: string;
  priceInr: number;
  priceUsdCents: number;
  coverAccentColor: string;
  coverSecondaryColor: string;
};

export type AuthUserSummary = {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "AFFILIATE" | "ADMIN";
  preferredCurrency: SupportedCurrency;
};

type StoreContextValue = {
  currency: SupportedCurrency;
  setCurrency: (c: SupportedCurrency) => void;
  cart: CartItem[];
  addToCart: (item: CartItem, openDrawer?: boolean) => void;
  removeFromCart: (id: string, kind: "PRODUCT" | "BUNDLE") => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  aiFinderOpen: boolean;
  setAiFinderOpen: (v: boolean) => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  recentlyViewed: RecentlyViewedItem[];
  recordView: (item: RecentlyViewedItem) => void;
  affiliateRef: string | null;
  user: AuthUserSummary | null;
  userLoading: boolean;
  refreshUser: () => Promise<void>;
};

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = "yy_cart_v1";
const CURRENCY_KEY = "yy_currency_v1";
const WISHLIST_KEY = "yy_wishlist_v1";
const RECENT_KEY = "yy_recent_v1";
const AFFILIATE_KEY = "yy_aff_ref_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<SupportedCurrency>("INR");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [aiFinderOpen, setAiFinderOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedItem[]>([]);
  const [affiliateRef, setAffiliateRef] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [userLoading, setUserLoading] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          user: AuthUserSummary | null;
          wishlistIds?: string[];
        };
        setUser(data.user);
        if (data.user && Array.isArray(data.wishlistIds)) {
          setWishlistIds(data.wishlistIds);
        }
      }
    } catch {
      // ignore offline
    } finally {
      setUserLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedCurr = localStorage.getItem(CURRENCY_KEY);
      if (savedCurr === "USD" || savedCurr === "INR") {
        setCurrencyState(savedCurr);
      }
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) {
        setCart(JSON.parse(savedCart));
      }
      const savedWish = localStorage.getItem(WISHLIST_KEY);
      if (savedWish) {
        setWishlistIds(JSON.parse(savedWish));
      }
      const savedRecent = localStorage.getItem(RECENT_KEY);
      if (savedRecent) {
        setRecentlyViewed(JSON.parse(savedRecent));
      }

      const params = new URLSearchParams(window.location.search);
      const refParam = params.get("ref");
      if (refParam && /^[a-zA-Z0-9_-]{3,32}$/.test(refParam)) {
        const upper = refParam.toUpperCase();
        localStorage.setItem(AFFILIATE_KEY, upper);
        setAffiliateRef(upper);
        fetch("/api/affiliate/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            referralCode: upper,
            landingPath: window.location.pathname,
          }),
        }).catch(() => {});
      } else {
        const savedRef = localStorage.getItem(AFFILIATE_KEY);
        if (savedRef) setAffiliateRef(savedRef);
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  const setCurrency = useCallback((c: SupportedCurrency) => {
    setCurrencyState(c);
    try {
      localStorage.setItem(CURRENCY_KEY, c);
      document.cookie = `yy_currency=${c};path=/;max-age=31536000;SameSite=Lax`;
    } catch {
      // ignore
    }
  }, []);

  const addToCart = useCallback((item: CartItem, openDrawer = true) => {
    setCart((prev) => {
      const exists = prev.some(
        (x) => x.id === item.id && x.kind === item.kind
      );
      if (exists) return prev;
      return [...prev, item];
    });
    if (openDrawer) setCartOpen(true);
  }, []);

  const removeFromCart = useCallback(
    (id: string, kind: "PRODUCT" | "BUNDLE") => {
      setCart((prev) =>
        prev.filter((x) => !(x.id === id && x.kind === kind))
      );
    },
    []
  );

  const clearCart = useCallback(() => {
    setCart([]);
    try {
      localStorage.removeItem(CART_KEY);
    } catch {
      // ignore
    }
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      const next = exists
        ? wishlistIds.filter((id) => id !== productId)
        : [...wishlistIds, productId];
      setWishlistIds(next);
      try {
        localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      if (user) {
        await fetch("/api/account/wishlist", {
          method: exists ? "DELETE" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        }).catch(() => {});
      }
    },
    [wishlistIds, user]
  );

  const recordView = useCallback((item: RecentlyViewedItem) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((x) => x.id !== item.id);
      const next = [item, ...filtered].slice(0, 8);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      currency,
      setCurrency,
      cart,
      addToCart,
      removeFromCart,
      clearCart,
      cartOpen,
      setCartOpen,
      aiFinderOpen,
      setAiFinderOpen,
      wishlistIds,
      toggleWishlist,
      recentlyViewed,
      recordView,
      affiliateRef,
      user,
      userLoading,
      refreshUser,
    }),
    [
      currency,
      setCurrency,
      cart,
      addToCart,
      removeFromCart,
      clearCart,
      cartOpen,
      aiFinderOpen,
      wishlistIds,
      toggleWishlist,
      recentlyViewed,
      recordView,
      affiliateRef,
      user,
      userLoading,
      refreshUser,
    ]
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
