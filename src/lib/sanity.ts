import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';
import type { Collection, ImageSource, PagePhotography, SiteSettings } from './types';

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID;
const dataset = import.meta.env.PUBLIC_SANITY_DATASET || 'production';

const localDimensions: Record<string, { width: number; height: number }> = {
  hero: { width: 1500, height: 2250 },
  'collection-02': { width: 1500, height: 2250 },
  'collection-03': { width: 1500, height: 1875 },
  'collection-04': { width: 1500, height: 2250 },
  'collection-05': { width: 1500, height: 2250 },
  'collection-06': { width: 1500, height: 2250 },
  'collection-07': { width: 1500, height: 2250 },
  'collection-08': { width: 1500, height: 1000 },
  'collection-09': { width: 1500, height: 1875 }
};

const localImage = (name: string, alt: string): ImageSource => {
  const { width, height } = localDimensions[name];
  const sizes = [360, 480, 640, 1024, width].filter((candidate, index, values) => candidate <= width && values.indexOf(candidate) === index);
  return {
    src: `/defaults/${name}.webp`,
    srcSet: sizes.map(candidate => `/defaults/${name}${candidate === width ? '' : `-${candidate}`}.webp ${candidate}w`).join(', '),
    sizes: '(max-width: 760px) 100vw, 50vw',
    width,
    height,
    alt
  };
};

const fallbackSite: SiteSettings = {
  siteTitle: 'Liza Sv',
  heroMediaType: 'image',
  heroImage: localImage('hero', 'A couple photographed by Liza Sv on the California coast.'),
  heroKicker: 'SAN FRANCISCO & BEYOND',
  heroHeadline: 'Documentary & Editorial Photography',
  philosophyHeading: 'Timeless, honest images that feel like you.',
  philosophyBody: 'I create timeless, honest images that reflect your story and personality — photos that feel like you. Every session is thoughtfully tailored to be relaxed, intentional, and true to your vision.',
  artistImage: localImage('collection-02', 'A couple photographed by Liza Sv.'),
  artistIntro: 'Based in San Francisco and open to travel, Liza photographs engagements, portraits, city hall ceremonies, elopements, weddings, and destinations.',
  travelNotes: [
    { period: 'Frequent visits', location: 'California' },
    { period: 'Frequent visits', location: 'Hawaii' },
    { period: 'Frequent visits', location: 'New York City' }
  ]
};

const portfolioAlts = [
  'A couple together on a coastal bluff, photographed by Liza Sv.',
  'An engagement portrait by the California coast.',
  'A couple walking on a San Francisco beach.',
  'A couple sharing a toast by the water.',
  'A couple together on the beach.',
  'A close portrait of a couple at the coast.',
  'A couple sharing a quiet moment by the sea.',
  'A couple together on the beach in warm light.',
  'A couple walking along the shoreline.'
];

const fallbackCollections: Collection[] = [{
  title: 'A San Francisco Engagement',
  slug: 'san-francisco-engagement',
  category: 'engagement',
  location: 'San Francisco, California',
  mediums: [],
  storyIntro: 'An engagement session by the coast, photographed by Liza Sv.',
  coverImage: localImage('hero', portfolioAlts[0]),
  coverAlt: portfolioAlts[0],
  order: 1,
  photos: portfolioAlts.map((alt, index) => ({
    image: localImage(index === 0 ? 'hero' : `collection-${String(index + 1).padStart(2, '0')}`, alt),
    alt,
    layoutHint: index === 7 ? 'full' : 'pair'
  }))
}];

interface SanityImage {
  alt?: string;
  caption?: string;
  collectionSlug?: string | null;
  asset?: {
    _id: string;
    metadata?: { dimensions?: { width: number; height: number } };
  };
}

interface SanitySiteDocument extends Partial<Omit<SiteSettings, 'heroImage' | 'artistImage'>> {
  heroImage?: SanityImage;
  artistPortrait?: SanityImage;
  featuredCollections?: Array<{ slug?: string | null } | null> | null;
  investmentCollection?: { slug?: string | null } | null;
}

interface SanityCollectionDocument extends Omit<Collection, 'coverImage' | 'coverAlt' | 'photos' | 'mediums' | 'storyIntro'> {
  coverImage?: SanityImage;
  coverAlt?: string;
  mediums?: Collection['mediums'] | null;
  storyIntro?: string | null;
  photos?: Array<Omit<Collection['photos'][number], 'image'> & { image?: SanityImage }> | null;
  additionalPhotos?: SanityImage[] | null;
}

interface SanityPagePhotos {
  homeHero?: SanityImage[] | null;
  homeGallery?: SanityImage[] | null;
  homePortrait?: SanityImage | null;
  homeBanner?: SanityImage | null;
  homeApproach?: SanityImage[] | null;
  investmentHero?: SanityImage | null;
  investmentDetail?: SanityImage | null;
  investmentWeddings?: SanityImage | null;
  investmentElopements?: SanityImage | null;
  investmentPortraits?: SanityImage | null;
  aboutPortrait?: SanityImage | null;
  contactHero?: SanityImage | null;
  contactDetail?: SanityImage | null;
}

function imageSource(image: SanityImage | null | undefined, fallback: ImageSource, builder: ReturnType<typeof createImageUrlBuilder> | null): ImageSource {
  const asset = image?.asset;
  if (!asset?._id || !builder) return { ...fallback, alt: image?.alt || fallback.alt };

  const dimensions = asset.metadata?.dimensions;
  const width = dimensions?.width ?? 1600;
  const height = dimensions?.height ?? 2400;
  const source = { _type: 'image' as const, asset: { _ref: asset._id } };
  const widths = [360, 480, 640, 960, 1280, 1600].filter(candidate => candidate < width).concat(width);
  const url = (candidate: number) => builder.image(source).width(candidate).auto('format').url();

  return {
    src: url(width),
    srcSet: widths.map(candidate => `${url(candidate)} ${candidate}w`).join(', '),
    sizes: '(max-width: 760px) 100vw, 50vw',
    width,
    height,
    alt: image?.alt || fallback.alt
  };
}

export async function getSiteContent(): Promise<{ site: SiteSettings; collections: Collection[]; featuredCollections: Collection[]; investmentCollection: Collection | null; pagePhotos: PagePhotography }> {
  const emptyPagePhotos: PagePhotography = { homeHero: [], homeGallery: [], homeApproach: [] };
  if (!projectId) return { site: fallbackSite, collections: fallbackCollections, featuredCollections: [], investmentCollection: null, pagePhotos: emptyPagePhotos };

  const client = createClient({ projectId, dataset, apiVersion: '2026-12-21', useCdn: false });
  const builder = createImageUrlBuilder(client);
  try {
    const imageProjection = `{alt,caption,asset->{_id,metadata{dimensions{width,height}}}}`;
    const [siteDocument, collectionDocuments, homeDocument, investmentDocument, aboutDocument, contactDocument] = await Promise.all([
      client.fetch<SanitySiteDocument | null>(`*[_type == "siteSettings"][0]{
        siteTitle,heroMediaType,heroVideoUrl,heroKicker,heroHeadline,philosophyHeading,philosophyBody,artistIntro,travelNotes,
        "featuredCollections":featuredCollections[]->{"slug":slug.current},
        "investmentCollection":investmentCollection->{"slug":slug.current},
        "heroImage":heroImage{alt,asset->{_id,metadata{dimensions{width,height}}}},
        "artistPortrait":artistPortrait{alt,asset->{_id,metadata{dimensions{width,height}}}}
      }`),
      client.fetch<SanityCollectionDocument[]>(`*[_type == "collection"] | order(order asc){
        title,"slug":slug.current,category,location,date,mediums,storyIntro,
        "coverImage":coverImage{alt,asset->{_id,metadata{dimensions{width,height}}}},
        "coverAlt":coverImage.alt,super8VideoUrl,order,
        photos[]{ "image":image{alt,asset->{_id,metadata{dimensions{width,height}}}},alt,caption,layoutHint },
        "additionalPhotos":additionalPhotos[]${imageProjection}
      }`),
      client.fetch<SanityPagePhotos | null>(`*[_id == "homePage" && _type == "homePage"][0]{
        "homeHero":heroImages[]${imageProjection},
        "homeGallery":galleryImages[]{alt,"collectionSlug":collection->slug.current,asset->{_id,metadata{dimensions{width,height}}}},
        "homePortrait":portrait${imageProjection},
        "homeBanner":banner${imageProjection},
        "homeApproach":approachImages[]${imageProjection}
      }`),
      client.fetch<SanityPagePhotos | null>(`*[_id == "investmentPage" && _type == "investmentPage"][0]{
        "investmentHero":hero${imageProjection},"investmentDetail":detail${imageProjection},
        "investmentWeddings":weddings${imageProjection},"investmentElopements":elopements${imageProjection},
        "investmentPortraits":portraits${imageProjection}
      }`),
      client.fetch<SanityPagePhotos | null>(`*[_id == "aboutPage" && _type == "aboutPage"][0]{"aboutPortrait":portrait${imageProjection}}`),
      client.fetch<SanityPagePhotos | null>(`*[_id == "contactPage" && _type == "contactPage"][0]{
        "contactHero":hero${imageProjection},"contactDetail":detail${imageProjection}
      }`)
    ]);

    const site: SiteSettings = siteDocument ? {
      ...fallbackSite,
      ...siteDocument,
      heroImage: imageSource(siteDocument.heroImage, fallbackSite.heroImage, builder),
      artistImage: imageSource(siteDocument.artistPortrait, fallbackSite.artistImage, builder)
    } : fallbackSite;

    const collections: Collection[] = collectionDocuments?.length
      ? collectionDocuments.map(collection => {
          const fallback = fallbackCollections[0];
          return {
          ...collection,
          coverImage: imageSource(collection.coverImage, fallback.coverImage, builder),
          coverAlt: collection.coverAlt || collection.coverImage?.alt || fallback.coverAlt,
          mediums: collection.mediums ?? [],
          storyIntro: collection.storyIntro ?? '',
          photos: [
            ...(collection.photos?.map((photo, photoIndex) => ({
              ...photo,
              image: imageSource(photo.image, fallback.photos[photoIndex % fallback.photos.length].image, builder)
            })) ?? []),
            ...(collection.additionalPhotos?.filter(photo => photo?.asset?._id).map(photo => ({
              image: imageSource(photo, fallback.coverImage, builder),
              alt: photo.alt || fallback.coverAlt,
              caption: photo.caption,
              layoutHint: 'pair' as const
            })) ?? [])
          ]
          };
        })
      : fallbackCollections;

    const collectionsBySlug = new Map(collections.map(collection => [collection.slug, collection]));
    const featuredCollections = siteDocument?.featuredCollections?.flatMap(reference => {
      const slug = reference?.slug;
      const collection = slug ? collectionsBySlug.get(slug) : undefined;
      return collection ? [collection] : [];
    }) ?? [];
    const investmentCollection = siteDocument?.investmentCollection?.slug
      ? collectionsBySlug.get(siteDocument.investmentCollection.slug) ?? null
      : null;

    const selectedImage = (image: SanityImage | null | undefined) =>
      image?.asset?._id ? imageSource(image, fallbackSite.heroImage, builder) : undefined;
    const selectedImages = (images: SanityImage[] | null | undefined) =>
      images?.flatMap(image => {
        const selected = selectedImage(image);
        return selected ? [selected] : [];
      }) ?? [];
    const pagePhotos: PagePhotography = {
      homeHero: selectedImages(homeDocument?.homeHero),
      homeGallery: homeDocument?.homeGallery?.flatMap(photo => {
        const image = selectedImage(photo);
        return image ? [{ image, slug: photo.collectionSlug || undefined }] : [];
      }) ?? [],
      homePortrait: selectedImage(homeDocument?.homePortrait),
      homeBanner: selectedImage(homeDocument?.homeBanner),
      homeApproach: selectedImages(homeDocument?.homeApproach),
      investmentHero: selectedImage(investmentDocument?.investmentHero),
      investmentDetail: selectedImage(investmentDocument?.investmentDetail),
      investmentWeddings: selectedImage(investmentDocument?.investmentWeddings),
      investmentElopements: selectedImage(investmentDocument?.investmentElopements),
      investmentPortraits: selectedImage(investmentDocument?.investmentPortraits),
      aboutPortrait: selectedImage(aboutDocument?.aboutPortrait),
      contactHero: selectedImage(contactDocument?.contactHero),
      contactDetail: selectedImage(contactDocument?.contactDetail)
    };

    return { site, collections, featuredCollections, investmentCollection, pagePhotos };
  } catch (error) {
    if (import.meta.env.DEV) console.warn('Sanity content fetch failed; using bundled portfolio defaults.', error);
    return { site: fallbackSite, collections: fallbackCollections, featuredCollections: [], investmentCollection: null, pagePhotos: emptyPagePhotos };
  }
}
