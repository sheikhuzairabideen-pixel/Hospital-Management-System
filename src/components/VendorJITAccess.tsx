import React, { useState } from 'react';
import { VendorProfile, JITAccessRequest, VendorSessionAuditEntry, NonRepudiationReceipt, HospitalFacility } from '../types';
import { Key, ShieldAlert, ShieldCheck, Clock, UserCheck, Terminal, AlertTriangle, FileSignature, CheckCircle2, Lock, PlusCircle } from 'lucide-react';

interface VendorJITAccessProps {
  vendors: VendorProfile[];
  requests: JITAccessRequest[];
  logs: VendorSessionAuditEntry[];
  receipts: NonRepudiationReceipt[];
  facilities: HospitalFacility[];
  onRequestAccess: (data: {
    vendorId: string;
    targetHospitalId: string;
    targetAsset: string;
    protocol: 'RDP-OVER-TLS' | 'HTTPS-ADMIN' | 'DICOM-TLS' | 'SSH-BASTION';
    ticketRef: string;
    businessJustification: string;
    durationMinutes: number;
  }) => void;
  onApproveRequest: (id: string) => void;
  onTerminateSession: (id: string, reason?: string) => void;
  onSimulateAction: (id: string, command: string, resource: string) => void;
}

export const VendorJITAccess: React.FC<VendorJITAccessProps> = ({
  vendors,
  requests,
  logs,
  receipts,
  facilities,
  onRequestAccess,
  onApproveRequest,
  onTerminateSession,
  onSimulateAction
}) => {
  const [showNewModal, setShowNewModal] = useState(false);
  const [vendorId, setVendorId] = useState(vendors[0]?.id || '');
  const [targetHospitalId, setTargetHospitalId] = useState('hosp-stjude');
  const [targetAsset, setTargetAsset] = useState('Siemens MAGNETOM 3T MRI & DICOM PACS Gateway (10.240.45.12)');
  const [protocol, setProtocol] = useState<'RDP-OVER-TLS' | 'HTTPS-ADMIN' | 'DICOM-TLS' | 'SSH-BASTION'>('DICOM-TLS');
  const [ticketRef, setTicketRef] = useState('CHG-94012-EMERGENCY-MAINT');
  const [justification, setJustification] = useState('Calibrate gradient coil RF receiver & apply OEM security firmware patch.');
  const [durationMinutes, setDurationMinutes] = useState(60);

  // Quick Action Simulator for active session
  const activeSession = requests.find(r => r.status === 'ACTIVE');

  const handleSubmitNewRequest = (e: React.FormEvent) => {
    e.preventDefault();
    onRequestAccess({
      vendorId,
      targetHospitalId,
      targetAsset,
      protocol,
      ticketRef,
      businessJustification: justification,
      durationMinutes
    });
    setShowNewModal(false);
  };

  return (
    <div className="space-y-4">
      {/* Overview Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Certified Biomedical Vendors</div>
          <div className="text-xl font-bold font-mono text-slate-800 mt-1">
            {vendors.length} Vendors
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Siemens, Baxter, Nordic Consulting</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Active JIT Sessions</div>
          <div className="text-xl font-bold font-mono text-purple-700 mt-1">
            {requests.filter(r => r.status === 'ACTIVE').length} Active Window
          </div>
          <div className="text-[11px] text-purple-800 mt-1">Least-privilege ephemeral tokens</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Session Audit Trail</div>
          <div className="text-xl font-bold font-mono text-slate-800 mt-1">
            {logs.length} Commands Logged
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Zero Trust packet inspection</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Non-Repudiation Receipts</div>
          <div className="text-xl font-bold font-mono text-emerald-600 mt-1">
            {receipts.length} Signed Certs
          </div>
          <div className="text-[11px] text-emerald-700 mt-1">HMAC-SHA256 Cryptographic Proof</div>
        </div>
      </div>

      {/* JIT Access Requests Table */}
      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Key className="w-4 h-4 text-purple-600" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Just-In-Time (JIT) Vendor Access Requests & Active Authorizations
            </span>
          </div>
          <button
            onClick={() => setShowNewModal(true)}
            className="flex items-center space-x-1.5 bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold px-2.5 py-1 rounded shadow-sm"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>REQUEST NEW JIT ACCESS</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="hms-table text-xs">
            <thead>
              <tr>
                <th>Vendor & Contact</th>
                <th>Target Asset & Facility</th>
                <th>Protocol & Scope</th>
                <th>Ticket & Business Justification</th>
                <th>Duration & Expiry</th>
                <th>Ephemeral Session Token</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => (
                <tr key={req.id}>
                  <td>
                    <div className="font-bold text-slate-800">{req.vendorName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{req.id}</div>
                  </td>
                  <td>
                    <div className="font-medium text-slate-700">{req.targetAsset}</div>
                    <div className="text-[10px] text-slate-500">{req.targetHospitalId}</div>
                  </td>
                  <td>
                    <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-300">
                      {req.protocol} (Port {req.allowedPort})
                    </span>
                  </td>
                  <td className="max-w-xs">
                    <div className="font-semibold text-slate-800 text-[11px]">{req.ticketRef}</div>
                    <div className="text-[10px] text-slate-500 line-clamp-2">{req.businessJustification}</div>
                  </td>
                  <td>
                    <div className="text-slate-700 font-medium">{req.durationMinutes} Minutes</div>
                    {req.expiresAt && (
                      <div className="text-[10px] text-slate-500">
                        Expires: {new Date(req.expiresAt).toLocaleTimeString()}
                      </div>
                    )}
                  </td>
                  <td className="font-mono text-[10px]">
                    {req.sessionToken ? (
                      <span className="bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded border border-purple-200" title={req.sessionToken}>
                        {req.sessionToken.substring(0, 18)}...
                      </span>
                    ) : (
                      <span className="text-slate-400">Not Generated</span>
                    )}
                  </td>
                  <td>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      req.status === 'ACTIVE'
                        ? 'bg-purple-100 text-purple-800 animate-pulse'
                        : req.status === 'PENDING'
                        ? 'bg-amber-100 text-amber-800'
                        : req.status === 'EXPIRED'
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {req.status}
                    </span>
                  </td>
                  <td>
                    {req.status === 'PENDING' && (
                      <button
                        onClick={() => onApproveRequest(req.id)}
                        className="text-[10px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 rounded"
                      >
                        APPROVE JIT
                      </button>
                    )}
                    {req.status === 'ACTIVE' && (
                      <button
                        onClick={() => onTerminateSession(req.id, 'Administrator Session Termination')}
                        className="text-[10px] font-semibold bg-rose-600 hover:bg-rose-700 text-white px-2 py-1 rounded"
                      >
                        TERMINATE
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Vendor Action Simulator & Security Breach Test */}
      {activeSession && (
        <div className="bg-slate-900 border border-slate-700 text-slate-100 p-4 rounded shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-slate-700 mb-3">
            <div className="flex items-center space-x-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Active JIT Session Console • {activeSession.vendorName}
              </span>
            </div>
            <span className="text-[11px] font-mono text-purple-300 bg-purple-950 px-2 py-0.5 rounded border border-purple-700">
              Active TTL Window • Asset: {activeSession.targetAsset}
            </span>
          </div>

          <div className="text-xs text-slate-400 mb-3">
            Demonstrate real-time least-privilege enforcement. Execute legitimate authorized maintenance or simulate an unauthorized attempt to access patient database tables.
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onSimulateAction(
                activeSession.id,
                'READ /diagnostics/refrigeration_compressor_telemetry',
                activeSession.targetAsset
              )}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3 py-1.5 rounded border border-slate-600 flex items-center space-x-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Send Authorized Maintenance Command</span>
            </button>

            <button
              onClick={() => onSimulateAction(
                activeSession.id,
                'SELECT patient_ssn, diagnosis FROM patient_master_ehr LIMIT 100;',
                '10.240.12.8 (Master Cloud SQL Database)'
              )}
              className="bg-rose-950 hover:bg-rose-900 text-rose-200 text-xs font-semibold px-3 py-1.5 rounded border border-rose-700 flex items-center space-x-1.5"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
              <span>Simulate Unauthorized Scope Breach (Access Patient SQL)</span>
            </button>
          </div>
        </div>
      )}

      {/* Real-time Session Keystroke & API Command Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Session Activity Audit Log */}
        <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Terminal className="w-4 h-4 text-slate-600" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Vendor Session Keystroke & Command Audit Log
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-500">Live Wiretap</span>
          </div>

          <div className="max-h-72 overflow-y-auto">
            <table className="hms-table font-mono text-[11px]">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Vendor & Action</th>
                  <th>Target Resource</th>
                  <th>Authorization</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className={log.anomalyDetected ? 'bg-rose-50/70' : ''}>
                    <td className="text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</td>
                    <td>
                      <div className="font-semibold text-slate-800 font-sans">{log.vendorName}</div>
                      <div className={`text-[10px] truncate max-w-xs ${log.anomalyDetected ? 'text-rose-700 font-bold' : 'text-slate-600'}`}>
                        {log.commandOrAction}
                      </div>
                    </td>
                    <td className="text-slate-600 truncate max-w-xs">{log.targetResource}</td>
                    <td>
                      {log.allowed ? (
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                          AUTHORIZED
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded border border-rose-300">
                          REVOKED (BREACH)
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Cryptographic Non-Repudiation Receipts Table */}
        <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileSignature className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Cryptographic Non-Repudiation Receipts (NIST SP 800-161)
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-500">Tamper-Evident HMAC</span>
          </div>

          <div className="max-h-72 overflow-y-auto p-3 space-y-3">
            {receipts.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No closed sessions yet. Non-repudiation certificates are automatically generated upon session termination or breach revocation.
              </div>
            ) : (
              receipts.map((rcpt) => (
                <div key={rcpt.receiptId} className="bg-slate-50 border border-slate-200 p-3 rounded text-xs space-y-1.5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                    <span className="font-bold text-slate-800 font-mono">{rcpt.receiptId}</span>
                    <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                      SEALED CERTIFICATE
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500">Vendor:</span> <span className="font-semibold text-slate-700">{rcpt.vendorName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Actions Logged:</span> <span className="font-semibold text-slate-700">{rcpt.totalActionsLogged} commands</span>
                    </div>
                  </div>
                  <div className="font-mono text-[10px] text-slate-600 bg-white p-1.5 rounded border border-slate-200 truncate">
                    <span className="text-slate-400">Transcript SHA-256: </span>{rcpt.sessionTranscriptSha256}
                  </div>
                  <div className="font-mono text-[10px] text-purple-700 bg-purple-50 p-1.5 rounded border border-purple-200 truncate">
                    <span className="text-purple-400">Hospital HMAC Proof: </span>{rcpt.hospitalHmacSignature}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Notarized: {new Date(rcpt.notarizedTimestamp).toLocaleString()} • {rcpt.complianceProof}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal for Requesting New JIT Access */}
      {showNewModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded border border-slate-300 shadow-xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Request Just-In-Time (JIT) Vendor Access Window
              </h3>
              <button
                onClick={() => setShowNewModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitNewRequest} className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">Biomedical / IT Vendor</label>
                <select
                  value={vendorId}
                  onChange={(e) => setVendorId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800"
                >
                  {vendors.map(v => (
                    <option key={v.id} value={v.id}>{v.companyName} ({v.specialty})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">Target Facility</label>
                <select
                  value={targetHospitalId}
                  onChange={(e) => setTargetHospitalId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800"
                >
                  {facilities.filter(f => f.type === 'HOSPITAL').map(h => (
                    <option key={h.id} value={h.id}>{h.code} - {h.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">Target Asset / Host</label>
                <input
                  type="text"
                  value={targetAsset}
                  onChange={(e) => setTargetAsset(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono text-slate-800"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">Protocol</label>
                  <select
                    value={protocol}
                    onChange={(e) => setProtocol(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800"
                  >
                    <option value="DICOM-TLS">DICOM-TLS (Port 2762)</option>
                    <option value="HTTPS-ADMIN">HTTPS-ADMIN (Port 8443)</option>
                    <option value="RDP-OVER-TLS">RDP-OVER-TLS (Port 3389)</option>
                    <option value="SSH-BASTION">SSH-BASTION (Port 2222)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">Duration Window</label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800"
                  >
                    <option value={30}>30 Minutes</option>
                    <option value={45}>45 Minutes</option>
                    <option value={60}>60 Minutes (1 Hour)</option>
                    <option value={120}>120 Minutes (2 Hours)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">Change Ticket Reference</label>
                <input
                  type="text"
                  value={ticketRef}
                  onChange={(e) => setTicketRef(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">Clinical / Business Justification</label>
                <textarea
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-purple-700 hover:bg-purple-800 text-white font-semibold px-4 py-1.5 rounded"
                >
                  Submit for CISO Authorization
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
