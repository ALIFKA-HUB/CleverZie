export function shouldRedirectToAdminLogin(
  pathname: string,
  hasUser: boolean
): boolean {
  if (pathname !== '/admin' && !pathname.startsWith('/admin/')) {
    return false;
  }
  if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) {
    return false;
  }
  return !hasUser;
}
