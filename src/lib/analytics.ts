export type AnalyticsEvent =
  | { name: 'home_viewed' }
  | { name: 'collection_opened'; props: { slug: string } }
  | { name: 'photo_expanded'; props: { slug: string; index: number } }
  | { name: 'contact_opened' }
  | { name: 'inquiry_submitted'; props: { status: 'ok' | 'error' } };

export function trackEvent(event: AnalyticsEvent): void {
  if (import.meta.env.DEV) console.debug('[analytics]', event);
}
