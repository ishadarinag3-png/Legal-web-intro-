import { NextResponse } from 'next/server';
import { AuthError } from '@/lib/auth';

// Wrap every API route handler so auth failures become 401/403 JSON
// responses instead of uncaught 500s, and unexpected errors become a
// generic 500 that never leaks a stack trace or internals.
// Redirects (NextResponse.redirect / redirect()) must be rethrown, not
// converted: several form-post routes redirect on success.
export function withApi<T extends unknown[]>(
  handler: (...args: T) => Promise<Response>,
): (...args: T) => Promise<Response> {
  return async (...args: T) => {
    try {
      return await handler(...args);
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      if (err instanceof Error && /NEXT_REDIRECT/.test(err.message)) throw err;
      console.error(err);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  };
}
