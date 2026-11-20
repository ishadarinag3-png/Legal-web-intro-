import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth';
// Link ONE judgment to MANY lessons without duplicating the judgment.
export async function POST(req: Request, {params}:{params:Promise<{id:string}>}){ await requireRole(['SUPER_ADMIN','CONTENT_ADMIN']); const {id}=await params; const b=await req.json(); await prisma.lessonJudgment.create({data:{lessonId:id,judgmentId:b.judgmentId}}); return NextResponse.json({ok:true},{status:201}); }
