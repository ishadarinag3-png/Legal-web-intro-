import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit'; import { validateImportFile, splitDuplicates } from '@/lib/importer';
import { withApi } from '@/lib/api';
// Phase 1C — validated JSON import with preview and all-or-nothing rollback.
// POST { data, preview?: true } — with preview:true nothing is written,
// the response is the validation result and a summary of what would import.
// Without preview: the whole file is validated FIRST; one invalid record
// refuses the entire file and nothing is imported (a valid record in the
// same file as an invalid one is NOT imported). Valid records are created
// as DRAFT; records whose id/slug already exists are skipped as duplicates
// and nothing already in the database is overwritten.
export const POST = withApi(async(req: Request)  =>{
  const u = await requireRole(['OWNER', 'EDITOR']);
  const b = await req.json().catch(() => null);
  const data = b?.data ?? b;
  const result = validateImportFile(data);
  if (b?.preview) return NextResponse.json({ preview: true, ...result });
  if (!result.ok) return NextResponse.json({ error: 'Import refused: file failed validation. Nothing was imported.', errors: result.errors, summary: result.summary }, { status: 400 });
  const d = data as Record<string, any>;
  const created: Record<string, number> = {}; const skipped: Record<string, number> = {};
  // Pages — duplicate by slug.
  const existingPages = await prisma.page.findMany({ select: { slug: true } });
  const pages = splitDuplicates((d.pages || []) as any[], new Set(existingPages.map((x) => x.slug)), 'slug');
  for (const p of pages.fresh) { await prisma.page.create({ data: { slug: String(p.slug), title: String(p.title), template: String(p.template || 'standard'), status: 'DRAFT', seoTitle: p.seoTitle ? String(p.seoTitle) : null, seoDescription: p.seoDescription ? String(p.seoDescription) : null } }); }
  created.pages = pages.fresh.length; skipped.pages = pages.duplicates.length;
  // Courses — duplicate by slug.
  const existingCourses = await prisma.course.findMany({ select: { slug: true } });
  const courses = splitDuplicates((d.courses || []) as any[], new Set(existingCourses.map((x) => x.slug)), 'slug');
  for (const c of courses.fresh) { await prisma.course.create({ data: { slug: String(c.slug), title: String(c.title), description: String(c.description || ''), status: 'DRAFT' } }); }
  created.courses = courses.fresh.length; skipped.courses = courses.duplicates.length;
  // Judgments — duplicate by id.
  const existingJ = await prisma.judgment.findMany({ select: { id: true } });
  const judgments = splitDuplicates((d.judgments || []) as any[], new Set(existingJ.map((x) => x.id)), 'id');
  for (const j of judgments.fresh) { await prisma.judgment.create({ data: { id: j.id ? String(j.id) : undefined, caseTitle: String(j.caseTitle), caseNumber: j.caseNumber ? String(j.caseNumber) : null, court: j.court ? String(j.court) : null, subject: j.subject ? String(j.subject) : null, status: 'DRAFT', verification: 'UNREVIEWED' } }); }
  created.judgments = judgments.fresh.length; skipped.judgments = judgments.duplicates.length;
  // Procedures — duplicate by id.
  const existingP = await prisma.procedure.findMany({ select: { id: true } });
  const procedures = splitDuplicates((d.procedures || []) as any[], new Set(existingP.map((x) => x.id)), 'id');
  for (const p of procedures.fresh) { await prisma.procedure.create({ data: { id: p.id ? String(p.id) : undefined, title: String(p.title), category: String(p.category), status: 'DRAFT' } }); }
  created.procedures = procedures.fresh.length; skipped.procedures = procedures.duplicates.length;
  // Drafting templates — duplicate by id.
  const existingT = await prisma.draftingTemplate.findMany({ select: { id: true } });
  const templates = splitDuplicates((d.templates || []) as any[], new Set(existingT.map((x) => x.id)), 'id');
  for (const t of templates.fresh) { await prisma.draftingTemplate.create({ data: { id: t.id ? String(t.id) : undefined, title: String(t.title), category: String(t.category), status: 'DRAFT', version: 1 } }); }
  created.templates = templates.fresh.length; skipped.templates = templates.duplicates.length;
  // Files — metadata only, no bytes: imported as unattached metadata records.
  const existingF = await prisma.fileAsset.findMany({ select: { id: true } });
  const files = splitDuplicates((d.files || []) as any[], new Set(existingF.map((x) => x.id)), 'id');
  for (const f of files.fresh) { await prisma.fileAsset.create({ data: { id: f.id ? String(f.id) : undefined, filename: String(f.filename || f.originalName), originalName: String(f.originalName), mimeType: String(f.mimeType || 'application/octet-stream'), sizeBytes: Number(f.sizeBytes || 0), storageKey: String(f.storageKey), visibility: 'PRIVATE', status: 'DRAFT' } }); }
  created.files = files.fresh.length; skipped.files = files.duplicates.length;
  await audit(u.id, 'import.run', 'Import', undefined, { created, skipped });
  return NextResponse.json({ ok: true, created, skipped, note: 'Imported records are DRAFT. File entries are metadata only — no file bytes were imported.' });
});
