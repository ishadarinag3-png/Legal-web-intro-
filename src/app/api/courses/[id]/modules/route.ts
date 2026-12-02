import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth';
import { withApi } from '@/lib/api';
export const POST = withApi(async(req: Request, {params}:{params:Promise<{id:string}>}) =>{ await requireRole(['OWNER','EDITOR']); const {id}=await params; const b=await req.json(); const m=await prisma.courseModule.create({data:{courseId:id,title:b.title,sortOrder:b.sortOrder??0}}); return NextResponse.json(m,{status:201}); });
