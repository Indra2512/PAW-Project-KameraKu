import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const rawMiddleware = require('../../../middlewares/validateChatInput');

const validateChatInput =
  typeof rawMiddleware === 'function'
    ? rawMiddleware
    : rawMiddleware.validateChatInput ||
      rawMiddleware.validate ||
      rawMiddleware.default ||
      Object.values(rawMiddleware).find((item) => typeof item === 'function');

describe('Unit Test - validateChatInput middleware', () => {
  let res;
  let next;

  beforeEach(() => {
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    next = vi.fn();
  });

  it('memastikan validateChatInput berupa fungsi yang dapat dipanggil', () => {
    expect(typeof validateChatInput).toBe('function');
  });

  it('memanggil next() dan menyimpan sanitizedMessage saat input valid', () => {
    const req = { body: { message: '  rekomendasi kamera low light  ' } };

    validateChatInput(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.sanitizedMessage).toBe('rekomendasi kamera low light');
    expect(res.status).not.toHaveBeenCalled();
  });

  it('menolak pesan kosong dengan status 400', () => {
    const req = { body: { message: '   ' } };

    validateChatInput(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalled();
  });

  it('menolak body tanpa properti message dengan status 400', () => {
    const req = { body: {} };

    validateChatInput(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('menolak pesan yang terlalu panjang dengan status 400', () => {
    const req = { body: { message: 'a'.repeat(5000) } };

    validateChatInput(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
  });
});