// URL allow-list for anything rendered as href/src or saved as a site
// URL. Only https:// URLs and site-relative paths are allowed.
// Rejected: javascript:, data:, vbscript:, protocol-relative //host,
// and anything that is not a string.
export function isSafeUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (v.length === 0 || v.length > 2048) return false;
  if (v.startsWith('https://')) return true;
  if (v.startsWith('/') && !v.startsWith('//')) return true;
  return false;
}

// Render-time guard: returns the URL when safe, otherwise null so the
// caller renders nothing (no link, no image) instead of an unsafe URL.
export function safeUrl(value: unknown): string | null {
  return isSafeUrl(value) ? (value as string).trim() : null;
}
