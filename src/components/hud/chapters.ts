export type Chapter = {
  hash: string;
  target: string;
  label: string;
  at?: number;
};

export type PageChapters = {
  title: string;
  engage: string;
  chapters: Chapter[];
};

const HOME: PageChapters = {
  title: 'Overview',
  engage: '#engage-engineering',
  chapters: [
    { hash: 'overview', target: 'top', label: 'Overview' },
    { hash: 'products', target: 'products', label: 'Products' },
    { hash: 'plant', target: 'plant', label: 'Plant' },
    { hash: 'engage-engineering', target: 'engage-engineering', label: 'Engage' },
    { hash: 'application-matcher', target: 'application-matcher', label: 'Power matcher' },
  ],
};

export const PAGE_CHAPTERS: Record<string, PageChapters> = {
  '/': HOME,
  '/homepage': HOME,
  '/products': {
    title: 'Products',
    engage: '/contact#inquiry',
    chapters: [{ hash: 'catalogue', target: 'top', label: 'Catalogue' }],
  },
  '/industries': {
    title: 'Industries',
    engage: '/contact#inquiry',
    chapters: [
      { hash: 'industries', target: 'industries', label: 'Industries' },
      { hash: 'certifications', target: 'certifications', label: 'Certifications' },
    ],
  },
  '/contact': {
    title: 'Contact & company',
    engage: '#inquiry',
    chapters: [
      { hash: 'contact', target: 'top', label: 'Contact' },
      { hash: 'services', target: 'services', label: 'Services' },
      { hash: 'about', target: 'about', label: 'About' },
      { hash: 'faq', target: 'faq', label: 'FAQ' },
    ],
  },
  '/genset-fit': {
    title: 'Fitment Studio',
    engage: '/contact#inquiry',
    chapters: [
      { hash: 'studio', target: 'top', label: 'Fitment Studio' },
      { hash: 'cpcb-iv-plus', target: 'cpcb-iv-plus', label: 'CPCB IV+ guide' },
    ],
  },
  '/3d-explorer': { title: '3D Explorer', engage: '/contact#inquiry', chapters: [] },
  '/teardown': { title: 'Teardown', engage: '/contact#inquiry', chapters: [] },
  '/factory-world': { title: 'Factory World', engage: '/contact#inquiry', chapters: [] },
  '/privacy': { title: 'Privacy', engage: '/contact#inquiry', chapters: [] },
  '/terms': { title: 'Terms', engage: '/contact#inquiry', chapters: [] },
};

export const DEFAULT_PAGE: PageChapters = {
  title: 'Green Boy',
  engage: '/contact#inquiry',
  chapters: [],
};
