type BucketEntry = {
  timestamps: number[];
};

const globalRateLimiter = globalThis as unknown as {
  __yashRateLimitStore?: Map<string, BucketEntry>;
};

const store =
  globalRateLimiter.__yashRateLimitStore ??
  (globalRateLimiter.__yashRateLimitStore = new Map<string, BucketEntry>());

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function checkRateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;

  // Periodic cleanup if map grows
  if (store.size > 5000) {
    for (const [k, entry] of store.entries()) {
      const active = entry.timestamps.filter((t) => t > cutoff);
      if (active.length === 0) store.delete(k);
      else entry.timestamps = active;
    }
  }

  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

  if (entry.timestamps.length >= limit) {
    const oldest = entry.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    store.set(key, entry);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  return {
    allowed: true,
    remaining: Math.max(0, limit - entry.timestamps.length),
    retryAfterSeconds: 0,
  };
}
