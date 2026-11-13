import type { MetadataRoute } from 'next';
import { PRODUCTS } from './products/productData';
import { productPath } from './products/seo';

const SITE = 'https://www.greenboy.co.in';
const ROUTES: [string, number][] = [
  ['', 1],
  ['products', 0.95],
  ['industries', 0.85],
  ['genset-fit', 0.8],
  ['3d-explorer', 0.75],
  ['teardown', 0.75],
  ['factory-world', 0.75],
  ['contact', 0.9],
  ['privacy', 0.2],
  ['terms', 0.2],
  ['cookies', 0.2],
  ['disclaimer', 0.2],
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = ROUTES.map(([r, priority]) => ({
    url: r ? `${SITE}/${r}` : SITE,
    lastModified: now,
    changeFrequency: 'monthly',
    priority,
  }));
  const products: MetadataRoute.Sitemap = PRODUCTS.filter(
    (p) => productPath(p.id) !== '/products'
  ).map((p) => ({
    url: `${SITE}${productPath(p.id)}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.85,
    images: [`${SITE}${p.image}`],
  }));
  return [...pages, ...products];
}
