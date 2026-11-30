import React from 'react';
import { Flame, Lock, ShieldAlert, RotateCcw, AlertTriangle, Key, CheckCircle, X } from 'lucide-react';

interface AttackSimulationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerDDoS: () => void;
  onStopDDoS: () => void;
  ddosActive: boolean;
  onTriggerRansomware: () => void;
  ransomwareActive: boolean;
  onTriggerRecovery: () => void;
  recoveryInProgress: boolean;
  onTriggerVendorBreach: () => void;
  onTestWormTamper: () => void;
}

export const AttackSimulationModal: React.FC<AttackSimulationModalProps> = ({
  isOpen,
  onClose,
  onTriggerDDoS,
  onStopDDoS,
  ddosActive,
  onTriggerRansomware,
  ransomwareActive,
  onTriggerRecovery,
  recoveryInProgress,
  onTriggerVendorBreach,
  onTestWormTamper,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded border border-slate-300 shadow-2xl max-w-2xl w-full p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                MediLink Cybersecurity Resilience Drill & Sandbox
              </h3>
              <p className="text-xs text-slate-500">
                Safely simulate real-world cyber threats against hospital infrastructure and verify automated countermeasures.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-lg font-bold"
          >
            ✕
          </button>
        </div>

        {/* Drill Scenarios Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Scenario 1: DDoS Attack */}
          <div className="border border-slate-200 p-3 rounded bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs text-slate-800 flex items-center space-x-1.5">
                  <Flame className="w-4 h-4 text-rose-600" />
                  <span>1. Volumetric DDoS Incursion</span>
                </span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  ddosActive ? 'bg-rose-100 text-rose-800 animate-pulse' : 'bg-slate-200 text-slate-700'
                }`}>
                  {ddosActive ? 'ACTIVE' : 'READY'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Injects 850 req/sec HTTP flood against patient search endpoints. Verifies token-bucket rate limiting, anomaly scoring, and dynamic IP drops.
              </p>
            </div>
            <div className="mt-3">
              {ddosActive ? (
                <button
                  onClick={onStopDDoS}
                  className="w-full bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold py-1.5 rounded transition"
                >
                  Halt DDoS Simulation
                </button>
              ) : (
                <button
                  onClick={onTriggerDDoS}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-1.5 rounded transition"
                >
                  Launch DDoS Flood (850 req/s)
                </button>
              )}
            </div>
          </div>

          {/* Scenario 2: Ransomware Cryptor */}
          <div className="border border-slate-200 p-3 rounded bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs text-slate-800 flex items-center space-x-1.5">
                  <Lock className="w-4 h-4 text-rose-600" />
                  <span>2. Ransomware Host Encryption</span>
                </span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  ransomwareActive ? 'bg-rose-100 text-rose-800 animate-pulse' : 'bg-slate-200 text-slate-700'
                }`}>
                  {ransomwareActive ? 'BREACH ACTIVE' : 'READY'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Simulates MedilinkLock.v4 encryptor altering EMR/PACS database files, renaming to .medilock, jumping entropy to 7.96, and triggering FIM alarms.
              </p>
            </div>
            <div className="mt-3">
              <button
                onClick={onTriggerRansomware}
                disabled={ransomwareActive}
                className="w-full bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold py-1.5 rounded transition disabled:opacity-50"
              >
                {ransomwareActive ? 'Ransomware Active on Host' : 'Simulate Ransomware Incursion'}
              </button>
            </div>
          </div>

          {/* Scenario 3: WORM Tamper Test */}
          <div className="border border-slate-200 p-3 rounded bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs text-slate-800 flex items-center space-x-1.5">
                  <ShieldAlert className="w-4 h-4 text-purple-600" />
                  <span>3. WORM Backup Tamper Immunity</span>
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800">
                  WORM LOCKED
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Simulates an attacker attempting to delete or overwrite the Write-Once-Read-Many snapshot. Proves hardware retention compliance rejects modification.
              </p>
            </div>
            <div className="mt-3">
              <button
                onClick={onTestWormTamper}
                className="w-full bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold py-1.5 rounded transition"
              >
                Test Tamper Immunity (WORM)
              </button>
            </div>
          </div>

          {/* Scenario 4: Vendor Scope Breach */}
          <div className="border border-slate-200 p-3 rounded bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs text-slate-800 flex items-center space-x-1.5">
                  <Key className="w-4 h-4 text-amber-600" />
                  <span>4. Vendor JIT Scope Violation</span>
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                  ZERO TRUST
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Simulates an external MSP vendor attempting an unauthorized SQL dump of patient SSNs. Verifies immediate session kill and HMAC non-repudiation signing.
              </p>
            </div>
            <div className="mt-3">
              <button
                onClick={onTriggerVendorBreach}
                className="w-full bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold py-1.5 rounded transition"
              >
                Simulate Vendor Unauthorized Pivot
              </button>
            </div>
          </div>
        </div>

        {/* Full Disaster Recovery Pipeline Action */}
        <div className="border border-emerald-300 bg-emerald-50/60 p-3.5 rounded">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-bold text-xs text-emerald-950 flex items-center space-x-1.5">
                <RotateCcw className="w-4 h-4 text-emerald-700" />
                <span>5. Execute Full Healthcare Disaster Recovery Pipeline</span>
              </div>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                Executes the 5-stage automated clinical recovery: Network Isolation, Process Kill, WORM Snapshot Mount, Block Rollback, and SHA-256 Resumption Certification.
              </p>
            </div>
            <button
              onClick={() => {
                onTriggerRecovery();
                onClose();
              }}
              disabled={recoveryInProgress}
              className="bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded transition shadow border border-emerald-500 whitespace-nowrap ml-3"
            >
              {recoveryInProgress ? 'RECOVERING...' : 'RUN RECOVERY PIPELINE'}
            </button>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-200">
          <button
            onClick={onClose}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-1.5 rounded"
          >
            Close Drill Control
          </button>
        </div>
      </div>
    </div>
  );
};
