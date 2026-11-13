import type { Metadata } from 'next';
import CineShell from '@/components/cinematic/CineShell';
import PageHero from '@/components/cinematic/PageHero';
import ExplorerTeaser from '@/components/cinematic/ExplorerTeaser';
import JsonLd, { breadcrumb } from '@/components/seo/JsonLd';
import IndustriesSection from './IndustriesSection';
import CertificationsInteractive from '../certifications/components/CertificationsInteractive';

export const metadata: Metadata = {
  alternates: { canonical: '/industries' },
  title: 'Industries, Certifications & Testing | Green Boy India',
  description:
    'Engines and gensets for factories, data centres, construction and OEMs, backed by CPCB IV+ compliance, ICAT and ARAI approvals and in-house testing.',
};

export default function IndustriesPage() {
  return (
    <CineShell>
      <JsonLd data={breadcrumb([{ name: 'Industries & quality', path: '/industries' }])} />
      <PageHero
        eyebrow="▪ Industries & quality"
        badge="CPCB IV+ · BS-VI · ICAT · ARAI"
        title="Built for engines that cannot stop"
        description="Where Green Boy engines and gensets run, the approvals behind them and how every unit is tested before it ships."
        emphasis={['cannot', 'stop']}
      />
      <IndustriesSection />
      <CertificationsInteractive />
      <ExplorerTeaser />
    </CineShell>
  );
}
