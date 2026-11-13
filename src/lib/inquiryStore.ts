import 'server-only';
import { Pool } from 'pg';

let pool: Pool | null = null;

function getPool() {
  const raw = process.env.WEBSITE_DB_URL;
  if (!raw) return null;
  if (!pool) {
    const u = new URL(raw);
    pool = new Pool({
      host: u.hostname,
      port: Number(u.port) || 5432,
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      database: u.pathname.slice(1),
      ssl: { rejectUnauthorized: true, servername: u.hostname },
      max: 2,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
    });
    pool.on('error', (e) => console.error('website db pool error', e.message));
  }
  return pool;
}

export const inquiriesConfigured = () => Boolean(process.env.WEBSITE_DB_URL);

export type InquiryRow = {
  kind: 'contact' | 'rfq' | 'service' | 'consultation' | 'callback' | 'newsletter';
  reference?: string | null;
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  subject?: string | null;
  page?: string | null;
  data: Record<string, unknown>;
};

export async function saveInquiry(r: InquiryRow): Promise<'ok' | 'duplicate' | 'error'> {
  const db = getPool();
  if (!db) return 'error';
  try {
    await db.query(
      `insert into website.inquiries (kind, reference, full_name, email, phone, company, subject, data, page)
       values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)`,
      [r.kind, r.reference ?? null, r.fullName ?? null, r.email ?? null, r.phone ?? null, r.company ?? null, r.subject ?? null, JSON.stringify(r.data), r.page ?? null]
    );
    return 'ok';
  } catch (e) {
    if ((e as { code?: string }).code === '23505') return 'duplicate';
    console.error('inquiry store error:', e instanceof Error ? e.message : e);
    return 'error';
  }
}
