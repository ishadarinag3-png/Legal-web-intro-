import { prisma } from '@/lib/prisma';
import { BlockRenderer } from '@/components/BlockRenderer';
import { resolveSettings } from '@/lib/settings';

// Stage 2 — the Home page reads the website settings from the database on
// every request. homepageTitle / homepageText, when the Owner has set
// them, override the Home page's own title and add introductory text;
// otherwise the page falls back to its published title and blocks, exactly
// as before. The public site always serves the PUBLISHED snapshot, never
// a draft.
export const dynamic = 'force-dynamic';

export default async function Home() {
  const page = await prisma.page.findUnique({ where: { slug: 'home' }, include: { blocks: { orderBy: { sortOrder: 'asc' } } } });
  const settings = resolveSettings(await prisma.siteSetting.findFirst().catch(() => null));
  const counts = { courses: await prisma.course.count({ where: { status: 'PUBLISHED' } }), judgments: await prisma.judgment.count({ where: { status: 'PUBLISHED' } }) };
  const snap = page?.publishedSnapshot as { blocks?: any[]; title?: string } | null;
  const liveBlocks = snap?.blocks ?? page?.blocks ?? [];
  const liveTitle = settings.homepageTitle || snap?.title || page?.title || settings.siteName;
  return (
    <div>
      <h1 className="text-3xl font-bold mb-4">{liveTitle}</h1>
      {settings.homepageText && <p className="mb-4">{settings.homepageText}</p>}
      {page && <BlockRenderer blocks={liveBlocks as any} />}
      <p className="mt-4">Published courses: {counts.courses} · Published judgments: {counts.judgments}</p>
      <p className="mt-2 text-sm">Content is added manually by the administrator. Unreviewed material is marked as such.</p>
    </div>
  );
}
