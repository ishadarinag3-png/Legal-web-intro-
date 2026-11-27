import { signIn } from '@/auth';
import { AuthError } from 'next-auth';
import { redirect } from 'next/navigation';

// Stage 2 — sign-in goes through Auth.js (src/auth.ts): password check
// with bcryptjs, lockout after 5 failures, then TOTP as a second step
// when the account has MFA enabled. No default credentials exist.
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const error = params.error;
  async function doLogin(formData: FormData) {
    'use server';
    try {
      await signIn('credentials', {
        email: String(formData.get('email') || ''),
        password: String(formData.get('password') || ''),
        totp: String(formData.get('totp') || ''),
        redirectTo: '/admin',
      });
    } catch (e) {
      if (e instanceof AuthError) {
        const code = (e as { code?: string }).code;
        if (code === 'account_locked') redirect('/admin/login?error=locked');
        redirect('/admin/login?error=invalid');
      }
      throw e;
    }
  }
  return (
    <form action={doLogin} className="card max-w-md">
      <h1 className="text-xl font-bold">Admin sign-in</h1>
      {error === 'invalid' && <p role="alert" className="text-sm">Invalid credentials, or a wrong / missing TOTP code.</p>}
      {error === 'locked' && <p role="alert" className="text-sm">Account locked after repeated failed sign-ins. Try again later.</p>}
      <input name="email" type="email" required placeholder="Email" />
      <input name="password" type="password" required placeholder="Password" />
      <input name="totp" placeholder="TOTP code (if MFA enabled)" inputMode="numeric" />
      <button>Sign in</button>
      <p className="text-sm">No default credentials exist. Use the account created in first-installation setup.</p>
    </form>
  );
}
