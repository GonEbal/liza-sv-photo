export interface Collection {
  title: string;
  slug: string;
  category: 'wedding' | 'elopement' | 'engagement' | 'editorial';
  location: string;
  date?: string;
  mediums: Array<'Digital' | '35mm Film' | 'Super 8'>;
  storyIntro: string;
  coverImage: string;
  coverAlt: string;
  super8VideoUrl?: string;
  order: number;
  photos: Array<{ image: string; alt: string; caption?: string; layoutHint: 'full' | 'pair' }>;
}

export interface SiteSettings {
  siteTitle: string;
  heroKicker: string;
  heroHeadline: string;
  philosophyHeading: string;
  philosophyBody: string;
  artistIntro: string;
  travelNotes: Array<{ period: string; location: string }>;
}
