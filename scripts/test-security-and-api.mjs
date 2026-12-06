import assert from 'node:assert/strict';
import http from 'node:http';

process.env.NODE_ENV = 'test';

const { default: app, calculateIndianEscrowTax } = await import('../backend/server/server.js');

const server = http.createServer(app);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const BASE_URL = `http://127.0.0.1:${port}`;

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`PASS: ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL: ${name}\n  ${err?.stack || err}`);
    failed += 1;
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  let body = null;
  const text = await res.text();
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

await test('GET /api/health returns 200', async () => {
  const res = await request('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'healthy');
});

await test('GET /api/metrics returns 200', async () => {
  const res = await request('/api/metrics');
  assert.equal(res.status, 200);
});

await test('Unauthenticated access to protected endpoints returns 401/403', async () => {
  const endpoints = [
    { method: 'GET', path: '/api/reels/admin' },
    { method: 'GET', path: '/api/kyc/status' },
    { method: 'POST', path: '/api/kyc/submit', body: JSON.stringify({ fullName: 'Test' }) },
    { method: 'DELETE', path: '/api/reels/nonexistent-id' },
    { method: 'GET', path: '/api/auth/users' },
    { method: 'POST', path: '/api/payments/create-order', body: JSON.stringify({ amountInr: 1000 }) },
  ];

  for (const ep of endpoints) {
    const res = await request(ep.path, { method: ep.method, body: ep.body });
    assert.ok(
      res.status === 401 || res.status === 403,
      `Expected 401/403 for ${ep.method} ${ep.path}, got ${res.status}`
    );
  }
});

await test('POST /api/auth/reset-password rejects missing or invalid resetCode', async () => {
  const missingCode = await request('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email: 'nobody@example.com', newPassword: 'Password123!' }),
  });
  assert.equal(missingCode.status, 400);

  const invalidCode = await request('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({
      email: 'nobody@example.com',
      resetCode: '000000',
      newPassword: 'Password123!',
    }),
  });
  assert.equal(invalidCode.status, 400);
});

await test('calculateIndianEscrowTax & POST /api/payments/calculate-tax verify 18% GST and 10% TDS', async () => {
  const belowThreshold = calculateIndianEscrowTax(10000);
  assert.equal(belowThreshold.baseAmountInr, 10000);
  assert.equal(belowThreshold.gstAmountInr, 1800);
  assert.equal(belowThreshold.tdsAmountInr, 0);
  assert.equal(belowThreshold.totalPayableInr, 11800);
  assert.equal(belowThreshold.creatorNetPayoutInr, 10000);

  const aboveThreshold = calculateIndianEscrowTax(50000);
  assert.equal(aboveThreshold.baseAmountInr, 50000);
  assert.equal(aboveThreshold.gstRatePercent, 18);
  assert.equal(aboveThreshold.gstAmountInr, 9000);
  assert.equal(aboveThreshold.tdsRatePercent, 10);
  assert.equal(aboveThreshold.tdsAmountInr, 5000);
  assert.equal(aboveThreshold.totalPayableInr, 59000);
  assert.equal(aboveThreshold.creatorNetPayoutInr, 45000);

  const res = await request('/api/payments/calculate-tax', {
    method: 'POST',
    body: JSON.stringify({ baseAmountInr: 50000 }),
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.gstAmountInr, 9000);
  assert.equal(res.body.tdsAmountInr, 5000);
  assert.equal(res.body.totalPayableInr, 59000);
});

server.closeAllConnections?.();
server.close();
console.log(`\nSecurity & API Test Summary: ${passed} passed, ${failed} failed.`);
process.exit(failed > 0 ? 1 : 0);
