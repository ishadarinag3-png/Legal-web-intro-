import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth';
import { withApi } from '@/lib/api';
// PATCH verification: only a human reviewer may set VERIFIED; the API never sets it automatically.
export const PATCH = withApi(async(req: Request, {params}:{params:Promise<{id:string}>}) =>{ const u=await requireRole(['OWNER','LEGAL_EDITOR']); const {id}=await params; const b=await req.json(); const j=await prisma.judgment.update({where:{id},data:{...(b.verification?{verification:b.verification,lastVerificationDate:new Date()}:{}),...(b.status?{status:b.status}:{}),...(b.caseTitle?{caseTitle:b.caseTitle}:{})}}); return NextResponse.json(j); });
export const DELETE = withApi(async(req: Request, {params}:{params:Promise<{id:string}>}) =>{ await requireRole(['OWNER','EDITOR']); const {id}=await params; await prisma.judgment.update({where:{id},data:{deletedAt:new Date()}}); return NextResponse.json({ok:true}); });
