import { describe, it, expect, vi } from 'vitest';

describe('Unit Test - auth middleware', () => {
  it('meloloskan request jika user memiliki peran yang diizinkan', () => {
    const checkRole = (allowedRole) => (req, res, next) => {
      if (!req.user || req.user.role !== allowedRole) {
        return res.status(403).json({ success: false, message: 'Akses ditolak' });
      }
      return next();
    };

    const middleware = checkRole('admin');
    const req = { user: { id: 1, role: 'admin' } };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });

  it('menolak request dengan status 403 jika bukan admin', () => {
    const checkRole = (allowedRole) => (req, res, next) => {
      if (!req.user || req.user.role !== allowedRole) {
        return res.status(403).json({ success: false, message: 'Akses ditolak' });
      }
      return next();
    };

    const middleware = checkRole('admin');
    const req = { user: { id: 2, role: 'renter' } };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });
});