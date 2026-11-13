import { getNode, type ChatAction } from './knowledge';

export const MAX_INPUT = 300;
export const MAX_TEXT = 1500;
export const MAX_STORED = 60000;

const ROUTES = new Set([
  '',
  'homepage',
  'products',
  'genset-fit',
  '3d-explorer',
  'contact',
  'privacy',
  'terms',
  'cookies',
  'disclaimer',
]);

const PATH = /^\/([a-z0-9-]*)(\?[a-z0-9=&_-]{0,80})?(#[a-z0-9-]{0,40})?$/i;

export function isSafePath(href: unknown): href is string {
  if (typeof href !== 'string' || href.length > 120 || href.startsWith('//')) return false;
  const m = PATH.exec(href);
  return !!m && ROUTES.has(m[1].toLowerCase());
}

const label = (v: unknown) => (typeof v === 'string' && v.length > 0 && v.length <= 60 ? v : null);

export function cleanAction(a: unknown): ChatAction | null {
  if (!a || typeof a !== 'object') return null;
  const o = a as Record<string, unknown>;
  const l = label(o.label);
  if (!l) return null;
  switch (o.kind) {
    case 'link':
      return isSafePath(o.href) ? { kind: 'link', label: l, href: o.href } : null;
    case 'whatsapp':
      if (o.text !== undefined && (typeof o.text !== 'string' || o.text.length > 200)) return null;
      return { kind: 'whatsapp', label: l, text: o.text as string | undefined };
    case 'call':
      return { kind: 'call', label: l };
    case 'callback':
      return { kind: 'callback', label: l };
    case 'datasheets':
      return { kind: 'datasheets', label: l };
    default:
      return null;
  }
}

export interface StoredMsg {
  id: number;
  from: 'bot' | 'user';
  text: string;
  topic?: string;
  next?: string[];
  actions?: ChatAction[];
}

export function cleanMessages(raw: unknown): StoredMsg[] | null {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > 60) return null;
  const out: StoredMsg[] = [];
  for (const m of raw) {
    if (!m || typeof m !== 'object') return null;
    const o = m as Record<string, unknown>;
    if (o.from !== 'bot' && o.from !== 'user') return null;
    if (typeof o.text !== 'string' || o.text.length === 0 || o.text.length > MAX_TEXT) return null;
    if (typeof o.id !== 'number' || !Number.isInteger(o.id) || o.id < 0 || o.id > 1e9) return null;
    const msg: StoredMsg = { id: o.id, from: o.from, text: o.text };
    if (o.from === 'bot') {
      if (o.topic !== undefined) {
        if (typeof o.topic !== 'string' || !getNode(o.topic)) return null;
        msg.topic = o.topic;
      }
      if (o.next !== undefined) {
        if (!Array.isArray(o.next) || o.next.length > 12) return null;
        const ids = o.next.filter((x): x is string => typeof x === 'string' && !!getNode(x));
        if (ids.length !== o.next.length) return null;
        msg.next = ids;
      }
      if (o.actions !== undefined) {
        if (!Array.isArray(o.actions) || o.actions.length > 8) return null;
        const acts = o.actions.map(cleanAction);
        if (acts.some((a) => a === null)) return null;
        msg.actions = acts as ChatAction[];
      }
    }
    out.push(msg);
  }
  return out;
}
