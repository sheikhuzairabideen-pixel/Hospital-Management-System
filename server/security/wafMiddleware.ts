import { Request, Response, NextFunction } from 'express';
import { logAudit } from './auditLogger.js';

const SQLI_PATTERNS: RegExp[] = [
  /(\bunion\b\s+\bselect\b)/i,
  /(\bselect\b\s+.*\bfrom\b)/i,
  /(\binsert\b\s+\binto\b)/i,
  /(\bdrop\b\s+\b(table|database|schema)\b)/i,
  /(\bdelete\b\s+\bfrom\b)/i,
  /(\bupdate\b\s+\w+\s+\bset\b)/i,
  /(['"]\s*or\s+['"]?\d+['"]?\s*=\s*['"]?\d+)/i,
  /(['"]\s*or\s+true\b)/i,
  /(;\s*--\s*$)/i,
  /(\bwaitfor\b\s+\bdelay\b)/i,
  /(\bsleep\s*\(\s*\d+\s*\))/i,
  /(\bxp_cmdshell\b)/i,
];

const XSS_PATTERNS: RegExp[] = [
  /<\s*script\b[^>]*>/i,
  /<\/\s*script\s*>/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /\bon(error|load|click|mouseover|focus|submit)\s*=/i,
  /<\s*iframe\b/i,
  /<\s*object\b/i,
  /<\s*embed\b/i,
  /document\.cookie/i,
  /window\.location/i,
];

function inspectValue(val: unknown, pathPrefix = ''): { threat: 'SQLI' | 'XSS'; field: string; sample: string } | null {
  if (typeof val === 'string') {
    for (const pattern of SQLI_PATTERNS) {
      if (pattern.test(val)) {
        return { threat: 'SQLI', field: pathPrefix || 'payload', sample: val.slice(0, 80) };
      }
    }
    for (const pattern of XSS_PATTERNS) {
      if (pattern.test(val)) {
        return { threat: 'XSS', field: pathPrefix || 'payload', sample: val.slice(0, 80) };
      }
    }
    return null;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      const hit = inspectValue(val[i], `${pathPrefix}[${i}]`);
      if (hit) return hit;
    }
    return null;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      const hit = inspectValue(v, pathPrefix ? `${pathPrefix}.${k}` : k);
      if (hit) return hit;
    }
  }
  return null;
}

export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none';"
  );
  next();
}

export function wafInspectionMiddleware(req: Request, res: Response, next: NextFunction): void {
  const targets = [
    { name: 'query', data: req.query },
    { name: 'params', data: req.params },
    { name: 'body', data: req.body },
  ];

  for (const target of targets) {
    const hit = inspectValue(target.data, target.name);
    if (hit) {
      const actor = req.session?.username || 'anonymous';
      const role = req.session?.role || 'UNAUTHENTICATED';
      logAudit({
        category: 'SECURITY_BLOCK',
        severity: 'CRITICAL',
        actorUsername: actor,
        actorRole: role,
        action: `${hit.threat}_BLOCKED`,
        resourceType: req.path,
        resourceId: hit.field,
        ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
        details: `WAF blocked ${hit.threat} attempt on ${req.method} ${req.path} (field: ${hit.field})`,
      });

      res.status(403).json({
        error: `Security policy violation: Potential ${hit.threat === 'SQLI' ? 'SQL Injection' : 'Cross-Site Scripting (XSS)'} payload detected and blocked.`,
        code: `${hit.threat}_BLOCKED`,
      });
      return;
    }
  }

  next();
}

export function sanitizeText(input: string): string {
  return input
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'))
    .trim();
}
