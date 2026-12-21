import { z } from 'zod';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  CRM_WEBHOOK_URL?: string;
  CRM_API_KEY?: string;
  RESEND_API_KEY?: string;
  INQUIRY_TO_EMAIL?: string;
  RESEND_FROM_EMAIL?: string;
}

const inquirySchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().email(),
  eventDate: z.string().optional(),
  message: z.string().trim().min(1).max(3000),
  company_website: z.string().optional()
});

async function postJson(url: string, apiKey: string | undefined, body: unknown) {
  const headers: Record<string,string> = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  return fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
}

async function sendInquiryEmail(data: z.infer<typeof inquirySchema>, env: Env): Promise<Response> {
  if (!env.RESEND_API_KEY || !env.INQUIRY_TO_EMAIL) {
    return new Response(null, { status: 503 });
  }

  const message = [
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Event date: ${data.eventDate || 'Not provided'}`,
    '',
    data.message
  ].join('\n');

  return postJson('https://api.resend.com/emails', env.RESEND_API_KEY, {
    from: env.RESEND_FROM_EMAIL || 'Liza Sv <onboarding@resend.dev>',
    to: [env.INQUIRY_TO_EMAIL],
    reply_to: data.email,
    subject: `New photography inquiry from ${data.name}`,
    text: message
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (url.pathname !== '/api/inquiry') return new Response('Not found', { status: 404 });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });

    let payload: unknown;
    try { payload = await request.json(); } catch { return Response.json({ ok:false, error:'invalid_json' }, { status:400 }); }

    const parsed = inquirySchema.safeParse(payload);
    if (!parsed.success) return Response.json({ ok:false, error:'invalid_payload' }, { status:400 });
    if (parsed.data.company_website) return Response.json({ ok:true });

    const { company_website: _honeypot, ...delivery } = parsed.data;
    const jobs: Promise<Response>[] = [sendInquiryEmail(delivery, env)];
    if (env.CRM_WEBHOOK_URL) jobs.push(postJson(env.CRM_WEBHOOK_URL, env.CRM_API_KEY, delivery));

    const results = await Promise.allSettled(jobs);
    const emailDelivered = results[0]?.status === 'fulfilled' && results[0].value.ok;
    return emailDelivered
      ? Response.json({ ok:true })
      : Response.json({ ok:false, error:'delivery_failed' }, { status:502 });
  }
};
