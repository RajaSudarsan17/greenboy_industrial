import type { Metadata } from 'next';
import CineShell from '@/components/cinematic/CineShell';
import JsonLd, { breadcrumb } from '@/components/seo/JsonLd';
import FactoryWorld from './FactoryWorld';

export const metadata: Metadata = {
  alternates: { canonical: '/factory-world' },
  title: 'Factory World: the Green Boy Production Line in 3D',
  description:
    'Walk the Green Boy production line in 3D: engine assembly, dynamometer test, genset assembly, load-bank and emission lab, and dispatch near Chennai.',
};

export default function FactoryWorldPage() {
  return (
    <CineShell>
      <JsonLd data={breadcrumb([{ name: 'Factory World', path: '/factory-world' }])} />
      <FactoryWorld />
    </CineShell>
  );
}
