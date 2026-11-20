import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth';
export async function GET(){ return NextResponse.json(await prisma.featureModule.findMany({orderBy:{sortOrder:'asc'}})); }
export async function PATCH(req: Request){ await requireRole(['SUPER_ADMIN']); const b=await req.json(); return NextResponse.json(await prisma.featureModule.update({where:{key:b.key},data:{...(b.enabled!==undefined?{enabled:b.enabled}:{}),...(b.visible!==undefined?{visible:b.visible}:{}),...(b.sortOrder!==undefined?{sortOrder:b.sortOrder}:{})}})); }
