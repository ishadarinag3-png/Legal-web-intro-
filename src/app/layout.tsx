import './globals.css';
import { prisma } from '@/lib/prisma';
import { resolveSettings, settingsCssVars } from '@/lib/settings';
import Link from 'next/link';
import type { Metadata } from 'next';

// Stage 2 — the public site reads the website settings from the database
// on every request (no caching of settings), so a change saved in the
// Owner dashboard is visible after a refresh. Colours apply as CSS
// variables (--lpa-primary / --lpa-accent); the logo and site name come
// from the saved settings; navigation comes from the NavItem table.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const s = resolveSettings(await prisma.siteSetting.findFirst().catch(() => null));
  return { title: s.siteName, description: s.description || 'Practical legal education for Indian junior advocates.' };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nav = await prisma.navItem.findMany({ where: { visible: true }, orderBy: { sortOrder: 'asc' } }).catch(() => []);
  const settings = resolveSettings(await prisma.siteSetting.findFirst().catch(() => null));
  const vars = settingsCssVars(settings);
  return (
    <html lang="en">
      <body style={vars as React.CSSProperties}>
        <a href="#main-content" className="skip-link">Skip to main content</a>
        <header className="border-b p-4 flex gap-4 items-center">
          {settings.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.logoUrl} alt={settings.siteName} className="h-10 w-auto" />
          ) : (
            <Link href="/" className="font-bold text-xl" style={{ color: 'var(--lpa-primary)' }}>{settings.siteName}</Link>
          )}
          <nav aria-label="Main navigation" className="flex gap-4">
            {nav.map((n) => <Link key={n.id} href={n.href}>{n.label}</Link>)}
          </nav>
          <Link href="/admin" className="ml-auto">Admin</Link>
        </header>
        <main id="main-content" className="max-w-4xl mx-auto p-4">{children}</main>
        <footer className="border-t p-4 text-sm">{settings.siteName} — educational material only; verify against primary sources.</footer>
      </body>
    </html>
  );
}
