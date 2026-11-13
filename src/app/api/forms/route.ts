import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { saveInquiry } from '@/lib/inquiryStore';
import { makeLimiter, trustedIp } from '@/lib/requestGuard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 20000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 8;

const text = (max: number) =>
  z
    .string()
    .max(max * 2)
    .transform((s) =>
      s
        .replace(/<[^>]*>/g, '')
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .trim()
        .slice(0, max)
    );
const opt = (max: number) => text(max).optional().default('');
const email = text(160).pipe(z.string().email('Please enter a valid email address.'));

const Payload = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('service'),
    companyName: text(160),
    contactPerson: text(120).pipe(z.string().min(2, 'Please enter your name.')),
    email,
    phone: opt(40),
    serviceCategory: opt(80),
    projectDetails: text(4000).pipe(z.string().min(5, 'Please add a few project details.')),
    timeline: opt(80),
    budget: opt(80),
  }),
  z.object({
    kind: z.literal('consultation'),
    name: text(120).pipe(z.string().min(2, 'Please enter your name.')),
    email,
    phone: opt(40),
    company: opt(160),
    expertise: opt(120),
    message: text(4000).pipe(z.string().min(5, 'Please add a short message.')),
  }),
  z.object({
    kind: z.literal('callback'),
    name: text(120).pipe(z.string().min(2, 'Please enter your name.')),
    phone: text(40).pipe(z.string().min(6, 'Please enter a phone number.')),
    topic: opt(120),
    preferredTime: opt(80),
    note: opt(1000),
    page: opt(200).transform((p) => (/^\/(?![/\\])[\w\-./#?=&%]*$/.test(p) ? p : '')),
  }),
  z.object({ kind: z.literal('newsletter'), email }),
]);

const clientIp = trustedIp;
const limiter = makeLimiter(MAX_HITS, WINDOW_MS, 60);
const limited = (ip: string) => limiter(ip) > 0;

const json = (body: Record<string, unknown>, status: number) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: NextRequest) {
  if (req.headers.get('sec-fetch-site') === 'cross-site') return json({ ok: false, error: 'Forbidden origin.' }, 403);
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return json({ ok: false, error: 'Forbidden origin.' }, 403);
    } catch {
      return json({ ok: false, error: 'Forbidden origin.' }, 403);
    }
  }
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) return json({ ok: false, error: 'Unsupported content type.' }, 415);
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return json({ ok: false, error: 'Request too large.' }, 413);
  if (limited(clientIp(req))) return json({ ok: false, error: 'Too many requests. Please try again in a few minutes.' }, 429);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'Invalid request.' }, 400);
  }
  const parsed = Payload.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.issues.find((i) => i.code === 'custom' || i.code === 'too_small' || i.code === 'invalid_format')?.message;
    return json({ ok: false, error: msg || 'Please check the form and try again.' }, 400);
  }
  const d = parsed.data;
  const row =
    d.kind === 'service'
      ? { kind: d.kind, fullName: d.contactPerson, email: d.email, phone: d.phone, company: d.companyName, subject: d.serviceCategory, data: d }
      : d.kind === 'consultation'
        ? { kind: d.kind, fullName: d.name, email: d.email, phone: d.phone, company: d.company, subject: d.expertise, data: d }
        : d.kind === 'callback'
          ? { kind: d.kind, fullName: d.name, phone: d.phone, subject: d.topic, page: d.page, data: d }
          : { kind: d.kind, email: d.email, data: d };
  const out = await saveInquiry(row);
  if (out === 'duplicate') return json({ ok: true }, 201);
  if (out === 'error') return json({ ok: false, error: 'The form could not be sent right now. Please email support@greenboy.co.in.' }, 503);
  return json({ ok: true }, 201);
}
