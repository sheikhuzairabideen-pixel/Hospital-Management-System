import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const KEY_FILE = path.join(DATA_DIR, '.hms.key');

function loadOrCreateMasterKey(): Buffer {
  if (process.env.HMS_ENCRYPTION_KEY && process.env.HMS_ENCRYPTION_KEY.length >= 64) {
    return Buffer.from(process.env.HMS_ENCRYPTION_KEY.slice(0, 64), 'hex');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(KEY_FILE)) {
    const hex = fs.readFileSync(KEY_FILE, 'utf8').trim();
    if (hex.length === 64) {
      return Buffer.from(hex, 'hex');
    }
  }
  const key = crypto.randomBytes(32);
  fs.writeFileSync(KEY_FILE, key.toString('hex'), { mode: 0o600 });
  return key;
}

const MASTER_KEY = loadOrCreateMasterKey();
const SESSION_HMAC_KEY = crypto.createHmac('sha256', MASTER_KEY).update('medilink-session-key').digest();

/**
 * Encrypts sensitive PII/PHI using AES-256-GCM with a random 12-byte IV.
 * Format: enc:v1:<ivHex>:<authTagHex>:<cipherHex>
 */
export function encryptField(plaintext: string): string {
  if (!plaintext) return '';
  if (plaintext.startsWith('enc:v1:')) return plaintext;

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', MASTER_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `enc:v1:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts an AES-256-GCM encrypted field.
 */
export function decryptField(payload: string): string {
  if (!payload) return '';
  if (!payload.startsWith('enc:v1:')) return payload;

  const parts = payload.split(':');
  if (parts.length !== 5) return '[CORRUPTED_CIPHERTEXT]';

  try {
    const iv = Buffer.from(parts[2], 'hex');
    const authTag = Buffer.from(parts[3], 'hex');
    const ciphertext = Buffer.from(parts[4], 'hex');

    const decipher = crypto.createDecipheriv('aes-256-gcm', MASTER_KEY, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '[DECRYPTION_FAILED]';
  }
}

export function maskSSN(ssn: string): string {
  const digits = ssn.replace(/\D/g, '');
  if (digits.length < 4) return '***-**-****';
  return `***-**-${digits.slice(-4)}`;
}

/**
 * Hashes a password with scrypt + 16-byte random salt.
 */
export function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64);
  return { salt, hash: derived.toString('hex') };
}

/**
 * Constant-time password verification.
 */
export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

/**
 * Signs a session ID with HMAC-SHA256 so forged cookies are rejected before store lookup.
 */
export function signSessionId(sessionId: string): string {
  const sig = crypto.createHmac('sha256', SESSION_HMAC_KEY).update(sessionId).digest('hex');
  return `${sessionId}.${sig}`;
}

export function verifySignedSessionId(cookieValue: string): string | null {
  if (!cookieValue || !cookieValue.includes('.')) return null;
  const [sessionId, sig] = cookieValue.split('.');
  if (!sessionId || !sig) return null;

  const expected = crypto.createHmac('sha256', SESSION_HMAC_KEY).update(sessionId).digest('hex');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return sessionId;
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
