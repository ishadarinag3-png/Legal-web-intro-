import { randomUUID } from 'crypto';
import path from 'path';
// File validation by CONTENT, not extension alone.
// Allowed: PDF (%PDF magic), DOCX/ZIP (PK), TXT/MD (UTF-8 text), JPG/PNG/WebP (magic bytes).
// Size limit is configurable via MAX_UPLOAD_MB (default 25 MB).
export const ALLOWED_MIME = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'text/markdown', 'image/jpeg', 'image/png', 'image/webp'];
export function maxUploadBytes() { return (Number(process.env.MAX_UPLOAD_MB || '25') || 25) * 1024 * 1024; }
export function sniffMime(buf: Buffer, declared: string): string | null {
  if (buf.subarray(0, 4).toString() === '%PDF') return 'application/pdf';
  if (buf[0] === 0x50 && buf[1] === 0x4b) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg';
  if (buf.subarray(1, 4).toString() === 'PNG') return 'image/png';
  if (buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  if (declared.startsWith('text/')) return declared;
  return null;
}
export function validateUpload(buf: Buffer, declared: string) {
  if (buf.length > maxUploadBytes()) return `File exceeds the ${process.env.MAX_UPLOAD_MB || '25'} MB limit.`;
  const sniffed = sniffMime(buf, declared);
  if (!sniffed || !ALLOWED_MIME.includes(sniffed)) return 'File type not allowed (checked by content, not extension).';
  return null;
}

// Phase 1D — server-side private-file enforcement (pure functions, so the
// rules are unit-testable and shared by every route that touches files).
// A caller without a valid admin session may NEVER list a private file or
// receive a download link for one. Admins see everything; everyone else
// sees PUBLIC files only, and only PUBLIC files carry a download URL.
// The internal storageKey is never exposed to any caller.
export type FileAccessRow = { id: string; visibility: string; storageKey: string; originalName: string; mimeType?: string; sizeBytes?: number };
export function canListFile(visibility: string, isAdmin: boolean): boolean {
  return isAdmin || visibility === 'PUBLIC';
}
export function canDownloadFile(visibility: string, isAdmin: boolean): boolean {
  return isAdmin || visibility === 'PUBLIC';
}
export function fileDownloadUrl(id: string): string { return `/api/files/${id}`; }
// Strip a file row for a caller: private files vanish entirely for
// non-admins, and no row ever carries its storageKey. Returns null when
// the caller may not see the file at all.
export function publicFileView<T extends FileAccessRow>(row: T, isAdmin: boolean): (Omit<T, 'storageKey'> & { downloadUrl: string | null }) | null {
  if (!canListFile(row.visibility, isAdmin)) return null;
  const { storageKey: _storageKey, ...rest } = row;
  return { ...rest, downloadUrl: canDownloadFile(row.visibility, isAdmin) ? fileDownloadUrl(row.id) : null };
}

// Storage keys are server-generated UUIDs. Client-supplied filenames are
// never used as storage keys and never joined into a disk path.
export function newStorageKey(): string {
  return randomUUID();
}

// The uploads directory, resolved once so containment can be checked.
export function uploadsDir(): string {
  return path.resolve(process.cwd(), 'uploads');
}

// True when `key` is a safe storage key: a plain filename with no
// separator, no parent traversal and no NUL. Used to validate keys that
// arrive from import files and backup restores (uploads/replace generate
// their own keys and never need this check).
export function isSafeStorageKey(key: unknown): boolean {
  if (typeof key !== 'string' || key.length === 0 || key.length > 255) return false;
  if (key.includes('/') || key.includes('\\') || key.includes('\0') || key.includes('..')) return false;
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(key);
}

// Resolve a storage key inside uploads/ and refuse anything that escapes
// it. Returns the absolute path, or null when the key is unsafe.
export function resolveStoragePath(storageKey: string): string | null {
  if (!isSafeStorageKey(storageKey)) return null;
  const resolved = path.resolve(uploadsDir(), storageKey);
  if (resolved !== uploadsDir() && !resolved.startsWith(uploadsDir() + path.sep)) return null;
  return resolved;
}

// A download filename that is safe to put in Content-Disposition: no
// control characters, quotes, backslashes or path separators; ASCII
// fallback plus RFC 5987 UTF-8 encoding so non-ASCII names survive.
export function safeDownloadFilename(originalName: string): { ascii: string; encoded: string } {
  const ascii = (originalName || 'download')
    .replace(/[\x00-\x1f\x7f"\\\/]/g, '_')
    .replace(/\.+/g, '.')
    .slice(0, 100) || 'download';
  return { ascii, encoded: encodeURIComponent(originalName).replace(/['()]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()) };
}
