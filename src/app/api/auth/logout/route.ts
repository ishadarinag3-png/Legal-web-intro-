import { signOut } from '@/auth';
import { withApi } from '@/lib/api';
export const POST = withApi(async()  =>{ await signOut({ redirectTo: '/admin/login' }); });
