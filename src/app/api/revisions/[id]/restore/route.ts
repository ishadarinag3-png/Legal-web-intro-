import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth';
import { withApi } from '@/lib/api';
// Restoring first snapshots the CURRENT content as a new revision, then restores.
// Phase 1C: a page restore edits the DRAFT (hasUnpublishedEdits=true) —
// the live published snapshot is not changed by a restore; Publish to go live.
// Lesson restores replace the lesson sections; template restores replace
// the template content and bump the version (the pre-restore version is snapshotted).
export const POST = withApi(async(req: Request, {params}:{params:Promise<{id:string}>}) =>{ const u=await requireRole(['OWNER','EDITOR']); const {id}=await params; const rev=await prisma.revision.findUnique({where:{id},include:{page:{include:{blocks:true}},lesson:true,draftingTemplate:true}}); if(!rev) return NextResponse.json({error:'Not found'},{status:404}); const snap:any=rev.snapshot;
  if(rev.pageId){ await prisma.revision.create({data:{pageId:rev.pageId,snapshot:{blocks:rev.page?.blocks,title:rev.page?.title},note:'Before restore',authorId:u.id}}); await prisma.page.update({where:{id:rev.pageId},data:{title:snap.title||rev.page?.title,hasUnpublishedEdits:true,blocks:{deleteMany:{},create:(snap.blocks||[]).map((x:any,i:number)=>({type:x.type,content:x.content,sortOrder:i}))}}}); return NextResponse.json({ok:true,note:'Restored to draft. Publish to make it live.'}); }
  if(rev.lessonId){ await prisma.revision.create({data:{lessonId:rev.lessonId,snapshot:{sections:rev.lesson?.sections},note:'Before restore',authorId:u.id}}); await prisma.lesson.update({where:{id:rev.lessonId},data:{sections:snap.sections||{}}}); return NextResponse.json({ok:true}); }
  if(rev.draftingTemplateId){ await prisma.revision.create({data:{draftingTemplateId:rev.draftingTemplateId,snapshot:{content:rev.draftingTemplate?.content,version:rev.draftingTemplate?.version},note:'Before restore',authorId:u.id}}); await prisma.draftingTemplate.update({where:{id:rev.draftingTemplateId},data:{content:snap.content||{},version:{increment:1}}}); return NextResponse.json({ok:true}); }
  return NextResponse.json({error:'Revision has no restorable target'},{status:400}); });
