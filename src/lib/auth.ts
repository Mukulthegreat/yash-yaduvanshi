import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { sessions, users } from "@/db/schema";
import { generateSecureToken, sha256 } from "./security";

export const SESSION_COOKIE_NAME = "yy_session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export type SafeUser = {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "AFFILIATE" | "ADMIN";
  emailVerifiedAt: Date | null;
  phone: string | null;
  preferredCurrency: "INR" | "USD";
  marketingOptIn: boolean;
  status: string;
  createdAt: Date;
};

export async function createUserSession(
  userId: string,
  meta?: { ipAddress?: string; userAgent?: string }
): Promise<string> {
  const db = await ensureDbReady();
  const rawToken = generateSecureToken(32);
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await db.insert(sessions).values({
    userId,
    tokenHash,
    expiresAt,
    ipAddress: meta?.ipAddress ?? null,
    userAgent: meta?.userAgent?.slice(0, 300) ?? null,
  });

  const isHttpsSite = Boolean(
    process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://")
  );
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsSite,
    path: "/",
    expires: expiresAt,
  });

  return rawToken;
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const db = await ensureDbReady();
    const tokenHash = sha256(rawToken);
    const now = new Date();

    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        emailVerifiedAt: users.emailVerifiedAt,
        phone: users.phone,
        preferredCurrency: users.preferredCurrency,
        marketingOptIn: users.marketingOptIn,
        status: users.status,
        createdAt: users.createdAt,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(
        and(
          eq(sessions.tokenHash, tokenHash),
          gt(sessions.expiresAt, now),
          eq(users.status, "ACTIVE")
        )
      )
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    return {
      ...row,
      role: (row.role as SafeUser["role"]) || "CUSTOMER",
      preferredCurrency: row.preferredCurrency === "USD" ? "USD" : "INR",
    };
  } catch {
    return null;
  }
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    try {
      const db = await ensureDbReady();
      await db.delete(sessions).where(eq(sessions.tokenHash, sha256(rawToken)));
    } catch {
      // ignore db cleanup failures on logout
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function requireAuthenticatedUser(): Promise<SafeUser | null> {
  return getCurrentUser();
}

export async function requireAdminUser(): Promise<SafeUser | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}
