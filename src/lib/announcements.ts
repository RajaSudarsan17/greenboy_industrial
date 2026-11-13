export type AnnouncementTag = 'Product' | 'Compliance' | 'Service' | 'Company';

export interface Announcement {
  id: string;
  date: string;
  tag: AnnouncementTag;
  title: string;
  body: string;
  href?: string;
  cta?: string;
  pinned?: boolean;
}

export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: '2026-11-new-site',
    date: '2026-11-13',
    tag: 'Company',
    title: 'The new Green Boy website is live',
    body: 'Explore our engines and gensets in 3D, take a product apart in the teardown and walk the production line in Factory World.',
    href: '/3d-explorer',
    cta: 'Open the 3D Explorer',
    pinned: true,
  },
  {
    id: '2026-11-cpcb-guide',
    date: '2026-11-10',
    tag: 'Compliance',
    title: 'A plain-English guide to CPCB IV+',
    body: 'The official limits for genset engines, what each power band needs and how installed DG sets stay compliant.',
    href: '/genset-fit#cpcb-iv-plus',
    cta: 'Read the guide',
  },
  {
    id: '2026-10-hybrid',
    date: '2026-10-05',
    tag: 'Product',
    title: 'Custom hybrid systems: diesel, solar and battery',
    body: 'A 500 kW genset with up to 200 kWp of solar and 250 kWh of storage, engineered around your load profile.',
    href: '/products',
    cta: 'See the hybrid system',
  },
  {
    id: '2026-09-contact-options',
    date: '2026-09-22',
    tag: 'Service',
    title: 'Request a call back, WhatsApp us or ask Gus',
    body: 'Reach our engineers the way you prefer, from any page. Tap the assistant in the corner for instant answers on gensets, engines and hybrid systems.',
    href: '/contact',
    cta: 'Contact options',
  },
];

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
