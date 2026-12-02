import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

// AES-256-GCM encryption for TOTP secrets at rest. Format stored in
// User.totpSecret: base64(iv) + ':' + base64(ciphertext) + ':' + base64(tag).
// The key comes from TOTP_ENCRYPTION_KEY (64 hex chars = 32 bytes).
// Throws when the key is missing or malformed — MFA enrolment must fail
// loudly rather than silently storing a plaintext secret.
// Node crypto only — never import this file from Edge middleware.
function totpKey(): Buffer {
  const hex = process.env.TOTP_ENCRYPTION_KEY || '';
  const key = Buffer.from(hex, 'hex');
  if (key.length !== 32) throw new Error('TOTP_ENCRYPTION_KEY must be 64 hex characters (32 bytes)');
  return key;
}

export function encryptTotpSecret(secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', totpKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${ciphertext.toString('base64')}:${tag.toString('base64')}`;
}

export function decryptTotpSecret(stored: string): string {
  const [ivB64, ctB64, tagB64] = stored.split(':');
  if (!ivB64 || !ctB64 || !tagB64) throw new Error('Invalid stored TOTP secret');
  const decipher = createDecipheriv('aes-256-gcm', totpKey(), Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(ctB64, 'base64')), decipher.final()]).toString('utf8');
}
