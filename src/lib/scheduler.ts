// Shared scheduled-publishing logic (used by /api/cron/publish-due).
import { prisma } from './prisma';
export async function publishDue(now = new Date()) {
  const pages = await prisma.page.updateMany({ where: { status: 'SCHEDULED', scheduledAt: { lte: now } }, data: { status: 'PUBLISHED' } });
  return { publishedPages: pages.count, at: now.toISOString() };
}
