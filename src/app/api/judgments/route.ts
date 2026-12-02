import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit'; import { dedupeIds } from '@/lib/links';
import { withApi } from '@/lib/api';
export const POST = withApi(async(req: Request) =>{ const u=await requireRole(['OWNER','EDITOR','LEGAL_EDITOR']); const f=await req.formData(); const j=await prisma.judgment.create({data:{caseTitle:String(f.get('caseTitle')),caseNumber:String(f.get('caseNumber')||'')||null,court:String(f.get('court')||'')||null,subject:String(f.get('subject')||'')||null,verification:'UNREVIEWED'}}); await audit(u.id,'judgment.create','Judgment',j.id); return NextResponse.redirect(new URL('/admin/judgments', req.url)); });
// GET lists judgments with their two-way links: lessonIds, procedureIds and
// draftIds (drafting templates) — one judgment record, linked from many places.
// By default only PUBLISHED rows are returned; ?all=1 is admin-only and
// returns drafts too. Filters: court, subject, year, verification.
export const GET = withApi(async(req: Request)  =>{
  const q = new URL(req.url).searchParams;
  if (q.get('all') === '1') await requireRole(['OWNER', 'EDITOR', 'LEGAL_EDITOR']);
  const rows = await prisma.judgment.findMany({
    where: {
      deletedAt: null,
      ...(q.get('all') === '1' ? {} : { status: 'PUBLISHED' }),
      ...(q.get('court') ? { court: q.get('court')! } : {}),
      ...(q.get('subject') ? { subject: q.get('subject')! } : {}),
      ...(q.get('year') ? { judgmentDate: { gte: new Date(`${q.get('year')}-01-01`), lt: new Date(`${Number(q.get('year')) + 1}-01-01`) } } : {}),
      ...(q.get('verification') ? { verification: q.get('verification') as never } : {}),
    },
    include: { lessons: { select: { lessonId: true } }, procedures: { select: { procedureId: true } }, templates: { select: { draftId: true } } },
  });
  return NextResponse.json(rows.map((j) => ({ ...j, lessonIds: dedupeIds(j.lessons.map((x) => x.lessonId)), procedureIds: dedupeIds(j.procedures.map((x) => x.procedureId)), draftIds: dedupeIds(j.templates.map((x) => x.draftId)) })));
});
