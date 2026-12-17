import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const responseHandler = require('../../../utils/responseHandler');

describe('Unit Test - responseHandler', () => {
  it('mengembalikan format respons sukses sesuai status code', () => {
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    const fn = responseHandler.successResponse || responseHandler;
    fn(res, 200, 'Berhasil', { ok: true });

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        message: 'Berhasil',
      })
    );
  });

  it('mengembalikan format respons error sesuai status code', () => {
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    const fn = responseHandler.errorResponse || responseHandler;
    fn(res, 400, 'Input tidak valid');

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Input tidak valid',
      })
    );
  });
});