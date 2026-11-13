import { NextResponse, type NextRequest } from 'next/server';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { saveInquiry } from '@/lib/inquiryStore';
import { makeLimiter, trustedIp } from '@/lib/requestGuard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 20000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 5;
const MIN_FILL_MS = 2000;
const MAX_FILL_MS = 24 * 60 * 60 * 1000;
const B32 = 'ABCDEFGHJKMNPQRSTVWXYZ0123456789';


const clean = (max: number) =>
  z.string().transform((s) =>
    s
      .replace(/<[^>]*>/g, '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim()
      .slice(0, max)
  );

const line = (max: number) =>
  clean(max).transform((s) => s.replace(/[\r\n\t]+/g, ' ').slice(0, max));

const Payload = z
  .object({
    kind: z.enum(['contact', 'rfq']),
    department: line(40).default(''),
    inquiryType: line(40).default(''),
    organizationType: line(60).default(''),
    fullName: line(120).pipe(z.string().min(2, 'Please enter your name.')),
    email: line(160).pipe(z.string().email('Please enter a valid email address.')),
    phone: line(40).default(''),
    company: line(160).default(''),
    designation: line(120).default(''),
    country: line(80).default(''),
    subject: line(200).default(''),
    message: clean(4000).pipe(z.string().min(5, 'Please add a short message.')),
    urgency: line(20).default('normal'),
    preferredContact: line(20).default('email'),
    website: z.string().max(300).default(''),
    startedAt: z.number().int().nonnegative(),
  })
  .strict();

type Inquiry = z.infer<typeof Payload>;

function reference() {
  const bytes = randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) code += B32[bytes[i] % B32.length];
  return `MX-RFQ-${new Date().getFullYear()}-${code}`;
}

const clientIp = trustedIp;
const limited = makeLimiter(MAX_HITS, WINDOW_MS, 30);
const mailLimited = makeLimiter(1, 60 * 60 * 1000, 20);

function dossier(ref: string, d: Inquiry) {
  return [
    `Reference: ${ref}`,
    `Type: ${d.kind === 'rfq' ? 'Request for quotation' : 'Inquiry'}`,
    `Department: ${d.department || '-'}`,
    `Inquiry type: ${d.inquiryType || '-'}`,
    `Organisation type: ${d.organizationType || '-'}`,
    `Name: ${d.fullName}`,
    `Designation: ${d.designation || '-'}`,
    `Company: ${d.company || '-'}`,
    `Email: ${d.email}`,
    `Phone: ${d.phone || '-'}`,
    `Country: ${d.country || '-'}`,
    `Urgency: ${d.urgency}`,
    `Preferred contact: ${d.preferredContact}`,
    `Subject: ${d.subject || '-'}`,
    '',
    d.message,
  ].join('\n');
}

async function store(ref: string, d: Inquiry) {
  const { website: _trap, startedAt: _t, ...data } = d;
  const out = await saveInquiry({
    kind: d.kind,
    reference: ref,
    fullName: d.fullName,
    email: d.email,
    phone: d.phone,
    company: d.company,
    subject: d.subject,
    data,
  });
  return out === 'ok';
}

async function notify(ref: string, d: Inquiry) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.RFQ_NOTIFY_TO;
  const from = process.env.RFQ_FROM;
  if (!key || !to || !from) return false;
  const send = (body: Record<string, unknown>) =>
    fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
  try {
    const team = await send({
      from,
      to: to.split(',').map((s) => s.trim()),
      reply_to: d.email,
      subject: `${ref} · ${d.subject || 'Website inquiry'}`,
      text: dossier(ref, d),
    });
    if (!mailLimited(d.email.toLowerCase())) await send({
      from,
      to: [d.email],
      subject: `We received your request · ${ref}`,
      text: `Thank you for contacting Green Boy.\n\nYour engineering inquiry reference is ${ref}. A Green Boy engineer will reply within the response time listed for the department you chose.\n\nGreen Boy India\nMadras Export Processing Zone, Tambaram, Chennai 600045, India`,
    });
    return team.ok;
  } catch (e) {
    console.error('RFQ notify error:', e instanceof Error ? e.message : e);
    return false;
  }
}

const json = (body: Record<string, unknown>, status: number, headers?: Record<string, string>) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

export async function POST(req: NextRequest) {
  if (req.headers.get('sec-fetch-site') === 'cross-site') {
    return json({ ok: false, error: 'Forbidden origin.' }, 403);
  }
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (origin && host) {
    try {
      if (new URL(origin).host !== host)
        return json({ ok: false, error: 'Forbidden origin.' }, 403);
    } catch {
      return json({ ok: false, error: 'Forbidden origin.' }, 403);
    }
  }
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) {
    return json({ ok: false, error: 'Unsupported content type.' }, 415);
  }
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return json({ ok: false, error: 'Request too large.' }, 413);

  const wait = limited(clientIp(req));
  if (wait) {
    return json(
      { ok: false, error: 'Too many requests. Please try again in a few minutes.' },
      429,
      { 'Retry-After': String(wait) }
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'Invalid request.' }, 400);
  }
  const parsed = Payload.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.issues.find(
      (i) => i.code === 'custom' || i.code === 'too_small' || i.code === 'invalid_format'
    )?.message;
    return json({ ok: false, error: msg || 'Please check the form and try again.' }, 400);
  }
  const data = parsed.data;
  const ref = reference();

  if (data.website) return json({ ok: true, reference: ref }, 201);
  const elapsed = Date.now() - data.startedAt;
  if (elapsed < MIN_FILL_MS || elapsed > MAX_FILL_MS) {
    return json(
      { ok: false, error: 'Please take a moment to check your details, then send again.' },
      400
    );
  }

  const [stored, mailed] = await Promise.all([store(ref, data), notify(ref, data)]);
  if (!stored && !mailed) {
    return json(
      {
        ok: false,
        fallback: true,
        error: 'Online submissions are not connected yet. Please email support@greenboy.co.in.',
      },
      503
    );
  }
  return json({ ok: true, reference: ref }, 201);
}
