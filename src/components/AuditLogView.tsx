import React, { useState } from 'react';
import { SecurityIncident } from '../types';
import { ShieldAlert, AlertTriangle, Info, Download, Trash2, Filter, FileText } from 'lucide-react';

interface AuditLogViewProps {
  incidents: SecurityIncident[];
  onClearLogs?: () => void;
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({ incidents, onClearLogs }) => {
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [subsystemFilter, setSubsystemFilter] = useState<string>('ALL');

  const filteredIncidents = incidents.filter(inc => {
    const matchesSeverity = severityFilter === 'ALL' || inc.severity === severityFilter;
    const matchesSubsystem = subsystemFilter === 'ALL' || inc.subsystem === subsystemFilter;
    return matchesSeverity && matchesSubsystem;
  });

  const exportAuditLog = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(incidents, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `medilink_security_audit_log_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-4">
      {/* Audit Log Controls & Filters */}
      <div className="bg-white border border-slate-200 p-4 rounded shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-slate-700" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
              Security Master Incident Log & Compliance Audit Trail
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Cryptographically sealed chronological log conforming to NIST SP 800-161 & HIPAA Security Rule §164.312(b)
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Severity Filter */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 text-xs rounded px-2.5 py-1 text-slate-800"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical Only</option>
            <option value="WARNING">Warnings</option>
            <option value="INFO">Informational</option>
          </select>

          {/* Subsystem Filter */}
          <select
            value={subsystemFilter}
            onChange={(e) => setSubsystemFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 text-xs rounded px-2.5 py-1 text-slate-800"
          >
            <option value="ALL">All Subsystems</option>
            <option value="DDOS">DDoS Ingress</option>
            <option value="RANSOMWARE">Ransomware & FIM</option>
            <option value="VENDOR_JIT">Vendor / MSP Access</option>
            <option value="PATIENT_DB">Cloud Patient SQL</option>
            <option value="NETWORK">Core SD-WAN</option>
          </select>

          {/* Export Button */}
          <button
            onClick={exportAuditLog}
            className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold px-3 py-1 rounded transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>EXPORT AUDIT (JSON)</span>
          </button>
        </div>
      </div>

      {/* Incidents Table */}
      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="hms-table text-xs">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Severity</th>
                <th>Subsystem</th>
                <th>Incident Headline & Description</th>
                <th>Source Sensor</th>
                <th>Action Taken</th>
              </tr>
            </thead>
            <tbody>
              {filteredIncidents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400 text-xs">
                    No security incidents match the selected filter parameters.
                  </td>
                </tr>
              ) : (
                filteredIncidents.map((inc) => (
                  <tr key={inc.id} className={inc.severity === 'CRITICAL' ? 'bg-rose-50/50' : ''}>
                    <td className="font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(inc.timestamp).toLocaleTimeString()}
                    </td>
                    <td>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        inc.severity === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-800'
                          : inc.severity === 'WARNING'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {inc.severity}
                      </span>
                    </td>
                    <td>
                      <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-300">
                        {inc.subsystem}
                      </span>
                    </td>
                    <td className="max-w-md">
                      <div className="font-bold text-slate-800 text-xs">{inc.headline}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{inc.description}</div>
                    </td>
                    <td className="font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {inc.source || 'MediLink Cyber Core'}
                    </td>
                    <td className="text-xs text-slate-700">
                      {inc.actionTaken ? (
                        <span className="text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                          {inc.actionTaken}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
