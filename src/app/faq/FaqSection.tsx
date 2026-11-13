import FaqAccordion from './FaqAccordion';

const FAQS = [
  {
    q: 'What does Green Boy make?',
    a: 'We build industrial diesel engines, diesel generator sets and custom hybrid power systems at our plant near Chennai.',
    cat: 'Company',
  },
  {
    q: 'Which emission norms do your products meet?',
    a: 'Our engines and gensets are built to CPCB IV+ and BS-VI, with Euro-V and Tier-4 variants for specific markets.',
    cat: 'Compliance',
  },
  {
    q: 'What power ratings are available?',
    a: 'Engines run from 10 kW to 1000 kW and gensets from 25 kVA to 1250 kVA. Larger or special ratings can be engineered on request.',
    cat: 'Product',
  },
  {
    q: 'What is a hybrid power system?',
    a: 'It combines a diesel genset with solar and battery storage. The controller switches between grid, diesel, battery and solar to cut fuel use while protecting the load.',
    cat: 'Product',
  },
  {
    q: 'Can I monitor my genset remotely?',
    a: 'Yes. Our prime gensets support IoT monitoring over Ethernet and 4G LTE, and the standard panel offers RS485 Modbus for your own systems.',
    cat: 'Product',
  },
  {
    q: 'How do I get a quotation?',
    a: 'Use the contact form or the power matcher on the home page. Tell us the size, application and norm, and our engineers will reply with a configuration and price.',
    cat: 'Company',
  },
  {
    q: 'Where is the plant?',
    a: 'Our plant is at SIPCOT Industrial Park, Phase II, Sriperumbudur, Chennai - 602105, Tamil Nadu.',
    cat: 'Company',
  },
  {
    q: 'Do you offer service and spares?',
    a: 'Yes. We provide commissioning, preventive maintenance, spares and field support for our engines and gensets.',
    cat: 'Service',
  },
  {
    q: 'Do you supply OEMs and exporters?',
    a: 'Yes. We supply engines to OEMs and ship gensets to export customers. Contact our sales team with your requirement.',
    cat: 'Company',
  },
];

const FAQ_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

export default function FaqSection() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_LD) }}
      />
      <section id="faq" className="scroll-mt-24 px-6 md:px-16 lg:px-20 py-20">
        <p className="mx-auto max-w-3xl text-sm text-ink/70">▪ FAQ</p>
        <h2 className="mx-auto mt-4 mb-10 max-w-3xl text-[clamp(2.2rem,4.4vw,4rem)] leading-[0.95] text-ink">
          Questions we hear <em>every week</em>
        </h2>
        <FaqAccordion items={FAQS} />
      </section>
    </>
  );
}
