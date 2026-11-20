import { prisma } from '@/lib/prisma';
export default async function sitemap() { const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'; const courses = await prisma.course.findMany({ where: { status: 'PUBLISHED' } }); return [{ url: base, lastModified: new Date() }, ...courses.map((c) => ({ url: `${base}/courses/${c.slug}`, lastModified: c.updatedAt }))]; }
