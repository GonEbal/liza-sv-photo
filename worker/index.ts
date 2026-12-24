import { z } from 'zod';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  CRM_WEBHOOK_URL?: string;
  CRM_API_KEY?: string;
  RESEND_API_KEY?: string;
  INQUIRY_TO_EMAIL?: string;
  RESEND_FROM_EMAIL?: string;
  INSTAGRAM_ACCESS_TOKEN?: string;
  INSTAGRAM_USER_ID?: string;
}

const instagramMediaSchema = z.object({
  data: z.array(z.object({
    media_type: z.enum(['IMAGE', 'VIDEO', 'CAROUSEL_ALBUM']),
    media_url: z.string().url().optional(),
    thumbnail_url: z.string().url().optional(),
    permalink: z.string().url(),
    caption: z.string().optional(),
    timestamp: z.string().refine(value => !Number.isNaN(Date.parse(value)))
  }))
});

function isAllowedUrl(value: string, hosts: string[]): boolean {
  const url = new URL(value);
  return url.protocol === 'https:' && hosts.some(host => url.hostname === host || url.hostname.endsWith(`.${host}`));
}

async function instagramFeed(env: Env): Promise<Response> {
  if (!env.INSTAGRAM_ACCESS_TOKEN || !env.INSTAGRAM_USER_ID || !/^\d+$/.test(env.INSTAGRAM_USER_ID)) {
    console.error('Instagram feed is not configured.');
    return Response.json({ error: 'feed_unavailable' }, { status: 503 });
  }
  const url = new URL(`https://graph.instagram.com/v27.0/${env.INSTAGRAM_USER_ID}/media`);
  url.searchParams.set('fields', 'media_type,media_url,thumbnail_url,permalink,caption,timestamp');
  url.searchParams.set('limit', '12');
  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${env.INSTAGRAM_ACCESS_TOKEN}` },
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) {
      console.error(`Instagram feed request failed with status ${response.status}.`);
      return Response.json({ error: 'feed_unavailable' }, { status: 502 });
    }
    const parsed = instagramMediaSchema.safeParse(await response.json());
    if (!parsed.success) {
      console.error('Instagram feed returned an invalid response.');
      return Response.json({ error: 'feed_unavailable' }, { status: 502 });
    }
    const posts = parsed.data.data
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .flatMap(post => {
        const image = post.media_type === 'VIDEO' ? post.thumbnail_url : post.media_url;
        if (!image || !isAllowedUrl(image, ['cdninstagram.com', 'fbcdn.net']) || !isAllowedUrl(post.permalink, ['instagram.com'])) return [];
        return [{ image, permalink: post.permalink, caption: post.caption?.slice(0, 150) || 'Instagram post' }];
      }).slice(0, 6);
    return Response.json({ posts }, { headers: { 'Cache-Control': 'public, max-age=300' } });
  } catch {
    console.error('Instagram feed request could not be completed.');
    return Response.json({ error: 'feed_unavailable' }, { status: 502 });
  }
}

const inquirySchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().email(),
  eventDate: z.string().optional(),
  message: z.string().trim().min(1).max(3000),
  partnerName: z.string().trim().max(120).optional(),
  instagram: z.string().trim().max(120).optional(),
  location: z.string().trim().max(200).optional(),
  services: z.array(z.enum(['Wedding', 'SF City Hall Wedding', 'Marin Civic Center Wedding', 'Elopement', 'Engagement Session', 'Maternity Session', 'Other', 'SF City Hall wedding', 'Marin Civic Center wedding', 'SF City Hall', 'Marin Civic Center', 'Engagement', 'Portrait', '35mm Film', 'Super 8'])).max(8).optional(),
  otherService: z.string().trim().max(200).optional(),
  budget: z.string().trim().max(120).optional(),
  planner: z.string().trim().max(300).optional(),
  referral: z.string().trim().max(200).optional(),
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
    ...(data.partnerName ? [`Partner: ${data.partnerName}`] : []),
    ...(data.instagram ? [`Instagram: ${data.instagram}`] : []),
    ...(data.location ? [`Location or venue: ${data.location}`] : []),
    ...(data.services?.length ? [`Services: ${data.services.join(', ')}`] : []),
    ...(data.otherService ? [`Other service: ${data.otherService}`] : []),
    ...(data.budget ? [`Budget: ${data.budget}`] : []),
    ...(data.planner ? [`Planner: ${data.planner}`] : []),
    ...(data.referral ? [`Found via: ${data.referral}`] : []),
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
    if (url.pathname === '/api/instagram') {
      if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
      return instagramFeed(env);
    }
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
