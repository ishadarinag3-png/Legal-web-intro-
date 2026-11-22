import { prisma } from '@/lib/prisma'; import Link from 'next/link'; import { notFound } from 'next/navigation';
import { LessonSections } from '@/components/LessonSections';
import { dedupeIds } from '@/lib/links';

// Public lesson page — breadcrumbs, all 16 sections in order with empty
// ones hidden, linked judgments, and previous/next lesson navigation.
export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lesson = await prisma.lesson.findUnique({ where: { slug }, include: { judgments: { include: { judgment: true } } } });
  if (!lesson || lesson.status !== 'PUBLISHED' || lesson.deletedAt) return notFound();
  const chapter = await prisma.chapter.findUnique({ where: { id: lesson.chapterId } });
  if (!chapter || chapter.status !== 'PUBLISHED') return notFound();
  const module = chapter ? await prisma.courseModule.findUnique({ where: { id: chapter.moduleId } }) : null;
  if (!module || module.status !== 'PUBLISHED') return notFound();
  const course = module ? await prisma.course.findUnique({ where: { id: module.courseId } }) : null;
  const siblings = await prisma.lesson.findMany({ where: { chapterId: chapter.id, status: 'PUBLISHED', deletedAt: null }, orderBy: { sortOrder: 'asc' } });
  const idx = siblings.findIndex((l) => l.id === lesson.id);
  const prev = idx > 0 ? siblings[idx - 1] : undefined;
  const next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : undefined;
  const judgments = dedupeIds(lesson.judgments.map((x) => x.judgmentId)).flatMap((id) => {
    const j = lesson.judgments.find((x) => x.judgmentId === id)?.judgment;
    return j && j.status === 'PUBLISHED' ? [j] : [];
  });
  return (
    <article>
      <p className="text-xs"><Link href="/courses" className="underline">Courses</Link>{course && <> / <Link href={`/courses/${course.slug}`} className="underline">{course.title}</Link></>}{chapter && <> / {chapter.title}</>} / {lesson.title}</p>
      <h1 className="text-3xl font-bold mt-4 mb-4">{lesson.title}</h1>
      <LessonSections sections={(lesson.sections ?? {}) as Record<string, unknown>} verification={lesson.verification} />
      {judgments.length > 0 && (
        <section className="mt-6">
          <h3 className="text-xl font-semibold mb-2">Linked judgments</h3>
          {judgments.map((j) => (
            <Link key={j.id} href={`/case-law/${j.id}`} className="card mt-2 block"><span className="font-medium">{j.caseTitle}</span><span className="block text-xs">{[j.court, j.neutralCitation].filter(Boolean).join(' · ')}</span></Link>
          ))}
        </section>
      )}
      <nav aria-label="Lesson navigation" className="mt-8 flex gap-2 justify-between border-t pt-4">
        {prev ? <Link href={`/lessons/${prev.slug}`} className="underline">← Previous: {prev.title}</Link> : <span />}
        {next ? <Link href={`/lessons/${next.slug}`} className="underline">Next: {next.title} →</Link> : <span />}
      </nav>
    </article>
  );
}
