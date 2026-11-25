import { describe, it, expect } from 'vitest';
import { sniffMime, validateUpload, ALLOWED_MIME, canListFile, canDownloadFile, publicFileView, fileDownloadUrl } from '../src/lib/files';
describe('file validation', () => {
  it('sniffs PDF by magic bytes, not extension', () => { expect(sniffMime(Buffer.from('%PDF-1.7'), 'application/pdf')).toBe('application/pdf'); });
  it('rejects a fake PDF (text claiming to be PDF)', () => { expect(sniffMime(Buffer.from('hello world'), 'application/pdf')).toBeNull(); });
  it('rejects oversized files', () => { const big = Buffer.alloc(26 * 1024 * 1024); expect(validateUpload(big, 'application/pdf')).toMatch(/exceeds/); });
  it('allows the documented types', () => { expect(ALLOWED_MIME).toContain('application/pdf'); });
});

describe('private-file enforcement (Phase 1D)', () => {
  const pub = { id: '1', visibility: 'PUBLIC', storageKey: 'abc.pdf', originalName: 'a.pdf' };
  const priv = { id: '2', visibility: 'PRIVATE', storageKey: 'secret.pdf', originalName: 'b.pdf' };
  it('admins may list and download any file', () => {
    expect(canListFile('PRIVATE', true)).toBe(true);
    expect(canDownloadFile('PRIVATE', true)).toBe(true);
  });
  it('non-admins may list and download PUBLIC files only', () => {
    expect(canListFile('PUBLIC', false)).toBe(true);
    expect(canDownloadFile('PUBLIC', false)).toBe(true);
    expect(canListFile('PRIVATE', false)).toBe(false);
    expect(canDownloadFile('PRIVATE', false)).toBe(false);
  });
  it('a private file vanishes entirely for a non-admin (no row, no link)', () => {
    expect(publicFileView(priv, false)).toBeNull();
  });
  it('a public file carries a download link; a private file carries one only for admins', () => {
    expect(publicFileView(pub, false)?.downloadUrl).toBe(fileDownloadUrl('1'));
    expect(publicFileView(priv, true)?.downloadUrl).toBe(fileDownloadUrl('2'));
  });
  it('the storage key is never exposed to any caller', () => {
    expect(publicFileView(pub, true)).not.toHaveProperty('storageKey');
    expect(publicFileView(priv, true)).not.toHaveProperty('storageKey');
  });
});
