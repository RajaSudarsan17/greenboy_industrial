'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'motion/react';
import EnergyField from '@/components/cinematic/EnergyField';
import BlurText from '@/components/cinematic/BlurText';
import { blurIn, blurInView } from '@/components/cinematic/motion';
import {
  ArrowUpRight,
  ClockIcon,
  MailIcon,
  PhoneIcon,
  PinIcon,
  CallbackIcon,
  ChatIcon,
  WhatsAppIcon,
} from '@/components/cinematic/icons';
import { COMPANY, whatsappLink } from '@/components/cinematic/data';
import { openDock } from '@/components/contact/dock-events';
import { formService } from '@/lib/services/formService';
import {
  DEPARTMENTS,
  HOURS,
  INQUIRY_TYPES,
  ORGANIZATION_TYPES,
  isOpen,
  istNow,
} from './departments';
import TiltCard from '@/components/ui/TiltCard';
import ConsentMap from '@/components/common/ConsentMap';
import PlantTelemetry from './PlantTelemetry';

const BANDS = [
  'Up to 100 kVA',
  '100–250 kVA',
  '250–500 kVA',
  '500–1000 kVA',
  'Above 1000 kVA',
  'Engine only',
];
const BAND_PREFIX = 'Size: ';
const NL = String.fromCharCode(10);

const EMPTY = {
  department: '',
  inquiryType: '',
  organizationType: '',
  fullName: '',
  email: '',
  phone: '',
  company: '',
  designation: '',
  country: 'India',
  subject: '',
  message: '',
  urgency: 'normal',
  preferredContact: 'email',
};

const tel = (p: string) => `tel:${p.replace(/\s/g, '')}`;

function Field({
  label,
  htmlFor,
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="flex flex-col gap-2 min-w-0">
      <span className="text-xs uppercase tracking-[0.16em] text-ink/55">
        {label}
        {required && <span className="text-brand"> *</span>}
      </span>
      {children}
    </label>
  );
}

export default function ContactCine() {
  const [form, setForm] = useState(EMPTY);
  const [now, setNow] = useState<ReturnType<typeof istNow> | null>(null);
  useEffect(() => {
    const tick = () => setNow(istNow());
    tick();
    const id = window.setInterval(tick, 60000);
    return () => window.clearInterval(id);
  }, []);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');
  const [startedAt, setStartedAt] = useState(0);
  const [trap, setTrap] = useState('');

  useEffect(() => {
    setStartedAt(Date.now());
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const department = q.get('department') ?? '';
    const inquiryType = q.get('inquiry') ?? '';
    const subject = q.get('subject') ?? '';
    const message = q.get('message') ?? '';
    if (!department && !inquiryType && !subject && !message) return;
    setForm((f) => ({
      ...f,
      department: DEPARTMENTS.some((d) => d.id === department) ? department : f.department,
      inquiryType: INQUIRY_TYPES.some((t) => t.value === inquiryType) ? inquiryType : f.inquiryType,
      subject: subject.slice(0, 200) || f.subject,
      message: message.slice(0, 2000) || f.message,
    }));
    if (window.location.hash === '#inquiry') {
      setTimeout(
        () =>
          document
            .getElementById('inquiry')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        400
      );
    }
  }, []);

  const onChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const pickBand = (band: string) => {
    setForm((f) => {
      const lines = f.message.split(NL);
      const current = lines.find((l) => l.startsWith(BAND_PREFIX));
      const rest = lines
        .filter((l) => !l.startsWith(BAND_PREFIX))
        .join(NL)
        .trim();
      if (current === BAND_PREFIX + band) return { ...f, message: rest };
      return { ...f, message: [BAND_PREFIX + band, rest].filter(Boolean).join(NL) };
    });
  };
  const activeBand = form.message
    .split(NL)
    .find((l) => l.startsWith(BAND_PREFIX))
    ?.slice(BAND_PREFIX.length);

  const pickDepartment = (id: string) => {
    setForm((f) => ({ ...f, department: id }));
    document.getElementById('inquiry')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    setError('');
    setReference('');
    try {
      let res: Response | null = null;
      try {
        res = await fetch('/api/rfq', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...form,
            kind: form.inquiryType === 'quotation' ? 'rfq' : 'contact',
            website: trap,
            startedAt,
          }),
        });
      } catch {
        res = null;
      }
      const out = res ? await res.json().catch(() => null) : null;
      if (res?.ok && out?.reference) {
        setReference(String(out.reference));
      } else if (res && (res.status === 400 || res.status === 429 || res.status === 413)) {
        throw new Error(out?.error || 'Please check the form and try again.');
      } else {
        await formService.submitContactForm(form);
      }
      setStatus('success');
      setForm(EMPTY);
      setStartedAt(Date.now());
    } catch (err: unknown) {
      setStatus('error');
      setError(
        err instanceof Error
          ? err.message
          : 'The inquiry could not be sent. Check your connection and try again, or email us directly.'
      );
    }
  };

  return (
    <>
      <section className="relative overflow-hidden min-h-[88svh] flex flex-col">
        <EnergyField variant="hero" className="absolute inset-0 h-full w-full z-0" />
        <div
          className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-canvas z-0"
          aria-hidden="true"
        />
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center pt-32 pb-16 px-4 text-center">
          <motion.div
            {...blurIn(0.3)}
            className="liquid-glass rounded-full flex items-center gap-2.5 pl-1.5 pr-4 py-1.5"
          >
            <span className="rounded-full bg-[#6ed536] px-2.5 py-0.5 text-xs font-semibold text-[#071305]">
              24/7
            </span>
            <span className="text-sm text-ink/90">
              Technical support available around the clock
            </span>
          </motion.div>
          <div className="mt-6 max-w-4xl">
            <BlurText
              as="h1"
              text="Talk to the Engineers Behind Clean Exhaust"
              className="text-[3.2rem] sm:text-6xl md:text-7xl lg:text-[5.5rem] font-instrument italic leading-[0.85] tracking-[-3px] md:tracking-[-4px]"
            />
          </div>
          <motion.p
            {...blurIn(0.8)}
            className="mt-5 max-w-2xl text-sm md:text-base text-ink/90 font-light leading-snug"
          >
            Engines, gensets, hybrid systems, OEM supply or a technical question
            about a set in the field. Every inquiry is routed to the engineer who can answer it.
          </motion.p>
          <motion.div
            {...blurIn(1.1)}
            className="mt-9 grid w-full max-w-3xl grid-cols-1 sm:grid-cols-3 gap-4 text-left"
          >
            <a
              href={tel(COMPANY.phone)}
              className="liquid-glass rounded-[1.25rem] p-5 hover:bg-ink/[0.03] transition-colors"
            >
              <PhoneIcon className="h-6 w-6 text-brand" />
              <p className="mt-4 font-instrument italic text-2xl tracking-[-0.5px] leading-none">
                {COMPANY.phone}
              </p>
              <p className="mt-2 text-xs text-ink/70">Sales and support line</p>
            </a>
            <a
              href={`mailto:${COMPANY.email}`}
              className="liquid-glass rounded-[1.25rem] p-5 hover:bg-ink/[0.03] transition-colors min-w-0"
            >
              <MailIcon className="h-6 w-6 text-brand" />
              <p className="mt-4 font-instrument italic text-2xl tracking-[-0.5px] leading-none break-words">
                {COMPANY.email}
              </p>
              <p className="mt-2 text-xs text-ink/70">Quotations and new business</p>
            </a>
            <a
              href="#plant"
              className="liquid-glass rounded-[1.25rem] p-5 hover:bg-ink/[0.03] transition-colors"
            >
              <PinIcon className="h-6 w-6 text-brand" />
              <p className="mt-4 font-instrument italic text-2xl tracking-[-0.5px] leading-none">
                SIPCOT Sriperumbudur
              </p>
              <p className="mt-2 text-xs text-ink/70">SIPCOT Industrial Park, Phase II</p>
            </a>
          </motion.div>
          <motion.div
            {...blurIn(1.3)}
            className="mt-5 flex w-full max-w-3xl flex-wrap justify-center gap-3"
          >
            <button
              type="button"
              className="mx-btn mx-btn-brand"
              onClick={() => openDock('callback')}
            >
              <CallbackIcon className="h-5 w-5" /> Request a call back
            </button>
            <a
              className="mx-btn mx-btn-wa"
              href={whatsappLink()}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon className="h-5 w-5" /> WhatsApp us
            </a>
            <button
              type="button"
              className="mx-btn liquid-glass text-ink"
              onClick={() => openDock('chat')}
            >
              <ChatIcon className="h-5 w-5 text-brand" /> Ask the assistant
            </button>
          </motion.div>
          <p className="mt-3 text-xs text-ink/60">{COMPANY.hours}</p>
        </div>
      </section>

      <section className="relative px-6 md:px-16 lg:px-20 py-20">
        <motion.header {...blurInView()}>
          <p className="text-sm text-ink/80 mb-6">{'▪ Departments'}</p>
          <h2 className="text-[clamp(2.2rem,4.4vw,4rem)] leading-[0.95] max-w-[16ch]">
            Reach the right desk <em>first time</em>
          </h2>
        </motion.header>
        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {DEPARTMENTS.map((d, i) => {
            const selected = form.department === d.id;
            return (
              <TiltCard
                key={d.id}
                index={i}
                className={`liquid-glass rounded-[1.25rem] p-6 flex flex-col gap-5 ${selected ? 'ring-1 ring-brand' : ''}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {now && (
                    <span
                      className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] ${
                        isOpen(d.availability, now)
                          ? 'bg-compliant/12 text-compliant'
                          : 'bg-ink/8 text-ink/60'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${isOpen(d.availability, now) ? 'animate-pulse bg-compliant' : 'bg-ink/40'}`}
                      />
                      {isOpen(d.availability, now) ? 'Open now · Sriperumbudur' : 'Closed now · IST'}
                    </span>
                  )}
                  <span className="rounded-full border border-ink/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink/80">
                    Reply {d.response}
                  </span>
                </div>
                <h3 className="font-instrument text-2xl leading-tight">{d.name}</h3>
                <p className="text-sm text-ink/80 leading-snug">{d.description}</p>
                <div className="mt-auto flex flex-col gap-1.5 text-sm">
                  <a
                    href={`mailto:${d.email}`}
                    className="text-ink/90 hover:text-brand transition-colors break-words"
                  >
                    {d.email}
                  </a>
                  <span className="flex items-center gap-2 text-xs text-ink/55">
                    <ClockIcon className="h-3.5 w-3.5" />
                    {d.availability}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => pickDepartment(d.id)}
                  className="self-start rounded-full bg-ink px-4 py-2 flex items-center gap-2 text-sm font-semibold text-canvas transition-opacity hover:opacity-85"
                >
                  {selected ? 'Selected' : 'Write to this team'}
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </TiltCard>
            );
          })}
        </div>
      </section>

      <section id="inquiry" className="relative px-6 md:px-16 lg:px-20 py-20 scroll-mt-20">
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 55% 45% at 80% 30%, rgba(110,213,54,0.14) 0%, rgba(7,12,5,0) 70%)',
          }}
        />
        <div className="relative grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <motion.div {...blurInView()} className="lg:sticky lg:top-28 self-start">
            <p className="text-sm text-ink/80 mb-6">{'▪ Inquiry'}</p>
            <h2 className="font-instrument italic text-5xl md:text-6xl leading-[0.92] tracking-[-2px]">
              Send a formal <em>inquiry</em>
            </h2>
            <p className="mt-5 max-w-[40ch] text-sm text-ink/75 font-light leading-relaxed">
              Fields marked * are required. Choose a department and inquiry type so the request
              lands with the right engineer, with no forwarding chain.
            </p>
          </motion.div>

          <motion.form
            {...blurInView(0.15)}
            onSubmit={onSubmit}
            className="liquid-glass rounded-[1.5rem] p-6 md:p-8 grid gap-5"
          >
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="website">Website</label>
              <input
                id="website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Department" htmlFor="department" required>
                <select
                  id="department"
                  name="department"
                  value={form.department}
                  onChange={onChange}
                  required
                  className="cine-field"
                >
                  <option value="">Select department</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Inquiry type" htmlFor="inquiryType" required>
                <select
                  id="inquiryType"
                  name="inquiryType"
                  value={form.inquiryType}
                  onChange={onChange}
                  required
                  className="cine-field"
                >
                  <option value="">Select inquiry type</option>
                  {INQUIRY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Organisation type" htmlFor="organizationType" required>
              <select
                id="organizationType"
                name="organizationType"
                value={form.organizationType}
                onChange={onChange}
                required
                className="cine-field"
              >
                <option value="">Select organization type</option>
                {ORGANIZATION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Full name" htmlFor="fullName" required>
                <input
                  id="fullName"
                  name="fullName"
                  value={form.fullName}
                  onChange={onChange}
                  required
                  autoComplete="name"
                  enterKeyHint="next"
                  className="cine-field"
                  placeholder="Your name"
                />
              </Field>
              <Field label="Email" htmlFor="email" required>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={onChange}
                  required
                  autoComplete="email"
                  inputMode="email"
                  enterKeyHint="next"
                  className="cine-field"
                  placeholder="you@company.com"
                />
              </Field>
              <Field label="Phone" htmlFor="phone" required>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={onChange}
                  required
                  autoComplete="tel"
                  inputMode="tel"
                  enterKeyHint="next"
                  className="cine-field"
                  placeholder="+91"
                />
              </Field>
              <Field label="Company" htmlFor="company" required>
                <input
                  id="company"
                  name="company"
                  value={form.company}
                  onChange={onChange}
                  required
                  autoComplete="organization"
                  enterKeyHint="next"
                  className="cine-field"
                  placeholder="Company or department"
                />
              </Field>
              <Field label="Designation" htmlFor="designation">
                <input
                  id="designation"
                  name="designation"
                  value={form.designation}
                  onChange={onChange}
                  autoComplete="organization-title"
                  className="cine-field"
                  placeholder="Optional"
                />
              </Field>
              <Field label="Country" htmlFor="country" required>
                <input
                  id="country"
                  name="country"
                  value={form.country}
                  onChange={onChange}
                  required
                  autoComplete="country-name"
                  enterKeyHint="next"
                  className="cine-field"
                />
              </Field>
            </div>
            <Field label="Subject" htmlFor="subject" required>
              <input
                id="subject"
                name="subject"
                value={form.subject}
                onChange={onChange}
                required
                enterKeyHint="next"
                className="cine-field"
                placeholder="e.g. 500 kVA canopy genset, CPCB IV+"
              />
            </Field>
            <div className="flex flex-col gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-ink/55">
                Engine power band
              </span>
              <div role="group" aria-label="Engine power band" className="flex flex-wrap gap-2">
                {BANDS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    aria-pressed={activeBand === b}
                    onClick={() => pickBand(b)}
                    className={`rounded-full px-3.5 py-1.5 font-mono text-[11px] transition-colors duration-200 ${
                      activeBand === b
                        ? 'bg-ink text-canvas'
                        : 'border border-ink/15 text-ink/80 hover:border-brand hover:text-ink'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <Field label="Message" htmlFor="message" required>
              <textarea
                id="message"
                name="message"
                value={form.message}
                onChange={onChange}
                required
                rows={6}
                enterKeyHint="send"
                className="cine-field resize-y"
                placeholder="Load profile, site, quantities, timelines"
              />
            </Field>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Urgency" htmlFor="urgency">
                <select
                  id="urgency"
                  name="urgency"
                  value={form.urgency}
                  onChange={onChange}
                  className="cine-field"
                >
                  <option value="low">Low — general inquiry</option>
                  <option value="normal">Normal — standard response</option>
                  <option value="high">High — priority request</option>
                  <option value="urgent">Urgent — immediate attention</option>
                </select>
              </Field>
              <Field label="Preferred contact" htmlFor="preferredContact">
                <select
                  id="preferredContact"
                  name="preferredContact"
                  value={form.preferredContact}
                  onChange={onChange}
                  className="cine-field"
                >
                  <option value="email">Email</option>
                  <option value="phone">Phone call</option>
                  <option value="both">Email and phone</option>
                </select>
              </Field>
            </div>

            {status === 'success' && (
              <p
                role="status"
                className="rounded-[0.9rem] border border-[#6ed536]/60 bg-[#6ed536]/10 px-4 py-3 text-sm text-brand"
              >
                Inquiry sent.{' '}
                {reference && (
                  <>
                    Reference <b className="font-mono tracking-[0.08em]">{reference}</b>.{' '}
                  </>
                )}
                The team will reply within its listed response time.
              </p>
            )}
            {status === 'error' && (
              <p
                role="alert"
                className="rounded-[0.9rem] border border-red-400/50 bg-red-500/10 px-4 py-3 text-sm text-red-200"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={status === 'sending'}
              className="justify-self-start rounded-full bg-brand px-6 py-3 flex items-center gap-2 text-sm font-semibold text-canvas hover:opacity-90 disabled:opacity-60 transition-opacity"
            >
              {status === 'sending' ? 'Sending…' : 'Send inquiry'}
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </motion.form>
        </div>
      </section>

      <section id="plant" className="relative px-6 md:px-16 lg:px-20 py-20 scroll-mt-20">
        <motion.header {...blurInView()}>
          <p className="text-sm text-ink/80 mb-6">{'▪ Plant'}</p>
          <h2 className="font-instrument italic text-5xl md:text-6xl leading-[0.92] tracking-[-2px]">
            Visit the <em>facility</em>
          </h2>
        </motion.header>
        <div className="mt-12 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <motion.div
            {...blurInView(0.1)}
            className="liquid-glass rounded-[1.5rem] overflow-hidden min-h-[360px]"
          >
            <ConsentMap
              title="Green Boy India facility location"
              src={`${COMPANY.mapUrl}&z=14&output=embed`}
              href={COMPANY.mapUrl}
              className="min-h-[360px]"
              frameClassName="h-full w-full min-h-[360px] border-0"
              frameStyle={{
                filter: 'invert(0.92) hue-rotate(180deg) saturate(0.6) brightness(0.9)',
              }}
            />
          </motion.div>
          <motion.div {...blurInView(0.2)} className="flex flex-col gap-5">
            <PlantTelemetry />
            <div className="liquid-glass rounded-[1.25rem] p-6">
              <PinIcon className="h-6 w-6 text-brand" />
              <p className="mt-4 text-sm leading-relaxed text-ink/85">{COMPANY.address}</p>
              <p className="mt-3 text-xs leading-relaxed text-ink/75">
                Facility visits are by prior scheduled appointment only and are subject to on-site
                safety protocols, PPE requirements and visitor registration or NDA rules.
              </p>
              <a
                href={COMPANY.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-sm text-brand hover:text-ink transition-colors"
              >
                Open in Google Maps
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            <div className="liquid-glass rounded-[1.25rem] p-6">
              <ClockIcon className="h-6 w-6 text-brand" />
              <ul className="mt-4 flex flex-col gap-2 text-sm">
                {HOURS.map((h) => (
                  <li key={h.day} className="flex justify-between gap-4">
                    <span className="text-ink/70">{h.day}</span>
                    <span className="text-ink/90 tabular-nums">{h.hours}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-ink/50">
                Plant visits by appointment. ISO 9001:2015 certified facility.
              </p>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  );
}
