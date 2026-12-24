import assert from 'node:assert/strict';
import test from 'node:test';
import worker from './index.ts';

const env = {
  ASSETS: { fetch: () => new Response(null, { status: 404 }) },
  RESEND_API_KEY: 'test-key',
  INQUIRY_TO_EMAIL: 'owner@example.test',
  CRM_WEBHOOK_URL: 'https://crm.example.test/inquiries'
};
const submit = body => worker.fetch(new Request('https://example.test/api/inquiry', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
}), env);
const originalFetch = globalThis.fetch;

test('delivers the expanded inquiry to email and CRM', async () => {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return new Response(null, { status: 200 });
  };
  try {
    const response = await submit({
      name: 'Alex Example', email: 'alex@example.test', eventDate: '2027-05-01', message: 'A small ceremony.',
      partnerName: 'Sam Example', instagram: '@example', location: 'San Francisco', services: ['SF City Hall', '35mm Film'],
      budget: '$5,000', planner: 'A planner', referral: 'A friend'
    });
    assert.equal(response.status, 200);
    const email = calls.find(call => call.url === 'https://api.resend.com/emails').body;
    const crm = calls.find(call => call.url === env.CRM_WEBHOOK_URL).body;
    for (const value of ['Sam Example', '@example', 'San Francisco', 'SF City Hall, 35mm Film', '$5,000', 'A planner', 'A friend']) {
      assert.ok(email.text.includes(value), `Email missing ${value}`);
    }
    assert.deepEqual(crm.services, ['SF City Hall', '35mm Film']);
    assert.equal(crm.partnerName, 'Sam Example');
    assert.equal(crm.instagram, '@example');
    assert.equal(crm.location, 'San Francisco');
    assert.equal(crm.budget, '$5,000');
    assert.equal(crm.planner, 'A planner');
    assert.equal(crm.referral, 'A friend');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('accepts existing inquiries without the new optional fields', async () => {
  globalThis.fetch = async () => new Response(null, { status: 200 });
  try {
    assert.equal((await submit({ name: 'Alex', email: 'alex@example.test', message: 'Hello' })).status, 200);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('delivers the updated services and other description', async () => {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return new Response(null, { status: 200 });
  };
  try {
    const services = ['Wedding', 'SF City Hall Wedding', 'Marin Civic Center Wedding', 'Elopement', 'Engagement Session', 'Maternity Session', 'Other'];
    const response = await submit({ name: 'Alex', email: 'alex@example.test', message: 'Hello', services, otherService: 'Family session' });
    assert.equal(response.status, 200);
    const email = calls.find(call => call.url === 'https://api.resend.com/emails').body;
    const crm = calls.find(call => call.url === env.CRM_WEBHOOK_URL).body;
    assert.ok(email.text.includes('Other service: Family session'));
    assert.deepEqual(crm.services, services);
    assert.equal(crm.otherService, 'Family session');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('rejects invalid service selections', async () => {
  const response = await submit({ name: 'Alex', email: 'alex@example.test', message: 'Hello', services: ['Unknown'] });
  assert.equal(response.status, 400);
});

test('rejects an oversized other service description', async () => {
  const response = await submit({ name: 'Alex', email: 'alex@example.test', message: 'Hello', services: ['Other'], otherService: 'x'.repeat(201) });
  assert.equal(response.status, 400);
});

test('reports an email delivery failure', async () => {
  globalThis.fetch = async () => new Response(null, { status: 503 });
  try {
    const response = await submit({ name: 'Alex', email: 'alex@example.test', message: 'Hello' });
    assert.equal(response.status, 502);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
