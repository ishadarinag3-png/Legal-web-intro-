import NextAuth from 'next-auth';
import { authConfig } from './auth.config';
import { NextResponse } from 'next/server';
import { canAccessDashboard } from '@/lib/roles';

// Edge-safe: authConfig contains no Prisma / bcryptjs / otplib imports.
const { auth } = NextAuth(authConfig);

// Stage 2 — Auth.js middleware. Defence in depth: /admin is also guarded
// by the admin layout (currentUser). The middleware:
//  - lets anyone reach /admin/login and /admin/setup (setup must work
//    before any account exists);
//  - redirects unauthenticated visitors to /admin/login;
//  - redirects signed-in Learners to the public home page — a Learner
//    cannot reach the dashboard, even by typing the URL;
//  - adds security headers to every response.
export default auth((req) => {
  const res = NextResponse.next();
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('X-Frame-Options', 'DENY');
  const pathname = req.nextUrl.pathname;
  if (!pathname.startsWith('/admin')) return res;
  if (pathname === '/admin/login' || pathname === '/admin/setup') return res;
  if (!req.auth?.user) return NextResponse.redirect(new URL('/admin/login', req.nextUrl));
  const role = (req.auth.user as { role?: string }).role;
  if (!canAccessDashboard(role)) return NextResponse.redirect(new URL('/', req.nextUrl));
  return res;
});

export const config = { matcher: ['/((?!_next/static|favicon.ico).*)'] };
