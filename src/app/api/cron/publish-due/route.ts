import { NextResponse } from 'next/server'; import { publishDue } from '@/lib/scheduler'; import { withApi } from '@/lib/api';
// Actually publishes due scheduled items — this is the limits fix: scheduled
// publication is not just a recorded date. Call via cron: POST with header
// x-cron-secret: <CRON_SECRET>. There is no GET handler — publishing is
// state-mutating and must never be triggerable by a plain link or prefetch.
// If CRON_SECRET is unset, the endpoint is disabled and answers 503.
// Phase 1B: publishDue covers pages, courses, lessons, judgments,
// procedures and drafting templates whose scheduledAt has passed.
export const POST = withApi(async (req: Request) => {
  // Fail CLOSED: without CRON_SECRET configured, publishing must not be
  // triggerable at all — not even by an admin. Set CRON_SECRET in .env.
  if (!process.env.CRON_SECRET) return NextResponse.json({ error: 'Scheduled publishing is not configured' }, { status: 503 });
  if (req.headers.get('x-cron-secret') !== process.env.CRON_SECRET) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json(await publishDue());
});
