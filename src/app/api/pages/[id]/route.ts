import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit';
import { withApi } from '@/lib/api';
// Phase 1C — draft/published separation.
// PATCH saves a revision snapshot first (never silently overwrite), then
// edits the DRAFT only: `blocks`/`title` change the draft and set
// hasUnpublishedEdits=true; the published version is untouched.
// To publish, send { publish: true }: the draft blocks/title are copied
// into publishedSnapshot/publishedTitle, status becomes PUBLISHED and
// hasUnpublishedEdits is cleared. A page published before 1C has no
// snapshot yet — the first draft edit initialises it from the old blocks,
// so the live page is preserved.
// Body may include status, scheduledAt, blocks, title, publish.
export const PATCH = withApi(async(req: Request, {params}:{params:Promise<{id:string}>}) =>{ const u=await requireRole(['OWNER','EDITOR','LEGAL_EDITOR']); const {id}=await params; const b=await req.json(); const old=await prisma.page.findUnique({where:{id},include:{blocks:true}}); if(!old) return NextResponse.json({error:'Not found'},{status:404}); await prisma.revision.create({data:{pageId:id,snapshot:{blocks:old.blocks,title:old.title},note:'Before edit',authorId:u.id}}); const data:any={}; const newBlocks = b.blocks ? b.blocks.map((x:any,i:number)=>({type:x.type,content:(x.content ?? {}),sortOrder:i})) : null; if(newBlocks) data.blocks={deleteMany:{},create:newBlocks}; if(b.title) data.title=b.title; if(b.status) data.status=b.status; if(b.scheduledAt!==undefined) data.scheduledAt=b.scheduledAt?new Date(b.scheduledAt):null; if(b.publish){ // Publish: promote the draft (new blocks if supplied, else the saved draft) to the live snapshot.
  const liveBlocks = newBlocks || old.blocks; const liveTitle = b.title || old.title;
  data.publishedSnapshot={blocks:liveBlocks,title:liveTitle}; data.publishedTitle=liveTitle; data.status='PUBLISHED'; data.hasUnpublishedEdits=false; data.scheduledAt=null;
} else if(newBlocks || b.title){ data.hasUnpublishedEdits=true; // First draft edit of a pre-1C published page: freeze the live version first.
  if(old.status==='PUBLISHED' && !old.publishedSnapshot){ data.publishedSnapshot={blocks:old.blocks,title:old.title}; data.publishedTitle=old.title; }
} const p=await prisma.page.update({where:{id},data}); await audit(u.id, b.publish ? 'page.publish' : 'page.update','Page',id,b); return NextResponse.json(p); });
export const DELETE = withApi(async(req: Request, {params}:{params:Promise<{id:string}>}) =>{ const u=await requireRole(['OWNER','EDITOR']); const {id}=await params; await prisma.page.update({where:{id},data:{deletedAt:new Date()}}); await audit(u.id,'page.delete','Page',id); return NextResponse.json({ok:true}); });
