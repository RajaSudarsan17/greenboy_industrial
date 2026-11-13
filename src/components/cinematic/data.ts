import { MEDIA } from './media';

export const PRODUCT_LINES = [
  {
    title: 'Diesel Engines',
    icon: 'engine' as const,
    tags: ['10–1000 kW', 'CPCB IV+', 'Common rail', 'ICAT'],
    image: MEDIA.indIndustrial,
    alt: 'Green Boy industrial diesel engine on the test bed',
    model: 'GB-DG750 · GB-DG1000',
    body: 'High-output industrial diesel engines with advanced fuel injection and optimised combustion, built for emission compliance, fuel economy and long service intervals.',
  },
  {
    title: 'Generator Sets',
    icon: 'bolt' as const,
    tags: ['25–1250 kVA', '24/7 prime', 'Remote monitoring', 'ARAI'],
    image: MEDIA.indGensets,
    alt: 'Green Boy canopy diesel generator set with digital control panel',
    model: 'GB-GS500 · GB-GS1250',
    body: 'Continuous and standby power with integrated emission control, automatic load management and live telemetry for plants that cannot go dark.',
  },
  {
    title: 'Hybrid Systems',
    icon: 'leaf' as const,
    tags: ['500 kW + 250 kWh', 'Solar ready', 'Grid sync', 'BMS / SCADA'],
    image: MEDIA.indDatacentres,
    alt: 'Green Boy custom hybrid power system with solar and battery storage',
    model: 'GB Custom Hybrid System',
    body: 'Diesel generation paired with solar and battery storage, engineered around your site load profile to cut fuel use without risking uptime.',
  },
];

export const NAV_LINKS = [
  { label: 'Products', href: '/products' },
  { label: 'Fitment', href: '/genset-fit' },
  { label: '3D Explorer', href: '/3d-explorer' },
  { label: 'Teardown', href: '/teardown' },
  { label: 'Factory World', href: '/factory-world' },
  { label: 'Certifications', href: '/industries#certifications', wideOnly: true },
  { label: 'About', href: '/contact#about' },
];

export const MENU_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Products', href: '/products' },
  { label: 'Fitment Studio', href: '/genset-fit' },
  { label: '3D Explorer', href: '/3d-explorer' },
  { label: 'Product Teardown', href: '/teardown' },
  { label: 'Factory World', href: '/factory-world' },
  { label: 'Industries', href: '/industries' },
  { label: 'Certifications', href: '/industries#certifications' },
  { label: 'CPCB IV+ Guide', href: '/genset-fit#cpcb-iv-plus' },
  { label: 'Services', href: '/contact#services' },
  { label: 'About', href: '/contact#about' },
  { label: 'FAQ', href: '/contact#faq' },
  { label: 'Contact', href: '/contact' },
];

export interface MenuGroup {
  label: string;
  href?: string;
  items?: { label: string; href: string }[];
}

export const MENU_GROUPS: MenuGroup[] = [
  { label: 'Home', href: '/' },
  {
    label: 'Products',
    items: [
      { label: 'Catalogue', href: '/products' },
      { label: '3D Explorer', href: '/3d-explorer' },
      { label: 'Product Teardown', href: '/teardown' },
      { label: 'Factory World', href: '/factory-world' },
      { label: 'Industries', href: '/industries' },
      { label: 'Certifications', href: '/industries#certifications' },
    ],
  },
  {
    label: 'Fitment',
    items: [
      { label: 'Fitment Studio', href: '/genset-fit' },
      { label: 'CPCB IV+ Guide', href: '/genset-fit#cpcb-iv-plus' },
    ],
  },
  {
    label: 'Company',
    items: [
      { label: 'About', href: '/contact#about' },
      { label: 'Services', href: '/contact#services' },
      { label: 'FAQ', href: '/contact#faq' },
      { label: 'Contact', href: '/contact' },
    ],
  },
];

export const TRUST_MARKS = [
  'CPCB IV+',
  'Stage V',
  'Euro VI',
  'ISO 9001',
  'ICAT approved',
  'Made in India',
];

export const COMPANY = {
  name: 'Green Boy India Private Limited',
  short: 'Green Boy India',
  address:
    'SIPCOT Industrial Park, Phase II, Sriperumbudur, Chennai - 602105, Tamil Nadu, India',
  phone: '+91 99528 23148',
  phoneE164: '919952823148',
  email: 'support@greenboy.co.in',
  hours: 'Mon–Sat, 9:00 am – 6:00 pm IST · field support on call',
  mapUrl: 'https://www.google.com/maps?q=SIPCOT+Industrial+Park+Sriperumbudur+602105',
  cin: 'U29100TN2009PTC071234',
  registeredOffice: 'Tamil Nadu (Registrar of Companies, Chennai)',
  companyType: 'Private limited company (Companies Act, 2013)',
  grievance: {
    role: 'Grievance Officer and Data Protection Contact',
    name: '',
    email: 'support@greenboy.co.in',
    acknowledgeDays: 7,
    resolveDays: 30,
  },
  jurisdiction: 'Chennai, Tamil Nadu, India',
};

export const whatsappLink = (text = 'Hello Green Boy India, I would like to know more about') =>
  `https://wa.me/${COMPANY.phoneE164}?text=${encodeURIComponent(text)}`;

export const LOGO = '/assets/images/gb-logo.webp';
