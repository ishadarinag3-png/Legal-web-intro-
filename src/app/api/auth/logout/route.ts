import { NextResponse } from 'next/server';
import { signOut } from '@/auth';
import { withApi } from '@/lib/api';
export const POST = withApi(async (req: Request) => { await signOut({ redirectTo: '/admin/login' }); return NextResponse.redirect(new URL('/admin/login', req.url)); });
