import { VendorProfile, JITAccessRequest, VendorSessionAuditEntry, NonRepudiationReceipt, SecurityIncident } from '../models/types.js';
import { INITIAL_VENDOR_PROFILES, sha256 } from './simulationData.js';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

export class VendorAccessEngine {
  private vendors: VendorProfile[] = JSON.parse(JSON.stringify(INITIAL_VENDOR_PROFILES));
  private requests: JITAccessRequest[] = [];
  private sessionLogs: VendorSessionAuditEntry[] = [];
  private receipts: NonRepudiationReceipt[] = [];
  private incidentLogCallback?: (incident: SecurityIncident) => void;

  // Hospital Master Signing Key (Simulating HSM / Vault key)
  private hospitalSignerSecret: string = 'MEDILINK-HEALTH-HSM-ROOT-SIGNER-KEY-2026';

  constructor(onIncident?: (incident: SecurityIncident) => void) {
    this.incidentLogCallback = onIncident;
    this.seedInitialRequests();
  }

  public setIncidentCallback(cb: (incident: SecurityIncident) => void) {
    this.incidentLogCallback = cb;
  }

  private seedInitialRequests() {
    const req1: JITAccessRequest = {
      id: 'jit-req-001',
      vendorId: 'vendor-siemens',
      vendorName: 'Siemens Healthineers Biomedical Support',
      targetHospitalId: 'hosp-stjude',
      targetAsset: 'Siemens MAGNETOM 3T MRI & DICOM PACS Gateway (10.240.45.12)',
      protocol: 'DICOM-TLS',
      allowedPort: 2762,
      allowedSubnet: '10.240.45.0/24',
      ticketRef: 'CHG-90214-MRI-CALIBRATION',
      businessJustification: 'Emergency superconducting helium cryo-cooler firmware telemetry patch & gradient coil phase calibration.',
      durationMinutes: 45,
      requestedAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
      approvedAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
      approvedBy: 'Dr. Arthur Sterling, VP Chief Information Security Officer',
      expiresAt: new Date(Date.now() + 25 * 60 * 1000).toISOString(),
      status: 'ACTIVE',
      sessionToken: 'jit_token_' + crypto.randomBytes(16).toString('hex'),
      signatureReceipt: 'HMAC-SHA256:88fa2b10499e4624bce367a71a0d89283f51'
    };

    const req2: JITAccessRequest = {
      id: 'jit-req-002',
      vendorId: 'vendor-baxter',
      vendorName: 'Baxter Healthcare Device Engineering',
      targetHospitalId: 'hosp-central',
      targetAsset: 'Baxter Sigma Spectrum Smart Infusion Fleet (VLAN 40)',
      protocol: 'HTTPS-ADMIN',
      allowedPort: 8443,
      allowedSubnet: '10.240.40.0/24',
      ticketRef: 'CHG-88741-DRUGLIB-Q4',
      businessJustification: 'Deploy Q4 Clinical Dose Error Reduction System (DERS) formulary database to 210 bedside pumps.',
      durationMinutes: 60,
      requestedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      status: 'PENDING',
    };

    this.requests.push(req1, req2);

    // Initial session log for active session
    this.sessionLogs.push(
      {
        id: uuidv4(),
        requestId: req1.id,
        vendorName: req1.vendorName,
        timestamp: new Date(Date.now() - 17 * 60 * 1000).toISOString(),
        commandOrAction: 'TLS Handshake established on port 2762 with client cert verification',
        targetResource: '10.240.45.12:2762 (Siemens DICOM PACS)',
        allowed: true,
        anomalyDetected: false,
        notes: 'Strict mutual TLS 1.3 negotiated with certified vendor key pair.'
      },
      {
        id: uuidv4(),
        requestId: req1.id,
        vendorName: req1.vendorName,
        timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
        commandOrAction: 'READ /diagnostics/helium_cryostat_pressure_psi',
        targetResource: '10.240.45.12:2762',
        allowed: true,
        anomalyDetected: false,
        notes: 'Value retrieved: 14.8 PSI (nominal cryogenic range).'
      }
    );
  }

  public getVendors(): VendorProfile[] {
    return [...this.vendors];
  }

  public getRequests(): JITAccessRequest[] {
    return [...this.requests];
  }

  public getSessionLogs(requestId?: string): VendorSessionAuditEntry[] {
    if (requestId) {
      return this.sessionLogs.filter(l => l.requestId === requestId);
    }
    return [...this.sessionLogs];
  }

  public getReceipts(): NonRepudiationReceipt[] {
    return [...this.receipts];
  }

  // Request new Just-in-Time Access
  public createJITRequest(params: {
    vendorId: string;
    targetHospitalId: string;
    targetAsset: string;
    protocol: 'RDP-OVER-TLS' | 'HTTPS-ADMIN' | 'DICOM-TLS' | 'SSH-BASTION';
    ticketRef: string;
    businessJustification: string;
    durationMinutes: number;
  }): JITAccessRequest {
    const vendor = this.vendors.find(v => v.id === params.vendorId);
    if (!vendor) throw new Error('Vendor profile not found');

    const portMap: Record<string, number> = {
      'RDP-OVER-TLS': 3389,
      'HTTPS-ADMIN': 8443,
      'DICOM-TLS': 2762,
      'SSH-BASTION': 2222
    };

    const newReq: JITAccessRequest = {
      id: 'jit-req-' + uuidv4().substring(0, 8),
      vendorId: vendor.id,
      vendorName: vendor.companyName,
      targetHospitalId: params.targetHospitalId,
      targetAsset: params.targetAsset,
      protocol: params.protocol,
      allowedPort: portMap[params.protocol] || 443,
      allowedSubnet: '10.240.0.0/24 (Strict Host Mask)',
      ticketRef: params.ticketRef,
      businessJustification: params.businessJustification,
      durationMinutes: params.durationMinutes,
      requestedAt: new Date().toISOString(),
      status: 'PENDING'
    };

    this.requests.unshift(newReq);

    if (this.incidentLogCallback) {
      this.incidentLogCallback({
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        subsystem: 'VENDOR_JIT',
        severity: 'INFO',
        headline: `New JIT Access Request: ${vendor.companyName}`,
        description: `Vendor requested ${params.durationMinutes}m access to ${params.targetAsset} (${params.protocol}) under ticket ${params.ticketRef}.`,
        source: 'MediLink Zero Trust Bastion',
        actionTaken: 'Enqueued for CISO authorization.'
      });
    }

    return newReq;
  }

  // Approve JIT Request
  public approveJITRequest(requestId: string, approverName: string = 'Dr. Arthur Sterling, VP CISO'): JITAccessRequest {
    const req = this.requests.find(r => r.id === requestId);
    if (!req) throw new Error('Request not found');

    const now = new Date();
    const expiresAt = new Date(now.getTime() + req.durationMinutes * 60 * 1000);
    const token = 'jit_' + crypto.randomBytes(24).toString('hex');
    const signature = crypto.createHmac('sha256', this.hospitalSignerSecret)
      .update(`${req.id}:${req.vendorId}:${expiresAt.toISOString()}:${req.targetAsset}`)
      .digest('hex');

    req.status = 'ACTIVE';
    req.approvedAt = now.toISOString();
    req.approvedBy = approverName;
    req.expiresAt = expiresAt.toISOString();
    req.sessionToken = token;
    req.signatureReceipt = `HMAC-SHA256:${signature}`;

    this.sessionLogs.unshift({
      id: uuidv4(),
      requestId: req.id,
      vendorName: req.vendorName,
      timestamp: now.toISOString(),
      commandOrAction: `SESSION_AUTHENTICATED: JIT Token provisioned for ${req.durationMinutes}m window`,
      targetResource: req.targetAsset,
      allowed: true,
      anomalyDetected: false,
      notes: `Scope bound to port ${req.allowedPort} on ${req.targetHospitalId}. Network egress firewall pinhole opened.`
    });

    if (this.incidentLogCallback) {
      this.incidentLogCallback({
        id: uuidv4(),
        timestamp: now.toISOString(),
        subsystem: 'VENDOR_JIT',
        severity: 'INFO',
        headline: `JIT Access Granted: ${req.vendorName}`,
        description: `Approved by ${approverName}. Session token generated with strict TTL expiring at ${expiresAt.toLocaleTimeString()}. Target: ${req.targetAsset}.`,
        source: 'Zero Trust Access Broker',
        actionTaken: 'Least-privilege proxy rule dynamically active.'
      });
    }

    return req;
  }

  // Revoke or Terminate Vendor Session & Generate Non-Repudiation Receipt
  public closeVendorSession(requestId: string, reason: string = 'Vendor Session Concluded'): NonRepudiationReceipt {
    const req = this.requests.find(r => r.id === requestId);
    if (!req) throw new Error('Request not found');

    const now = new Date().toISOString();
    req.status = 'EXPIRED';

    // Collect all session actions
    const sessionLogs = this.sessionLogs.filter(l => l.requestId === req.id);
    const transcriptText = sessionLogs.map(l => `${l.timestamp}|${l.commandOrAction}|${l.targetResource}|${l.allowed}`).join('\n');
    const sessionTranscriptHash = sha256(transcriptText || `EMPTY_SESSION_${req.id}`);

    // Create Non-Repudiation cryptographic receipt
    const hmacProof = crypto.createHmac('sha256', this.hospitalSignerSecret)
      .update(`${req.id}:${req.vendorId}:${sessionTranscriptHash}:${now}`)
      .digest('hex');

    const receipt: NonRepudiationReceipt = {
      receiptId: 'NR-RECEIPT-' + uuidv4().substring(0, 8).toUpperCase(),
      requestId: req.id,
      vendorName: req.vendorName,
      vendorId: req.vendorId,
      sessionStartedAt: req.approvedAt || req.requestedAt,
      sessionEndedAt: now,
      totalActionsLogged: sessionLogs.length,
      sessionTranscriptSha256: sessionTranscriptHash,
      hospitalHmacSignature: `HMAC-SHA256:${hmacProof}`,
      complianceProof: 'NIST SP 800-161 & HIPAA Security Rule §164.312(b) Audit Verification Certified',
      notarizedTimestamp: now
    };

    this.receipts.unshift(receipt);

    this.sessionLogs.unshift({
      id: uuidv4(),
      requestId: req.id,
      vendorName: req.vendorName,
      timestamp: now,
      commandOrAction: `SESSION_TERMINATED: ${reason}`,
      targetResource: req.targetAsset,
      allowed: true,
      anomalyDetected: false,
      notes: `Non-repudiation cryptographic audit receipt generated: ${receipt.receiptId}`
    });

    if (this.incidentLogCallback) {
      this.incidentLogCallback({
        id: uuidv4(),
        timestamp: now,
        subsystem: 'VENDOR_JIT',
        severity: 'INFO',
        headline: `Vendor Session Closed: ${req.vendorName}`,
        description: `Session terminated. Non-repudiation cryptographic certificate ${receipt.receiptId} signed with HMAC-SHA256. Audit trail sealed.`,
        source: 'Zero Trust Access Broker',
        actionTaken: 'Firewall pinhole closed and ephemeral token wiped.'
      });
    }

    return receipt;
  }

  // Simulate Vendor Action with Anomaly Detection & Scope Enforcement
  public recordVendorAction(requestId: string, command: string, resource: string): VendorSessionAuditEntry {
    const req = this.requests.find(r => r.id === requestId);
    if (!req || req.status !== 'ACTIVE') {
      throw new Error('Active JIT session not found');
    }

    const now = new Date().toISOString();
    
    // Anomaly detection rules for third-party access:
    // Unauthorized pivoting, accessing clinical EMR databases, dumping patient tables, or port scanning
    const isSuspicious = 
      /select|drop|table|patient|ssn|dump|scan|nmap|cat \/etc\/shadow|curl|wget/i.test(command) ||
      resource.includes('cloudsql') ||
      resource.includes('patient_master') ||
      !resource.toLowerCase().includes(req.targetHospitalId.replace('hosp-', ''));

    if (isSuspicious) {
      // ANOMALY DETECTED: Immediately trigger auto-revocation and critical alarm!
      req.status = 'REVOKED';

      const entry: VendorSessionAuditEntry = {
        id: uuidv4(),
        requestId: req.id,
        vendorName: req.vendorName,
        timestamp: now,
        commandOrAction: command,
        targetResource: resource,
        allowed: false,
        anomalyDetected: true,
        notes: `SECURITY POLICY VIOLATION: Vendor attempted out-of-scope operation outside approved asset. JIT session revoked immediately.`
      };

      this.sessionLogs.unshift(entry);

      if (this.incidentLogCallback) {
        this.incidentLogCallback({
          id: uuidv4(),
          timestamp: now,
          subsystem: 'VENDOR_JIT',
          severity: 'CRITICAL',
          headline: `SECURITY INCIDENT: Third-Party JIT Scope Breach by ${req.vendorName}`,
          description: `Vendor attempted unauthorized out-of-scope action: "${command}" against restricted asset "${resource}". Zero Trust broker killed session immediately.`,
          source: 'Zero Trust Protocol Inspector',
          actionTaken: 'Session revoked immediately; vendor IP quarantined; CISO alerted.'
        });
      }

      // Generate non-repudiation audit receipt for security forensics
      this.closeVendorSession(req.id, 'EMERGENCY_SECURITY_REVOCATION_SCOPE_BREACH');

      return entry;
    } else {
      // Legitimate in-scope action
      const entry: VendorSessionAuditEntry = {
        id: uuidv4(),
        requestId: req.id,
        vendorName: req.vendorName,
        timestamp: now,
        commandOrAction: command,
        targetResource: resource,
        allowed: true,
        anomalyDetected: false,
        notes: 'In-scope authorized vendor maintenance activity.'
      };

      this.sessionLogs.unshift(entry);
      return entry;
    }
  }
}
