import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole, currentUser } from '@/lib/auth';
import { withApi } from '@/lib/api';
// Phase 1D — disabled/hidden modules are admin configuration: the public
// site only ever sees enabled, visible modules; a signed-in admin sees all.
export const GET = withApi(async() =>{ const u=await currentUser(); const isAdmin=!!u && ['OWNER','EDITOR'].includes(u.role); return NextResponse.json(await prisma.featureModule.findMany({where: isAdmin?{}:{enabled:true,visible:true}, orderBy:{sortOrder:'asc'}})); });
export const PATCH = withApi(async(req: Request) =>{ await requireRole(['OWNER']); const b=await req.json(); return NextResponse.json(await prisma.featureModule.update({where:{key:b.key},data:{...(b.enabled!==undefined?{enabled:b.enabled}:{}),...(b.visible!==undefined?{visible:b.visible}:{}),...(b.sortOrder!==undefined?{sortOrder:b.sortOrder}:{})}})); });
