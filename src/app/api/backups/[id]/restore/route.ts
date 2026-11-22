import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit'; import { BACKUP_RESTORE_LIMITS, classifyRestore } from '@/lib/backup';
// Phase 1C — typed-confirmation restore from a stored JSON backup.
// POST { confirm: "RESTORE" } — any other value is refused, so a restore
// can never happen by accident. This restore is PARTIAL (see
// src/lib/backup.ts): file bytes are not in the backup, so attachments
// come back unattached; links are re-established only where both ends
// exist with matching IDs; a trashed record is restored in place with
// its original ID; an existing live record is skipped, never overwritten.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireRole(['SUPER_ADMIN']);
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  if (b.confirm !== 'RESTORE') return NextResponse.json({ error: 'Restore requires { "confirm": "RESTORE" }. This is a partial restore — see the backup notes before confirming.' }, { status: 400 });
  const row = await prisma.backup.findUnique({ where: { id } });
  if (!row) return NextResponse.json({ error: 'Backup not found' }, { status: 404 });
  const p = row.payload as Record<string, any>;
  const outcome = { created: 0, restored: 0, skippedExisting: 0, unattachedFiles: 0, notes: [...BACKUP_RESTORE_LIMITS] as string[] };

  async function restoreCollection<T extends { id: string }>(incoming: T[] | undefined, model: 'page' | 'judgment' | 'procedure' | 'template' | 'course') {
    if (!incoming?.length) return;
    const ids = incoming.map((x) => x.id).filter(Boolean);
    const existing = model === 'page' ? await prisma.page.findMany({ where: { id: { in: ids } }, select: { id: true, deletedAt: true } })
      : model === 'judgment' ? await prisma.judgment.findMany({ where: { id: { in: ids } }, select: { id: true, deletedAt: true } })
      : model === 'procedure' ? await prisma.procedure.findMany({ where: { id: { in: ids } }, select: { id: true, deletedAt: true } })
      : model === 'template' ? await prisma.draftingTemplate.findMany({ where: { id: { in: ids } }, select: { id: true, deletedAt: true } })
      : await prisma.course.findMany({ where: { id: { in: ids } }, select: { id: true, deletedAt: true } });
    const { toCreate, toRestore, toSkip } = classifyRestore(new Set(existing.map((x) => x.id)), new Set(existing.filter((x) => x.deletedAt).map((x) => x.id)), ids);
    outcome.skippedExisting += toSkip.length; outcome.restored += toRestore.length;
    for (const rid of toRestore) {
      if (model === 'page') await prisma.page.update({ where: { id: rid }, data: { deletedAt: null } });
      else if (model === 'judgment') await prisma.judgment.update({ where: { id: rid }, data: { deletedAt: null } });
      else if (model === 'procedure') await prisma.procedure.update({ where: { id: rid }, data: { deletedAt: null } });
      else if (model === 'template') await prisma.draftingTemplate.update({ where: { id: rid }, data: { deletedAt: null } });
      else await prisma.course.update({ where: { id: rid }, data: { deletedAt: null } });
    }
    for (const rec of incoming.filter((x) => toCreate.includes(x.id))) {
      try {
        if (model === 'page') await prisma.page.create({ data: { id: rec.id, slug: String((rec as any).slug), title: String((rec as any).title), template: String((rec as any).template || 'standard'), status: 'DRAFT' } });
        else if (model === 'judgment') await prisma.judgment.create({ data: { id: rec.id, caseTitle: String((rec as any).caseTitle), status: 'DRAFT', verification: 'UNREVIEWED' } });
        else if (model === 'procedure') await prisma.procedure.create({ data: { id: rec.id, title: String((rec as any).title), category: String((rec as any).category || 'other'), status: 'DRAFT' } });
        else if (model === 'template') await prisma.draftingTemplate.create({ data: { id: rec.id, title: String((rec as any).title), category: String((rec as any).category || 'other'), status: 'DRAFT', version: 1 } });
        else await prisma.course.create({ data: { id: rec.id, slug: String((rec as any).slug), title: String((rec as any).title), status: 'DRAFT' } });
        outcome.created += 1;
      } catch { outcome.skippedExisting += 1; }
    }
  }
  await restoreCollection(p.pages, 'page');
  await restoreCollection(p.courses, 'course');
  await restoreCollection(p.judgments, 'judgment');
  await restoreCollection(p.procedures, 'procedure');
  await restoreCollection(p.templates, 'template');
  // File metadata only — no bytes are restored, so these come back unattached.
  if (Array.isArray(p.files)) {
    const existingF = await prisma.fileAsset.findMany({ select: { id: true } });
    const have = new Set(existingF.map((x) => x.id));
    for (const f of p.files as any[]) {
      if (!f.id || have.has(String(f.id))) { outcome.skippedExisting += 1; continue; }
      await prisma.fileAsset.create({ data: { id: String(f.id), filename: String(f.filename || f.originalName), originalName: String(f.originalName), mimeType: String(f.mimeType || 'application/octet-stream'), sizeBytes: Number(f.sizeBytes || 0), storageKey: String(f.storageKey), visibility: 'PRIVATE', status: 'DRAFT' } });
      outcome.unattachedFiles += 1; outcome.created += 1;
    }
  }
  // Links: re-establish only where both ends exist with matching IDs.
  let linksRestored = 0;
  for (const link of (p.lessonJudgments || []) as any[]) {
    const [lesson, judgment] = await Promise.all([prisma.lesson.findUnique({ where: { id: String(link.lessonId) } }), prisma.judgment.findUnique({ where: { id: String(link.judgmentId) } })]);
    if (lesson && judgment) { await prisma.lessonJudgment.upsert({ where: { lessonId_judgmentId: { lessonId: String(link.lessonId), judgmentId: String(link.judgmentId) } }, update: {}, create: { lessonId: String(link.lessonId), judgmentId: String(link.judgmentId) } }); linksRestored += 1; }
  }
  for (const link of (p.procedureJudgments || []) as any[]) {
    const [procedure, judgment] = await Promise.all([prisma.procedure.findUnique({ where: { id: String(link.procedureId) } }), prisma.judgment.findUnique({ where: { id: String(link.judgmentId) } })]);
    if (procedure && judgment) { await prisma.procedureJudgment.upsert({ where: { procedureId_judgmentId: { procedureId: String(link.procedureId), judgmentId: String(link.judgmentId) } }, update: {}, create: { procedureId: String(link.procedureId), judgmentId: String(link.judgmentId) } }); linksRestored += 1; }
  }
  await audit(u.id, 'backup.restore', 'Backup', id, { ...outcome, linksRestored });
  return NextResponse.json({ ok: true, partialRestore: true, ...outcome, linksRestored });
}
