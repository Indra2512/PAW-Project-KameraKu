import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

describe('Unit Test - gemini.service', () => {
  it('memuat modul gemini.service tanpa error', () => {
    const productModelPath = require.resolve('../../../models/productModel');
    require.cache[productModelPath] = {
      id: productModelPath,
      filename: productModelPath,
      loaded: true,
      exports: {
        getAll: vi.fn().mockResolvedValue([]),
      },
    };

    const geminiService = require('../../../services/gemini.service');
    expect(geminiService).toBeDefined();
  });
});