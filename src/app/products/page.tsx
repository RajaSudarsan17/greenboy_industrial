import type { Metadata } from 'next';
import CineShell from '@/components/cinematic/CineShell';
import ProductsInteractive from './components/ProductsInteractive';
import IndustriesTeaser from './components/IndustriesTeaser';
import JsonLd, { absolute, breadcrumb } from '@/components/seo/JsonLd';
import { PRODUCTS } from './productData';
import { productPath } from './seo';

export const metadata: Metadata = {
  alternates: { canonical: '/products' },
  title: 'Diesel Engines & Gensets | Green Boy India',
  description:
    'CPCB IV+ diesel engines, DG sets and hybrid power systems. Made in India by Green Boy.',
};

const PRODUCTS_LD = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Green Boy engines and gensets',
  itemListElement: PRODUCTS.map((p, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'Product',
      name: p.name,
      url: absolute(productPath(p.id)),
      category: p.category,
      description: p.description,
      image: absolute(p.image),
      brand: { '@type': 'Brand', name: 'Green Boy' },
      manufacturer: { '@type': 'Organization', name: 'Green Boy India Private Limited' },
      additionalProperty: [
        { '@type': 'PropertyValue', name: 'Power range', value: p.power },
        { '@type': 'PropertyValue', name: 'Emission norm', value: p.emissionNorm },
        { '@type': 'PropertyValue', name: 'Certifications', value: p.certifications.join(', ') },
        ...p.specifications.map((s) => ({
          '@type': 'PropertyValue',
          name: s.label,
          value: s.value,
        })),
      ],
    },
  })),
};

export default function ProductsPage() {
  return (
    <CineShell>
      <JsonLd data={[PRODUCTS_LD, breadcrumb([{ name: 'Products', path: '/products' }])]} />
      <ProductsInteractive />
      <IndustriesTeaser />
    </CineShell>
  );
}
