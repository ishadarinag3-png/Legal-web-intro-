import { prisma } from '@/lib/prisma'; import { BlockRenderer } from '@/components/BlockRenderer';
export default async function Home() {
  const page = await prisma.page.findUnique({ where: { slug: 'home' }, include: { blocks: { orderBy: { sortOrder: 'asc' } } } });
  const counts = { courses: await prisma.course.count({ where: { status: 'PUBLISHED' } }), judgments: await prisma.judgment.count({ where: { status: 'PUBLISHED' } }) };
  // Phase 1C: the public site serves the PUBLISHED snapshot, never the
  // draft. Pages published before 1C have no snapshot and fall back to
  // their draft blocks, so the pre-1C Home page still renders.
  const snap = page?.publishedSnapshot as { blocks?: any[]; title?: string } | null;
  const liveBlocks = snap?.blocks ?? page?.blocks ?? [];
  const liveTitle = snap?.title ?? page?.title ?? 'Legal Practice Academy';
  return <div><h1 className="text-3xl font-bold mb-4">{liveTitle}</h1>{page && <BlockRenderer blocks={liveBlocks as any} />}<p className="mt-4">Published courses: {counts.courses} · Published judgments: {counts.judgments}</p><p className="mt-2 text-sm">Content is added manually by the administrator. Unreviewed material is marked as such.</p></div>;
}
