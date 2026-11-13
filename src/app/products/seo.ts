import { PRODUCTS, type Product } from './productData';

type Seo = { slug: string; title: string; description: string; uses: string[] };

export const PRODUCT_SEO: Record<string, Seo> = {
  'gb-dg750': {
    slug: 'diesel-engine-750-kw',
    title: 'GB-DG750 750 kW Industrial Diesel Engine, BS-VI',
    description:
      '12.5 L six-cylinder common-rail industrial diesel engine producing 750 kW, built for emission compliance and fuel economy.',
    uses: ['Industrial plants', 'Gensets', 'OEM engine programmes', 'Heavy equipment'],
  },
  'gb-gs500': {
    slug: 'genset-500-kva',
    title: 'GB-GS500 500 kVA Diesel Genset, CPCB IV+',
    description:
      '500 kVA canopy diesel generator set with digital auto-start control, integrated emission control and live monitoring.',
    uses: ['Factories', 'Hospitals and institutions', 'Commercial buildings', 'Telecom and data sites'],
  },
  'gb-dg1000': {
    slug: 'diesel-engine-1000-kw',
    title: 'GB-DG1000 1000 kW Heavy Duty Diesel Engine',
    description:
      '18 L V8 electronically controlled heavy-duty diesel engine for demanding industrial duty with extended service intervals.',
    uses: ['Heavy industry', 'Large gensets', 'Mining and infrastructure', 'OEM engine programmes'],
  },
  'gb-gs1250': {
    slug: 'genset-1250-kva-prime',
    title: 'GB-GS1250 1250 kVA Prime Diesel Genset',
    description:
      'Prime-power 1250 kVA diesel genset with PLC control, load management and IoT cloud monitoring for critical loads.',
    uses: ['Process industry', 'Large campuses', 'Critical facilities', 'Prime power sites'],
  },
  'gb-hybrid': {
    slug: 'custom-hybrid-power-system',
    title: 'Custom Hybrid Diesel, Solar and Battery Power System',
    description:
      'Hybrid power system combining a 500 kW diesel genset with up to 200 kWp solar and 250 kWh battery storage.',
    uses: ['Remote sites', 'Solar-backed plants', 'Fuel-saving programmes', 'Sites with variable load'],
  },
};

export const productPath = (id: string) => {
  const seo = PRODUCT_SEO[id];
  return seo ? `/products/${seo.slug}` : '/products';
};

export const productBySlug = (slug: string): Product | undefined =>
  PRODUCTS.find((p) => PRODUCT_SEO[p.id]?.slug === slug);
