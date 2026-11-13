'use client';

export interface ContactFormData {
  department: string;
  inquiryType: string;
  organizationType: string;
  fullName: string;
  email: string;
  phone: string;
  company: string;
  designation?: string;
  country: string;
  subject: string;
  message: string;
  urgency: string;
  preferredContact: string;
  attachmentUrls?: string[];
}

export interface ServiceRequestData {
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  serviceCategory: string;
  projectDetails: string;
  timeline?: string;
  budget?: string;
}

export interface ConsultationBookingData {
  name: string;
  email: string;
  phone: string;
  company: string;
  expertise: string;
  message: string;
}

export interface CallbackRequestData {
  name: string;
  phone: string;
  topic: string;
  preferredTime: string;
  note?: string;
}

export interface NewsletterSubscriptionData {
  email: string;
}

const FALLBACK_CONTACT = 'Please email support@greenboy.co.in.';

async function post(path: string, body: Record<string, unknown>) {
  let res: Response;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      `The form could not be sent. Check your connection and try again, or ${FALLBACK_CONTACT.charAt(0).toLowerCase()}${FALLBACK_CONTACT.slice(1)}`
    );
  }
  if (res.ok) return;
  const out = (await res.json().catch(() => null)) as { error?: string } | null;
  throw new Error(out?.error || `The form could not be sent. ${FALLBACK_CONTACT}`);
}

const startedAt = typeof window === 'undefined' ? 0 : Date.now();

export function toServiceCategory(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;
const WAIT_MS = 30000;
const MIN_FILL_MS = 2500;

function sent(kind: string) {
  try {
    sessionStorage.setItem(`mx-sent-${kind}`, String(Date.now()));
  } catch {}
}

function guard<T extends object>(kind: string, data: T, long: string[] = []): T {
  if (typeof window !== 'undefined') {
    let last = 0;
    try {
      last = Number(sessionStorage.getItem(`mx-sent-${kind}`) || 0);
    } catch {}
    if (Date.now() - last < WAIT_MS) {
      throw new Error('Your request was just sent. Please wait a moment before sending another.');
    }
    if (performance.now() < MIN_FILL_MS) {
      throw new Error('Please take a moment to check your details, then send again.');
    }
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (typeof v === 'string') {
      const max = long.includes(k) ? 4000 : 200;
      out[k] = Array.from(v)
        .filter((c) => {
          const n = c.charCodeAt(0);
          return n >= 32 || n === 9 || n === 10 || n === 13;
        })
        .join('')
        .trim()
        .slice(0, max);
    } else out[k] = v;
  }
  const email = out.email;
  if (typeof email === 'string' && email && !EMAIL.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  return out as T;
}

export const formService = {
  async submitContactForm(data: ContactFormData) {
    data = guard('contact', data, ['message', 'subject']);
    await post('/api/rfq', {
      kind: data.inquiryType === 'quotation' ? 'rfq' : 'contact',
      department: data.department,
      inquiryType: data.inquiryType,
      organizationType: data.organizationType,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      company: data.company,
      designation: data.designation || '',
      country: data.country,
      subject: data.subject,
      message: data.message,
      urgency: data.urgency,
      preferredContact: data.preferredContact,
      website: '',
      startedAt: Math.min(startedAt, Date.now() - 2500),
    });
    sent('contact');
    return { ok: true as const };
  },

  async submitServiceRequest(data: ServiceRequestData) {
    data = guard('service', data, ['projectDetails']);
    await post('/api/forms', {
      kind: 'service',
      companyName: data.companyName,
      contactPerson: data.contactPerson,
      email: data.email,
      phone: data.phone,
      serviceCategory: toServiceCategory(data.serviceCategory),
      projectDetails: data.projectDetails,
      timeline: data.timeline || '',
      budget: data.budget || '',
    });
    sent('service');
    return { ok: true as const };
  },

  async submitConsultationBooking(data: ConsultationBookingData) {
    data = guard('consultation', data, ['message']);
    await post('/api/forms', { kind: 'consultation', ...data });
    sent('consultation');
    return { ok: true as const };
  },

  async requestCallback(data: CallbackRequestData) {
    data = guard('callback', data, ['note']);
    await post('/api/forms', {
      kind: 'callback',
      name: data.name,
      phone: data.phone,
      topic: data.topic,
      preferredTime: data.preferredTime,
      note: data.note || '',
      page: typeof window === 'undefined' ? '' : window.location.pathname,
    });
    sent('callback');
    return { ok: true as const };
  },

  async subscribeNewsletter(data: NewsletterSubscriptionData) {
    data = guard('newsletter', data);
    await post('/api/forms', { kind: 'newsletter', email: data.email });
    sent('newsletter');
    return { ok: true as const };
  },
};
