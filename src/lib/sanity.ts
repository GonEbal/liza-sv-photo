import { createClient } from '@sanity/client';
import type { Collection, SiteSettings } from './types';

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID;
const dataset = import.meta.env.PUBLIC_SANITY_DATASET || 'production';

const fallbackSite: SiteSettings = {
  siteTitle: 'Liza Sv',
  heroKicker: 'SAN FRANCISCO + DESTINATION · 35MM FILM & SUPER 8',
  heroHeadline: 'Stories that feel lived in.',
  philosophyHeading: 'Photographs should hold more than a pose.',
  philosophyBody: 'Honest, artful wedding stories photographed across digital, 35mm film, and Super 8.',
  artistIntro: 'Liza Sv is a wedding and film photographer drawn to movement, quiet gestures, and the honest shape of a day.',
  travelNotes: [
    { period: 'SPRING 2027', location: 'California Coast' },
    { period: 'SUMMER 2027', location: 'European Cities' },
    { period: 'AUTUMN 2027', location: 'Worldwide' }
  ]
};

const fallbackCollections: Collection[] = [
  {
    title: 'Along the Coast',
    slug: 'along-the-coast',
    category: 'elopement',
    location: 'Big Sur, California',
    date: 'October 2026',
    mediums: ['Digital', '35mm Film'],
    storyIntro: 'Wind, cliffs, and an afternoon made unhurried.',
    coverImage: '/defaults/collection-1.svg',
    coverAlt: 'Editorial coastal elopement',
    order: 1,
    photos: [
      { image: '/defaults/collection-1.svg', alt: 'Coastal portrait', caption: 'Big Sur', layoutHint: 'full' },
      { image: '/defaults/collection-2.svg', alt: 'Couple walking', caption: 'After the ceremony', layoutHint: 'pair' },
      { image: '/defaults/portrait.svg', alt: 'Quiet portrait', layoutHint: 'pair' }
    ]
  },
  {
    title: 'A Sunday in the City',
    slug: 'sunday-in-the-city',
    category: 'engagement',
    location: 'San Francisco, California',
    date: 'September 2026',
    mediums: ['Digital', '35mm Film', 'Super 8'],
    storyIntro: 'A familiar city, seen with a little more wonder.',
    coverImage: '/defaults/collection-2.svg',
    coverAlt: 'Couple on an urban city street',
    super8VideoUrl: '',
    order: 2,
    photos: [
      { image: '/defaults/collection-2.svg', alt: 'City portrait', layoutHint: 'full' },
      { image: '/defaults/hero.svg', alt: 'Golden hour portrait', layoutHint: 'pair' },
      { image: '/defaults/portrait.svg', alt: 'Quiet street portrait', layoutHint: 'pair' }
    ]
  },
  {
    title: 'At the Garden Table',
    slug: 'garden-table',
    category: 'wedding',
    location: 'Sonoma, California',
    date: 'August 2026',
    mediums: ['Digital', '35mm Film'],
    storyIntro: 'Long-table dinner, late summer light, and everything in between.',
    coverImage: '/defaults/portrait.svg',
    coverAlt: 'Garden wedding portrait',
    order: 3,
    photos: [
      { image: '/defaults/portrait.svg', alt: 'Garden portrait', layoutHint: 'full' },
      { image: '/defaults/collection-1.svg', alt: 'Wedding moment', layoutHint: 'pair' },
      { image: '/defaults/collection-2.svg', alt: 'Celebration moment', layoutHint: 'pair' }
    ]
  }
];

export async function getSiteContent(): Promise<{ site: SiteSettings; collections: Collection[] }> {
  if (!projectId) return { site: fallbackSite, collections: fallbackCollections };
  try {
    const client = createClient({ projectId, dataset, apiVersion: '2026-12-21', useCdn: true });
    const [site, collections] = await Promise.all([
      client.fetch(`*[_type == "siteSettings"][0]{siteTitle,heroKicker,heroHeadline,philosophyHeading,philosophyBody,artistIntro,travelNotes}`),
      client.fetch(`*[_type == "collection"] | order(order asc){title,"slug":slug.current,category,location,date,mediums,storyIntro,"coverImage":coverImage.asset->url,"coverAlt":coverImage.alt,super8VideoUrl,order,photos[]{ "image":image.asset->url,alt,caption,layoutHint }}`)
    ]);
    return {
      site: site ? { ...fallbackSite, ...site } : fallbackSite,
      collections: collections?.length ? collections : fallbackCollections
    };
  } catch {
    return { site: fallbackSite, collections: fallbackCollections };
  }
}
