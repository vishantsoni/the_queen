import { NextResponse, type NextRequest } from 'next/server';
import {
  canRoleAccessPath,
  getRequiredRolesForPath,
  getSessionFromRequest,
  ROLE_HOME_PATH,
} from '@/lib/auth';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/auth') ||
    pathname === '/api/health' ||
    pathname.includes('/images/') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  const requiredRoles = getRequiredRolesForPath(pathname);
  if (!requiredRoles) {
    return NextResponse.next();
  }

  const session = await getSessionFromRequest(request);
  const isApiRoute = pathname.startsWith('/api/');

  if (!session) {
    if (isApiRoute) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    const loginUrl = new URL('/login/CustomerLogin.html', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!canRoleAccessPath(session.role, pathname)) {
    if (isApiRoute) {
      return NextResponse.json(
        { error: 'Forbidden: insufficient role permissions' },
        { status: 403 }
      );
    }
    const fallbackPath = ROLE_HOME_PATH[session.role] || '/home/Home.html';
    const fallbackUrl = new URL(fallbackPath, request.url);
    fallbackUrl.searchParams.set('notice', 'restricted');
    return NextResponse.redirect(fallbackUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
