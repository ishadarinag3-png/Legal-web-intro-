// Phase 1C — menu destination validation (server-side).
// Pure functions, no database, so they are unit-testable.
// A nav destination is valid when it is:
//  - "/" or a known static public route, or
//  - an external https:// link, or
//  - an internal content route with a plausible slug/id segment:
//    /page/<slug>, /courses/<slug>, /lessons/<slug>,
//    /case-law/<id>, /procedures/<id>, /drafting/<id>, /search
// Anything else (e.g. /nowhere, javascript:, //evil, a bare word) is
// refused, so a broken link can never be saved from the menu builder.
// Slug/id segments are validated by shape only here; whether the target
// record exists is checked by the menu admin page against the live lists.

export const STATIC_ROUTES = ['/', '/courses', '/case-law', '/procedures', '/drafting', '/search'];

const CONTENT_ROUTE = /^\/(page|courses|lessons|case-law|procedures|drafting)\/[A-Za-z0-9][A-Za-z0-9._-]*$/;

export function validateNavDestination(href: string): string | null {
  const h = (href || '').trim();
  if (!h) return 'Destination is required.';
  if (h.startsWith('javascript:') || h.startsWith('data:') || h.startsWith('//')) return 'Destination is not allowed.';
  if (h.startsWith('https://')) return null;
  if (!h.startsWith('/')) return 'Internal destinations must start with /.';
  if (STATIC_ROUTES.includes(h)) return null;
  if (CONTENT_ROUTE.test(h)) return null;
  return `No such destination: ${h}. Use a public page, course, lesson, judgment, procedure or template, or an https:// link.`;
}

export type NavItemLike = { id?: string; label: string; href: string; parentId?: string | null };

/** Check every nav item; returns one problem per broken item (empty = all valid). */
export function checkNavItems(items: NavItemLike[]): { label: string; href: string; problem: string }[] {
  const out: { label: string; href: string; problem: string }[] = [];
  for (const item of items) {
    const problem = validateNavDestination(item.href);
    if (problem) out.push({ label: item.label, href: item.href, problem });
  }
  return out;
}
