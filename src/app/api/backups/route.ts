import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit'; import { BACKUP_VERSION } from '@/lib/backup';
import { withApi } from '@/lib/api';
// Phase 1C — stored backups. GET lists backup metadata (no payloads).
// POST creates a full JSON backup and stores it. The payload is metadata
// and references only — it never contains file bytes (see src/lib/backup.ts).
async function buildPayload() {
  const [pages, courses, judgments, procedures, templates, files, nav, modules, settings, lessonJudgments, procedureJudgments, draftJudgments, fileLinks] = await Promise.all([
    prisma.page.findMany({ include: { blocks: true } }),
    prisma.course.findMany({ include: { modules: { include: { chapters: { include: { lessons: true } } } } } }),
    prisma.judgment.findMany(), prisma.procedure.findMany(), prisma.draftingTemplate.findMany(),
    prisma.fileAsset.findMany(), prisma.navItem.findMany(), prisma.featureModule.findMany(),
    prisma.siteSetting.findFirst(), prisma.lessonJudgment.findMany(), prisma.procedureJudgment.findMany(),
    prisma.draftJudgment.findMany(), prisma.fileLink.findMany(),
  ]);
  return { exportedAt: new Date().toISOString(), version: BACKUP_VERSION, pages, courses, judgments, procedures, templates, files, nav, modules, settings, lessonJudgments, procedureJudgments, draftJudgments, fileLinks };
}
export const GET = withApi(async()  =>{
  await requireRole(['OWNER']);
  const rows = await prisma.backup.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, name: true, version: true, recordCount: true, sizeBytes: true, createdAt: true } });
  return NextResponse.json(rows);
});
export const POST = withApi(async(req: Request)  =>{
  const u = await requireRole(['OWNER']);
  const b = await req.json().catch(() => ({}));
  const payload = await buildPayload();
  const recordCount = payload.pages.length + payload.courses.length + payload.judgments.length + payload.procedures.length + payload.templates.length + payload.files.length;
  const json = JSON.stringify(payload);
  const row = await prisma.backup.create({ data: { name: String(b.name || `backup-${new Date().toISOString().slice(0, 10)}`), version: BACKUP_VERSION, recordCount, sizeBytes: Buffer.byteLength(json), payload: payload as never, createdById: u.id } });
  await audit(u.id, 'backup.create', 'Backup', row.id, { recordCount });
  return NextResponse.json({ id: row.id, name: row.name, version: row.version, recordCount, sizeBytes: row.sizeBytes, createdAt: row.createdAt }, { status: 201 });
});
