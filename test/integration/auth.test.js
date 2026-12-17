import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const app = require('../../app');

describe('Integration Test - Endpoint Chat AI (/api/chat)', () => {
  it('menolak permintaan POST /api/chat jika message kosong (400)', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ message: '' });

    expect(res.status).toBe(400);
  });
});