import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit'; import { BACKUP_RESTORE_LIMITS, classifyRestore } from '@/lib/backup'; import { isSafeStorageKey } from '@/lib/files';
import { withApi } from '@/lib/api';
// Phase 1C — typed-confirmation restore from a stored JSON backup.
// POST { confirm: "RESTORE" } — any other value is refused, so a restore
// can never happen by accident. This restore is PARTIAL (see
// src/lib/backup.ts): file bytes are not in the backup, so attachments
// come back unattached; links are re-established only where both ends
// exist with matching IDs; a trashed record is restored in place with
// its original ID; an existing live record is skipped, never overwritten.
export const POST = withApi(async(req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  const u = await requireRole(['OWNER']);
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  if (b.confirm !== 'RESTORE') return NextResponse.json({ error: 'Restore requires { "confirm": "RESTORE" }. This is a partial restore — see the backup notes before confirming.' }, { status: 400 });
  const row = await prisma.backup.findUnique({ where: { id } });
  if (!row) return NextResponse.json({ error: 'Backup not found' }, { status: 404 });
  const p = row.payload as Record<string, any>;
  const outcome = { created: 0, restored: 0, skippedExisting: 0, unattachedFiles: 0, treeCreated: 0, treeRestored: 0, notes: [...BACKUP_RESTORE_LIMITS] as string[] };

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
  // Phase 1D — restore the course tree nested inside each backed-up
  // course (modules → chapters → lessons), parents first. A trashed
  // module/chapter/lesson is restored in place with its original ID; a
  // missing one is recreated with its original ID as a DRAFT. Before 1D
  // only the course record itself was restored, so trashed lessons were
  // lost (or came back as new records with new IDs).
  {
    const flatModules = ((p.courses as any[]) ?? []).flatMap((c: any) => (c.modules ?? []).map((m: any) => ({ ...m, courseId: c.id })));
    const flatChapters = flatModules.flatMap((m: any) => (m.chapters ?? []).map((ch: any) => ({ ...ch, moduleId: m.id })));
    const flatLessons = flatChapters.flatMap((ch: any) => (ch.lessons ?? []).map((l: any) => ({ ...l, chapterId: ch.id })));
    async function restoreTreeLevel<T extends { id: string }>(incoming: T[], model: 'courseModule' | 'chapter' | 'lesson', createData: (rec: T) => Record<string, unknown>) {
      const ids = incoming.map((x) => x.id).filter(Boolean);
      if (!ids.length) return;
      // Only Lesson has a deletedAt column (soft delete). CourseModule and
      // Chapter have no deletedAt in prisma/schema.prisma — selecting it
      // crashes Prisma at runtime ("Unknown argument deletedAt"), hidden
      // from tsc by the (prisma as any) cast.
      const isLesson = model === 'lesson';
      const existing = await (prisma as any)[model].findMany({ where: { id: { in: ids } }, select: isLesson ? { id: true, deletedAt: true } : { id: true } });
      const { toCreate, toRestore, toSkip } = classifyRestore(new Set(existing.map((x: any) => x.id)), new Set(isLesson ? existing.filter((x: any) => x.deletedAt).map((x: any) => x.id) : []), ids);
      outcome.skippedExisting += toSkip.length; outcome.treeRestored += toRestore.length;
      if (isLesson) for (const rid of toRestore) await (prisma as any)[model].update({ where: { id: rid }, data: { deletedAt: null } });
      for (const rec of incoming.filter((x) => toCreate.includes(x.id))) {
        try { await (prisma as any)[model].create({ data: { id: rec.id, ...createData(rec) } }); outcome.treeCreated += 1; outcome.created += 1; }
        catch { outcome.skippedExisting += 1; }
      }
    }
    await restoreTreeLevel(flatModules, 'courseModule', (m: any) => ({ courseId: String(m.courseId), title: String(m.title || 'Untitled module'), status: 'DRAFT', sortOrder: Number(m.sortOrder || 0) }));
    await restoreTreeLevel(flatChapters, 'chapter', (ch: any) => ({ moduleId: String(ch.moduleId), title: String(ch.title || 'Untitled chapter'), status: 'DRAFT', sortOrder: Number(ch.sortOrder || 0) }));
    await restoreTreeLevel(flatLessons, 'lesson', (l: any) => ({ chapterId: String(l.chapterId), slug: String(l.slug || l.id), title: String(l.title || 'Untitled lesson'), status: 'DRAFT', sections: (l.sections ?? {}) as never, sortOrder: Number(l.sortOrder || 0) }));
  }
  await restoreCollection(p.judgments, 'judgment');
  await restoreCollection(p.procedures, 'procedure');
  await restoreCollection(p.templates, 'template');
  // File metadata only — no bytes are restored, so these come back unattached.
  if (Array.isArray(p.files)) {
    const existingF = await prisma.fileAsset.findMany({ select: { id: true } });
    const have = new Set(existingF.map((x) => x.id));
    for (const f of p.files as any[]) {
      if (!f.id || have.has(String(f.id))) { outcome.skippedExisting += 1; continue; }
      // Skip records whose key could escape uploads/; the restore summary
      // counts them as skipped (and notes them) so the skip is visible, not silent.
      if (!isSafeStorageKey(f.storageKey)) { outcome.skippedExisting += 1; outcome.notes.push(`Skipped file record ${String(f.id)}: unsafe storageKey.`); continue; }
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
  // Phase 1D — also re-establish template↔judgment references and file
  // links, where both ends exist with matching IDs (same rule as above).
  for (const link of (p.draftJudgments || []) as any[]) {
    const [template, judgment] = await Promise.all([prisma.draftingTemplate.findUnique({ where: { id: String(link.draftId) } }), prisma.judgment.findUnique({ where: { id: String(link.judgmentId) } })]);
    if (template && judgment) { await prisma.draftJudgment.upsert({ where: { draftId_judgmentId: { draftId: String(link.draftId), judgmentId: String(link.judgmentId) } }, update: {}, create: { draftId: String(link.draftId), judgmentId: String(link.judgmentId) } }); linksRestored += 1; }
  }
  for (const link of (p.fileLinks || []) as any[]) {
    const file = await prisma.fileAsset.findUnique({ where: { id: String(link.fileId) } });
    if (!file) continue;
    const target = link.entity === 'lesson' ? await prisma.lesson.findUnique({ where: { id: String(link.entityId) } })
      : link.entity === 'judgment' ? await prisma.judgment.findUnique({ where: { id: String(link.entityId) } })
      : link.entity === 'procedure' ? await prisma.procedure.findUnique({ where: { id: String(link.entityId) } })
      : link.entity === 'template' ? await prisma.draftingTemplate.findUnique({ where: { id: String(link.entityId) } })
      : link.entity === 'page' ? await prisma.page.findUnique({ where: { id: String(link.entityId) } }) : null;
    if (target) { await prisma.fileLink.upsert({ where: { fileId_entity_entityId: { fileId: String(link.fileId), entity: String(link.entity), entityId: String(link.entityId) } }, update: {}, create: { fileId: String(link.fileId), entity: String(link.entity), entityId: String(link.entityId) } }); linksRestored += 1; }
  }
  await audit(u.id, 'backup.restore', 'Backup', id, { ...outcome, linksRestored });
  return NextResponse.json({ ok: true, partialRestore: true, ...outcome, linksRestored });
});
