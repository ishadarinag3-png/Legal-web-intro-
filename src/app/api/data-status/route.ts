import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { BACKUP_VERSION } from '@/lib/backup';
import { withApi } from '@/lib/api';
// Phase 1C — live data status for Settings & Data: app version, storage,
// counts per content type, enabled modules, recent data events (audit log),
// and stored backups. Admin only.
export const GET = withApi(async()  =>{
  await requireRole(['OWNER', 'EDITOR']);
  const [pages, courses, lessons, judgments, procedures, templates, files, users, backups, modules, fileSize] = await Promise.all([
    prisma.page.count({ where: { deletedAt: null } }), prisma.course.count({ where: { deletedAt: null } }),
    prisma.lesson.count({ where: { deletedAt: null } }), prisma.judgment.count({ where: { deletedAt: null } }),
    prisma.procedure.count({ where: { deletedAt: null } }), prisma.draftingTemplate.count({ where: { deletedAt: null } }),
    prisma.fileAsset.count({ where: { deletedAt: null } }), prisma.user.count(),
    prisma.backup.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, name: true, version: true, recordCount: true, sizeBytes: true, createdAt: true } }),
    prisma.featureModule.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.fileAsset.aggregate({ _sum: { sizeBytes: true }, where: { deletedAt: null } }),
  ]);
  const recentEvents = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 10 });
  return NextResponse.json({
    version: BACKUP_VERSION, storageBytes: fileSize._sum.sizeBytes || 0,
    counts: { pages, courses, lessons, judgments, procedures, templates, files, users },
    modules: modules.map((m) => ({ key: m.key, displayName: m.displayName, enabled: m.enabled, visible: m.visible, version: m.version })),
    backups, recentEvents,
  });
});
