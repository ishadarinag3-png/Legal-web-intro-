import { prisma } from './prisma';
export async function audit(actorId: string | null, action: string, entity: string, entityId?: string, changes?: unknown) {
  await prisma.auditLog.create({ data: { actorId, action, entity, entityId, changes: (changes ?? {}) as never } });
}
