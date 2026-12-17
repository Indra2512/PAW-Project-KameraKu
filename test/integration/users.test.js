import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const app = require('../../app');

describe('Integration Test - Halaman Utama & Route Aplikasi', () => {
  it('mengembalikan status 200 pada halaman utama (/)', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
  });
});