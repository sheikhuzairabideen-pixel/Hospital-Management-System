import React, { useState } from 'react';
import { DDoSTrafficStats, RateLimiterRule, TrafficPacket, BlockedIpEntry } from '../types';
import { Activity, ShieldAlert, ShieldCheck, Flame, Ban, RefreshCw, Play, Square, Settings, Radio } from 'lucide-react';

interface DDoSDashboardProps {
  stats: DDoSTrafficStats;
  rules: RateLimiterRule[];
  packets: TrafficPacket[];
  blockedIps: BlockedIpEntry[];
  attackDetails: { active: boolean; type: string; intensity: number; targetEndpoint: string };
  onStartAttack: (type: 'HTTP_FLOOD' | 'SYN_FLOOD' | 'IOT_SPOOF', intensity: number, target: string) => void;
  onStopAttack: () => void;
  onUnblockIp: (ip: string) => void;
  onUpdateRule: (id: string, updates: Partial<RateLimiterRule>) => void;
}

export const DDoSDashboard: React.FC<DDoSDashboardProps> = ({
  stats,
  rules,
  packets,
  blockedIps,
  attackDetails,
  onStartAttack,
  onStopAttack,
  onUnblockIp,
  onUpdateRule
}) => {
  const [selectedAttackType, setSelectedAttackType] = useState<'HTTP_FLOOD' | 'SYN_FLOOD' | 'IOT_SPOOF'>('HTTP_FLOOD');
  const [attackIntensity, setAttackIntensity] = useState<number>(850);
  const [targetEndpoint, setTargetEndpoint] = useState<string>('/api/patient/search');

  return (
    <div className="space-y-4">
      {/* Active Attack / Mitigation Alert Banner */}
      {attackDetails.active ? (
        <div className="bg-rose-950 border border-rose-700 text-rose-100 p-3.5 rounded shadow-sm flex items-center justify-between animate-pulse">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-rose-900 text-rose-200 rounded">
              <Flame className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
                ACTIVE VOLUMETRIC INCURSION DETECTED: {attackDetails.type}
              </div>
              <div className="text-xs text-rose-200 mt-0.5">
                Target: <span className="font-mono font-semibold">{attackDetails.targetEndpoint}</span> • 
                Incursion Rate: <span className="font-mono font-semibold">~{stats.attackReqSec} req/sec</span> • 
                Mitigation: <span className="text-emerald-300 font-semibold">WAF Adaptive Token Bucket & IP Drop (429/Block)</span>
              </div>
            </div>
          </div>
          <button
            onClick={onStopAttack}
            className="flex items-center space-x-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold px-3 py-1.5 rounded transition shadow border border-rose-400"
          >
            <Square className="w-3.5 h-3.5" />
            <span>HALT ATTACK SIMULATION</span>
          </button>
        </div>
      ) : (
        <div className="bg-emerald-950/80 border border-emerald-800 text-emerald-100 p-3 rounded shadow-sm flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-1.5 bg-emerald-900 text-emerald-300 rounded">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-emerald-300">
                Edge Ingress & Reverse Proxy Status: All Systems Nominal
              </div>
              <div className="text-xs text-emerald-200/90">
                Adaptive rate limiting active on all MediLink public portal, patient search, and IoT ingestion gateways.
              </div>
            </div>
          </div>
          <span className="text-[11px] font-mono text-emerald-300 bg-emerald-900/60 px-2 py-0.5 rounded border border-emerald-700">
            Anomaly Score: {stats.anomalyScore}/100 (Safe)
          </span>
        </div>
      )}

      {/* Volumetric Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Ingress Rate</div>
          <div className="text-xl font-bold font-mono text-slate-800 mt-1">
            {stats.currentReqSec} <span className="text-xs font-sans font-normal text-slate-500">req/s</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Peak: {stats.peakReqSec} req/s</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Legitimate Traffic</div>
          <div className="text-xl font-bold font-mono text-emerald-600 mt-1">
            {stats.normalReqSec} <span className="text-xs font-sans font-normal text-slate-500">req/s</span>
          </div>
          <div className="text-[11px] text-emerald-600 mt-1">Clinician & Patient sessions</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Mitigated / Dropped</div>
          <div className={`text-xl font-bold font-mono mt-1 ${stats.droppedReqSec > 0 ? 'text-rose-600' : 'text-slate-700'}`}>
            {stats.droppedReqSec} <span className="text-xs font-sans font-normal text-slate-500">req/s</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">HTTP 429 & Firewall Drop</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Edge Bandwidth</div>
          <div className="text-xl font-bold font-mono text-slate-800 mt-1">
            {stats.bandwidthUsageMbps} <span className="text-xs font-sans font-normal text-slate-500">Mbps</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">{stats.activeConnections} active TCP sockets</div>
        </div>

        <div className="bg-white border border-slate-200 p-3 rounded shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Anomaly Threat Index</div>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className={`text-xl font-bold font-mono ${
              stats.anomalyScore > 60 ? 'text-rose-600' : stats.anomalyScore > 30 ? 'text-amber-600' : 'text-emerald-600'
            }`}>
              {stats.anomalyScore}
            </span>
            <span className="text-xs text-slate-500">/ 100</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                stats.anomalyScore > 60 ? 'bg-rose-600' : stats.anomalyScore > 30 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${stats.anomalyScore}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Control Panel: Simulation Controls + Rate Limiting Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Simulation Controls Column */}
        <div className="bg-white border border-slate-200 rounded shadow-sm p-4">
          <div className="flex items-center space-x-2 pb-2.5 border-b border-slate-200 mb-3">
            <Flame className="w-4 h-4 text-rose-600" />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              DDoS Attack Injection Sandbox
            </h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">Attack Vector</label>
              <select
                value={selectedAttackType}
                onChange={(e) => setSelectedAttackType(e.target.value as any)}
                disabled={attackDetails.active}
                className="w-full bg-slate-50 border border-slate-300 text-xs rounded p-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                <option value="HTTP_FLOOD">Layer 7 HTTP Flood (Patient Search Scrape)</option>
                <option value="SYN_FLOOD">TCP SYN / Connection Starvation Attack</option>
                <option value="IOT_SPOOF">IoT Medical Telemetry Telemetry Spoof Flood</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">Target Endpoint</label>
              <input
                type="text"
                value={targetEndpoint}
                onChange={(e) => setTargetEndpoint(e.target.value)}
                disabled={attackDetails.active}
                className="w-full bg-slate-50 border border-slate-300 text-xs font-mono rounded p-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-700 uppercase mb-1">
                <span>Incursion Intensity</span>
                <span className="font-mono text-rose-600">{attackIntensity} req/sec</span>
              </div>
              <input
                type="range"
                min="200"
                max="2500"
                step="50"
                value={attackIntensity}
                onChange={(e) => setAttackIntensity(Number(e.target.value))}
                disabled={attackDetails.active}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-rose-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>200 req/s (Moderate)</span>
                <span>2,500 req/s (Severe Botnet)</span>
              </div>
            </div>

            <div className="pt-2">
              {attackDetails.active ? (
                <button
                  onClick={onStopAttack}
                  className="w-full flex items-center justify-center space-x-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold py-2 rounded transition shadow-sm"
                >
                  <Square className="w-4 h-4" />
                  <span>STOP SIMULATION</span>
                </button>
              ) : (
                <button
                  onClick={() => onStartAttack(selectedAttackType, attackIntensity, targetEndpoint)}
                  className="w-full flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2 rounded transition shadow-sm"
                >
                  <Play className="w-4 h-4 text-emerald-400" />
                  <span>LAUNCH SIMULATED DDOS INJECTION</span>
                </button>
              )}
            </div>

            <div className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded border border-slate-200">
              <span className="font-semibold text-slate-700">Resilience Validation Note:</span> Launching this simulation sends real synthetic high-rate requests through the internal token-bucket rate limiter. Anomaly scoring will escalate and automated IP drop will trigger.
            </div>
          </div>
        </div>

        {/* Rate Limiting Rules Table Column */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Settings className="w-4 h-4 text-slate-600" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Configured Rate Limiting & Token Bucket Rules
              </span>
            </div>
            <span className="text-[11px] text-slate-500">Reverse Proxy WAF Policy</span>
          </div>

          <div className="overflow-x-auto">
            <table className="hms-table">
              <thead>
                <tr>
                  <th>Protected Path</th>
                  <th>Threshold (Req/Min)</th>
                  <th>Burst Cap</th>
                  <th>Enforcement Action</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((rule) => (
                  <tr key={rule.id}>
                    <td className="font-mono text-xs text-sky-800 font-semibold">{rule.path}</td>
                    <td className="font-mono text-xs">{rule.maxRequestsPerMinute} req/min</td>
                    <td className="font-mono text-xs">+{rule.burstAllowance} burst</td>
                    <td>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        rule.action === 'RATE_LIMIT_429'
                          ? 'bg-amber-100 text-amber-800'
                          : rule.action === 'IP_DROP'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {rule.action}
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={() => onUpdateRule(rule.id, { enabled: !rule.enabled })}
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                          rule.enabled
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-slate-100 text-slate-500 border-slate-300'
                        }`}
                      >
                        {rule.enabled ? 'ACTIVE' : 'BYPASSED'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Traffic Monitoring & Live Inspection Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Live Packet Stream */}
        <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Radio className="w-4 h-4 text-sky-600 animate-pulse" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Live Ingress Packet Telemetry Stream
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-500">Live Buffer</span>
          </div>

          <div className="max-h-72 overflow-y-auto">
            <table className="hms-table font-mono text-[11px]">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Source IP</th>
                  <th>Method & Target</th>
                  <th>HTTP Code</th>
                  <th>Mitigation Status</th>
                </tr>
              </thead>
              <tbody>
                {packets.slice(0, 15).map((pkt) => (
                  <tr key={pkt.id} className={pkt.isSimulatedAttack ? 'bg-rose-50/50' : ''}>
                    <td className="text-slate-500">{new Date(pkt.timestamp).toLocaleTimeString()}</td>
                    <td className="font-semibold text-slate-700">{pkt.sourceIp}</td>
                    <td className="text-slate-600 truncate max-w-xs">
                      <span className="text-slate-400 font-bold mr-1">{pkt.method}</span>
                      {pkt.targetEndpoint}
                    </td>
                    <td>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        pkt.status === 200
                          ? 'bg-emerald-100 text-emerald-800'
                          : pkt.status === 429
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}>
                        {pkt.status}
                      </span>
                    </td>
                    <td>
                      {pkt.mitigated ? (
                        <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                          MITIGATED (429)
                        </span>
                      ) : (
                        <span className="text-[10px] text-emerald-700">ACCEPTED</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quarantined / Blocked Botnet IPs */}
        <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Ban className="w-4 h-4 text-rose-600" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Dynamically Quarantined Malicious IPs
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-500">{blockedIps.length} IPs in Egress Blocklist</span>
          </div>

          <div className="max-h-72 overflow-y-auto">
            {blockedIps.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No active botnet IP blocks. All current egress client IPs within safe threshold.
              </div>
            ) : (
              <table className="hms-table font-mono text-[11px]">
                <thead>
                  <tr>
                    <th>Offending IP</th>
                    <th>Threat Classification</th>
                    <th>Packets Blocked</th>
                    <th>Reputation</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {blockedIps.map((entry) => (
                    <tr key={entry.ip}>
                      <td className="font-bold text-rose-700">{entry.ip}</td>
                      <td className="text-xs text-slate-700 font-sans">{entry.threatType}</td>
                      <td className="font-semibold text-slate-800">{entry.packetCount}</td>
                      <td>
                        <span className="text-[10px] bg-rose-100 text-rose-800 px-1.5 py-0.5 rounded font-bold">
                          {entry.reputationScore}/100 High Risk
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={() => onUnblockIp(entry.ip)}
                          className="text-[10px] font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded border border-slate-300"
                        >
                          UNBLOCK
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
