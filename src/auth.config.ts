// Auth.js shared config — Edge-safe. Imported by src/middleware.ts.
// This file must NOT import @prisma/client, bcryptjs, otplib, or anything
// that imports them (notably src/lib/auth.ts, which imports bcryptjs).
// The Node-only pieces (Credentials provider, authorize(), Prisma, TOTP)
// live in src/auth.ts, which spreads this config.
import type { NextAuthConfig } from 'next-auth';

// 12 hours, in seconds — must match SESSION_TTL_MS in src/lib/auth.ts
// (which cannot be imported here: it pulls in bcryptjs).
const SESSION_MAX_AGE_SECONDS = 12 * 3600;

export const authConfig = {
  trustHost: true,
  session: { strategy: 'jwt', maxAge: SESSION_MAX_AGE_SECONDS },
  jwt: { maxAge: SESSION_MAX_AGE_SECONDS },
  pages: { signIn: '/admin/login' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        (token as Record<string, unknown>).role = (user as { role?: string }).role;
        token.sub = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.sub ?? '';
        (session.user as { role?: string }).role = typeof (token as Record<string, unknown>).role === 'string' ? ((token as Record<string, unknown>).role as string) : undefined;
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
