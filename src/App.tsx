import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { TopologyOverview } from './components/TopologyOverview';
import { DDoSDashboard } from './components/DDoSDashboard';
import { RansomwareVault } from './components/RansomwareVault';
import { VendorJITAccess } from './components/VendorJITAccess';
import { PatientDatabaseView } from './components/PatientDatabaseView';
import { AuditLogView } from './components/AuditLogView';
import { AttackSimulationModal } from './components/AttackSimulationModal';
import { 
  HospitalFacility, 
  NetworkTopologyNode, 
  DDoSTrafficStats, 
  RateLimiterRule, 
  TrafficPacket, 
  BlockedIpEntry,
  MonitoredFile,
  ImmutableBackupSnapshot,
  RecoveryStage,
  VendorProfile,
  JITAccessRequest,
  VendorSessionAuditEntry,
  NonRepudiationReceipt,
  PatientRecord,
  SecurityIncident
} from './types';
import { LayoutGrid, ShieldAlert, Lock, Key, Database, FileText } from 'lucide-react';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'TOPOLOGY' | 'DDOS' | 'RANSOMWARE' | 'VENDOR_JIT' | 'PATIENTS' | 'AUDIT_LOG'>('TOPOLOGY');
  const [facilities, setFacilities] = useState<HospitalFacility[]>([]);
  const [selectedFacility, setSelectedFacility] = useState<string>('ALL');
  const [nodes, setNodes] = useState<NetworkTopologyNode[]>([]);

  // DDoS state
  const [ddosStats, setDdosStats] = useState<DDoSTrafficStats | null>(null);
  const [rules, setRules] = useState<RateLimiterRule[]>([]);
  const [packets, setPackets] = useState<TrafficPacket[]>([]);
  const [blockedIps, setBlockedIps] = useState<BlockedIpEntry[]>([]);
  const [attackDetails, setAttackDetails] = useState<{ active: boolean; type: string; intensity: number; targetEndpoint: string }>({
    active: false,
    type: 'HTTP_FLOOD',
    intensity: 850,
    targetEndpoint: '/api/patient/search'
  });

  // Ransomware state
  const [files, setFiles] = useState<MonitoredFile[]>([]);
  const [snapshots, setSnapshots] = useState<ImmutableBackupSnapshot[]>([]);
  const [stages, setStages] = useState<RecoveryStage[]>([]);
  const [ransomwareStatus, setRansomwareStatus] = useState({
    attackActive: false,
    attackVariant: '',
    compromisedCount: 0,
    healthyCount: 0,
    totalFiles: 0,
    ransomNote: '',
    recoveryInProgress: false,
    allRecovered: false
  });

  // Vendor JIT state
  const [vendors, setVendors] = useState<VendorProfile[]>([]);
  const [requests, setRequests] = useState<JITAccessRequest[]>([]);
  const [logs, setLogs] = useState<VendorSessionAuditEntry[]>([]);
  const [receipts, setReceipts] = useState<NonRepudiationReceipt[]>([]);

  // Clinical records & incidents
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [incidents, setIncidents] = useState<SecurityIncident[]>([]);

  // Modal drill state
  const [isDrillModalOpen, setIsDrillModalOpen] = useState(false);

  // Fetch initial data
  useEffect(() => {
    fetchSystemData();
    const interval = setInterval(fetchLiveTelemetry, 2000);
    return () => clearInterval(interval);
  }, []);

  const fetchSystemData = async () => {
    try {
      const [facRes, topoRes, rulesRes, filesRes, snapRes, vendRes, reqRes, logsRes, rcptRes, ptsRes, incRes] = await Promise.all([
        fetch('/api/system/facilities').then(r => r.json()),
        fetch('/api/system/topology').then(r => r.json()),
        fetch('/api/ddos/rules').then(r => r.json()),
        fetch('/api/ransomware/files').then(r => r.json()),
        fetch('/api/ransomware/snapshots').then(r => r.json()),
        fetch('/api/vendor/profiles').then(r => r.json()),
        fetch('/api/vendor/requests').then(r => r.json()),
        fetch('/api/vendor/session-logs').then(r => r.json()),
        fetch('/api/vendor/receipts').then(r => r.json()),
        fetch('/api/patients').then(r => r.json()),
        fetch('/api/incidents').then(r => r.json()),
      ]);

      setFacilities(facRes.allFacilities || []);
      setNodes(topoRes.nodes || []);
      setRules(rulesRes.rules || []);
      setFiles(filesRes.files || []);
      setSnapshots(snapRes.snapshots || []);
      setVendors(vendRes.vendors || []);
      setRequests(reqRes.requests || []);
      setLogs(logsRes.logs || []);
      setReceipts(rcptRes.receipts || []);
      setPatients(ptsRes.patients || []);
      setIncidents(incRes.incidents || []);
    } catch (err) {
      console.error('Error fetching system baseline:', err);
    }
  };

  const fetchLiveTelemetry = async () => {
    try {
      const [ddosRes, packetsRes, blockedRes, ransomRes, incRes, logsRes, reqRes] = await Promise.all([
        fetch('/api/ddos/stats').then(r => r.json()),
        fetch('/api/ddos/packets').then(r => r.json()),
        fetch('/api/ddos/blocked-ips').then(r => r.json()),
        fetch('/api/ransomware/status').then(r => r.json()),
        fetch('/api/incidents').then(r => r.json()),
        fetch('/api/vendor/session-logs').then(r => r.json()),
        fetch('/api/vendor/requests').then(r => r.json()),
      ]);

      if (ddosRes.stats) setDdosStats(ddosRes.stats);
      if (ddosRes.attackDetails) setAttackDetails(ddosRes.attackDetails);
      if (packetsRes.packets) setPackets(packetsRes.packets);
      if (blockedRes.blockedIps) setBlockedIps(blockedRes.blockedIps);
      if (ransomRes.status) setRansomwareStatus(ransomRes.status);
      if (ransomRes.recoveryStages) setStages(ransomRes.recoveryStages);
      if (incRes.incidents) setIncidents(incRes.incidents);
      if (logsRes.logs) setLogs(logsRes.logs);
      if (reqRes.requests) setRequests(reqRes.requests);
    } catch (err) {
      // Telemetry poll error
    }
  };

  // DDoS handlers
  const handleStartAttack = async (type: 'HTTP_FLOOD' | 'SYN_FLOOD' | 'IOT_SPOOF', intensity: number, targetEndpoint: string) => {
    await fetch('/api/ddos/attack/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, intensity, targetEndpoint })
    });
    fetchLiveTelemetry();
  };

  const handleStopAttack = async () => {
    await fetch('/api/ddos/attack/stop', { method: 'POST' });
    fetchLiveTelemetry();
  };

  const handleUnblockIp = async (ip: string) => {
    await fetch(`/api/ddos/blocked-ips/${encodeURIComponent(ip)}`, { method: 'DELETE' });
    fetchLiveTelemetry();
  };

  const handleUpdateRule = async (id: string, updates: Partial<RateLimiterRule>) => {
    const res = await fetch(`/api/ddos/rules/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    const data = await res.json();
    if (data.rules) setRules(data.rules);
  };

  // Ransomware handlers
  const handleScanFIM = async () => {
    const res = await fetch('/api/ransomware/scan', { method: 'POST' });
    const data = await res.json();
    if (data.files) setFiles(data.files);
    fetchLiveTelemetry();
  };

  const handleSimulateRansomware = async () => {
    const res = await fetch('/api/ransomware/simulate-attack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileCount: 4 })
    });
    const data = await res.json();
    if (data.files) setFiles(data.files);
    if (data.status) setRansomwareStatus(data.status);
    fetchLiveTelemetry();
  };

  const handleExecuteRecovery = async () => {
    setRansomwareStatus(prev => ({ ...prev, recoveryInProgress: true }));
    const res = await fetch('/api/ransomware/execute-recovery', { method: 'POST' });
    const data = await res.json();
    if (data.stages) setStages(data.stages);
    if (data.status) setRansomwareStatus(data.status);
    if (data.files) setFiles(data.files);
    fetchLiveTelemetry();
  };

  // Vendor JIT handlers
  const handleRequestJIT = async (formData: any) => {
    const res = await fetch('/api/vendor/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    const data = await res.json();
    if (data.request) {
      setRequests(prev => [data.request, ...prev]);
    }
    fetchLiveTelemetry();
  };

  const handleApproveJIT = async (id: string) => {
    const res = await fetch(`/api/vendor/requests/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approver: 'Dr. Arthur Sterling, VP CISO' })
    });
    const data = await res.json();
    if (data.request) {
      setRequests(prev => prev.map(r => r.id === id ? data.request : r));
    }
    fetchLiveTelemetry();
  };

  const handleTerminateSession = async (id: string, reason?: string) => {
    const res = await fetch(`/api/vendor/requests/${id}/terminate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: reason || 'Manual Admin Revocation' })
    });
    const data = await res.json();
    if (data.receipt) {
      setReceipts(prev => [data.receipt, ...prev]);
    }
    fetchLiveTelemetry();
  };

  const handleSimulateVendorAction = async (id: string, command: string, resource: string) => {
    const res = await fetch(`/api/vendor/requests/${id}/simulate-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command, resource })
    });
    const data = await res.json();
    if (data.entry) {
      setLogs(prev => [data.entry, ...prev]);
    }
    fetchLiveTelemetry();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f1f5f9] text-[#0f172a]">
      {/* Enterprise Hospital Top Header */}
      <Header
        facilities={facilities}
        selectedFacility={selectedFacility}
        onSelectFacility={setSelectedFacility}
        ddosStats={ddosStats}
        ransomwareActive={ransomwareStatus.attackActive}
        onOpenDrillModal={() => setIsDrillModalOpen(true)}
        activeIncidentsCount={incidents.filter(i => i.severity === 'CRITICAL').length}
      />

      {/* Primary Clinical Navigation Tabs */}
      <div className="bg-white border-b border-slate-200 px-4 flex items-center justify-between text-xs select-none">
        <div className="flex space-x-1">
          <button
            onClick={() => setActiveTab('TOPOLOGY')}
            className={`py-2.5 px-3 font-semibold flex items-center space-x-1.5 border-b-2 transition ${
              activeTab === 'TOPOLOGY'
                ? 'border-sky-600 text-sky-700 bg-sky-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>INFRASTRUCTURE TOPOLOGY</span>
          </button>

          <button
            onClick={() => setActiveTab('DDOS')}
            className={`py-2.5 px-3 font-semibold flex items-center space-x-1.5 border-b-2 transition ${
              activeTab === 'DDOS'
                ? 'border-sky-600 text-sky-700 bg-sky-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <ShieldAlert className={`w-4 h-4 ${attackDetails.active ? 'text-rose-600 animate-pulse' : ''}`} />
            <span>DDOS DEFENSE & RATE LIMITING</span>
            {attackDetails.active && (
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping ml-1"></span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('RANSOMWARE')}
            className={`py-2.5 px-3 font-semibold flex items-center space-x-1.5 border-b-2 transition ${
              activeTab === 'RANSOMWARE'
                ? 'border-sky-600 text-sky-700 bg-sky-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Lock className={`w-4 h-4 ${ransomwareStatus.attackActive ? 'text-rose-600 animate-pulse' : ''}`} />
            <span>RANSOMWARE FIM & WORM VAULT</span>
            {ransomwareStatus.attackActive && (
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping ml-1"></span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('VENDOR_JIT')}
            className={`py-2.5 px-3 font-semibold flex items-center space-x-1.5 border-b-2 transition ${
              activeTab === 'VENDOR_JIT'
                ? 'border-sky-600 text-sky-700 bg-sky-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Key className="w-4 h-4 text-purple-600" />
            <span>VENDOR & MSP JIT ACCESS</span>
          </button>

          <button
            onClick={() => setActiveTab('PATIENTS')}
            className={`py-2.5 px-3 font-semibold flex items-center space-x-1.5 border-b-2 transition ${
              activeTab === 'PATIENTS'
                ? 'border-sky-600 text-sky-700 bg-sky-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Database className="w-4 h-4 text-indigo-600" />
            <span>CLINICAL PATIENT SQL DATABASE</span>
          </button>

          <button
            onClick={() => setActiveTab('AUDIT_LOG')}
            className={`py-2.5 px-3 font-semibold flex items-center space-x-1.5 border-b-2 transition ${
              activeTab === 'AUDIT_LOG'
                ? 'border-sky-600 text-sky-700 bg-sky-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-4 h-4 text-slate-600" />
            <span>INCIDENT MASTER AUDIT LOG</span>
            {incidents.filter(i => i.severity === 'CRITICAL').length > 0 && (
              <span className="text-[10px] bg-rose-100 text-rose-700 font-bold px-1.5 py-0.2 rounded-full">
                {incidents.filter(i => i.severity === 'CRITICAL').length}
              </span>
            )}
          </button>
        </div>

        <div className="hidden lg:flex items-center space-x-2 text-[11px] text-slate-500 font-mono">
          <span>HOST: medilink-soc-node-01.medilink.net</span>
        </div>
      </div>

      {/* Main Clinical Viewport */}
      <main className="flex-1 p-4 max-w-7xl w-full mx-auto">
        {activeTab === 'TOPOLOGY' && (
          <TopologyOverview
            nodes={nodes}
            facilities={facilities}
            selectedFacility={selectedFacility}
          />
        )}

        {activeTab === 'DDOS' && ddosStats && (
          <DDoSDashboard
            stats={ddosStats}
            rules={rules}
            packets={packets}
            blockedIps={blockedIps}
            attackDetails={attackDetails}
            onStartAttack={handleStartAttack}
            onStopAttack={handleStopAttack}
            onUnblockIp={handleUnblockIp}
            onUpdateRule={handleUpdateRule}
          />
        )}

        {activeTab === 'RANSOMWARE' && (
          <RansomwareVault
            files={files}
            snapshots={snapshots}
            stages={stages}
            status={ransomwareStatus}
            onScanFIM={handleScanFIM}
            onSimulateRansomware={handleSimulateRansomware}
            onTestTamperBackup={(id) => {}}
            onExecuteRecovery={handleExecuteRecovery}
          />
        )}

        {activeTab === 'VENDOR_JIT' && (
          <VendorJITAccess
            vendors={vendors}
            requests={requests}
            logs={logs}
            receipts={receipts}
            facilities={facilities}
            onRequestAccess={handleRequestJIT}
            onApproveRequest={handleApproveJIT}
            onTerminateSession={handleTerminateSession}
            onSimulateAction={handleSimulateVendorAction}
          />
        )}

        {activeTab === 'PATIENTS' && (
          <PatientDatabaseView
            patients={patients}
            facilities={facilities}
            selectedFacility={selectedFacility}
          />
        )}

        {activeTab === 'AUDIT_LOG' && (
          <AuditLogView
            incidents={incidents}
          />
        )}
      </main>

      {/* Attack Drill Launcher Modal */}
      <AttackSimulationModal
        isOpen={isDrillModalOpen}
        onClose={() => setIsDrillModalOpen(false)}
        onTriggerDDoS={() => {
          handleStartAttack('HTTP_FLOOD', 850, '/api/patient/search');
          setActiveTab('DDOS');
        }}
        onStopDDoS={handleStopAttack}
        ddosActive={attackDetails.active}
        onTriggerRansomware={() => {
          handleSimulateRansomware();
          setActiveTab('RANSOMWARE');
        }}
        ransomwareActive={ransomwareStatus.attackActive}
        onTriggerRecovery={() => {
          handleExecuteRecovery();
          setActiveTab('RANSOMWARE');
        }}
        recoveryInProgress={ransomwareStatus.recoveryInProgress}
        onTriggerVendorBreach={() => {
          const activeSess = requests.find(r => r.status === 'ACTIVE');
          if (activeSess) {
            handleSimulateVendorAction(
              activeSess.id,
              'SELECT patient_ssn, diagnosis FROM patient_master_ehr LIMIT 100;',
              '10.240.12.8 (Master Cloud SQL Database)'
            );
          }
          setActiveTab('VENDOR_JIT');
        }}
        onTestWormTamper={() => {
          if (snapshots[0]) {
            fetch('/api/ransomware/attempt-tamper-backup', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ snapshotId: snapshots[0].id })
            });
          }
          setActiveTab('RANSOMWARE');
        }}
      />

      {/* Clinical Footer Bar */}
      <footer className="bg-white border-t border-slate-200 px-4 py-2 text-[11px] text-slate-500 flex flex-col md:flex-row items-center justify-between gap-2 font-mono">
        <div>
          MediLink Health Systems • Clinical Information Security & Cyber Resilience Operations
        </div>
        <div className="flex items-center space-x-3">
          <span>NIST SP 800-161 (Supply Chain Risk)</span>
          <span>•</span>
          <span>HIPAA §164.312 (Technical Safeguards)</span>
          <span>•</span>
          <span className="text-emerald-600 font-semibold">ALL SENSORS ONLINE</span>
        </div>
      </footer>
    </div>
  );
};
