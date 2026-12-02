import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit';
import { withApi } from '@/lib/api';
export const POST = withApi(async(req: Request) =>{ const u=await requireRole(['OWNER','EDITOR']); const f=await req.formData(); const slug=String(f.get('slug')); const title=String(f.get('title')); const template=String(f.get('template')||'standard'); const p=await prisma.page.create({data:{slug,title,template}}); await audit(u.id,'page.create','Page',p.id); return NextResponse.redirect(new URL('/admin/pages', req.url)); });
export const GET = withApi(async() =>{ const p=await prisma.page.findMany({where:{status:'PUBLISHED',deletedAt:null}}); return NextResponse.json(p); });
