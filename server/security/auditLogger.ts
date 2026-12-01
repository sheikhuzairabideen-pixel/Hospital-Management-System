import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { AuditCategory, AuditLogEntry, AuditSeverity } from '../models/hmsTypes.js';

const GENESIS_HASH = '0'.repeat(64);
const MAX_LOGS = 500;

let auditLogs: AuditLogEntry[] = [];

function computeEntryHash(entry: Omit<AuditLogEntry, 'entryHash'>): string {
  const payload = JSON.stringify({
    id: entry.id,
    timestamp: entry.timestamp,
    category: entry.category,
    severity: entry.severity,
    actorUsername: entry.actorUsername,
    actorRole: entry.actorRole,
    action: entry.action,
    resourceType: entry.resourceType,
    resourceId: entry.resourceId,
    ipAddress: entry.ipAddress,
    details: entry.details,
    prevHash: entry.prevHash,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

export function initAuditLogs(initialLogs: AuditLogEntry[]): void {
  if (Array.isArray(initialLogs) && initialLogs.length > 0) {
    auditLogs = initialLogs;
  } else {
    logAudit({
      category: 'CRYPTO',
      severity: 'INFO',
      actorUsername: 'system',
      actorRole: 'SYSTEM',
      action: 'AUDIT_CHAIN_INITIALIZED',
      resourceType: 'SYSTEM',
      resourceId: 'audit-chain',
      ipAddress: '127.0.0.1',
      details: 'Tamper-evident SHA-256 hash-chained audit log initialized with AES-256-GCM field encryption active.',
    });
  }
}

export function logAudit(params: {
  category: AuditCategory;
  severity: AuditSeverity;
  actorUsername: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  ipAddress: string;
  details: string;
}): AuditLogEntry {
  const prevHash = auditLogs.length > 0 ? auditLogs[auditLogs.length - 1].entryHash : GENESIS_HASH;
  const base: Omit<AuditLogEntry, 'entryHash'> = {
    id: `aud-${uuidv4().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    ...params,
    prevHash,
  };
  const entry: AuditLogEntry = {
    ...base,
    entryHash: computeEntryHash(base),
  };

  auditLogs.push(entry);
  if (auditLogs.length > MAX_LOGS) {
    auditLogs = auditLogs.slice(-MAX_LOGS);
  }
  return entry;
}

export function getAuditLogs(limit = 200): AuditLogEntry[] {
  return [...auditLogs].reverse().slice(0, limit);
}

export function getRawAuditLogs(): AuditLogEntry[] {
  return auditLogs;
}

export function verifyAuditChain(): { valid: boolean; checkedCount: number; brokenAtId?: string } {
  if (auditLogs.length === 0) {
    return { valid: true, checkedCount: 0 };
  }
  for (let i = 0; i < auditLogs.length; i++) {
    const entry = auditLogs[i];
    const { entryHash, ...rest } = entry;
    const expectedHash = computeEntryHash(rest);
    if (entryHash !== expectedHash) {
      return { valid: false, checkedCount: i + 1, brokenAtId: entry.id };
    }
    if (i > 0 && entry.prevHash !== auditLogs[i - 1].entryHash) {
      return { valid: false, checkedCount: i + 1, brokenAtId: entry.id };
    }
  }
  return { valid: true, checkedCount: auditLogs.length };
}
