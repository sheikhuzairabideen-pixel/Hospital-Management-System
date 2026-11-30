export interface HospitalFacility {
  id: string;
  name: string;
  code: string;
  type: 'HOSPITAL' | 'DIAGNOSTIC_LAB';
  beds?: number;
  location: string;
  status: 'OPTIMAL' | 'DEGRADED' | 'ISOLATED' | 'UNDER_ATTACK';
  criticalServices: string[];
  activePatientCount: number;
}

export interface NetworkTopologyNode {
  id: string;
  name: string;
  category: 'WEB_PORTAL' | 'CLOUD_SQL' | 'IOT_MEDICAL' | 'WORKSTATION' | 'VPN_GATEWAY' | 'MSP_GATEWAY';
  ipAddress: string;
  status: 'ONLINE' | 'ATTACK_DETECTED' | 'QUARANTINED' | 'OFFLINE';
  hospitalId: string;
  metrics: {
    cpuPercent: number;
    memoryPercent: number;
    networkInMbps: number;
    networkOutMbps: number;
    latencyMs: number;
  };
  details: string;
}

export interface DDoSTrafficStats {
  currentReqSec: number;
  peakReqSec: number;
  droppedReqSec: number;
  normalReqSec: number;
  attackReqSec: number;
  activeConnections: number;
  bandwidthUsageMbps: number;
  anomalyScore: number; // 0 - 100
  mitigationActive: boolean;
}

export interface RateLimiterRule {
  id: string;
  path: string;
  maxRequestsPerMinute: number;
  burstAllowance: number;
  action: 'CHALLENGE' | 'RATE_LIMIT_429' | 'IP_DROP';
  enabled: boolean;
}

export interface TrafficPacket {
  id: string;
  timestamp: string;
  sourceIp: string;
  targetEndpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'OPTIONS';
  protocol: 'HTTPS' | 'TCP_SYN' | 'QUIC';
  status: 200 | 400 | 429 | 403 | 503;
  isSimulatedAttack: boolean;
  attackVector?: string;
  mitigated: boolean;
  hospitalTargetId: string;
}

export interface BlockedIpEntry {
  ip: string;
  reason: string;
  threatType: string;
  blockedAt: string;
  expiresAt: string;
  reputationScore: number;
  packetCount: number;
}

export interface MonitoredFile {
  id: string;
  path: string;
  filename: string;
  hospitalId: string;
  category: 'EMR_DATABASE' | 'PACS_DICOM' | 'HL7_MESSAGE' | 'PHARMACY_RX' | 'SYSTEM_CONFIG';
  sizeBytes: number;
  originalSha256: string;
  currentSha256: string;
  status: 'HEALTHY' | 'COMPROMISED' | 'RESTORING' | 'VERIFIED';
  entropy: number;
  lastVerified: string;
  isEncrypted: boolean;
}

export interface ImmutableBackupSnapshot {
  id: string;
  snapshotName: string;
  createdAt: string;
  wormLocked: boolean; // Write-Once-Read-Many
  retentionYears: number;
  merkleRootHash: string;
  fileCount: number;
  totalSizeBytes: number;
  signature: string;
  status: 'IMMUTABLE_PROTECTED' | 'TAMPER_CHECK_PASS' | 'TAMPER_ALERT';
}

export interface RecoveryStage {
  step: 1 | 2 | 3 | 4 | 5;
  title: string;
  description: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  startedAt?: string;
  completedAt?: string;
  verificationHash?: string;
  details?: string;
}

export interface VendorProfile {
  id: string;
  companyName: string;
  specialty: string;
  securityContact: string;
  complianceCert: string;
  riskTier: 'TIER_1_LOW' | 'TIER_2_MEDIUM' | 'TIER_3_HIGH';
  approvedScopes: string[];
}

export interface JITAccessRequest {
  id: string;
  vendorId: string;
  vendorName: string;
  targetHospitalId: string;
  targetAsset: string;
  protocol: 'RDP-OVER-TLS' | 'HTTPS-ADMIN' | 'DICOM-TLS' | 'SSH-BASTION';
  allowedPort: number;
  allowedSubnet: string;
  ticketRef: string;
  businessJustification: string;
  durationMinutes: number;
  requestedAt: string;
  approvedAt?: string;
  approvedBy?: string;
  expiresAt?: string;
  status: 'PENDING' | 'APPROVED' | 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'REJECTED';
  sessionToken?: string;
  signatureReceipt?: string;
}

export interface VendorSessionAuditEntry {
  id: string;
  requestId: string;
  vendorName: string;
  timestamp: string;
  commandOrAction: string;
  targetResource: string;
  allowed: boolean;
  anomalyDetected: boolean;
  notes: string;
}

export interface NonRepudiationReceipt {
  receiptId: string;
  requestId: string;
  vendorName: string;
  vendorId: string;
  sessionStartedAt: string;
  sessionEndedAt: string;
  totalActionsLogged: number;
  sessionTranscriptSha256: string;
  hospitalHmacSignature: string;
  complianceProof: string;
  notarizedTimestamp: string;
}

export interface PatientRecord {
  id: string;
  mrn: string;
  fullName: string;
  age: number;
  gender: 'M' | 'F' | 'OTHER';
  bloodType: string;
  hospitalId: string;
  attendingPhysician: string;
  roomNumber: string;
  admissionDate: string;
  diagnosis: string;
  vitals: {
    heartRate: number;
    bloodPressure: string;
    spO2: number;
    respiratoryRate: number;
    temperatureF: number;
  };
  connectedIoTDevice?: string;
  iotTelemetryStatus: 'STREAMING_NORMAL' | 'IRREGULAR_SPIKE' | 'COMMUNICATION_LOST';
  dataClassification: 'RESTRICTED_HIPAA' | 'CONFIDENTIAL_CLINICAL';
}

export interface SecurityIncident {
  id: string;
  timestamp: string;
  subsystem: 'DDOS' | 'RANSOMWARE' | 'VENDOR_JIT' | 'PATIENT_DB' | 'IOT_SECURITY' | 'NETWORK';
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  headline: string;
  description: string;
  hospitalId?: string;
  source?: string;
  actionTaken?: string;
}
