export function contactLink(opts: {
  department?: string;
  inquiry?: string;
  subject?: string;
}): string {
  const q = new URLSearchParams();
  if (opts.department) q.set('department', opts.department);
  if (opts.inquiry) q.set('inquiry', opts.inquiry);
  if (opts.subject) q.set('subject', opts.subject);
  return `/contact?${q.toString()}#inquiry`;
}
