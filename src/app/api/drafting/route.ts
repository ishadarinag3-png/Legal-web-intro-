import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth';
export async function POST(req: Request){ await requireRole(['SUPER_ADMIN','CONTENT_ADMIN']); const f=await req.formData(); const t=await prisma.draftingTemplate.create({data:{title:String(f.get('title')),category:String(f.get('category'))}}); return NextResponse.redirect(new URL('/admin/drafting', req.url)); }
export async function GET(){ return NextResponse.json(await prisma.draftingTemplate.findMany({where:{status:'PUBLISHED'}})); }
