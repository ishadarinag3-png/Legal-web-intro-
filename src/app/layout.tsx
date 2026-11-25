import './globals.css'; import { prisma } from '@/lib/prisma'; import Link from 'next/link';
export const metadata = { title: 'Legal Practice Academy', description: 'Practical legal education for Indian junior advocates.' };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nav = await prisma.navItem.findMany({ where: { visible: true }, orderBy: { sortOrder: 'asc' } }).catch(() => []);
  return <html lang="en"><body><a href="#main-content" className="skip-link">Skip to main content</a><header className="border-b p-4 flex gap-4 items-center"><Link href="/" className="font-bold text-xl">Legal Practice Academy</Link><nav aria-label="Main navigation" className="flex gap-4">{nav.map((n) => <Link key={n.id} href={n.href}>{n.label}</Link>)}</nav><Link href="/admin" className="ml-auto">Admin</Link></header><main id="main-content" className="max-w-4xl mx-auto p-4">{children}</main><footer className="border-t p-4 text-sm">Legal Practice Academy — educational material only; verify against primary sources.</footer></body></html>;
}
