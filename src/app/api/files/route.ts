import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { currentUser } from '@/lib/auth'; import { canAccessDashboard } from '@/lib/roles'; import { publicFileView } from '@/lib/files';
import { withApi } from '@/lib/api';
// Phase 1D — GET /api/files: the file list, with private-file enforcement
// on the SERVER. Before 1D there was no list endpoint here at all (the
// admin page read the database directly), and the hosted app had a bug
// where any caller could list private files with download links.
// Rules (see src/lib/files.ts): an admin sees every file; any other
// caller sees PUBLIC files only, and only PUBLIC files carry a
// downloadUrl. The internal storageKey is never returned to anyone.
export const GET = withApi(async()  =>{
  const u = await currentUser();
  const isAdmin = canAccessDashboard(u?.role);
  const rows = await prisma.fileAsset.findMany({
    where: { deletedAt: null, ...(isAdmin ? {} : { visibility: 'PUBLIC' }) },
    orderBy: { createdAt: 'desc' },
    select: { id: true, originalName: true, filename: true, mimeType: true, sizeBytes: true, visibility: true, status: true, folder: true, description: true, sourceInfo: true, storageKey: true, createdAt: true },
  });
  const files = rows
    .map((r) => publicFileView({ ...r, visibility: r.visibility }, isAdmin))
    .filter((f): f is NonNullable<typeof f> => f !== null);
  return NextResponse.json({ files });
});
