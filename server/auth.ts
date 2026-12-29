import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { getDb, saveDb } from './db.ts';

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
// Runtime secret fallback kept strictly in memory (never hardcoded or written to disk)
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

export function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? '').trim();
}

export function getSessionSecret(): string {
  return (process.env.ADMIN_SESSION_SECRET ?? '').trim() || EPHEMERAL_SECRET;
}

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPasswordScrypt(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function verifyEnvPassword(password: string, envPassword: string): boolean {
  const secret = getSessionSecret();
  const a = crypto.createHmac('sha256', secret).update(password).digest();
  const b = crypto.createHmac('sha256', secret).update(envPassword).digest();
  return crypto.timingSafeEqual(a, b);
}

export function createSession(username: string): string {
  const db = getDb();
  const token = crypto.randomBytes(32).toString('base64url');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  db.sessions.push({
    token,
    username,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  });
  saveDb(db);
  return token;
}

export function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function validateToken(token: string | null): { valid: boolean; username?: string } {
  if (!token) return { valid: false };
  const db = getDb();
  const nowMs = Date.now();
  const session = db.sessions.find((s) => s.token === token);
  if (!session) return { valid: false };
  if (new Date(session.expiresAt).getTime() <= nowMs) {
    db.sessions = db.sessions.filter((s) => s.token !== token);
    saveDb(db);
    return { valid: false };
  }
  return { valid: true, username: session.username };
}

export function revokeToken(token: string | null): void {
  if (!token) return;
  const db = getDb();
  db.sessions = db.sessions.filter((s) => s.token !== token);
  saveDb(db);
}

export function isSetupRequired(): boolean {
  const envPw = getEnvAdminPassword();
  if (envPw.length > 0) return false;
  const db = getDb();
  return db.admin === null;
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const check = validateToken(token);
  if (!check.valid) {
    res.status(401).json({ error: 'برای انجام این عملیات باید وارد پنل مدیریت شوید.' });
    return;
  }
  next();
}
