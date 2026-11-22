import { prisma } from '@/lib/prisma'; import Link from 'next/link';
// Public course list — draft chapters and their lessons never appear here:
// only PUBLISHED chapters and PUBLISHED lessons are included.
export default async function Courses() {
  const c = await prisma.course.findMany({ where: { status: 'PUBLISHED', deletedAt: null }, include: { modules: { include: { chapters: { where: { status: 'PUBLISHED' }, include: { lessons: { where: { status: 'PUBLISHED', deletedAt: null } } } } } } } });
  return <div><h1 className="text-2xl font-bold">Courses</h1>{c.length === 0 && <p>No published courses yet. The library starts empty by design.</p>}{c.map((x) => <div key={x.id} className="card mt-2"><Link href={`/courses/${x.slug}`}>{x.title}</Link><p>{x.description}</p></div>)}</div>;
}
