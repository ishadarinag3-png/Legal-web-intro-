import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit'; import { validateUpload, sniffMime, newStorageKey } from '@/lib/files'; import { writeFile, mkdir } from 'fs/promises'; import { createHash } from 'crypto'; import path from 'path';
import { withApi } from '@/lib/api';
// Phase 1C — replace a file while preserving revision history.
// POST multipart { file }: validates the new file by content, writes a
// FileRevision for the OLD storageKey/size first, then updates the
// FileAsset to the new bytes. The file keeps its id, so every link to it
// keeps working. (Chunked uploads: finish the chunked upload first, then
// call this endpoint with the assembled file — the revision is recorded
// here, in the single place that changes a file's bytes.)
export const POST = withApi(async(req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  const u = await requireRole(['OWNER', 'EDITOR']);
  const { id } = await params;
  const old = await prisma.fileAsset.findUnique({ where: { id } });
  if (!old || old.deletedAt) return NextResponse.json({ error: 'File not found' }, { status: 404 });
  const f = await req.formData();
  const file = f.get('file') as File;
  if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });
  const buf = Buffer.from(await file.arrayBuffer());
  const err = validateUpload(buf, file.type);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  await prisma.fileRevision.create({ data: { fileId: id, storageKey: old.storageKey, sizeBytes: old.sizeBytes, sha256: old.sha256, note: 'Replaced by a newer upload' } });
  const dir = path.join(process.cwd(), 'uploads');
  await mkdir(dir, { recursive: true });
  const sniffed = sniffMime(buf, file.type);
  const name = newStorageKey();
  await writeFile(path.join(dir, name), buf);
  const updated = await prisma.fileAsset.update({ where: { id }, data: { filename: name, originalName: file.name, mimeType: sniffed as string, sizeBytes: buf.length, storageKey: name, sha256: createHash('sha256').update(buf).digest('hex') } });
  await audit(u.id, 'file.replace', 'FileAsset', id, { oldSize: old.sizeBytes, newSize: buf.length });
  return NextResponse.json(updated);
});
