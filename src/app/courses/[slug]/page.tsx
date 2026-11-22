import { prisma } from '@/lib/prisma'; import Link from 'next/link'; import { notFound } from 'next/navigation';
// Public course page — student view. Only PUBLISHED modules, chapters
// and lessons are shown; draft modules/chapters stay private (enforced
// server-side, Phase 1C module status).
export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await prisma.course.findUnique({ where: { slug }, include: { modules: { where: { status: 'PUBLISHED' }, include: { chapters: { where: { status: 'PUBLISHED' }, orderBy: { sortOrder: 'asc' }, include: { lessons: { where: { status: 'PUBLISHED', deletedAt: null }, orderBy: { sortOrder: 'asc' } } } } } } } });
  if (!course || course.status !== 'PUBLISHED') return notFound();
  return (
    <div>
      <p className="text-xs"><Link href="/courses" className="underline">Courses</Link> / {course.title}</p>
      <h1 className="text-3xl font-bold mt-4">{course.title}</h1>
      <p className="mt-3 whitespace-pre-wrap">{course.description}</p>
      <div className="mt-6 space-y-5">
        {course.modules.map((m) => (
          <section key={m.id}>
            <h2 className="text-xl font-semibold">{m.title}</h2>
            {m.chapters.map((ch) => (
              <div key={ch.id} className="mt-3 ml-2">
                <h3 className="font-semibold text-sm uppercase tracking-wide">{ch.title}</h3>
                {ch.lessons.map((l) => (
                  <Link key={l.id} href={`/lessons/${l.slug}`} className="card mt-2 block">
                    {l.title}{l.verification !== 'VERIFIED' && <span className="ml-2 text-xs">Unreviewed</span>}
                  </Link>
                ))}
              </div>
            ))}
          </section>
        ))}
        {course.modules.length === 0 && <p>No modules published yet.</p>}
      </div>
    </div>
  );
}
