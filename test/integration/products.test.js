import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const app = require('../../app');

describe('Integration Test - Endpoint Produk / Katalog', () => {
  it('mengembalikan respons HTTP valid saat mengakses endpoint API', async () => {
    const res = await request(app).get('/api/products');
    expect([200, 404]).toContain(res.status);
  });
});