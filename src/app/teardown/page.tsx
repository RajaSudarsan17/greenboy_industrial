import type { Metadata } from 'next';
import CineShell from '@/components/cinematic/CineShell';
import ModelLoader from '@/components/cinematic/ModelLoader';
import JsonLd, { breadcrumb } from '@/components/seo/JsonLd';
import TeardownInteractive from './components/TeardownInteractive';

export const metadata: Metadata = {
  alternates: { canonical: '/teardown' },
  title: 'Product Teardown: How a Green Boy Genset and Engine Work',
  description:
    'Take a Green Boy genset or diesel engine apart in 3D and follow its working sequence stage by stage, with live readings that respond to load.',
};

export default function TeardownPage() {
  return (
    <CineShell>
      <ModelLoader event="mx-3d-settled" label="Preparing the teardown" />
      <JsonLd data={breadcrumb([{ name: 'Product Teardown', path: '/teardown' }])} />
      <TeardownInteractive />
    </CineShell>
  );
}
