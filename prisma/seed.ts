// Structural seed ONLY — no courses, judgments, citations or legal content.
// Run: npm run prisma:seed
import { PrismaClient } from '../src/generated/prisma/client';
const prisma = new PrismaClient();
const MODULES = [
  ['courses', 'Courses', '/courses'],
  ['case-law', 'Case Law', '/case-law'],
  ['court-procedure', 'Court Procedure', '/procedures'],
  ['drafting-library', 'Drafting Library', '/drafting'],
  ['quizzes', 'Quizzes', '/quizzes'],
  ['legal-research', 'Legal Research', '/research'],
  ['student-accounts', 'Student Accounts', '/students'],
  ['document-downloads', 'Document Downloads', '/documents'],
  ['blog', 'Blog', '/blog'],
  ['announcements', 'Announcements', '/announcements'],
  ['subscriptions', 'Subscription Plans', '/subscriptions'],
] as const;
const NAV = [
  ['Home', '/', 0], ['Courses', '/courses', 1], ['Case Law', '/case-law', 2],
  ['Court Procedures', '/procedures', 3], ['Drafting Library', '/drafting', 4], ['Search', '/search', 5],
] as const;
async function main() {
  await prisma.siteSetting.upsert({ where: { id: 'site' }, update: {}, create: { id: 'site', siteName: 'Legal Practice Academy', description: 'Practical legal education for Indian junior advocates.' } });
  for (const [i, [key, displayName, route]] of MODULES.entries())
    await prisma.featureModule.upsert({ where: { key }, update: {}, create: { key, displayName, route, sortOrder: i } });
  for (const [label, href, sortOrder] of NAV)
    await prisma.navItem.upsert({ where: { id: `nav-${sortOrder}` }, update: {}, create: { id: `nav-${sortOrder}`, label, href, sortOrder } });
  await prisma.page.upsert({ where: { slug: 'home' }, update: {}, create: { slug: 'home', title: 'Home', template: 'landing', status: 'PUBLISHED', blocks: { create: [{ type: 'HEADING', content: { text: 'Legal Practice Academy' }, sortOrder: 0 }] } } });
  console.log('Seed complete: 1 site setting, 11 modules, 6 nav items, 1 Home page. No legal content seeded.');
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
