export interface ImageSource {
  src: string;
  srcSet?: string;
  sizes?: string;
  width: number;
  height: number;
  alt: string;
}

export interface PagePhotography {
  homeHero: ImageSource[];
  homeGallery: Array<{ image: ImageSource; slug?: string }>;
  homePortrait?: ImageSource;
  homeBanner?: ImageSource;
  homeApproach: ImageSource[];
  investmentHero?: ImageSource;
  investmentDetail?: ImageSource;
  investmentWeddings?: ImageSource;
  investmentElopements?: ImageSource;
  investmentPortraits?: ImageSource;
  aboutPortrait?: ImageSource;
  contactHero?: ImageSource;
  contactDetail?: ImageSource;
}

export interface Collection {
  title: string;
  slug: string;
  category: 'wedding' | 'elopement' | 'engagement' | 'editorial';
  location: string;
  date?: string;
  mediums: Array<'Digital' | '35mm Film' | 'Super 8'>;
  storyIntro: string;
  coverImage: ImageSource;
  coverAlt: string;
  super8VideoUrl?: string;
  order: number;
  photos: Array<{ image: ImageSource; alt: string; caption?: string; layoutHint: 'full' | 'pair' }>;
}

export interface SiteSettings {
  siteTitle: string;
  heroMediaType: 'image' | 'video';
  heroImage: ImageSource;
  heroVideoUrl?: string;
  heroKicker: string;
  heroHeadline: string;
  philosophyHeading: string;
  philosophyBody: string;
  artistImage: ImageSource;
  artistIntro: string;
  travelNotes: Array<{ period: string; location: string }>;
}
