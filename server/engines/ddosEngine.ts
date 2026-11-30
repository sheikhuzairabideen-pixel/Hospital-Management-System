import { DDoSTrafficStats, RateLimiterRule, TrafficPacket, BlockedIpEntry, SecurityIncident } from '../models/types.js';
import { v4 as uuidv4 } from 'uuid';

export class DDoSEngine {
  private stats: DDoSTrafficStats = {
    currentReqSec: 38,
    peakReqSec: 52,
    droppedReqSec: 0,
    normalReqSec: 38,
    attackReqSec: 0,
    activeConnections: 142,
    bandwidthUsageMbps: 48.5,
    anomalyScore: 4, // 0 - 100
    mitigationActive: false,
  };

  private rules: RateLimiterRule[] = [
    { id: 'rule-01', path: '/api/patient/search', maxRequestsPerMinute: 60, burstAllowance: 10, action: 'RATE_LIMIT_429', enabled: true },
    { id: 'rule-02', path: '/portal/login', maxRequestsPerMinute: 15, burstAllowance: 5, action: 'CHALLENGE', enabled: true },
    { id: 'rule-03', path: '/api/telemetry/iot', maxRequestsPerMinute: 300, burstAllowance: 50, action: 'RATE_LIMIT_429', enabled: true },
    { id: 'rule-04', path: '/api/pacs/dicom-stream', maxRequestsPerMinute: 120, burstAllowance: 20, action: 'IP_DROP', enabled: true },
    { id: 'rule-05', path: '/*', maxRequestsPerMinute: 240, burstAllowance: 40, action: 'RATE_LIMIT_429', enabled: true },
  ];

  private blockedIps: Map<string, BlockedIpEntry> = new Map();
  private ipCounters: Map<string, { count: number; windowStart: number }> = new Map();
  private recentPackets: TrafficPacket[] = [];
  private incidentLogCallback?: (incident: SecurityIncident) => void;

  // Attack simulation state
  private attackActive: boolean = false;
  private attackType: 'HTTP_FLOOD' | 'SYN_FLOOD' | 'IOT_SPOOF' = 'HTTP_FLOOD';
  private attackIntensity: number = 850; // requests per sec
  private attackTarget: string = '/api/patient/search';
  private attackInterval: NodeJS.Timeout | null = null;
  private backgroundTrafficInterval: NodeJS.Timeout | null = null;

  constructor(onIncident?: (incident: SecurityIncident) => void) {
    this.incidentLogCallback = onIncident;
    this.startBackgroundTraffic();
  }

  public setIncidentCallback(cb: (incident: SecurityIncident) => void) {
    this.incidentLogCallback = cb;
  }

  private startBackgroundTraffic() {
    if (this.backgroundTrafficInterval) clearInterval(this.backgroundTrafficInterval);
    
    // Normal ambient traffic loop every 1.5s
    this.backgroundTrafficInterval = setInterval(() => {
      this.generateAmbientTraffic();
    }, 1500);
  }

  private generateAmbientTraffic() {
    const hospitalTargets = ['hosp-central', 'hosp-stjude', 'hosp-mercy', 'hosp-metro', 'hosp-valley', 'hosp-harbor'];
    const legitimatePaths = [
      '/api/patient/search',
      '/portal/login',
      '/api/v1/records/encounters',
      '/api/telemetry/iot',
      '/api/pacs/dicom-stream',
      '/api/labs/results/pending'
    ];
    const legitimateIps = [
      '10.240.80.52', '10.240.80.77', '198.51.100.89', '198.51.100.104',
      '10.240.12.14', '10.240.40.105', '198.51.100.201'
    ];

    const count = Math.floor(Math.random() * 8) + 4;
    const now = new Date().toISOString();

    for (let i = 0; i < count; i++) {
      const ip = legitimateIps[Math.floor(Math.random() * legitimateIps.length)];
      const path = legitimatePaths[Math.floor(Math.random() * legitimatePaths.length)];
      const hosp = hospitalTargets[Math.floor(Math.random() * hospitalTargets.length)];

      const packet: TrafficPacket = {
        id: uuidv4(),
        timestamp: now,
        sourceIp: ip,
        targetEndpoint: path,
        method: Math.random() > 0.3 ? 'GET' : 'POST',
        protocol: 'HTTPS',
        status: 200,
        isSimulatedAttack: false,
        mitigated: false,
        hospitalTargetId: hosp
      };

      this.addPacket(packet);
    }

    if (!this.attackActive) {
      this.stats.normalReqSec = Math.floor(Math.random() * 15) + 32;
      this.stats.attackReqSec = 0;
      this.stats.droppedReqSec = 0;
      this.stats.currentReqSec = this.stats.normalReqSec;
      this.stats.bandwidthUsageMbps = +(this.stats.currentReqSec * 1.25).toFixed(1);
      this.stats.activeConnections = Math.floor(Math.random() * 20) + 135;
      this.stats.anomalyScore = Math.floor(Math.random() * 5) + 2;
    }
  }

  public launchAttackSimulation(type: 'HTTP_FLOOD' | 'SYN_FLOOD' | 'IOT_SPOOF', intensity: number = 850, targetEndpoint: string = '/api/patient/search') {
    this.attackActive = true;
    this.attackType = type;
    this.attackIntensity = intensity;
    this.attackTarget = targetEndpoint;
    this.stats.mitigationActive = true;

    if (this.incidentLogCallback) {
      this.incidentLogCallback({
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        subsystem: 'DDOS',
        severity: 'CRITICAL',
        headline: `Automated DDoS Incursion Detected: ${type}`,
        description: `High-volume volumetric attack detected targeting ${targetEndpoint} across MediLink healthcare endpoints. Burst rate calculated at ~${intensity} req/sec. WAF & adaptive rate limiters engaged.`,
        source: 'Edge WAF Rate Limiter',
        actionTaken: 'Adaptive token bucket thresholding & dynamic IP subnet drop engaged.'
      });
    }

    if (this.attackInterval) clearInterval(this.attackInterval);

    // Simulate high-frequency malicious packets
    this.attackInterval = setInterval(() => {
      this.processAttackBurst();
    }, 1000);
  }

  private processAttackBurst() {
    if (!this.attackActive) return;

    const now = new Date().toISOString();
    const botIps = [
      '185.220.101.5', '185.220.101.6', '194.26.29.112', '45.154.255.89',
      '91.240.118.17', '193.142.146.33', '109.70.100.22', '185.100.87.204'
    ];

    const attackPacketsCount = Math.floor(this.attackIntensity / 10) + Math.floor(Math.random() * 15);
    let droppedThisCycle = 0;

    for (let i = 0; i < attackPacketsCount; i++) {
      const ip = botIps[Math.floor(Math.random() * botIps.length)];
      
      // Auto-block malicious IPs
      if (!this.blockedIps.has(ip)) {
        this.blockedIps.set(ip, {
          ip,
          reason: `Exceeded adaptive burst limit on ${this.attackTarget} (${this.attackType})`,
          threatType: this.attackType,
          blockedAt: now,
          expiresAt: new Date(Date.now() + 3600000).toISOString(), // 1 hour block
          reputationScore: 98,
          packetCount: 1
        });
      } else {
        const entry = this.blockedIps.get(ip)!;
        entry.packetCount += 1;
      }

      droppedThisCycle++;

      // Log packet to recent packets list
      if (i < 10) { // Keep sample
        this.addPacket({
          id: uuidv4(),
          timestamp: now,
          sourceIp: ip,
          targetEndpoint: this.attackTarget,
          method: 'POST',
          protocol: this.attackType === 'SYN_FLOOD' ? 'TCP_SYN' : 'HTTPS',
          status: 429,
          isSimulatedAttack: true,
          attackVector: this.attackType,
          mitigated: true,
          hospitalTargetId: 'hosp-central'
        });
      }
    }

    this.stats.attackReqSec = this.attackIntensity;
    this.stats.normalReqSec = 42;
    this.stats.droppedReqSec = Math.floor(this.attackIntensity * 0.94);
    this.stats.currentReqSec = this.stats.normalReqSec + (this.stats.attackReqSec - this.stats.droppedReqSec);
    this.stats.bandwidthUsageMbps = +(240.0 + Math.random() * 45).toFixed(1);
    this.stats.activeConnections = 1200 + Math.floor(Math.random() * 300);
    this.stats.anomalyScore = Math.min(99, 85 + Math.floor(Math.random() * 12));
    if (this.stats.currentReqSec > this.stats.peakReqSec) {
      this.stats.peakReqSec = this.stats.currentReqSec + this.stats.droppedReqSec;
    }
  }

  public stopAttackSimulation() {
    this.attackActive = false;
    if (this.attackInterval) {
      clearInterval(this.attackInterval);
      this.attackInterval = null;
    }
    this.stats.mitigationActive = false;
    this.stats.attackReqSec = 0;
    this.stats.droppedReqSec = 0;
    this.stats.anomalyScore = 5;

    if (this.incidentLogCallback) {
      this.incidentLogCallback({
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        subsystem: 'DDOS',
        severity: 'INFO',
        headline: 'DDoS Attack Mitigated & Traffic Stabilized',
        description: 'Simulated volumetric attack terminated. Traffic volume normalized across all MediLink hospital endpoints. 8 botnet egress IPs remain quarantined in firewall blocklist.',
        source: 'Edge WAF Rate Limiter',
        actionTaken: 'Normal token bucket enforcement resumed.'
      });
    }
  }

  public clearBlockedIps() {
    this.blockedIps.clear();
  }

  public unblockIp(ip: string) {
    this.blockedIps.delete(ip);
  }

  private addPacket(packet: TrafficPacket) {
    this.recentPackets.unshift(packet);
    if (this.recentPackets.length > 50) {
      this.recentPackets.pop();
    }
  }

  public getStats(): DDoSTrafficStats {
    return { ...this.stats };
  }

  public getRules(): RateLimiterRule[] {
    return [...this.rules];
  }

  public updateRule(id: string, updates: Partial<RateLimiterRule>) {
    const idx = this.rules.findIndex(r => r.id === id);
    if (idx !== -1) {
      this.rules[idx] = { ...this.rules[idx], ...updates };
    }
  }

  public getBlockedIps(): BlockedIpEntry[] {
    return Array.from(this.blockedIps.values());
  }

  public getRecentPackets(): TrafficPacket[] {
    return [...this.recentPackets];
  }

  public isAttackActive(): boolean {
    return this.attackActive;
  }

  public getAttackDetails() {
    return {
      active: this.attackActive,
      type: this.attackType,
      intensity: this.attackIntensity,
      targetEndpoint: this.attackTarget,
    };
  }
}
