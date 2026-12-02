import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit';
import { withApi } from '@/lib/api';
// Phase 1C — file links. GET lists a file's links. POST { entity, entityId }
// links the file to a lesson / judgment / procedure / template / page.
// DELETE ?entity=&entityId= unlinks it — only the link row is deleted, so
// the file and any other links to it are untouched (safe unlinking).
const ENTITIES = new Set(['lesson', 'judgment', 'procedure', 'template', 'page']);
export const GET = withApi(async(_req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  await requireRole(['OWNER', 'EDITOR']);
  const { id } = await params;
  return NextResponse.json(await prisma.fileLink.findMany({ where: { fileId: id }, orderBy: { createdAt: 'asc' } }));
});
export const POST = withApi(async(req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  const u = await requireRole(['OWNER', 'EDITOR']);
  const { id } = await params;
  const b = await req.json();
  if (!ENTITIES.has(String(b.entity)) || !b.entityId) return NextResponse.json({ error: 'entity must be lesson | judgment | procedure | template | page, with entityId.' }, { status: 400 });
  const file = await prisma.fileAsset.findUnique({ where: { id } });
  if (!file || file.deletedAt) return NextResponse.json({ error: 'File not found' }, { status: 404 });
  const link = await prisma.fileLink.upsert({ where: { fileId_entity_entityId: { fileId: id, entity: String(b.entity), entityId: String(b.entityId) } }, update: {}, create: { fileId: id, entity: String(b.entity), entityId: String(b.entityId) } });
  await audit(u.id, 'file.link', 'FileAsset', id, { entity: b.entity, entityId: b.entityId });
  return NextResponse.json(link, { status: 201 });
});
export const DELETE = withApi(async(req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  const u = await requireRole(['OWNER', 'EDITOR']);
  const { id } = await params;
  const q = new URL(req.url).searchParams;
  await prisma.fileLink.deleteMany({ where: { fileId: id, entity: String(q.get('entity') || ''), entityId: String(q.get('entityId') || '') } });
  await audit(u.id, 'file.unlink', 'FileAsset', id, { entity: q.get('entity'), entityId: q.get('entityId') });
  return NextResponse.json({ ok: true, note: 'Only the link was removed. The file itself was not deleted.' });
});
