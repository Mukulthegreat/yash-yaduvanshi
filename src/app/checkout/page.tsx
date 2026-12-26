"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Gift,
  Lock,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatMinorPrice, getProductPriceMinor } from "@/lib/currency";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function CheckoutInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { cart, clearCart, currency, setCurrency, user, affiliateRef } =
    useStore();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [provider, setProvider] = useState<"RAZORPAY" | "STRIPE">("RAZORPAY");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountMinor: number;
    description: string;
  } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  const [isGift, setIsGift] = useState(searchParams.get("gift") === "1");
  const [giftRecipientName, setGiftRecipientName] = useState("");
  const [giftRecipientEmail, setGiftRecipientEmail] = useState("");
  const [giftMessage, setGiftMessage] = useState("");
  const [recoveryConsent, setRecoveryConsent] = useState(true);

  const [gatewayHealth, setGatewayHealth] = useState<{
    razorpayCheckout: boolean;
    stripeCheckout: boolean;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
    }
  }, [user]);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: { integrations?: { razorpayCheckout: boolean; stripeCheckout: boolean } }) => {
        if (d.integrations) {
          setGatewayHealth(d.integrations);
        }
      })
      .catch(() => {});
  }, []);

  const subtotalMinor = useMemo(
    () => cart.reduce((sum, i) => sum + getProductPriceMinor(i, currency), 0),
    [cart, currency]
  );

  const subtotalInr = useMemo(
    () => cart.reduce((sum, i) => sum + i.priceInr, 0),
    [cart]
  );

  // Sync consent-checked abandoned cart snapshot when email is entered
  useEffect(() => {
    if (!recoveryConsent || !customerEmail.includes("@") || cart.length === 0) {
      return;
    }
    const timer = setTimeout(() => {
      fetch("/api/abandoned-carts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: customerEmail,
          currency,
          consentGiven: recoveryConsent,
          subtotalInr,
          items: cart.map((c) => ({
            productId: c.kind === "PRODUCT" ? c.id : undefined,
            bundleId: c.kind === "BUNDLE" ? c.id : undefined,
            title: c.title,
            priceInr: c.priceInr,
          })),
        }),
      }).catch(() => {});
    }, 900);
    return () => clearTimeout(timer);
  }, [customerEmail, recoveryConsent, cart, currency, subtotalInr]);

  const discountMinor = appliedCoupon?.discountMinor ?? 0;
  const totalMinor = Math.max(0, subtotalMinor - discountMinor);

  async function handleApplyCoupon() {
    if (!couponInput.trim()) return;
    setCouponMsg(null);
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponInput.trim(),
        subtotalInr,
        currency,
        subtotalMinor,
      }),
    });
    const data = (await res.json()) as {
      valid?: boolean;
      code?: string;
      discountMinor?: number;
      description?: string;
      error?: string;
    };
    if (res.ok && data.valid && data.code) {
      setAppliedCoupon({
        code: data.code,
        discountMinor: data.discountMinor || 0,
        description: data.description || "Coupon applied",
      });
      setCouponMsg(`Applied ${data.code}!`);
    } else {
      setAppliedCoupon(null);
      setCouponMsg(data.error || "Invalid coupon.");
    }
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const idempotencyKey = `chk-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 10)}`;

      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((c) => ({ kind: c.kind, id: c.id })),
          customerName,
          customerEmail,
          customerPhone: customerPhone || undefined,
          currency,
          provider: totalMinor === 0 ? "FREE" : provider,
          couponCode: appliedCoupon?.code || null,
          affiliateCode: affiliateRef,
          isGift,
          giftRecipientName: isGift ? giftRecipientName : null,
          giftRecipientEmail: isGift ? giftRecipientEmail : null,
          giftMessage: isGift ? giftMessage : null,
          idempotencyKey,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        mode?: string;
        orderId?: string;
        orderNumber?: string;
        razorpayOrderId?: string;
        keyId?: string;
        amountMinor?: number;
        currency?: string;
        checkoutUrl?: string;
        receiptSig?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || "Could not start checkout.");
      }

      if (data.mode === "FREE" || data.mode === "ALREADY_PAID") {
        clearCart();
        router.push(
          `/orders/${data.orderNumber}/confirmation?sig=${encodeURIComponent(
            data.receiptSig || ""
          )}`
        );
        return;
      }

      if (data.mode === "STRIPE" && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      if (data.mode === "RAZORPAY" && data.razorpayOrderId && data.keyId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          throw new Error("Could not load Razorpay checkout SDK.");
        }

        const rzp = new window.Razorpay({
          key: data.keyId,
          amount: data.amountMinor,
          currency: data.currency,
          name: "Yash Yaduvanshi",
          description: `Digital Order ${data.orderNumber}`,
          order_id: data.razorpayOrderId,
          prefill: {
            name: customerName,
            email: customerEmail,
            contact: customerPhone,
          },
          theme: { color: "#2563eb" },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: data.orderId,
                ...response,
              }),
            });
            const verifyData = (await verifyRes.json()) as {
              ok?: boolean;
              orderNumber?: string;
              receiptSig?: string;
              error?: string;
            };
            if (verifyRes.ok && verifyData.ok) {
              clearCart();
              router.push(
                `/orders/${verifyData.orderNumber}/confirmation?sig=${encodeURIComponent(
                  verifyData.receiptSig || ""
                )}`
              );
            } else {
              setErrorMsg(
                verifyData.error || "Payment verification failed on server."
              );
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => setSubmitting(false),
          },
        });
        rzp.open();
        return;
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Checkout failed.");
      setSubmitting(false);
    }
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-10">
          <h1 className="text-2xl font-bold text-white">Your cart is empty</h1>
          <p className="mt-2 text-sm text-slate-400">
            Add at least one e-book or bundle before proceeding to checkout.
          </p>
          <Link
            href="/store"
            className="mt-6 inline-block rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-sm font-semibold text-white"
          >
            Explore Store
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="border-b border-white/10 pb-6">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">
          Secure Checkout
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Guest checkout supported • Instant watermarked PDF delivery after server verification.
        </p>
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="mt-8 grid gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7">
          {/* Customer Details */}
          <div className="glass-panel space-y-4 rounded-3xl p-6">
            <h2 className="text-lg font-bold text-white">
              1. Buyer Details {user ? "(Signed In)" : "(Guest Checkout)"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-300">Full Name</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">
                  Delivery Email
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-300">
                Phone / WhatsApp (Optional, for Razorpay UPI prefill)
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={recoveryConsent}
                onChange={(e) => setRecoveryConsent(e.target.checked)}
                className="rounded border-white/20"
              />
              Allow helpful cart reminder email if checkout is interrupted (unsubscribe anytime).
            </label>
          </div>

          {/* Gift An E-Book */}
          <div className="glass-panel rounded-3xl p-6">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span className="flex items-center gap-2.5 text-sm font-bold text-white">
                <Gift className="h-5 w-5 text-purple-400" />
                Gift This Order to Someone Else
              </span>
              <input
                type="checkbox"
                checked={isGift}
                onChange={(e) => setIsGift(e.target.checked)}
                className="h-4 w-4 accent-purple-500"
              />
            </label>

            {isGift && (
              <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required={isGift}
                    value={giftRecipientName}
                    onChange={(e) => setGiftRecipientName(e.target.value)}
                    placeholder="Recipient Name"
                    className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white"
                  />
                  <input
                    type="email"
                    required={isGift}
                    value={giftRecipientEmail}
                    onChange={(e) => setGiftRecipientEmail(e.target.value)}
                    placeholder="Recipient Email"
                    className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white"
                  />
                </div>
                <textarea
                  rows={2}
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="Optional personal gift note..."
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white"
                />
              </div>
            )}
          </div>

          {/* Payment Method */}
          {totalMinor > 0 && (
            <div className="glass-panel space-y-4 rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">
                  2. Payment Method
                </h2>
                <div className="flex rounded-xl border border-white/10 bg-white/5 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setCurrency("INR")}
                    className={`rounded-lg px-2.5 py-1 ${
                      currency === "INR" ? "bg-blue-600 text-white" : "text-slate-400"
                    }`}
                  >
                    INR (₹)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrency("USD")}
                    className={`rounded-lg px-2.5 py-1 ${
                      currency === "USD" ? "bg-blue-600 text-white" : "text-slate-400"
                    }`}
                  >
                    USD ($)
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setProvider("RAZORPAY")}
                  className={`rounded-2xl border p-4 text-left transition ${
                    provider === "RAZORPAY"
                      ? "border-sky-400 bg-blue-600/15"
                      : "border-white/10 bg-white/[0.02]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">
                      Razorpay (India & UPI)
                    </span>
                    <CreditCard className="h-4 w-4 text-sky-400" />
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    UPI, RuPay/Visa/Mastercard, NetBanking
                  </p>
                  {gatewayHealth && !gatewayHealth.razorpayCheckout && (
                    <p className="mt-2 text-[11px] text-amber-300">
                      API keys not set in .env yet
                    </p>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setProvider("STRIPE")}
                  className={`rounded-2xl border p-4 text-left transition ${
                    provider === "STRIPE"
                      ? "border-purple-400 bg-purple-600/15"
                      : "border-white/10 bg-white/[0.02]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">
                      Stripe (International)
                    </span>
                    <Lock className="h-4 w-4 text-purple-400" />
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Global Cards (USD / International Checkout)
                  </p>
                  {gatewayHealth && !gatewayHealth.stripeCheckout && (
                    <p className="mt-2 text-[11px] text-amber-300">
                      Optional — configure STRIPE keys in .env
                    </p>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary & Place Order */}
        <div className="lg:col-span-5">
          <div className="glass-panel sticky top-24 rounded-3xl p-6">
            <h2 className="text-lg font-bold text-white">Order Summary</h2>
            <ul className="mt-4 space-y-2.5 border-b border-white/10 pb-4 text-xs">
              {cart.map((item) => (
                <li
                  key={`${item.kind}-${item.id}`}
                  className="flex justify-between gap-2 text-slate-200"
                >
                  <span className="truncate">{item.title}</span>
                  <span className="shrink-0 font-semibold text-white">
                    {formatMinorPrice(getProductPriceMinor(item, currency), currency)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Coupon */}
            <div className="mt-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code (e.g. YASH15)"
                    className="w-full rounded-xl border border-white/15 bg-white/5 py-2 pr-3 pl-8 text-xs uppercase text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15"
                >
                  Apply
                </button>
              </div>
              {couponMsg && (
                <p className="mt-1.5 text-xs text-sky-300">{couponMsg}</p>
              )}
            </div>

            <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal</span>
                <span>{formatMinorPrice(subtotalMinor, currency)}</span>
              </div>
              {discountMinor > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span>-{formatMinorPrice(discountMinor, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-white/10 pt-2 text-lg font-bold text-white">
                <span>Total</span>
                <span>{formatMinorPrice(totalMinor, currency)}</span>
              </div>
            </div>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4 text-sm font-bold text-white shadow-xl shadow-blue-600/25 transition hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? (
                "Processing..."
              ) : totalMinor === 0 ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Complete Free Order
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" /> Pay{" "}
                  {formatMinorPrice(totalMinor, currency)} Securely
                </>
              )}
            </button>

            <p className="mt-3 text-center text-[11px] text-slate-400">
              Payment signatures are verified server-side. We never simulate fake payments.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 text-sm text-slate-400">
          Loading secure checkout...
        </div>
      }
    >
      <CheckoutInner />
    </Suspense>
  );
}
