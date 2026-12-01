import React, { useState } from 'react';
import { FileText, ShieldCheck, ShieldAlert, Search, RefreshCw } from 'lucide-react';
import { AuditLogEntry } from '../types';

interface AuditLogViewProps {
  logs: AuditLogEntry[];
  chainValid: boolean;
  checkedCount: number;
  onRefresh: () => void;
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({
  logs,
  chainValid,
  checkedCount,
  onRefresh,
}) => {
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = logs.filter((l) => {
    const matchesCat = categoryFilter === 'ALL' || l.category === categoryFilter;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      l.actorUsername.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 p-4 rounded shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-200 mb-3 gap-2">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-sky-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Tamper-Evident Security & Clinical Audit Log
              </h2>
              <p className="text-xs text-slate-500">
                SHA-256 hash-chained log of all authentication, CRUD, RBAC, and WAF-blocked events
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <span className={`text-[11px] font-mono px-2.5 py-1 rounded border font-semibold flex items-center ${
              chainValid
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                : 'bg-rose-50 text-rose-700 border-rose-300'
            }`}>
              {chainValid ? <ShieldCheck className="w-3.5 h-3.5 mr-1" /> : <ShieldAlert className="w-3.5 h-3.5 mr-1" />}
              {chainValid ? `HASH CHAIN VERIFIED (${checkedCount})` : 'CHAIN INTEGRITY ALERT'}
            </span>
            <button
              onClick={onRefresh}
              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by Actor, Action, or Details..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="ALL">All Categories</option>
              <option value="AUTH">AUTH</option>
              <option value="CRUD">CRUD</option>
              <option value="RBAC">RBAC</option>
              <option value="SECURITY_BLOCK">SECURITY_BLOCK</option>
              <option value="CRYPTO">CRYPTO</option>
            </select>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Showing {filtered.length} of {logs.length} audit entries
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="hms-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Category & Severity</th>
                <th>Actor (Role)</th>
                <th>Action</th>
                <th>Details</th>
                <th>Entry Hash (SHA-256)</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => (
                <tr key={entry.id}>
                  <td className="font-mono text-[11px] text-slate-600 whitespace-nowrap">
                    {new Date(entry.timestamp).toLocaleString()}
                  </td>
                  <td>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      entry.severity === 'CRITICAL' ? 'bg-rose-100 text-rose-800' :
                      entry.severity === 'WARNING' ? 'bg-amber-100 text-amber-800' :
                      'bg-sky-100 text-sky-800'
                    }`}>
                      {entry.category} • {entry.severity}
                    </span>
                  </td>
                  <td>
                    <div className="font-semibold text-slate-800">{entry.actorUsername}</div>
                    <div className="text-[10px] font-mono text-slate-500">{entry.actorRole}</div>
                  </td>
                  <td className="font-mono text-[11px] font-semibold text-slate-800">{entry.action}</td>
                  <td className="text-slate-700 max-w-[320px]">{entry.details}</td>
                  <td className="font-mono text-[10px] text-slate-500">{entry.entryHash.slice(0, 16)}…</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center text-slate-400 py-8">
                    No audit log entries match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
