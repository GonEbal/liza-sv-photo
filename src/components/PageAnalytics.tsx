import { useEffect } from 'react';
import { trackEvent } from '../lib/analytics';

type PageEvent = 'home_viewed' | 'collection_opened' | 'contact_opened';

export default function PageAnalytics({ event, slug }: { event: PageEvent; slug?: string }) {
  useEffect(() => {
    if (event === 'collection_opened') {
      if (slug) trackEvent({ name: event, props: { slug } });
      return;
    }
    if (event === 'photo_expanded' || event === 'inquiry_submitted') return;
    trackEvent({ name: event });
  }, [event, slug]);

  return null;
}
