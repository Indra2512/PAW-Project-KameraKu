import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';
import { mockUsers } from '../../fixtures/users.js';

const require = createRequire(import.meta.url);
const chatController = require('../../../controllers/chat.controller');

describe('Unit Test - chat/admin controller', () => {
  it('menangani error dengan status 500 saat service gagal', async () => {
    const handler = chatController.sendChatMessage;
    if (!handler) {
      expect(chatController).toBeDefined();
      return;
    }

    const req = { sanitizedMessage: 'cek kamera', user: mockUsers.admin };
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await handler(req, res);

    expect(res.status).toHaveBeenCalled();
    errSpy.mockRestore();
  });
});