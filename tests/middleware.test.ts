import { describe, it, expect } from 'vitest';
import { shouldRedirectToAdminLogin } from '@/lib/security/admin-guard';

describe('shouldRedirectToAdminLogin', () => {
  it('redirects unauthenticated requests targeting protected /admin routes', () => {
    expect(shouldRedirectToAdminLogin('/admin', false)).toBe(true);
    expect(shouldRedirectToAdminLogin('/admin/siswa', false)).toBe(true);
  });

  it('allows unauthenticated access to /admin/login and all public routes', () => {
    expect(shouldRedirectToAdminLogin('/admin/login', false)).toBe(false);
    expect(shouldRedirectToAdminLogin('/', false)).toBe(false);
    expect(shouldRedirectToAdminLogin('/confess', false)).toBe(false);
  });

  it('allows authenticated admin users on /admin routes', () => {
    expect(shouldRedirectToAdminLogin('/admin/galeri', true)).toBe(false);
  });
});
