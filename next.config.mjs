import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const nextConfig = {
  output: 'standalone',
  outputFileTracingRoot: dirname(fileURLToPath(import.meta.url)),
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  compress: true,
  experimental: {
    optimizePackageImports: ['motion', '@heroicons/react'],
  },
  distDir: process.env.DIST_DIR || '.next',

  typescript: {
    ignoreBuildErrors: false,
  },

  eslint: {
    ignoreDuringBuilds: true,
  },

  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [],
  },

  async headers() {
    const week = 'public, max-age=604800, stale-while-revalidate=86400';
    const immutable = 'public, max-age=31536000, immutable';
    const prod = process.env.NODE_ENV === 'production';
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${prod ? '' : " 'unsafe-eval'"}`,
      "script-src-attr 'none'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "media-src 'self' blob:",
      "manifest-src 'self'",
      "connect-src 'self' blob:",
      "frame-src 'self' https://www.google.com https://maps.google.com",
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      ...(prod ? ['upgrade-insecure-requests'] : []),
    ].join('; ');
    const security = [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      {
        key: 'Permissions-Policy',
        value:
          'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=(), accelerometer=(), gyroscope=(), magnetometer=(), midi=(), display-capture=()',
      },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'Cross-Origin-Resource-Policy', value: 'same-site' },
      { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
      { key: 'X-DNS-Prefetch-Control', value: 'on' },
      { key: 'Origin-Agent-Cluster', value: '?1' },
      { key: 'X-XSS-Protection', value: '0' },
    ];
    // the live teardown page is framed by the site's own Teardown and 3D Explorer pages, never by anyone else
    const framable = [
      { key: 'Content-Security-Policy', value: csp.replace("frame-ancestors 'none'", "frame-ancestors 'self'") },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      // the sim pages are rebuilt in place: always check for a newer copy (the versioned URLs do the rest)
      { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
    ];
    return [
      { source: '/:path*', headers: security },
      { source: '/sim/:path*', headers: framable },
      {
        source: '/sim/nv/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      { source: '/sim/posters/:path*', headers: [{ key: 'Cache-Control', value: week }] },
      { source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: week }] },
      { source: '/media/:path*', headers: [{ key: 'Cache-Control', value: week }] },
      { source: '/models/:path*', headers: [{ key: 'Cache-Control', value: immutable }] },
      {
        source: '/:icon(favicon.ico|icon.png|apple-icon.png)',
        headers: [{ key: 'Cache-Control', value: week }],
      },
    ];
  },

  async redirects() {
    return [
      { source: '/homepage', destination: '/', permanent: true },
      { source: '/technologies', destination: '/products', permanent: true },
      { source: '/production-series', destination: '/products', permanent: true },
      { source: '/certifications', destination: '/industries#certifications', permanent: true },
      { source: '/about', destination: '/contact#about', permanent: true },
      { source: '/clients', destination: '/contact#clients', permanent: true },
      { source: '/services', destination: '/contact#services', permanent: true },
      { source: '/faq', destination: '/contact#faq', permanent: true },
      { source: '/cpcb-iv-plus', destination: '/genset-fit#cpcb-iv-plus', permanent: true },
      { source: '/anatomy', destination: '/teardown', permanent: false },
    ];
  },
  async rewrites() {
    return [{ source: '/', destination: '/homepage' }];
  },
};

export default nextConfig;
