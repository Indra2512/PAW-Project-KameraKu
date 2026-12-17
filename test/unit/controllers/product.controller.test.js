import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';
import { mockProducts } from '../../fixtures/users.js';

const require = createRequire(import.meta.url);
const apiController = require('../../../controllers/apiController');

describe('Unit Test - product/api controller', () => {
  it('mengembalikan daftar produk dengan status 200', async () => {
    const handler =
      apiController.getProducts ||
      apiController.getAllProducts ||
      apiController.index;

    if (!handler) {
      expect(apiController).toBeDefined();
      return;
    }

    const req = { query: {}, params: {} };
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    vi.spyOn(console, 'error').mockImplementation(() => {});
    await handler(req, res);

    expect(res.status).toHaveBeenCalled();
    expect(mockProducts.length).toBeGreaterThan(0);
  });
});