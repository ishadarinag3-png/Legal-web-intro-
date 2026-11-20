import { prisma } from '@/lib/prisma'; import { BlockRenderer } from '@/components/BlockRenderer';
export default async function Home() {
  const page = await prisma.page.findUnique({ where: { slug: 'home' }, include: { blocks: { orderBy: { sortOrder: 'asc' } } } });
  const counts = { courses: await prisma.course.count({ where: { status: 'PUBLISHED' } }), judgments: await prisma.judgment.count({ where: { status: 'PUBLISHED' } }) };
  return <div><h1 className="text-3xl font-bold mb-4">Legal Practice Academy</h1>{page && <BlockRenderer blocks={page.blocks as any} />}<p className="mt-4">Published courses: {counts.courses} · Published judgments: {counts.judgments}</p><p className="mt-2 text-sm">Content is added manually by the administrator. Unreviewed material is marked as such.</p></div>;
}
