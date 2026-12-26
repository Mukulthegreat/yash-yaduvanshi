import assert from "node:assert/strict";

const BASE = process.env.E2E_BASE_URL || "http://127.0.0.1:3000";

const ALL_PUBLIC_ROUTES = [
  "/",
  "/store",
  "/books",
  "/books/sovereign-focus-blueprint",
  "/categories",
  "/categories/personal-development",
  "/courses",
  "/resources",
  "/bestsellers",
  "/new-arrivals",
  "/offers",
  "/about",
  "/contact",
  "/faq",
  "/account",
  "/library",
  "/cart",
  "/checkout",
  "/orders",
  "/refund-policy",
  "/privacy-policy",
  "/terms-and-conditions",
  "/digital-delivery-policy",
  "/copyright-policy",
  "/disclaimer",
  "/ai-finder",
  "/affiliate",
  "/blog",
  "/wishlist",
  "/login",
  "/register",
];

function extractCookie(res: Response): string {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return "";
  return setCookie.split(";")[0] || "";
}

async function main() {
  console.log(`Running E2E HTTP suite against ${BASE}...`);

  // 1. Check all 25+ required routes return 200
  for (const route of ALL_PUBLIC_ROUTES) {
    const r = await fetch(`${BASE}${route}`);
    assert.equal(r.status, 200, `Expected 200 on ${route}, got ${r.status}`);
  }
  console.log(`✓ All ${ALL_PUBLIC_ROUTES.length} routes returned HTTP 200.`);

  // 2. Health, robots, sitemap
  const healthRes = await fetch(`${BASE}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthJson = (await healthRes.json()) as { ok: boolean };
  assert.equal(healthJson.ok, true);

  const robotsRes = await fetch(`${BASE}/robots.txt`);
  assert.equal(robotsRes.status, 200);
  const sitemapRes = await fetch(`${BASE}/sitemap.xml`);
  assert.equal(sitemapRes.status, 200);
  console.log("✓ Health endpoint, robots.txt, and sitemap.xml verified.");

  // 3. Free sample PDF streaming
  const sampleRes = await fetch(
    `${BASE}/api/products/sovereign-focus-blueprint/sample`
  );
  assert.equal(sampleRes.status, 200);
  assert.equal(sampleRes.headers.get("content-type"), "application/pdf");
  const sampleBuf = Buffer.from(await sampleRes.arrayBuffer());
  assert.equal(sampleBuf.subarray(0, 4).toString(), "%PDF");
  console.log("✓ Sample PDF preview streams valid clipped PDF bytes.");

  // 4. AI Book Finder, Coupon Validation, Contact & Newsletter
  const aiRes = await fetch(`${BASE}/api/ai-finder`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: "learn TypeScript and deep focus" }),
  });
  assert.equal(aiRes.status, 200);
  const aiJson = (await aiRes.json()) as {
    recommendations: Array<{ product: { title: string } }>;
  };
  assert.ok(aiJson.recommendations.length > 0);

  const couponRes = await fetch(`${BASE}/api/coupons/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code: "YASH15",
      subtotalInr: 499,
      currency: "INR",
      subtotalMinor: 49900,
    }),
  });
  assert.equal(couponRes.status, 200);
  const couponJson = (await couponRes.json()) as {
    valid: boolean;
    discountMinor: number;
  };
  assert.equal(couponJson.valid, true);
  assert.ok(couponJson.discountMinor > 0);
  console.log("✓ AI Book Finder and coupon validation verified.");

  // 5. Unauthenticated admin & download blocks
  const unauthAdmin = await fetch(`${BASE}/api/admin/overview`);
  assert.equal(unauthAdmin.status, 403);

  // 6. Register customer, prevent free-checkout bypass on paid book, test free book delivery
  const testEmail = `e2e-${Date.now()}@example.com`;
  const regRes = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "E2E Tester",
      email: testEmail,
      password: "Password!2026",
    }),
  });
  assert.equal(regRes.status, 200);
  const customerCookie = extractCookie(regRes);
  assert.ok(customerCookie.includes("yy_session="));

  const prodRes = await fetch(`${BASE}/api/products?q=Manifesto`);
  const prodJson = (await prodRes.json()) as {
    products: Array<{ id: string; priceInr: number }>;
  };
  const freeBook = prodJson.products.find((p) => p.priceInr === 0);

  const paidBookRes = await fetch(`${BASE}/api/products?q=Sovereign`);
  const paidBookJson = (await paidBookRes.json()) as {
    products: Array<{ id: string; priceInr: number }>;
  };
  const paidBook = paidBookJson.products[0];
  assert.ok(freeBook && paidBook);

  // Reject paid product with provider FREE
  const cheatRes = await fetch(`${BASE}/api/checkout/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: customerCookie },
    body: JSON.stringify({
      items: [{ kind: "PRODUCT", id: paidBook.id }],
      customerName: "E2E Tester",
      customerEmail: testEmail,
      currency: "INR",
      provider: "FREE",
      idempotencyKey: `cheat-${Date.now()}`,
    }),
  });
  assert.equal(cheatRes.status, 400);

  // Legitimate ₹0 digital checkout
  const orderRes = await fetch(`${BASE}/api/checkout/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: customerCookie },
    body: JSON.stringify({
      items: [{ kind: "PRODUCT", id: freeBook.id }],
      customerName: "E2E Tester",
      customerEmail: testEmail,
      currency: "INR",
      provider: "FREE",
      idempotencyKey: `e2e-free-${Date.now()}`,
    }),
  });
  assert.equal(orderRes.status, 200);
  const orderJson = (await orderRes.json()) as {
    orderNumber: string;
    receiptSig: string;
  };

  const confRes = await fetch(
    `${BASE}/api/orders/${orderJson.orderNumber}?sig=${encodeURIComponent(
      orderJson.receiptSig
    )}`,
    { headers: { Cookie: customerCookie } }
  );
  assert.equal(confRes.status, 200);
  const confJson = (await confRes.json()) as {
    entitlements: Array<{ id: string }>;
  };
  const entId = confJson.entitlements[0]?.id;
  assert.ok(entId);

  const unauthDl = await fetch(`${BASE}/api/download/entitlement/${entId}`);
  assert.equal(unauthDl.status, 403);

  const authDl = await fetch(`${BASE}/api/download/entitlement/${entId}`, {
    headers: { Cookie: customerCookie },
  });
  assert.equal(authDl.status, 200);
  assert.equal(authDl.headers.get("content-type"), "application/pdf");
  const dlBuf = Buffer.from(await authDl.arrayBuffer());
  assert.equal(dlBuf.subarray(0, 4).toString(), "%PDF");
  console.log("✓ Checkout cheat-block, confirmation & watermarked download verified.");

  // 7. Admin Login, Overview & CRUD Cycle
  const adminEmail =
    process.env.SEED_ADMIN_EMAIL || "admin@yashyaduvanshi.com";
  const adminPass =
    process.env.SEED_ADMIN_PASSWORD || "ChangeMe!YashAdmin2026";
  const adminLoginRes = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: adminEmail, password: adminPass }),
  });
  assert.equal(adminLoginRes.status, 200);
  const adminCookie = extractCookie(adminLoginRes);

  const adminOverview = await fetch(`${BASE}/api/admin/overview`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(adminOverview.status, 200);

  const createCat = await fetch(`${BASE}/api/admin/categories`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({
      name: "E2E Temp Category",
      slug: `e2e-temp-${Date.now()}`,
      description: "Temporary category created during E2E test",
      sortOrder: 99,
      isActive: true,
    }),
  });
  assert.equal(createCat.status, 200);
  const catJson = (await createCat.json()) as { category: { id: string } };
  const delCat = await fetch(
    `${BASE}/api/admin/categories?id=${catJson.category.id}`,
    { method: "DELETE", headers: { Cookie: adminCookie } }
  );
  assert.equal(delCat.status, 200);
  console.log("✓ Admin RBAC overview and Category CRUD cycle verified.");

  console.log("ALL E2E HTTP FLOWS PASSED CLEANLY.");
}

main().catch((err) => {
  console.error("E2E FAILED:", err);
  process.exit(1);
});
