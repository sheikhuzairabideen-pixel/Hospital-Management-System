import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { SessionRecord, UserAccount, UserRole } from '../models/hmsTypes.js';
import { generateCsrfToken, signSessionId, timingSafeEqualStr, verifySignedSessionId } from './crypto.js';
import { logAudit } from './auditLogger.js';
import { saveDatabase } from '../data/store.js';

declare global {
  namespace Express {
    interface Request {
      session?: SessionRecord;
    }
  }
}

export const SESSION_COOKIE_NAME = 'hms_session';
export const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

const activeSessions = new Map<string, SessionRecord>();

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

export function createSession(user: UserAccount, res: Response): SessionRecord {
  const id = uuidv4();
  const now = Date.now();
  const session: SessionRecord = {
    id,
    userId: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    department: user.department,
    facilityId: user.facilityId,
    csrfToken: generateCsrfToken(),
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
    lastActiveAt: now,
  };
  activeSessions.set(id, session);

  const signed = signSessionId(id);
  res.cookie(SESSION_COOKIE_NAME, signed, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_MS,
  });

  res.cookie(CSRF_COOKIE_NAME, session.csrfToken, {
    httpOnly: false, // Readable by frontend to send in X-CSRF-Token header
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_MS,
  });

  return session;
}

export function destroySession(sessionId: string, res: Response): void {
  activeSessions.delete(sessionId);
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const cookies = parseCookies(req);
  const rawCookie = cookies[SESSION_COOKIE_NAME];
  const sessionId = verifySignedSessionId(rawCookie);

  if (!sessionId) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const session = activeSessions.get(sessionId);
  if (!session || Date.now() > session.expiresAt) {
    if (session) activeSessions.delete(sessionId);
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }

  session.lastActiveAt = Date.now();
  req.session = session;
  next();
}

export function requireCsrf(req: Request, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    next();
    return;
  }

  if (!req.session) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const headerToken = (req.headers['x-csrf-token'] as string) || '';
  const cookies = parseCookies(req);
  const cookieToken = cookies[CSRF_COOKIE_NAME] || '';

  if (
    !headerToken ||
    !cookieToken ||
    !timingSafeEqualStr(headerToken, req.session.csrfToken) ||
    !timingSafeEqualStr(cookieToken, req.session.csrfToken)
  ) {
    logAudit({
      category: 'SECURITY_BLOCK',
      severity: 'CRITICAL',
      actorUsername: req.session.username,
      actorRole: req.session.role,
      action: 'CSRF_TOKEN_MISMATCH',
      resourceType: req.path,
      resourceId: method,
      ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
      details: `CSRF validation failed on ${method} ${req.path}`,
    });
    saveDatabase();
    res.status(403).json({
      error: 'CSRF token missing or invalid. Request blocked.',
      code: 'CSRF_BLOCKED',
    });
    return;
  }

  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.session.role)) {
      logAudit({
        category: 'RBAC',
        severity: 'WARNING',
        actorUsername: req.session.username,
        actorRole: req.session.role,
        action: 'ACCESS_DENIED',
        resourceType: req.path,
        resourceId: req.method,
        ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
        details: `Role ${req.session.role} attempted unauthorized ${req.method} on ${req.path}. Allowed: ${allowedRoles.join(', ')}`,
      });
      saveDatabase();
      res.status(403).json({
        error: `Access denied: ${req.session.role} role does not have permission for this operation.`,
        code: 'RBAC_DENIED',
      });
      return;
    }
    next();
  };
}
