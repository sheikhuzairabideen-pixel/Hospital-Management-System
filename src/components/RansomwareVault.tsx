import React, { useState } from 'react';
import { MonitoredFile, ImmutableBackupSnapshot, RecoveryStage } from '../types';
import { ShieldCheck, ShieldAlert, Database, Lock, RefreshCw, AlertOctagon, CheckCircle2, RotateCcw, ShieldX, HardDrive, FileCheck, Shield } from 'lucide-react';

interface RansomwareVaultProps {
  files: MonitoredFile[];
  snapshots: ImmutableBackupSnapshot[];
  stages: RecoveryStage[];
  status: {
    attackActive: boolean;
    attackVariant: string;
    compromisedCount: number;
    healthyCount: number;
    totalFiles: number;
    ransomNote: string;
    recoveryInProgress: boolean;
    allRecovered: boolean;
  };
  onScanFIM: () => void;
  onSimulateRansomware: () => void;
  onTestTamperBackup: (snapshotId: string) => void;
  onExecuteRecovery: () => void;
}

export const RansomwareVault: React.FC<RansomwareVaultProps> = ({
  files,
  snapshots,
  stages,
  status,
  onScanFIM,
  onSimulateRansomware,
  onTestTamperBackup,
  onExecuteRecovery
}) => {
  const [tamperMessage, setTamperMessage] = useState<string | null>(null);

  const handleTamperTest = async (snapshotId: string) => {
    try {
      const res = await fetch('/api/ransomware/attempt-tamper-backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshotId })
      });
      const data = await res.json();
      setTamperMessage(data.message);
      setTimeout(() => setTamperMessage(null), 8000);
    } catch (err: any) {
      setTamperMessage(err.message);
    }
  };

  return (
    <div className="space-y-4">
      {/* Ransom Extortion Alert Banner if attack is active */}
      {status.attackActive && (
        <div className="bg-rose-950 border-2 border-rose-600 text-rose-100 p-4 rounded shadow-md">
          <div className="flex items-start space-x-3">
            <AlertOctagon className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5 animate-bounce" />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-300">
                  CRITICAL RANSOMWARE BREACH DETECTED: {status.attackVariant}
                </span>
                <span className="text-xs font-mono bg-rose-900 text-rose-200 px-2 py-0.5 rounded border border-rose-700">
                  {status.compromisedCount} Core Clinical Files Encrypted
                </span>
              </div>
              <pre className="mt-2 text-xs font-mono bg-black/50 p-2.5 rounded text-rose-200 whitespace-pre-wrap border border-rose-900">
                {status.ransomNote}
              </pre>
              <div className="mt-3 flex items-center space-x-3">
                <button
                  onClick={onExecuteRecovery}
                  disabled={status.recoveryInProgress}
                  className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded transition shadow border border-emerald-400"
                >
                  <RotateCcw className={`w-4 h-4 ${status.recoveryInProgress ? 'animate-spin' : ''}`} />
                  <span>
                    {status.recoveryInProgress ? 'EXECUTING RECOVERY SEQUENCE...' : 'TRIGGER AUTOMATED DISASTER RECOVERY PIPELINE'}
                  </span>
                </button>
                <span className="text-xs text-rose-300">
                  Immutable WORM snapshots ready for zero-data-loss rollback.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recovery Success Banner */}
      {status.allRecovered && !status.attackActive && (
        <div className="bg-emerald-950/90 border border-emerald-700 text-emerald-100 p-3 rounded shadow-sm flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="text-xs font-bold uppercase text-emerald-300">
                Clinical Resilience Attestation: Disaster Recovery Certified Complete
              </div>
              <div className="text-xs text-emerald-200/90">
                All patient databases and PACS volumes restored from tamper-proof WORM snapshots. 100% SHA-256 cryptographic match.
              </div>
            </div>
          </div>
          <span className="text-[11px] font-mono bg-emerald-900 text-emerald-300 px-2.5 py-0.5 rounded border border-emerald-700">
            0 DATA LOSS • ZERO EXTORTION PAID
          </span>
        </div>
      )}

      {/* Resilience Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Monitored Clinical Assets</div>
          <div className="text-xl font-bold font-mono text-slate-800 mt-1">
            {status.totalFiles} <span className="text-xs font-sans font-normal text-slate-500">Critical Files</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">EMR DB, PACS DICOM, HL7, Pharmacy</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">File Integrity Status</div>
          <div className={`text-xl font-bold font-mono mt-1 ${status.compromisedCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {status.compromisedCount > 0 ? `${status.compromisedCount} COMPROMISED` : '100% HEALTHY'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">SHA-256 Golden Baseline Validated</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">WORM Immutable Vault</div>
          <div className="text-xl font-bold font-mono text-indigo-600 mt-1">
            {snapshots.length} Snapshots
          </div>
          <div className="text-[11px] text-indigo-700 mt-1">Write-Once-Read-Many (7-Yr Lock)</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Disaster Recovery RTO</div>
          <div className="text-xl font-bold font-mono text-emerald-600 mt-1">
            &lt; 5 Minutes
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Zero-Trust Block-Level Rollback</div>
        </div>
      </div>

      {/* Disaster Recovery Pipeline Status Card */}
      <div className="bg-white border border-slate-200 rounded shadow-sm p-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
          <div className="flex items-center space-x-2">
            <RotateCcw className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Automated 5-Stage Healthcare Disaster Recovery Pipeline
            </h3>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={onExecuteRecovery}
              disabled={status.recoveryInProgress}
              className="flex items-center space-x-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold px-3 py-1 rounded transition shadow-sm disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${status.recoveryInProgress ? 'animate-spin' : ''}`} />
              <span>{status.recoveryInProgress ? 'RECOVERING...' : 'RUN RECOVERY PIPELINE'}</span>
            </button>
          </div>
        </div>

        {/* 5-Step Visual Progression */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
          {stages.map((stage) => {
            const isCompleted = stage.status === 'COMPLETED';
            const isInProgress = stage.status === 'IN_PROGRESS';
            return (
              <div
                key={stage.step}
                className={`p-3 rounded border text-xs transition ${
                  isCompleted
                    ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                    : isInProgress
                    ? 'bg-sky-50 border-sky-400 text-sky-950 ring-2 ring-sky-300'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-[11px] font-mono">STAGE {stage.step}</span>
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : isInProgress ? (
                    <RefreshCw className="w-4 h-4 text-sky-600 animate-spin" />
                  ) : (
                    <span className="text-[10px] text-slate-400">PENDING</span>
                  )}
                </div>
                <div className="font-bold text-slate-800 mb-1">{stage.title}</div>
                <div className="text-[11px] text-slate-600 line-clamp-3 leading-relaxed">{stage.description}</div>
                {stage.details && (
                  <div className="mt-2 text-[10px] font-mono bg-white/80 p-1.5 rounded border border-emerald-200 text-emerald-800">
                    {stage.details}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* File Integrity Monitoring (FIM) Hash Table */}
      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <FileCheck className="w-4 h-4 text-sky-600" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              File Integrity Monitoring (FIM) • Cryptographic Hash Matrix
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={onScanFIM}
              className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-2.5 py-1 rounded border border-slate-300"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>RUN INTEGRITY SCAN</span>
            </button>
            <button
              onClick={onSimulateRansomware}
              className="flex items-center space-x-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold px-2.5 py-1 rounded shadow-sm border border-rose-600"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>SIMULATE RANSOMWARE ATTACK</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="hms-table font-mono text-[11px]">
            <thead>
              <tr>
                <th>Protected Clinical Asset</th>
                <th>Category</th>
                <th>Facility Binding</th>
                <th>Baseline SHA-256 Hash</th>
                <th>Live SHA-256 Hash</th>
                <th>Entropy</th>
                <th>FIM Status</th>
              </tr>
            </thead>
            <tbody>
              {files.map((file) => {
                const isMismatch = file.currentSha256 !== file.originalSha256;
                return (
                  <tr key={file.id} className={isMismatch ? 'bg-rose-50/60' : ''}>
                    <td>
                      <div className="font-semibold font-sans text-xs text-slate-800">{file.filename}</div>
                      <div className="text-[10px] text-slate-400 truncate max-w-xs">{file.path}</div>
                    </td>
                    <td>
                      <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-300">
                        {file.category}
                      </span>
                    </td>
                    <td className="text-slate-600 font-sans text-xs">{file.hospitalId}</td>
                    <td className="text-slate-500 text-[10px]" title={file.originalSha256}>
                      {file.originalSha256.substring(0, 16)}...
                    </td>
                    <td className={`text-[10px] font-bold ${isMismatch ? 'text-rose-700' : 'text-emerald-700'}`} title={file.currentSha256}>
                      {file.currentSha256.substring(0, 16)}...
                    </td>
                    <td>
                      <span className={`text-[10px] font-bold ${file.entropy > 7.0 ? 'text-rose-600' : 'text-slate-600'}`}>
                        {file.entropy} {file.entropy > 7.0 && '⚠️ ENCRYPTED'}
                      </span>
                    </td>
                    <td>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        file.status === 'HEALTHY'
                          ? 'bg-emerald-100 text-emerald-800'
                          : file.status === 'VERIFIED'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-rose-100 text-rose-800 animate-pulse'
                      }`}>
                        {file.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Immutable WORM Backup Vault Table */}
      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Lock className="w-4 h-4 text-purple-600" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Immutable WORM Backup Vault (Write-Once-Read-Many Hardware Lock)
            </span>
          </div>
          <span className="text-[11px] font-mono text-purple-800 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
            S3 Object Lock Compliance Mode Active
          </span>
        </div>

        {tamperMessage && (
          <div className="p-3 bg-amber-50 border-b border-amber-300 text-amber-900 text-xs flex items-center space-x-2">
            <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span className="font-mono">{tamperMessage}</span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="hms-table text-xs font-mono">
            <thead>
              <tr>
                <th>Snapshot Name</th>
                <th>Created Timestamp</th>
                <th>Merkle Root Checksum</th>
                <th>File Count</th>
                <th>Size</th>
                <th>Hardware Retention</th>
                <th>Cryptographic Signature</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {snapshots.map((snap) => (
                <tr key={snap.id}>
                  <td className="font-bold text-slate-800 font-sans">{snap.snapshotName}</td>
                  <td className="text-slate-500 text-[11px]">{new Date(snap.createdAt).toLocaleString()}</td>
                  <td className="text-indigo-700 text-[11px] font-semibold">{snap.merkleRootHash}</td>
                  <td>{snap.fileCount} Assets</td>
                  <td>{(snap.totalSizeBytes / 1024 / 1024 / 1024).toFixed(2)} GB</td>
                  <td>
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                      {snap.retentionYears} YRS WORM LOCKED
                    </span>
                  </td>
                  <td className="text-[10px] text-slate-500 truncate max-w-xs" title={snap.signature}>
                    {snap.signature.substring(0, 24)}...
                  </td>
                  <td>
                    <button
                      onClick={() => handleTamperTest(snap.id)}
                      className="text-[10px] font-semibold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded border border-rose-300"
                      title="Simulates adversary attempting to delete or overwrite this WORM backup"
                    >
                      TEST TAMPER IMMUNITY
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
