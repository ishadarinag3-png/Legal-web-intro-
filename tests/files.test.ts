import { describe, it, expect } from 'vitest';
import { sniffMime, validateUpload, ALLOWED_MIME } from '../src/lib/files';
describe('file validation', () => {
  it('sniffs PDF by magic bytes, not extension', () => { expect(sniffMime(Buffer.from('%PDF-1.7'), 'application/pdf')).toBe('application/pdf'); });
  it('rejects a fake PDF (text claiming to be PDF)', () => { expect(sniffMime(Buffer.from('hello world'), 'application/pdf')).toBeNull(); });
  it('rejects oversized files', () => { const big = Buffer.alloc(26 * 1024 * 1024); expect(validateUpload(big, 'application/pdf')).toMatch(/exceeds/); });
  it('allows the documented types', () => { expect(ALLOWED_MIME).toContain('application/pdf'); });
});
