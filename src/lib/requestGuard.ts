import 'server-only';
import type { NextRequest } from 'next/server';

export function trustedIp(req: NextRequest): string {
  if (process.env.VERCEL) {
    return (req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || 'unknown').split(',')[0].trim();
  }
  if (process.env.RENDER || process.env.K_SERVICE) {
    const hops = (req.headers.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean);
    return hops[hops.length - 1] || 'unknown';
  }
  return 'direct';
}

export function makeLimiter(perKey: number, windowMs: number, globalPerMinute: number) {
  const hits = new Map<string, number[]>();
  let globalStart = Date.now();
  let globalCount = 0;
  return function limited(key: string): number {
    const now = Date.now();
    if (now - globalStart > 60_000) { globalStart = now; globalCount = 0; }
    if (++globalCount > globalPerMinute) return 60;
    const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (list.length >= perKey) { hits.set(key, list); return Math.ceil((windowMs - (now - list[0])) / 1000); }
    list.push(now);
    hits.delete(key);
    hits.set(key, list);
    while (hits.size > 5000) hits.delete(hits.keys().next().value as string);
    return 0;
  };
}
