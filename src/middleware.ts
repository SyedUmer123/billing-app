// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Get the token from the user's cookies
  const token = request.cookies.get('authToken')?.value;
  const { pathname } = request.nextUrl;

  // If the user is not logged in (no token) AND is trying to access
  // any page other than the login page, redirect them to /login.
  if (!token && pathname !== '/login') {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // If the user IS logged in (has a token) AND tries to visit the
  // login page, redirect them to the dashboard.
  if (token && pathname === '/login') {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Otherwise, allow them to proceed.
  return NextResponse.next();
}

// Configuration to specify which paths the middleware should run on.
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};


