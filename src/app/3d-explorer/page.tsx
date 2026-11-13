import type { Metadata } from 'next';
import CineShell from '@/components/cinematic/CineShell';
import ModelLoader from '@/components/cinematic/ModelLoader';
import JsonLd, { breadcrumb } from '@/components/seo/JsonLd';
import ExplorerInteractive from './components/ExplorerInteractive';


export const metadata: Metadata = {
  alternates: { canonical: '/3d-explorer' },
  title: '3D Explorer: Gensets & Engines in 3D | Green Boy',
  description:
    'Turn every Green Boy product in interactive 3D: canopy and open-skid gensets, and the heavy-duty diesel engine. Zoom into each part and see what it does.',
};

export default function ExplorerPage() {
  return (
    <CineShell>
      <ModelLoader event="mx-3d-settled" label="Preparing the 3D explorer" />
      <JsonLd data={breadcrumb([{ name: '3D Explorer', path: '/3d-explorer' }])} />
      <ExplorerInteractive />
    </CineShell>
  );
}
