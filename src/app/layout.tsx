import React from 'react';
import type { Metadata, Viewport } from 'next';
import '../styles/index.css';
import { themeBootScript } from '@/lib/theme';
import { SpeedInsights } from '@vercel/speed-insights/next';
import ContentGuard from '@/components/common/ContentGuard';

const SITE = 'https://www.greenboy.co.in';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f2f7ef',
  colorScheme: 'light dark',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: 'Green Boy India | CPCB IV+ Diesel Engines & Gensets, Chennai',
    template: '%s',
  },
  description:
    'Green Boy India builds CPCB IV+ diesel engines and generator sets, with custom hybrid power systems and live monitoring. Designed and built near Chennai, India.',
  applicationName: 'Green Boy India',
  authors: [{ name: 'Green Boy India', url: SITE }],
  creator: 'Green Boy India',
  publisher: 'Green Boy India Private Limited',
  category: 'Industrial manufacturing',
  keywords: [
    'Green Boy',
    'diesel engine manufacturer India',
    'diesel generator set',
    'DG set manufacturer Chennai',
    'CPCB IV+ genset',
    'CPCB IV+ engine',
    'hybrid genset',
    'industrial power Chennai',
    'BS-VI engine',
    'ICAT',
    'ARAI',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
      : undefined,
  },
  openGraph: {
    type: 'website',
    siteName: 'Green Boy India',
    locale: 'en_IN',
    url: SITE,
  },
  twitter: { card: 'summary_large_image' },
  icons: {
    icon: [
      { url: '/favicon.ico?v=4', sizes: '48x48 32x32 16x16', type: 'image/x-icon' },
      { url: '/icon.png?v=4', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-icon.png?v=4', sizes: '180x180', type: 'image/png' }],
  },
};

const WEBSITE_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE}/#website`,
  name: 'Green Boy India',
  alternateName: 'Green Boy',
  url: SITE,
  inLanguage: 'en-IN',
  publisher: { '@id': `${SITE}/#organization` },
};

const ORG_LD = {
  '@context': 'https://schema.org',
  '@type': ['Organization', 'Manufacturer'],
  '@id': `${SITE}/#organization`,
  name: 'Green Boy India Private Limited',
  alternateName: ['Green Boy', 'Green Boy India'],
  url: SITE,
  logo: `${SITE}/icon.png`,
  image: `${SITE}/opengraph-image`,
  description:
    'Indian manufacturer of CPCB IV+ diesel engines and diesel generator sets, with custom hybrid power systems and remote monitoring.',
  slogan: 'Power that runs clean',
  knowsAbout: [
    'Industrial diesel engines',
    'Diesel generator sets',
    'CPCB IV+ emission norms for gensets',
    'Bharat Stage VI emission norms',
    'Hybrid diesel, solar and battery power systems',
    'Remote genset monitoring',
  ],
  email: 'support@greenboy.co.in',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'SIPCOT Industrial Park, Phase II, Sriperumbudur',
    addressLocality: 'Chennai',
    postalCode: '602105',
    addressRegion: 'Tamil Nadu',
    addressCountry: 'IN',
  },
  areaServed: ['IN', 'Worldwide'],
  contactPoint: [
    {
      '@type': 'ContactPoint',
      contactType: 'sales',
      email: 'support@greenboy.co.in',
      areaServed: 'IN',
      availableLanguage: ['en'],
    },
    {
      '@type': 'ContactPoint',
      contactType: 'technical support',
      email: 'support@greenboy.co.in',
      areaServed: 'IN',
      availableLanguage: ['en'],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        <script
          type="speculationrules"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              prefetch: [
                {
                  where: { href_matches: '/(products|genset-fit|3d-explorer|contact|teardown|factory-world)' },
                  eagerness: 'moderate',
                },
              ],
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify([ORG_LD, WEBSITE_LD]) }}
        />
      </head>
      <body>
        {children}
        {process.env.VERCEL && <SpeedInsights />}
        <ContentGuard />
      </body>
    </html>
  );
}
