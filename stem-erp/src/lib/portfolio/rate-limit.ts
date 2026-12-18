interface RateLimitBucket {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const buckets = new Map<string, RateLimitBucket>();

export const PORTFOLIO_RATE_LIMITS = {
  chatPerUserPerHour: Number(process.env.PORTFOLIO_CHAT_LIMIT_PER_HOUR ?? 30),
  scorecardPerTeamPerDay: Number(
    process.env.PORTFOLIO_SCORECARD_LIMIT_PER_DAY ?? 15
  ),
} as const;

export function checkPortfolioRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
  nowMs?: number;
}): RateLimitResult {
  const { key, limit, windowMs, nowMs = Date.now() } = params;
  const cutoff = nowMs - windowMs;
  const existing = buckets.get(key) ?? { timestamps: [] };
  const valid = existing.timestamps.filter((ts) => ts > cutoff);

  if (valid.length >= limit) {
    const oldest = valid[0] ?? nowMs;
    const retryAfterMs = Math.max(1000, oldest + windowMs - nowMs);
    buckets.set(key, { timestamps: valid });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  valid.push(nowMs);
  buckets.set(key, { timestamps: valid });

  return {
    allowed: true,
    remaining: Math.max(0, limit - valid.length),
    retryAfterSeconds: 0,
  };
}

export function resetPortfolioRateLimitsForTests(): void {
  buckets.clear();
}
