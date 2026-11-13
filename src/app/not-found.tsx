import Link from 'next/link';
import CineShell from '@/components/cinematic/CineShell';
import PageHero, { heroBtnGlass, heroBtnPrimary } from '@/components/cinematic/PageHero';

export default function NotFound() {
  return (
    <CineShell reveal={false}>
      <PageHero
        eyebrow="Error 404"
        title="This Page Is Off the Grid"
        description="The page you are looking for has moved or no longer exists. Head back to the homepage or browse the product catalog."
      >
        <Link href="/" className={heroBtnPrimary}>
          Back to Home
        </Link>
        <Link href="/products" className={heroBtnGlass}>
          Browse Products
        </Link>
      </PageHero>
    </CineShell>
  );
}
