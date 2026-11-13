'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { COMPANY, whatsappLink } from '@/components/cinematic/data';
import { CloseIcon, WhatsAppIcon } from '@/components/cinematic/icons';
import { formService } from '@/lib/services/formService';
import { botReact } from './bot-events';

const TOPICS = [
  'Generator set',
  'Diesel engine',
  'CPCB IV+ / emission compliance',
  'Service & AMC',
  'Other',
];
const TIMES = ['Morning (9–12)', 'Afternoon (12–4)', 'Evening (4–7)', 'Anytime'];

const validPhone = (v: string) => {
  const d = v.replace(/\D/g, '');
  return (
    /^(91)?[6-9]\d{9}$/.test(d) || (v.trim().startsWith('+') && d.length >= 8 && d.length <= 15)
  );
};

type State = { kind: 'idle' | 'sending' | 'done' } | { kind: 'error'; message: string };

export default function CallbackDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const id = useId();
  const firstRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    topic: TOPICS[0],
    time: TIMES[3],
    note: '',
  });
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<State>({ kind: 'idle' });

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => firstRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const nameOk = form.name.trim().length >= 2;
  const phoneOk = validPhone(form.phone);
  const summary =
    `Call-back request\nName: ${form.name.trim()}\nPhone: ${form.phone.trim()}\n` +
    `Topic: ${form.topic}\nBest time: ${form.time}` +
    (form.note.trim() ? `\nNote: ${form.note.trim()}` : '');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!nameOk || !phoneOk) return;
    setState({ kind: 'sending' });
    try {
      await formService.requestCallback({
        name: form.name.trim(),
        phone: form.phone.trim(),
        topic: form.topic,
        preferredTime: form.time,
        note: form.note.trim(),
      });
      setState({ kind: 'done' });
      botReact({ mood: 'love', gesture: 'thumbs', ms: 2600 });
    } catch (err) {
      setState({ kind: 'error', message: (err as Error).message });
      botReact({ mood: 'surprised', ms: 1200 });
    }
  };

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="mx-modal" data-open={open || undefined} aria-hidden={!open}>
      <button
        type="button"
        className="mx-modal-scrim"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        className="mx-modal-card font-barlow"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-brand">We call you</p>
            <h2 id={`${id}-t`} className="mt-1 font-instrument text-3xl italic text-ink">
              Request a call back
            </h2>
          </div>
          <button type="button" className="mx-icon-btn" onClick={onClose} aria-label="Close">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {state.kind === 'done' ? (
          <div className="mt-6 space-y-4" role="status">
            <p className="text-ink">
              Thanks, {form.name.trim().split(' ')[0]}. We have your request and will call{' '}
              {form.phone.trim()} ({form.time.toLowerCase()}) during working hours.
            </p>
            <button type="button" className="mx-btn mx-btn-brand w-full" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form className="mt-5 space-y-4" onSubmit={submit} noValidate>
            <label className="block">
              <span className="mx-label">Your name</span>
              <input
                ref={firstRef}
                className="cine-field mt-1.5 w-full"
                autoComplete="name"
                enterKeyHint="next"
                value={form.name}
                onChange={(e) => set('name')(e.target.value)}
                aria-invalid={touched && !nameOk}
              />
              {touched && !nameOk && <span className="mx-err">Please enter your name.</span>}
            </label>
            <label className="block">
              <span className="mx-label">Mobile number</span>
              <input
                className="cine-field mt-1.5 w-full"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="next"
                placeholder="98765 43210"
                value={form.phone}
                onChange={(e) => set('phone')(e.target.value)}
                aria-invalid={touched && !phoneOk}
              />
              {touched && !phoneOk && (
                <span className="mx-err">Enter a 10-digit mobile number (or +country code).</span>
              )}
            </label>
            <label className="block">
              <span className="mx-label">About</span>
              <select
                className="cine-field mt-1.5 w-full"
                value={form.topic}
                onChange={(e) => set('topic')(e.target.value)}
              >
                {TOPICS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend className="mx-label">Best time to call</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {TIMES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={form.time === t}
                    className="mx-chip"
                    onClick={() => set('time')(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="block">
              <span className="mx-label">Anything we should know? (optional)</span>
              <textarea
                className="cine-field mt-1.5 w-full"
                rows={2}
                enterKeyHint="send"
                maxLength={1000}
                value={form.note}
                onChange={(e) => set('note')(e.target.value)}
              />
            </label>

            {state.kind === 'error' && (
              <div className="mx-note" role="alert">
                <p>{state.message}</p>
                <a
                  className="mx-btn mx-btn-wa mt-3 w-full"
                  href={whatsappLink(summary)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppIcon className="h-5 w-5" /> Send this request on WhatsApp
                </a>
              </div>
            )}

            <button
              type="submit"
              className="mx-btn mx-btn-brand w-full"
              disabled={state.kind === 'sending'}
            >
              {state.kind === 'sending' ? 'Sending…' : 'Call me back'}
            </button>
            <p className="text-center text-xs text-ink/60">
              Or email us at{' '}
              <a
                className="text-brand underline-offset-2 hover:underline"
                href={`mailto:${COMPANY.email}`}
              >
                {COMPANY.email}
              </a>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
