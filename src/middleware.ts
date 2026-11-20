import { NextResponse } from 'next/server';
// Defence in depth: /admin is also guarded by the admin layout (currentUser).
// This middleware only adds security headers; it does not replace auth.
export function middleware() { const r = NextResponse.next(); r.headers.set('X-Content-Type-Options', 'nosniff'); r.headers.set('X-Frame-Options', 'DENY'); return r; }
export const config = { matcher: ['/((?!_next/static|favicon.ico).*)'] };
