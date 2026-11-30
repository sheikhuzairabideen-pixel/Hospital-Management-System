import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { DDoSEngine } from './engines/ddosEngine.js';
import { RansomwareEngine } from './engines/ransomwareEngine.js';
import { VendorAccessEngine } from './engines/vendorAccessEngine.js';
import { INITIAL_HOSPITALS, INITIAL_TOPOLOGY_NODES, SAMPLE_PATIENT_RECORDS } from './engines/simulationData.js';
import { SecurityIncident } from './models/types.js';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Global Security Master Incident Log
const masterIncidents: SecurityIncident[] = [
  {
    id: 'inc-001',
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    subsystem: 'NETWORK',
    severity: 'INFO',
    headline: 'MediLink Health Zero Trust SD-WAN Core Re-synchronized',
    description: 'BGP routing and encrypted IPSec mesh validated across all 6 regional hospitals and 14 diagnostic facilities.',
    source: 'Network Operations Center',
    actionTaken: 'All 20 hospital sites reporting nominal latency (<12ms).'
  },
  {
    id: 'inc-002',
    timestamp: new Date(Date.now() - 32 * 60 * 1000).toISOString(),
    subsystem: 'PATIENT_DB',
    severity: 'INFO',
    headline: 'HIPAA Cryptographic Key Rotation Complete',
    description: 'PostgreSQL database AES-256 transparent column encryption keys rotated via cloud hardware security module (HSM).',
    source: 'Database Security Controller',
    actionTaken: 'Zero downtime rolling re-encryption validated.'
  }
];

function logIncident(incident: SecurityIncident) {
  masterIncidents.unshift(incident);
  if (masterIncidents.length > 100) masterIncidents.pop();
}

// Initialize Engines
const ddosEngine = new DDoSEngine(logIncident);
const ransomwareEngine = new RansomwareEngine(logIncident);
const vendorAccessEngine = new VendorAccessEngine(logIncident);

// --- 1. SYSTEM TOPOLOGY & HOSPITAL ENDPOINTS ---
app.get('/api/system/facilities', (req, res) => {
  res.json({
    hospitals: INITIAL_HOSPITALS.filter(f => f.type === 'HOSPITAL'),
    labs: INITIAL_HOSPITALS.filter(f => f.type === 'DIAGNOSTIC_LAB'),
    allFacilities: INITIAL_HOSPITALS
  });
});

app.get('/api/system/topology', (req, res) => {
  const ddosStats = ddosEngine.getStats();
  const ransomwareStatus = ransomwareEngine.getStatus();

  // Dynamically update node statuses based on active attacks
  const nodes = INITIAL_TOPOLOGY_NODES.map(node => {
    const updated = { ...node };
    if (ddosStats.anomalyScore > 50 && (node.category === 'WEB_PORTAL' || node.category === 'CLOUD_SQL')) {
      updated.status = 'ATTACK_DETECTED';
    } else if (ransomwareStatus.attackActive && (node.id === 'node-cloud-sql-01' || node.id === 'node-iot-pacs-mri')) {
      updated.status = ransomwareStatus.recoveryInProgress ? 'QUARANTINED' : 'ATTACK_DETECTED';
    } else {
      updated.status = 'ONLINE';
    }
    return updated;
  });

  res.json({ nodes });
});

// --- 2. DDOS PROTECTION & TRAFFIC ENGINE ENDPOINTS ---
app.get('/api/ddos/stats', (req, res) => {
  res.json({
    stats: ddosEngine.getStats(),
    attackDetails: ddosEngine.getAttackDetails()
  });
});

app.get('/api/ddos/rules', (req, res) => {
  res.json({ rules: ddosEngine.getRules() });
});

app.put('/api/ddos/rules/:id', (req, res) => {
  ddosEngine.updateRule(req.params.id, req.body);
  res.json({ success: true, rules: ddosEngine.getRules() });
});

app.get('/api/ddos/packets', (req, res) => {
  res.json({ packets: ddosEngine.getRecentPackets() });
});

app.get('/api/ddos/blocked-ips', (req, res) => {
  res.json({ blockedIps: ddosEngine.getBlockedIps() });
});

app.delete('/api/ddos/blocked-ips/:ip', (req, res) => {
  ddosEngine.unblockIp(req.params.ip);
  res.json({ success: true });
});

app.post('/api/ddos/attack/start', (req, res) => {
  const { type = 'HTTP_FLOOD', intensity = 850, targetEndpoint = '/api/patient/search' } = req.body;
  ddosEngine.launchAttackSimulation(type, intensity, targetEndpoint);
  res.json({ success: true, message: 'DDoS attack simulation started', attackDetails: ddosEngine.getAttackDetails() });
});

app.post('/api/ddos/attack/stop', (req, res) => {
  ddosEngine.stopAttackSimulation();
  res.json({ success: true, message: 'DDoS attack simulation halted' });
});

// --- 3. RANSOMWARE RESILIENCE & WORM BACKUP ENDPOINTS ---
app.get('/api/ransomware/status', (req, res) => {
  res.json({
    status: ransomwareEngine.getStatus(),
    recoveryStages: ransomwareEngine.getRecoveryStages()
  });
});

app.get('/api/ransomware/files', (req, res) => {
  res.json({ files: ransomwareEngine.getFiles() });
});

app.get('/api/ransomware/snapshots', (req, res) => {
  res.json({ snapshots: ransomwareEngine.getSnapshots() });
});

app.post('/api/ransomware/scan', (req, res) => {
  const scanResult = ransomwareEngine.scanFileIntegrity();
  res.json({ success: true, scanResult, files: ransomwareEngine.getFiles() });
});

app.post('/api/ransomware/simulate-attack', (req, res) => {
  const { fileCount = 4 } = req.body;
  const status = ransomwareEngine.simulateRansomwareAttack(fileCount);
  res.json({ success: true, status, files: ransomwareEngine.getFiles() });
});

app.post('/api/ransomware/attempt-tamper-backup', (req, res) => {
  const { snapshotId } = req.body;
  const result = ransomwareEngine.attemptTamperImmutableBackup(snapshotId);
  res.status(result.success ? 200 : 403).json(result);
});

app.post('/api/ransomware/execute-recovery', async (req, res) => {
  const stages = await ransomwareEngine.executeRecoveryPipeline();
  res.json({ success: true, stages, status: ransomwareEngine.getStatus(), files: ransomwareEngine.getFiles() });
});

// --- 4. THIRD-PARTY SECURITY (MSP & VENDOR ACCESS) ---
app.get('/api/vendor/profiles', (req, res) => {
  res.json({ vendors: vendorAccessEngine.getVendors() });
});

app.get('/api/vendor/requests', (req, res) => {
  res.json({ requests: vendorAccessEngine.getRequests() });
});

app.post('/api/vendor/requests', (req, res) => {
  try {
    const newReq = vendorAccessEngine.createJITRequest(req.body);
    res.json({ success: true, request: newReq });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/vendor/requests/:id/approve', (req, res) => {
  try {
    const { approver = 'Dr. Arthur Sterling, VP CISO' } = req.body;
    const approved = vendorAccessEngine.approveJITRequest(req.params.id, approver);
    res.json({ success: true, request: approved });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/vendor/requests/:id/terminate', (req, res) => {
  try {
    const receipt = vendorAccessEngine.closeVendorSession(req.params.id, req.body.reason || 'Manual Admin Revocation');
    res.json({ success: true, receipt });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/vendor/requests/:id/simulate-action', (req, res) => {
  try {
    const { command, resource } = req.body;
    const entry = vendorAccessEngine.recordVendorAction(req.params.id, command, resource);
    res.json({ success: true, entry });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/vendor/session-logs', (req, res) => {
  const requestId = req.query.requestId as string | undefined;
  res.json({ logs: vendorAccessEngine.getSessionLogs(requestId) });
});

app.get('/api/vendor/receipts', (req, res) => {
  res.json({ receipts: vendorAccessEngine.getReceipts() });
});

// --- 5. CLINICAL PATIENT DATABASE & AUDIT LOGS ---
app.get('/api/patients', (req, res) => {
  const hospitalFilter = req.query.hospital as string;
  let list = SAMPLE_PATIENT_RECORDS;
  if (hospitalFilter && hospitalFilter !== 'ALL') {
    list = list.filter(p => p.hospitalId === hospitalFilter);
  }
  res.json({ patients: list });
});

app.get('/api/incidents', (req, res) => {
  res.json({ incidents: masterIncidents });
});

app.post('/api/incidents/clear', (req, res) => {
  masterIncidents.length = 0;
  res.json({ success: true });
});

// Serve frontend build in production
const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Endpoint not found' });
  }
  const indexHtml = path.join(distPath, 'index.html');
  res.sendFile(indexHtml, (err) => {
    if (err) {
      res.status(200).send('MediLink Health API Server is operational. Please run Vite dev server for the frontend.');
    }
  });
});

app.listen(PORT, () => {
  console.log(`[MediLink Cyber Resilience Core] Server running on http://localhost:${PORT}`);
});
