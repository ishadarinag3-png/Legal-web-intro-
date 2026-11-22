import { prisma } from '@/lib/prisma'; import Link from 'next/link';
// Admin course builder. Phase 1B: each course links to its student-view
// preview (GET /api/courses/[id]/preview) — a DRAFT-watermarked student
// view where draft chapters stay private. Lessons have all 16 sections;
// link judgments from the lesson (one record, no duplicates).
export default async function Courses() {
  const c = await prisma.course.findMany({ include: { modules: { include: { chapters: { include: { lessons: { include: { judgments: true } } } } } } } });
  return <div><h1 className="text-2xl font-bold">Courses</h1><p className="text-sm mt-1">Student preview: open <code>/api/courses/&lt;course-id&gt;/preview</code> (admin only) — draft lessons are shown with a DRAFT watermark, draft chapters stay private and are only counted.</p><form method="post" action="/api/courses" className="flex gap-2 mt-2"><input name="slug" required placeholder="slug" /><input name="title" required placeholder="Course title" /><button>Create course</button></form>{c.map((x) => <div key={x.id} className="card mt-2"><h2>{x.title} ({x.status})</h2><p className="text-sm"><Link href={`/api/courses/${x.id}/preview`}>Student preview (DRAFT)</Link></p>{x.modules.map((m) => <p key={m.id}>Module: {m.title} — {m.chapters.map((ch) => `${ch.title} (${ch.status}, ${ch.lessons.length} lessons)`).join(', ')}</p>)}</div>)}</div>;
}
