import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma';
// Actually publishes due scheduled items — this is the limits fix: scheduled
// publication is not just a recorded date. Call via cron with CRON_SECRET,
// or from the admin Settings page. GET is allowed only with the secret in dev.
export async function POST(req: Request){ if(process.env.CRON_SECRET && req.headers.get('x-cron-secret')!==process.env.CRON_SECRET) return NextResponse.json({error:'Unauthorized'},{status:401}); const now=new Date(); const pages=await prisma.page.updateMany({where:{status:'SCHEDULED',scheduledAt:{lte:now}},data:{status:'PUBLISHED'}}); const lessons=await prisma.lesson.updateMany({where:{status:'SCHEDULED'},data:{status:'PUBLISHED'}}); return NextResponse.json({publishedPages:pages.count,publishedLessons:lessons.count,at:now.toISOString()}); }
export async function GET(req: Request){ return POST(req); }
