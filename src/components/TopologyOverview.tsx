import React from 'react';
import { NetworkTopologyNode, HospitalFacility } from '../types';
import { Globe, Database, Cpu, Monitor, Key, Shield, AlertTriangle, CheckCircle, Hospital, FlaskConical, Wifi, HardDrive } from 'lucide-react';

interface TopologyOverviewProps {
  nodes: NetworkTopologyNode[];
  facilities: HospitalFacility[];
  selectedFacility: string;
}

export const TopologyOverview: React.FC<TopologyOverviewProps> = ({ nodes, facilities, selectedFacility }) => {
  const filteredNodes = selectedFacility === 'ALL'
    ? nodes
    : nodes.filter(n => n.hospitalId === selectedFacility);

  const hospitals = facilities.filter(f => f.type === 'HOSPITAL');
  const labs = facilities.filter(f => f.type === 'DIAGNOSTIC_LAB');

  const getNodeIcon = (category: string) => {
    switch (category) {
      case 'WEB_PORTAL': return <Globe className="w-5 h-5 text-sky-600" />;
      case 'CLOUD_SQL': return <Database className="w-5 h-5 text-indigo-600" />;
      case 'IOT_MEDICAL': return <Cpu className="w-5 h-5 text-emerald-600" />;
      case 'WORKSTATION': return <Monitor className="w-5 h-5 text-slate-600" />;
      case 'VPN_GATEWAY': return <Wifi className="w-5 h-5 text-amber-600" />;
      case 'MSP_GATEWAY': return <Key className="w-5 h-5 text-purple-600" />;
      default: return <Server className="w-5 h-5 text-slate-600" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Network Infrastructure Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Hospital Facilities</div>
          <div className="text-xl font-bold text-slate-800 mt-1 flex items-baseline justify-between">
            <span>6 Hospitals</span>
            <span className="text-xs font-medium text-emerald-600">2,070 Total Beds</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Level 1 Trauma, Neuro, Oncology, NICU, Community</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Diagnostic Laboratories</div>
          <div className="text-xl font-bold text-slate-800 mt-1 flex items-baseline justify-between">
            <span>14 Diagnostic Labs</span>
            <span className="text-xs font-medium text-sky-600">Active LIS Feed</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Pathology, DNA Sequencing, Hematology, Blood Bank</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Medical IoT & Modalities</div>
          <div className="text-xl font-bold text-slate-800 mt-1 flex items-baseline justify-between">
            <span>210+ Connected Units</span>
            <span className="text-xs font-medium text-emerald-600">VLAN 40 Isolated</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Smart IV Pumps, 3T MRI, Fetal & Vitals Monitors</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Zero Trust & Compliance</div>
          <div className="text-xl font-bold text-slate-800 mt-1 flex items-baseline justify-between">
            <span>JIT & WORM Active</span>
            <span className="text-xs font-medium text-purple-600">NIST SP 800-161</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Immutable 7-Yr Backups & MSP Ephemeral Scopes</div>
        </div>
      </div>

      {/* Visual Architectural Topology Map */}
      <div className="bg-white border border-slate-200 rounded shadow-sm p-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
              MediLink Healthcare Distributed IT & Security Architecture
            </h2>
            <p className="text-xs text-slate-500">
              Interactive topological representation of web portal, cloud patient SQL, medical IoT telemetry, staff terminals, VPN, and vendor access
            </p>
          </div>
          <span className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-300">
            TLS 1.3 • AES-256 GCM • 802.1X NAC
          </span>
        </div>

        {/* Topology Diagram Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Column 1: Public Edge & Access */}
          <div className="bg-slate-50 border border-slate-200 p-3 rounded">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>1. External Edge & Remote Ingress</span>
              <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-mono">DMZ / Edge</span>
            </div>
            <div className="space-y-2">
              <div className="bg-white border border-slate-200 p-2.5 rounded hover:border-sky-400 transition">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <Globe className="w-4 h-4 text-sky-600" />
                    <div>
                      <div className="text-xs font-bold text-slate-800">Public Patient & Doctor Web Portal</div>
                      <div className="text-[11px] font-mono text-slate-500">198.51.100.24 • SSL Edge</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                    WAF ACTIVE
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1.5">
                  Reverse proxy with adaptive token-bucket rate limiting and anti-DDoS challenge mitigation.
                </div>
              </div>

              <div className="bg-white border border-slate-200 p-2.5 rounded hover:border-sky-400 transition">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <Wifi className="w-4 h-4 text-amber-600" />
                    <div>
                      <div className="text-xs font-bold text-slate-800">Enterprise Clinician VPN Gateway</div>
                      <div className="text-[11px] font-mono text-slate-500">198.51.100.42 • IPsec/WireGuard</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                    MFA ENFORCED
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1.5">
                  Remote tele-radiology & attending physician access with Duo Push MFA verification.
                </div>
              </div>

              <div className="bg-white border border-slate-200 p-2.5 rounded hover:border-sky-400 transition">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <Key className="w-4 h-4 text-purple-600" />
                    <div>
                      <div className="text-xs font-bold text-slate-800">Third-Party MSP & Vendor JIT Gateway</div>
                      <div className="text-[11px] font-mono text-slate-500">10.240.99.1 • Zero Trust Bastion</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded">
                    JIT BROKER
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1.5">
                  Restricted biomedical engineering gateway enforcing ephemeral tokens and non-repudiation logging.
                </div>
              </div>
            </div>
          </div>

          {/* Column 2: Healthcare Core Data & Cloud SQL */}
          <div className="bg-slate-50 border border-slate-200 p-3 rounded">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>2. Core EMR & Cloud Data Tier</span>
              <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-mono">VLAN 10/12</span>
            </div>
            <div className="space-y-2">
              <div className="bg-white border border-slate-200 p-2.5 rounded hover:border-indigo-400 transition">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <Database className="w-4 h-4 text-indigo-600" />
                    <div>
                      <div className="text-xs font-bold text-slate-800">Master Cloud SQL Patient Database</div>
                      <div className="text-[11px] font-mono text-slate-500">10.240.12.8 • PostgreSQL HA</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                    AES-256 CLOUD
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1.5">
                  Authoritative HIPAA repository storing 480k+ patient EHR encounters, clinical lab orders, and pharmacy logs.
                </div>
              </div>

              <div className="bg-white border border-slate-200 p-2.5 rounded hover:border-indigo-400 transition">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <HardDrive className="w-4 h-4 text-emerald-600" />
                    <div>
                      <div className="text-xs font-bold text-slate-800">WORM Immutable Backup Vault</div>
                      <div className="text-[11px] font-mono text-slate-500">Isolated S3 Object Lock Vault</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                    WORM 7-YR LOCK
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1.5">
                  Air-gapped, hardware-retention locked golden snapshots. Cannot be deleted or encrypted by ransomware.
                </div>
              </div>

              <div className="bg-white border border-slate-200 p-2.5 rounded hover:border-indigo-400 transition">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <Shield className="w-4 h-4 text-slate-600" />
                    <div>
                      <div className="text-xs font-bold text-slate-800">Host FIM Integrity Daemon</div>
                      <div className="text-[11px] font-mono text-slate-500">Agent Version 4.12.8-SEC</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded">
                    SHA-256 CHECK
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1.5">
                  Continuously scans EMR tables and PACS DICOM archives for unauthorized file alterations or entropy spikes.
                </div>
              </div>
            </div>
          </div>

          {/* Column 3: Clinical Edge & Medical Devices */}
          <div className="bg-slate-50 border border-slate-200 p-3 rounded">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>3. Clinical Floor & Medical IoT</span>
              <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-mono">VLAN 40/80</span>
            </div>
            <div className="space-y-2">
              <div className="bg-white border border-slate-200 p-2.5 rounded hover:border-emerald-400 transition">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <Cpu className="w-4 h-4 text-emerald-600" />
                    <div>
                      <div className="text-xs font-bold text-slate-800">Smart Infusion Pumps (VLAN 40)</div>
                      <div className="text-[11px] font-mono text-slate-500">10.240.40.100-250 • Mesh</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                    DERS ENFORCED
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1.5">
                  210 Baxter Sigma Spectrum Infusion pumps delivering critical IV therapy under strict drug library limits.
                </div>
              </div>

              <div className="bg-white border border-slate-200 p-2.5 rounded hover:border-emerald-400 transition">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <Cpu className="w-4 h-4 text-teal-600" />
                    <div>
                      <div className="text-xs font-bold text-slate-800">3T MRI & DICOM Modalities</div>
                      <div className="text-[11px] font-mono text-slate-500">10.240.45.12 • DICOM PACS Hub</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                    TLS DICOM
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1.5">
                  Siemens MAGNETOM 3T MRI transmitting diagnostic neuro/body scans directly to St. Jude PACS vault.
                </div>
              </div>

              <div className="bg-white border border-slate-200 p-2.5 rounded hover:border-emerald-400 transition">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <Monitor className="w-4 h-4 text-slate-600" />
                    <div>
                      <div className="text-xs font-bold text-slate-800">Staff Workstations & Nurse Stations</div>
                      <div className="text-[11px] font-mono text-slate-500">10.240.80.50-120 • Epic Hyperspace</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                    SMARTCARD MFA
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1.5">
                  Hardened clinical terminals in Emergency, ICU, and surgical suites for physician order entry (CPOE).
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Nodes Live Status Table */}
      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            Infrastructure Asset Telemetry & Node Health
          </span>
          <span className="text-xs text-slate-500">
            Showing {filteredNodes.length} active healthcare infrastructure nodes
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="hms-table">
            <thead>
              <tr>
                <th>Asset / Node</th>
                <th>Category</th>
                <th>IP Address</th>
                <th>Facility Binding</th>
                <th>Status</th>
                <th>CPU / Memory</th>
                <th>Throughput</th>
                <th>Latency</th>
                <th>Technical Architecture</th>
              </tr>
            </thead>
            <tbody>
              {filteredNodes.map(node => (
                <tr key={node.id}>
                  <td className="font-semibold text-slate-800">
                    <div className="flex items-center space-x-2">
                      {getNodeIcon(node.category)}
                      <span>{node.name}</span>
                    </div>
                  </td>
                  <td>
                    <span className="text-[11px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-300">
                      {node.category}
                    </span>
                  </td>
                  <td className="font-mono text-slate-600 text-xs">{node.ipAddress}</td>
                  <td>
                    <span className="text-xs font-medium text-slate-700">
                      {facilities.find(f => f.id === node.hospitalId)?.code || node.hospitalId}
                    </span>
                  </td>
                  <td>
                    <span className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded ${
                      node.status === 'ONLINE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : node.status === 'ATTACK_DETECTED'
                        ? 'bg-rose-100 text-rose-800 animate-pulse'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                        node.status === 'ONLINE' ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}></span>
                      {node.status}
                    </span>
                  </td>
                  <td className="font-mono text-xs text-slate-600">
                    {node.metrics.cpuPercent}% / {node.metrics.memoryPercent}%
                  </td>
                  <td className="font-mono text-xs text-slate-600">
                    ↓{node.metrics.networkInMbps} / ↑{node.metrics.networkOutMbps} Mbps
                  </td>
                  <td className="font-mono text-xs text-slate-600">{node.metrics.latencyMs} ms</td>
                  <td className="text-xs text-slate-600 max-w-xs truncate" title={node.details}>
                    {node.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Facilities Overview Grid */}
      <div className="bg-white border border-slate-200 rounded shadow-sm p-4">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-3">
          MediLink Healthcare Facility Distribution (6 Hospitals & 14 Diagnostic Labs)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {hospitals.map(hosp => (
            <div key={hosp.id} className="border border-slate-200 rounded p-2.5 bg-slate-50/60">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1.5">
                  <Hospital className="w-4 h-4 text-sky-700" />
                  <span className="font-bold text-xs text-slate-800">{hosp.code}</span>
                </div>
                <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                  {hosp.beds} BEDS
                </span>
              </div>
              <div className="text-xs font-medium text-slate-700 mt-1">{hosp.name}</div>
              <div className="text-[11px] text-slate-500">{hosp.location}</div>
              <div className="mt-2 flex flex-wrap gap-1">
                {hosp.criticalServices.map((svc, i) => (
                  <span key={i} className="text-[10px] bg-white border border-slate-200 text-slate-600 px-1.5 py-0.2 rounded">
                    {svc}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 pt-3 border-t border-slate-200">
          <div className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
            <FlaskConical className="w-4 h-4 text-indigo-600" />
            <span>14 Diagnostic & Pathology Laboratories</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            {labs.map(lab => (
              <div key={lab.id} className="bg-slate-50 border border-slate-200 p-1.5 rounded">
                <div className="font-semibold text-slate-800 text-[11px]">{lab.code}</div>
                <div className="text-[10px] text-slate-600 truncate" title={lab.name}>{lab.name}</div>
                <div className="text-[9px] text-emerald-600 font-medium">Status: OPTIMAL</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
