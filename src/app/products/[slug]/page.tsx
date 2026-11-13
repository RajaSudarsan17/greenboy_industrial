import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import CineShell from '@/components/cinematic/CineShell';
import PageHero from '@/components/cinematic/PageHero';
import JsonLd, { absolute, breadcrumb } from '@/components/seo/JsonLd';
import { contactLink } from '@/lib/contactLink';
import { PRODUCTS } from '../productData';
import { PRODUCT_SEO, productBySlug, productPath } from '../seo';

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return PRODUCTS.filter((p) => PRODUCT_SEO[p.id]).map((p) => ({ slug: PRODUCT_SEO[p.id].slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) return {};
  const seo = PRODUCT_SEO[p.id];
  const title = `${seo.title} | Green Boy`;
  return {
    alternates: { canonical: productPath(p.id) },
    title,
    description: seo.description,
    openGraph: {
      type: 'website',
      url: productPath(p.id),
      title,
      description: seo.description,
      images: [{ url: p.image, alt: p.alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: seo.description,
      images: [p.image],
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) notFound();
  const seo = PRODUCT_SEO[p.id];
  const path = productPath(p.id);
  const related = PRODUCTS.filter(
    (x) => x.id !== p.id && x.category === p.category && PRODUCT_SEO[x.id]
  ).slice(0, 4);
  const quote = contactLink({ department: 'sales', inquiry: 'quotation', subject: p.name });

  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${absolute(path)}#product`,
    name: p.name,
    url: absolute(path),
    image: absolute(p.image),
    description: seo.description,
    category: p.category,
    brand: { '@type': 'Brand', name: 'Green Boy' },
    manufacturer: {
      '@type': 'Organization',
      name: 'Green Boy India Private Limited',
      url: 'https://www.greenboy.co.in',
    },
    countryOfOrigin: 'IN',
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'Engine power or size', value: p.power },
      { '@type': 'PropertyValue', name: 'Emission norm', value: p.emissionNorm },
      { '@type': 'PropertyValue', name: 'Certifications', value: p.certifications.join(', ') },
      ...p.specifications.map((s) => ({ '@type': 'PropertyValue', name: s.label, value: s.value })),
    ],
  };

  return (
    <CineShell>
      <JsonLd
        data={[
          productLd,
          breadcrumb([
            { name: 'Products', path: '/products' },
            { name: p.name, path },
          ]),
        ]}
      />
      <PageHero
        eyebrow={`▪ ${p.category}`}
        badge={p.emissionNorm}
        title={p.name}
        description={p.description}
        image={p.image}
      />

      <section className="px-6 md:px-16 lg:px-20 py-16 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex flex-col gap-12">
            <nav aria-label="Breadcrumb" className="text-sm text-ink/60">
              <Link href="/" className="hover:text-brand">
                Home
              </Link>
              <span aria-hidden="true"> / </span>
              <Link href="/products" className="hover:text-brand">
                Products
              </Link>
              <span aria-hidden="true"> / </span>
              <span className="text-ink">{p.name}</span>
            </nav>

            <div>
              <h2 className="font-instrument italic text-3xl md:text-4xl tracking-[-1px]">
                Where it is used
              </h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {seo.uses.map((u) => (
                  <li
                    key={u}
                    className="liquid-glass rounded-xl px-4 py-3 text-sm md:text-base text-ink"
                  >
                    {u}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-instrument italic text-3xl md:text-4xl tracking-[-1px]">
                Key specifications
              </h2>
              <dl className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
                {[
                  { label: 'Engine power or size', value: p.power },
                  { label: 'Emission norm', value: p.emissionNorm },
                  ...p.specifications,
                ].map((s) => (
                  <div
                    key={s.label}
                    className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 py-3 text-sm md:text-base"
                  >
                    <dt className="text-ink/60">{s.label}</dt>
                    <dd className="text-right font-mono text-ink">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {p.technicalDetails.map((sec) => (
              <div key={sec.section}>
                <h2 className="font-instrument italic text-3xl md:text-4xl tracking-[-1px]">
                  {sec.section}
                </h2>
                <dl className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
                  {sec.items.map((it) => (
                    <div
                      key={it.label}
                      className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4 py-3 text-sm md:text-base"
                    >
                      <dt className="text-ink/60">{it.label}</dt>
                      <dd className="text-right text-ink">{it.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>

          <aside className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
            <div className="liquid-glass rounded-[1.25rem] p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/55">
                Certifications
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {p.certifications.map((c) => (
                  <span
                    key={c}
                    className="rounded-full bg-compliant/10 px-2.5 py-1 font-mono text-[11px] text-compliant"
                  >
                    {c}
                  </span>
                ))}
              </div>
              <p className="mt-6 text-sm text-ink/75 leading-relaxed">
                Every system is sized to the engine and site. Tell us the engine, duty and norm, and
                our engineers will come back with a proposal.
              </p>
              <Link
                href={quote}
                className="mt-5 flex w-full items-center justify-center rounded-full bg-ink px-4 py-3 text-sm font-semibold text-canvas transition-colors hover:bg-ink/85"
              >
                Request a quotation
              </Link>
              <Link
                href="/genset-fit"
                className="mt-2 flex w-full items-center justify-center rounded-full border border-ink/20 px-4 py-3 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
              >
                Try the Fitment Studio
              </Link>
            </div>

            {related.length > 0 && (
              <div className="liquid-glass rounded-[1.25rem] p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/55">
                  Related products
                </p>
                <ul className="mt-3 flex flex-col gap-2">
                  {related.map((r) => (
                    <li key={r.id}>
                      <Link
                        href={productPath(r.id)}
                        className="text-sm text-ink hover:text-brand underline-offset-2 hover:underline"
                      >
                        {r.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/products"
                  className="mt-4 inline-block text-sm font-semibold text-brand"
                >
                  All products →
                </Link>
              </div>
            )}
          </aside>
        </div>
      </section>
    </CineShell>
  );
}
