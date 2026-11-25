import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole, currentUser } from '@/lib/auth';
// Phase 1D — disabled/hidden modules are admin configuration: the public
// site only ever sees enabled, visible modules; a signed-in admin sees all.
export async function GET(){ const u=await currentUser(); const isAdmin=!!u && ['SUPER_ADMIN','CONTENT_ADMIN'].includes(u.role); return NextResponse.json(await prisma.featureModule.findMany({where: isAdmin?{}:{enabled:true,visible:true}, orderBy:{sortOrder:'asc'}})); }
export async function PATCH(req: Request){ await requireRole(['SUPER_ADMIN']); const b=await req.json(); return NextResponse.json(await prisma.featureModule.update({where:{key:b.key},data:{...(b.enabled!==undefined?{enabled:b.enabled}:{}),...(b.visible!==undefined?{visible:b.visible}:{}),...(b.sortOrder!==undefined?{sortOrder:b.sortOrder}:{})}})); }
