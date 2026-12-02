import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole, currentUser } from '@/lib/auth'; import { audit } from '@/lib/audit'; import { validateNavDestination } from '@/lib/nav';
import { withApi } from '@/lib/api';
// Phase 1C — menu builder: destinations are validated server-side
// (a broken link is refused with a clear error), and a menu snapshot is
// taken automatically before every change, so any previous arrangement
// can be restored from POST /api/menus/snapshots/[id]/restore.
export const POST = withApi(async(req: Request) =>{ const u=await requireRole(['OWNER','EDITOR']); const f=await req.formData(); const href=String(f.get('href')); const err=validateNavDestination(href); if(err) return NextResponse.json({error:err},{status:400}); const current=await prisma.navItem.findMany({orderBy:{sortOrder:'asc'}}); await prisma.navSnapshot.create({data:{items:current as never,note:'Before menu change',authorId:u.id}}); const n=await prisma.navItem.create({data:{label:String(f.get('label')),href,parentId:String(f.get('parentId')||'')||null,sortOrder:Number(f.get('sortOrder')||0)}}); await audit(u.id,'menu.create','NavItem',n.id); return NextResponse.redirect(new URL('/admin/menus', req.url)); });
// Phase 1D — hidden nav items are admin data: the public site only ever
// sees visible items; a signed-in admin sees the full arrangement.
export const GET = withApi(async() =>{ const u=await currentUser(); const isAdmin=!!u && ['OWNER','EDITOR'].includes(u.role); return NextResponse.json(await prisma.navItem.findMany({where: isAdmin?{}:{visible:true}, orderBy:{sortOrder:'asc'}})); });
