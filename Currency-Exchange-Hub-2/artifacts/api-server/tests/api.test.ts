import supertest from 'supertest';
import http from 'http';
import app from '../src/app';
import { initDatabase, getPool } from '../src/models/database';
import bcrypt from 'bcryptjs';

let server: http.Server;
let request: ReturnType<typeof supertest>;
let adminToken: string;
let userToken: string;

beforeAll(async () => {
  await initDatabase();

  const pool = getPool();

  await pool.query('DELETE FROM conversions');
  await pool.query('DELETE FROM exchange_rates');
  await pool.query('DELETE FROM currencies');
  await pool.query('DELETE FROM security_logs');
  await pool.query('DELETE FROM users');

  const adminPw = await bcrypt.hash('admin123', 10);
  const userPw = await bcrypt.hash('user123', 10);
  await pool.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?), (?, ?, ?)', [
    'testadmin', adminPw, 'admin',
    'testuser', userPw, 'user',
  ]);

  await pool.query(`INSERT INTO currencies (code, name, symbol) VALUES 
    ('USD', 'US Dollar', '$'), ('EUR', 'Euro', '€'), ('GBP', 'British Pound', '£')`);

  await pool.query(`INSERT INTO exchange_rates (base_currency_code, target_currency_code, rate) VALUES 
    ('USD', 'EUR', 0.92), ('USD', 'GBP', 0.79)`);

  server = http.createServer(app.callback());
  request = supertest(server);
});

afterAll(async () => {
  const pool = getPool();
  await pool.end();
  if (server) server.close();
});

describe('Auth API', () => {
  test('POST /api/auth/login - admin login returns token', async () => {
    const res = await request
      .post('/api/auth/login')
      .send({ username: 'testadmin', password: 'admin123' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe('admin');
    expect(res.body.data.user.scopes).toContain('write:currencies');
    adminToken = res.body.data.token;
  });

  test('POST /api/auth/login - user login returns token', async () => {
    const res = await request
      .post('/api/auth/login')
      .send({ username: 'testuser', password: 'user123' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('user');
    expect(res.body.data.user.scopes).not.toContain('write:currencies');
    userToken = res.body.data.token;
  });

  test('POST /api/auth/login - invalid credentials returns 401', async () => {
    const res = await request
      .post('/api/auth/login')
      .send({ username: 'testadmin', password: 'wrong' })
      .expect(401);

    expect(res.body.success).toBe(false);
  });

  test('POST /api/auth/register - creates new user', async () => {
    const res = await request
      .post('/api/auth/register')
      .send({ username: 'newuser', password: 'password123' })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('user');
  });

  test('POST /api/auth/register - duplicate username returns 409', async () => {
    await request
      .post('/api/auth/register')
      .send({ username: 'testadmin', password: 'password123' })
      .expect(409);
  });

  test('GET /api/auth/me - returns current user', async () => {
    const res = await request
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.data.username).toBe('testadmin');
  });

  test('GET /api/auth/me - no token returns 401', async () => {
    await request.get('/api/auth/me').expect(401);
  });
});

describe('Currencies API', () => {
  test('GET /api/currencies - lists currencies with pagination headers', async () => {
    const res = await request
      .get('/api/currencies')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.headers['x-total-count']).toBeDefined();
    expect(res.headers['x-page']).toBe('1');
    expect(res.headers['x-per-page']).toBeDefined();
    expect(res.headers['x-total-pages']).toBeDefined();
  });

  test('GET /api/currencies - returns ETag header', async () => {
    const res = await request
      .get('/api/currencies')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.headers['etag']).toBeDefined();
  });

  test('GET /api/currencies - If-None-Match returns 304', async () => {
    const first = await request
      .get('/api/currencies')
      .set('Authorization', `Bearer ${adminToken}`);

    const etag = first.headers['etag'];

    await request
      .get('/api/currencies')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('If-None-Match', etag)
      .expect(304);
  });

  test('GET /api/currencies/:id - returns single currency', async () => {
    const list = await request
      .get('/api/currencies')
      .set('Authorization', `Bearer ${adminToken}`);

    const id = list.body.data[0].id;

    const res = await request
      .get(`/api/currencies/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.data.code).toBeDefined();
  });

  test('GET /api/currencies/999 - returns 404', async () => {
    await request
      .get('/api/currencies/999')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });

  test('POST /api/currencies - admin can create', async () => {
    const res = await request
      .post('/api/currencies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'JPY', name: 'Japanese Yen', symbol: '¥' })
      .expect(201);

    expect(res.body.data.code).toBe('JPY');
  });

  test('POST /api/currencies - user cannot create (403)', async () => {
    await request
      .post('/api/currencies')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' })
      .expect(403);
  });

  test('POST /api/currencies - missing fields returns 400', async () => {
    await request
      .post('/api/currencies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'AUD' })
      .expect(400);
  });

  test('PUT /api/currencies/:id - admin can update', async () => {
    const list = await request
      .get('/api/currencies')
      .set('Authorization', `Bearer ${adminToken}`);

    const id = list.body.data[0].id;

    const res = await request
      .put(`/api/currencies/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: list.body.data[0].code, name: 'Updated Name', symbol: list.body.data[0].symbol })
      .expect(200);

    expect(res.body.data.name).toBe('Updated Name');
  });

  test('DELETE /api/currencies - requires X-Confirm-Delete header', async () => {
    const created = await request
      .post('/api/currencies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'TMP', name: 'Temporary', symbol: 'T' });

    await request
      .delete(`/api/currencies/${created.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);
  });

  test('DELETE /api/currencies - with X-Confirm-Delete succeeds', async () => {
    const created = await request
      .post('/api/currencies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'DEL', name: 'Delete Me', symbol: 'D' });

    await request
      .delete(`/api/currencies/${created.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Confirm-Delete', 'true')
      .expect(200);
  });

  test('Unauthenticated request returns 401', async () => {
    await request.get('/api/currencies').expect(401);
  });
});

describe('Rates API', () => {
  test('GET /api/rates - lists rates with pagination', async () => {
    const res = await request
      .get('/api/rates')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.headers['x-total-count']).toBeDefined();
  });

  test('GET /api/rates/:base/:target - returns specific rate', async () => {
    const res = await request
      .get('/api/rates/USD/EUR')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(Number(res.body.data.rate)).toBeCloseTo(0.92, 1);
  });

  test('GET /api/rates/:base/:target - 404 for unknown pair', async () => {
    await request
      .get('/api/rates/XYZ/ABC')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });

  test('POST /api/rates - admin can create', async () => {
    const res = await request
      .post('/api/rates')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ base_currency_code: 'EUR', target_currency_code: 'GBP', rate: 0.86 })
      .expect(201);

    expect(res.body.success).toBe(true);
  });

  test('POST /api/rates - user cannot create (403)', async () => {
    await request
      .post('/api/rates')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ base_currency_code: 'GBP', target_currency_code: 'EUR', rate: 1.16 })
      .expect(403);
  });
});

describe('Conversions API', () => {
  test('POST /api/convert - converts currency', async () => {
    const res = await request
      .post('/api/convert')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ from: 'USD', to: 'EUR', amount: 100 })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.result).toBeDefined();
    expect(res.body.data.rate).toBeDefined();
    expect(res.body.data.from).toBe('USD');
    expect(res.body.data.to).toBe('EUR');
  });

  test('POST /api/convert - same currency returns amount', async () => {
    const res = await request
      .post('/api/convert')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ from: 'USD', to: 'USD', amount: 50 })
      .expect(200);

    expect(res.body.data.result).toBe(50);
    expect(res.body.data.rate).toBe(1);
  });

  test('POST /api/convert - missing fields returns 400', async () => {
    await request
      .post('/api/convert')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ from: 'USD' })
      .expect(400);
  });

  test('POST /api/convert - unknown pair returns 404', async () => {
    await request
      .post('/api/convert')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ from: 'JPY', to: 'GBP', amount: 1000 })
      .expect(404);
  });

  test('GET /api/conversions - returns user conversions', async () => {
    const res = await request
      .get('/api/conversions')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.headers['x-total-count']).toBeDefined();
  });
});

describe('Content-Type validation', () => {
  test('POST with non-JSON content-type returns 415', async () => {
    await request
      .post('/api/auth/login')
      .set('Content-Type', 'text/plain')
      .send('username=admin&password=admin123')
      .expect(415);
  });
});

describe('HATEOAS Links', () => {
  test('GET /api/currencies - response includes _links', async () => {
    const res = await request
      .get('/api/currencies')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body._links).toBeDefined();
    expect(res.body._links.self).toBeDefined();
    expect(res.body.data[0]._links).toBeDefined();
    expect(res.body.data[0]._links.self.href).toContain('/api/currencies/');
  });

  test('GET /api/rates - response includes _links', async () => {
    const res = await request
      .get('/api/rates')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body._links).toBeDefined();
    expect(res.body.data[0]._links.convert).toBeDefined();
  });

  test('POST /api/auth/login - response includes _links', async () => {
    const res = await request
      .post('/api/auth/login')
      .send({ username: 'testadmin', password: 'admin123' })
      .expect(200);

    expect(res.body.data._links).toBeDefined();
    expect(res.body.data._links.currencies).toBeDefined();
    expect(res.body.data._links.rates).toBeDefined();
  });
});

describe('Security Logs API', () => {
  test('GET /api/security-logs - admin can access', async () => {
    const res = await request
      .get('/api/security-logs')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.headers['x-total-count']).toBeDefined();
  });

  test('GET /api/security-logs - user cannot access (403)', async () => {
    await request
      .get('/api/security-logs')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
  });

  test('GET /api/security-logs - includes _links', async () => {
    const res = await request
      .get('/api/security-logs')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body._links).toBeDefined();
    expect(res.body._links.self).toBeDefined();
  });
});

describe('Health Check', () => {
  test('GET /api/healthz - returns ok with _links', async () => {
    const res = await request
      .get('/api/healthz')
      .expect(200);

    expect(res.body.status).toBe('ok');
    expect(res.body._links).toBeDefined();
    expect(res.body._links.currencies).toBeDefined();
  });
});
