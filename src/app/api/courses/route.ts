import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit'; import { dedupeIds } from '@/lib/links';
import { withApi } from '@/lib/api';
export const POST = withApi(async(req: Request) =>{ const u=await requireRole(['OWNER','EDITOR']); const f=await req.formData(); const c=await prisma.course.create({data:{slug:String(f.get('slug')),title:String(f.get('title'))}}); await audit(u.id,'course.create','Course',c.id); return NextResponse.redirect(new URL('/admin/courses', req.url)); });
// GET returns published courses with their tree — draft-privacy is enforced
// server-side: only PUBLISHED modules are included, only PUBLISHED chapters
// inside them, and only PUBLISHED lessons inside those. Draft modules,
// chapters (and their lessons) never leak here. (Phase 1C: module status
// now exists, so this is enforced at module level too, not chapter only.)
export const GET = withApi(async()  =>{
  const courses = await prisma.course.findMany({
    where: { status: 'PUBLISHED', deletedAt: null },
    include: {
      modules: {
        where: { status: 'PUBLISHED' },
        include: {
          chapters: {
            where: { status: 'PUBLISHED' },
            include: { lessons: { where: { status: 'PUBLISHED', deletedAt: null }, include: { judgments: { select: { judgmentId: true } } } } },
          },
        },
      },
    },
  });
  return NextResponse.json(courses.map((c) => ({
    ...c,
    modules: c.modules.map((m) => ({
      ...m,
      chapters: m.chapters.map((ch) => ({
        ...ch,
        lessons: ch.lessons.map((l) => ({ ...l, judgmentIds: dedupeIds(l.judgments.map((x) => x.judgmentId)) })),
      })),
    })),
  })));
});
