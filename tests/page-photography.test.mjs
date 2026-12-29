import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server;
let getSiteContent;
let responses;

const image = (id, alt = id) => ({
  alt,
  asset: { _id: id, metadata: { dimensions: { width: 1200, height: 800 } } }
});

before(async () => {
  const mocks = {
    'virtual:sanity-client': `
      export const createClient = () => ({
        fetch: query => globalThis.__pagePhotographyFetch(query)
      });
    `,
    'virtual:sanity-images': `
      export const createImageUrlBuilder = () => ({
        image: source => ({
          width(value) { this.size = value; return this },
          auto() { return this },
          url() { return 'https://images.example/' + source.asset._ref + '?w=' + this.size }
        })
      });
    `
  };
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
    ssr: { noExternal: ['@sanity/client', '@sanity/image-url'] },
    define: {
      'import.meta.env.PUBLIC_SANITY_PROJECT_ID': JSON.stringify('test-project'),
      'import.meta.env.PUBLIC_SANITY_DATASET': JSON.stringify('production')
    },
    plugins: [{
      name: 'sanity-test-mocks',
      enforce: 'pre',
      resolveId(id) {
        if (id === '@sanity/client') return 'virtual:sanity-client';
        if (id === '@sanity/image-url') return 'virtual:sanity-images';
      },
      load(id) { return mocks[id]; }
    }]
  });
  ({ getSiteContent } = await server.ssrLoadModule('/src/lib/sanity.ts'));
  globalThis.__pagePhotographyFetch = async query => {
    if (query.includes('_type == "siteSettings"')) return responses.site;
    if (query.includes('_type == "collection"')) return responses.collections;
    if (query.includes('_id == "homePage"')) return responses.home;
    if (query.includes('_id == "investmentPage"')) return responses.investment;
    if (query.includes('_id == "aboutPage"')) return responses.about;
    if (query.includes('_id == "contactPage"')) return responses.contact;
    throw new Error(`Unexpected query: ${query}`);
  };
});

after(async () => {
  delete globalThis.__pagePhotographyFetch;
  await server?.close();
});

test('preserves session galleries and appends bulk-uploaded photos', async () => {
  responses = {
    site: null,
    collections: [{
      title: 'Shoot', slug: 'shoot', coverImage: image('cover'),
      photos: [{ image: image('old'), alt: 'Old photo', layoutHint: 'full' }],
      additionalPhotos: [{ ...image('new', 'New photo'), caption: 'Caption' }]
    }],
    home: null, investment: null, about: null, contact: null
  };
  const result = await getSiteContent();
  assert.deepEqual(result.collections[0].photos.map(photo => photo.alt), ['Old photo', 'New photo']);
  assert.equal(result.collections[0].photos[1].caption, 'Caption');
  assert.deepEqual(result.pagePhotos.homeGallery, []);
});

test('selects independently ordered homepage photos with optional session links and page-specific photos', async () => {
  responses = {
    site: null, collections: [],
    home: {
      homeHero: [image('hero-b'), image('hero-a')],
      homeGallery: [{ ...image('linked'), collectionSlug: 'shoot' }, image('unlinked')],
      homeBanner: image('banner'),
      homeApproach: [image('approach')]
    },
    investment: { investmentHero: image('investment'), investmentWeddings: image('wedding') },
    about: { aboutPortrait: image('about') },
    contact: { contactHero: image('contact'), contactDetail: image('contact-detail') }
  };
  const { pagePhotos } = await getSiteContent();
  assert.deepEqual(pagePhotos.homeHero.map(photo => photo.alt), ['hero-b', 'hero-a']);
  assert.deepEqual(pagePhotos.homeGallery.map(photo => photo.slug), ['shoot', undefined]);
  assert.equal(pagePhotos.homeBanner.alt, 'banner');
  assert.equal(pagePhotos.homeApproach[0].alt, 'approach');
  assert.equal(pagePhotos.investmentHero.alt, 'investment');
  assert.equal(pagePhotos.investmentWeddings.alt, 'wedding');
  assert.equal(pagePhotos.aboutPortrait.alt, 'about');
  assert.equal(pagePhotos.contactHero.alt, 'contact');
  assert.equal(pagePhotos.contactDetail.alt, 'contact-detail');
});
