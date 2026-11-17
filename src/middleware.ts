import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { maintenanceOn, maintenanceResponse } from '@/lib/maintenance';

const METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const POST_ROUTES = new Set(['/api/rfq', '/api/forms']);
const PROBE =
  /(^|\/)(\.(?!well-known)[^/]+|wp-[^/]*|xmlrpc|phpmyadmin|pma|cgi-bin|server-status|vendor\/phpunit)(\/|$)|\.(php\d?|aspx?|jsp|cgi|env|ini|bak|sql|sqlite|log|ya?ml|config|swp)$/i;
const HOST = /^[a-z0-9.-]+(:\d{1,5})?$/i;
const CANONICAL_HOST = 'www.greenboy.co.in';

const SHOWCASE_HOST = 'site.greenboy.co.in';
const OWNER_COOKIE = 'gb_owner';

async function ownerToken(key: string) {
  const data = new TextEncoder().encode(`greenboy-owner:${key}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const postable = request.method === 'POST' && POST_ROUTES.has(pathname);
  if (!METHODS.has(request.method) && !postable) {
    return new NextResponse(null, { status: 405, headers: { Allow: 'GET, HEAD, OPTIONS' } });
  }

  if (PROBE.test(pathname)) {
    return new NextResponse(null, { status: 404 });
  }

  const proto = request.headers.get('x-forwarded-proto');
  const host = request.headers.get('host');

  if (
    process.env.NODE_ENV === 'production' &&
    proto === 'http' &&
    host &&
    HOST.test(host) &&
    !host.startsWith('localhost')
  ) {
    return NextResponse.redirect(`https://${host}${pathname}${search}`, 301);
  }

  if (
    process.env.NODE_ENV === 'production' &&
    host &&
    host !== CANONICAL_HOST &&
    host === 'greenboy.co.in'
  ) {
    return NextResponse.redirect(`https://${CANONICAL_HOST}${pathname}${search}`, 308);
  }

  const showcase = host === SHOWCASE_HOST;

  if (maintenanceOn() && !showcase) {
    const key = process.env.OWNER_ACCESS_KEY || '';
    const token = key ? await ownerToken(key) : '';
    if (pathname === '/owner-access') {
      const url = request.nextUrl.clone();
      url.pathname = '/';
      url.search = '';
      if (request.nextUrl.searchParams.get('exit') === '1') {
        const res = NextResponse.redirect(url, 303);
        res.cookies.delete(OWNER_COOKIE);
        return res;
      }
      const given = request.nextUrl.searchParams.get('key') || '';
      if (key && (await ownerToken(given)) === token) {
        const res = NextResponse.redirect(url, 303);
        res.cookies.set(OWNER_COOKIE, token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          path: '/',
          maxAge: 60 * 60 * 24 * 30,
        });
        res.headers.set('Cache-Control', 'no-store');
        return res;
      }
      return maintenanceResponse(request.method);
    }
    const cookie = request.cookies.get(OWNER_COOKIE)?.value || '';
    if (!token || cookie !== token) {
      return maintenanceResponse(request.method);
    }
  }

  const res = NextResponse.next();
  if (showcase || host?.endsWith('.run.app'))
    res.headers.set('X-Robots-Tag', 'noindex');
  return res;
}

export const config = {
  matcher: [
    '/((?!_next/|assets/|media/|docs/|models/|favicon.ico|icon.png|apple-icon.png|robots.txt|sitemap.xml).*)',
  ],
};
