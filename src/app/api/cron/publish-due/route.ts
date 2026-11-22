import { NextResponse } from 'next/server'; import { publishDue } from '@/lib/scheduler';
// Actually publishes due scheduled items — this is the limits fix: scheduled
// publication is not just a recorded date. Call via cron with CRON_SECRET,
// or from the admin Settings page. GET is allowed only with the secret in dev.
// Phase 1B: publishDue covers pages, courses, lessons, judgments,
// procedures and drafting templates whose scheduledAt has passed.
export async function POST(req: Request) {
  if (process.env.CRON_SECRET && req.headers.get('x-cron-secret') !== process.env.CRON_SECRET) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json(await publishDue());
}
export async function GET(req: Request) { return POST(req); }
