// Auth.js (next-auth v5) — Stage 2 (v1.5.0). Maintained authentication
// library replacing the hand-rolled session handling.
//
// What is preserved from before:
// - Passwords are still verified with bcryptjs against the existing
//   passwordHash values — existing hashes keep working, no password reset
//   is needed after the upgrade.
// - TOTP MFA (otplib) is still a second step AFTER the password check:
//   when a user has totpEnabled, sign-in requires a valid authenticator
//   code in addition to the password.
// - Sessions last 12 hours and accounts lock for 15 minutes after 5
//   consecutive failed password attempts (see src/lib/auth.ts).
// - No default credentials: the first Owner is created only by
//   first-installation setup (POST /api/auth/setup).
//
// Sessions are Auth.js JWT sessions (no database session rows). The legacy
// Session table is retained in the schema but no longer written to.
// Requires AUTH_SECRET in .env (generate with `openssl rand -hex 32`);
// set AUTH_TRUST_HOST=true behind a proxy / in production.
import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { authenticator } from 'otplib';
import { prisma } from '@/lib/prisma';
import { SESSION_TTL_MS, MAX_FAILED_ATTEMPTS, LOCKOUT_MS, isLockedOut, shouldLock, verifyPassword } from '@/lib/auth';
import { normalizeRole } from '@/lib/roles';

// Auth.js rethrows these from authorize() to the sign-in caller, so the
// login form can show a useful message without leaking which check failed
// (unknown email and wrong password share one generic message).
class InvalidCredentials extends CredentialsSignin {
  code = 'invalid_credentials';
}
class AccountLocked extends CredentialsSignin {
  code = 'account_locked';
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: 'jwt', maxAge: SESSION_TTL_MS / 1000 }, // 12 hours
  jwt: { maxAge: SESSION_TTL_MS / 1000 },
  pages: { signIn: '/admin/login' },
  providers: [
    Credentials({
      name: 'Email and password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        totp: { label: 'TOTP code (if MFA enabled)', type: 'text' },
      },
      async authorize(credentials) {
        const email = String(credentials?.email || '');
        const password = String(credentials?.password || '');
        const totp = String(credentials?.totp || '');
        const u = await prisma.user.findUnique({ where: { email } });
        // Same generic error for unknown emails (no user enumeration).
        if (!u) throw new InvalidCredentials('Invalid credentials');
        if (isLockedOut(u.lockedUntil)) throw new AccountLocked('Account locked after repeated failed sign-ins. Try again later.');
        if (!(await verifyPassword(password, u.passwordHash))) {
          const failedAttempts = u.failedAttempts + 1;
          await prisma.user.update({
            where: { id: u.id },
            data: { failedAttempts, ...(shouldLock(failedAttempts) ? { lockedUntil: new Date(Date.now() + LOCKOUT_MS) } : {}) },
          });
          throw new InvalidCredentials('Invalid credentials');
        }
        // Second step, after the password check: TOTP when enrolled.
        if (u.totpEnabled) {
          if (!u.totpSecret || !authenticator.check(totp, u.totpSecret)) throw new InvalidCredentials('TOTP code required / invalid');
        }
        await prisma.user.update({ where: { id: u.id }, data: { failedAttempts: 0, lockedUntil: null } });
        return { id: u.id, email: u.email, name: u.name ?? undefined, role: normalizeRole(u.role) };
      },
    }),
  ],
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
});

// Re-exported for the login form: Auth.js throws these on failed sign-in.
export { InvalidCredentials, AccountLocked };
export { MAX_FAILED_ATTEMPTS };
