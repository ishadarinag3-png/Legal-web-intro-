import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth';
export async function POST(req: Request){ await requireRole(['SUPER_ADMIN','CONTENT_ADMIN']); const f=await req.formData(); const p=await prisma.procedure.create({data:{title:String(f.get('title')),category:String(f.get('category'))}}); return NextResponse.redirect(new URL('/admin/procedures', req.url)); }
export async function GET(){ return NextResponse.json(await prisma.procedure.findMany({where:{status:'PUBLISHED'}})); }
