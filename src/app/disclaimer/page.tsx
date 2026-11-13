import type { Metadata } from 'next';
import Link from 'next/link';
import LegalDoc, { type LegalSection } from '@/components/legal/LegalDoc';
import { COMPANY } from '@/components/cinematic/data';

export const metadata: Metadata = {
  alternates: { canonical: '/disclaimer' },
  title: 'Disclaimer — Green Boy India',
  description:
    'Important limits on the information, simulations, 3D models and assistant on the Green Boy India website.',
};

const SECTIONS: LegalSection[] = [
  {
    title: 'General information only',
    paragraphs: [
      'The content of this website is for general information about the products and services of Green Boy India. It is not professional engineering, legal, regulatory, tax or financial advice, and you should not rely on it as a substitute for advice specific to your engine, installation or situation.',
    ],
  },
  {
    title: 'Emission norms and compliance',
    paragraphs: [
      'Emission standards and their dates, such as CPCB IV+, Stage V, Euro VI and IMO Tier III, are set by regulators and can change. We describe them in good faith, but you should confirm the current requirement with the relevant authority. Whether a system brings a particular engine into compliance is confirmed only by the tests and documents agreed in your order.',
    ],
  },
  {
    title: 'Performance figures',
    paragraphs: [
      'Conversion, filtration, temperature, pressure and consumption figures are typical or design values. Actual results depend on the engine, fuel quality, duty cycle, installation and maintenance, and may differ from what is shown.',
    ],
  },
  {
    title: 'Simulations and demonstration data',
    paragraphs: [
      'The Fitment Studio, its live readings, the 3D Explorer, the cutaway simulations and the example monitoring portal are illustrations. The readings, alerts and fleet data they show are simulated and are not measurements from a real engine, vessel or site, and they are not a prediction of how a system will perform on your equipment.',
    ],
  },
  {
    title: 'Models and imagery',
    paragraphs: [
      'Rendered images and 3D models are representative and built from published specifications. Dimensions, finish and details of delivered hardware may differ.',
    ],
  },
  {
    title: 'The virtual assistant',
    paragraphs: [
      'The assistant on this site is an automated tool that gives general guidance from our published information. It can be wrong or out of date, and its replies are not quotations, commitments or technical approvals. Please confirm anything important with our team.',
    ],
  },
  {
    title: 'Third-party names and links',
    paragraphs: [
      'Names, logos and marks of other companies, including customers, partners and engine makers, belong to their owners and are shown only to identify them. Their appearance does not mean that they endorse Green Boy or this site beyond any relationship we state. We do not control, and are not responsible for, external websites or services that we link to.',
    ],
  },
  {
    title: 'Errors and changes',
    paragraphs: [
      'We try to keep this site accurate, but it may contain errors or omissions, and we may correct or change content, specifications and products without notice.',
    ],
  },
  {
    title: 'Related policies and contact',
    paragraphs: [
      <>
        This disclaimer should be read with our{' '}
        <Link href="/terms" className="underline underline-offset-2 hover:text-brand">
          Terms of Use
        </Link>
        ,{' '}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-brand">
          Privacy Policy
        </Link>{' '}
        and{' '}
        <Link href="/cookies" className="underline underline-offset-2 hover:text-brand">
          Cookie Policy
        </Link>
        . Questions: {COMPANY.email}.
      </>,
    ],
  },
];

export default function DisclaimerPage() {
  return (
    <LegalDoc
      updated="October 2026"
      title="Disclaimer"
      description="The limits of what this website's content, simulations and assistant can tell you."
      sections={SECTIONS}
    />
  );
}
