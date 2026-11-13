'use client';

import { motion } from 'motion/react';
import BlurText from '@/components/cinematic/BlurText';
import SpringLink from '@/components/cinematic/SpringLink';
import Magnet from '@/components/cinematic/Magnet';
import { blurInView } from '@/components/cinematic/motion';
import { ArrowUpRight, MailIcon } from '@/components/cinematic/icons';
import { COMPANY } from '@/components/cinematic/data';

const CERTS = [
  {
    mark: 'CPCB IV+',
    title: 'Genset Emission Norms',
    body: 'Type approval for our engine and genset ranges under the Central Pollution Control Board norms.',
  },
  {
    mark: 'ICAT',
    title: 'Homologation',
    body: 'Engine families tested and certified through ICAT before they reach a customer site.',
  },
  {
    mark: 'ARAI',
    title: 'Genset Testing',
    body: 'Generator sets verified for performance and emissions with ARAI.',
  },
  {
    mark: 'ISO 9001',
    title: 'Quality System',
    body: 'ISO 9001:2015 processes across design, manufacturing and after-sales.',
  },
];

export default function ComplianceCTA() {
  return (
    <section
      id="engage-engineering"
      className="relative overflow-hidden px-6 md:px-16 lg:px-20 py-28"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 100%, rgba(110,213,54,0.22) 0%, rgba(7,12,5,0) 70%)',
        }}
      />
      <div className="relative z-10">
        <motion.div {...blurInView()}>
          <p className="text-sm font-barlow text-ink/80 mb-6">{'▪ Compliance'}</p>
          <h2 className="font-instrument italic text-5xl md:text-6xl lg:text-[4.5rem] leading-[0.92] tracking-[-2px] max-w-[14ch]">
            Compliant before it ever ships
          </h2>
        </motion.div>

        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CERTS.map((c, i) => (
            <motion.div
              key={c.mark}
              {...blurInView(0.1 * i)}
              className="liquid-glass rounded-[1.25rem] p-6 flex flex-col gap-6"
            >
              <span className="font-instrument italic text-4xl tracking-[-1px] leading-none text-brand">
                {c.mark}
              </span>
              <div>
                <p className="font-barlow font-medium text-ink">{c.title}</p>
                <p className="mt-1 text-sm font-barlow font-light text-ink/75 leading-snug">
                  {c.body}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-28 flex flex-col items-center text-center">
          <BlurText
            as="h2"
            text="Share the load. We will size the power."
            className="font-instrument italic text-5xl md:text-6xl lg:text-[5rem] leading-[0.9] tracking-[-2px] md:tracking-[-3px] max-w-4xl"
          />
          <motion.div
            {...blurInView(0.4)}
            className="mt-9 flex flex-wrap items-center justify-center gap-6"
          >
            <Magnet strength={0.25} reach={15}>
              <SpringLink
                href="/contact"
                className="rounded-full bg-[#6ed536] px-6 py-3 flex items-center gap-2 text-sm font-semibold text-[#071305] font-barlow hover:bg-[#76ca52]"
              >
                Engage Engineering
                <ArrowUpRight className="h-4 w-4" />
              </SpringLink>
            </Magnet>
            <a
              href={`mailto:${COMPANY.email}`}
              className="liquid-glass-strong rounded-full px-5 py-3 flex items-center gap-2 text-sm font-medium font-barlow"
            >
              <MailIcon className="h-4 w-4 text-brand" />
              {COMPANY.email}
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
