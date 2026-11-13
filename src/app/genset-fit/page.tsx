import type { Metadata } from 'next';
import CineShell from '@/components/cinematic/CineShell';
import ModelLoader from '@/components/cinematic/ModelLoader';
import JsonLd, { breadcrumb } from '@/components/seo/JsonLd';
import GensetFitInteractive from './components/GensetFitInteractive';
import CpcbGuide from '../cpcb-iv-plus/CpcbGuide';

export const metadata: Metadata = {
  alternates: { canonical: '/genset-fit' },
  title: 'Genset Fitment Studio & CPCB IV+ Guide | Green Boy',
  description:
    'Choose a 15-1500 kVA Green Boy diesel genset and see it fitted on site in 3D, with its footprint, weight, fuel autonomy and live readings, plus a CPCB IV+ guide.',
};

export default function GensetFitPage() {
  return (
    <CineShell>
      <ModelLoader event="mx-fit-ready" label="Preparing the fitment studio" />
      <JsonLd data={breadcrumb([{ name: 'Fitment Studio', path: '/genset-fit' }])} />
      <GensetFitInteractive />
      <CpcbGuide />
    </CineShell>
  );
}
