import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { isValidHexColor } from '@/lib/settings';
import { isSafeUrl } from '@/lib/urls';
import { withApi } from '@/lib/api';

// Website settings — Stage 2. GET is public (the public site reads the
// settings to render). PATCH is Owner-only: only the Owner can change the
// site name, logo, colours, navigation or homepage text. Colour values
// must be valid hex colours; invalid values are ignored, never saved.
// Accepts JSON or form data.
export const GET = withApi(async()  =>{
  return NextResponse.json(await prisma.siteSetting.findFirst());
});

export const PATCH = withApi(async(req: Request)  =>{
  await requireRole(['OWNER']);
  const contentType = req.headers.get('content-type') || '';
  let b: Record<string, unknown> = {};
  if (contentType.includes('application/json')) b = await req.json();
  else {
    const f = await req.formData();
    for (const [k, v] of f.entries()) b[k] = v;
  }
  const str = (v: unknown) => (typeof v === 'string' ? v : undefined);
  const data: Record<string, string> = {};
  if (str(b.siteName)) data.siteName = str(b.siteName) as string;
  if (b.description !== undefined) data.description = String(b.description ?? '');
  if (b.logoUrl !== undefined) { const v = String(b.logoUrl ?? '').trim(); if (v === '' || isSafeUrl(v)) data.logoUrl = v; }
  if (str(b.theme)) data.theme = str(b.theme) as string;
  if (str(b.seoTitle)) data.seoTitle = str(b.seoTitle) as string;
  if (b.seoDescription !== undefined) data.seoDescription = String(b.seoDescription ?? '');
  if (str(b.primaryColor) && isValidHexColor(str(b.primaryColor))) data.primaryColor = (str(b.primaryColor) as string).trim();
  if (str(b.accentColor) && isValidHexColor(str(b.accentColor))) data.accentColor = (str(b.accentColor) as string).trim();
  if (b.homepageTitle !== undefined) data.homepageTitle = String(b.homepageTitle ?? '');
  if (b.homepageText !== undefined) data.homepageText = String(b.homepageText ?? '');
  return NextResponse.json(await prisma.siteSetting.update({ where: { id: 'site' }, data }));
});
