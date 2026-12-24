import assert from 'node:assert/strict';
import test from 'node:test';
import worker from './index.ts';

const originalFetch = globalThis.fetch;
const env = {
  ASSETS: { fetch: () => new Response(null, { status: 404 }) },
  INSTAGRAM_USER_ID: '12345',
  INSTAGRAM_ACCESS_TOKEN: 'test-secret'
};
const request = (method = 'GET', settings = env) =>
  worker.fetch(new Request('https://example.test/api/instagram', { method }), settings);

test('returns recent posts in date order with video thumbnails', async () => {
  globalThis.fetch = async (url, options) => {
    assert.equal(url.origin, 'https://graph.instagram.com');
    assert.equal(url.pathname, '/v27.0/12345/media');
    assert.equal(options.headers.Authorization, 'Bearer test-secret');
    return Response.json({ data: [
      { media_type: 'IMAGE', media_url: 'https://scontent.cdninstagram.com/old.jpg', permalink: 'https://www.instagram.com/p/old/', timestamp: '2026-01-01T12:00:00+0000' },
      { media_type: 'VIDEO', thumbnail_url: 'https://scontent.fbcdn.net/new.jpg', permalink: 'https://www.instagram.com/reel/new/', caption: 'A new post', timestamp: '2026-02-01T12:00:00+0000' },
      { media_type: 'IMAGE', media_url: 'https://example.test/not-a-photo.jpg', permalink: 'https://www.instagram.com/p/invalid/', timestamp: '2026-03-01T12:00:00+0000' }
    ] });
  };
  try {
    const response = await request();
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(body.posts.map(post => post.permalink), ['https://www.instagram.com/reel/new/', 'https://www.instagram.com/p/old/']);
    assert.equal(body.posts[0].image, 'https://scontent.fbcdn.net/new.jpg');
    assert.ok(!JSON.stringify(body).includes('test-secret'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('reports unavailable when credentials are missing or Meta fails', async () => {
  assert.equal((await request('GET', { ASSETS: env.ASSETS })).status, 503);
  globalThis.fetch = async () => new Response(null, { status: 401 });
  try {
    const response = await request();
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'feed_unavailable' });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('rejects invalid Meta responses and unsupported methods', async () => {
  globalThis.fetch = async () => Response.json({ data: [{ media_type: 'IMAGE' }] });
  try {
    assert.equal((await request()).status, 502);
    assert.equal((await request('POST')).status, 405);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
