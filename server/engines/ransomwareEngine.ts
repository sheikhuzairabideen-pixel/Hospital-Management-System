import { MonitoredFile, ImmutableBackupSnapshot, RecoveryStage, SecurityIncident } from '../models/types.js';
import { INITIAL_MONITORED_FILES, INITIAL_IMMUTABLE_BACKUPS, sha256 } from './simulationData.js';
import { v4 as uuidv4 } from 'uuid';

export class RansomwareEngine {
  private files: MonitoredFile[] = JSON.parse(JSON.stringify(INITIAL_MONITORED_FILES));
  private snapshots: ImmutableBackupSnapshot[] = JSON.parse(JSON.stringify(INITIAL_IMMUTABLE_BACKUPS));
  private incidentLogCallback?: (incident: SecurityIncident) => void;

  private attackActive: boolean = false;
  private attackVariant: string = 'MedilinkLock.v4 (Healthcare Ransomware Variant)';
  private ransomNote: string = '';
  private recoveryInProgress: boolean = false;
  private recoveryStages: RecoveryStage[] = this.getInitialRecoveryStages();

  constructor(onIncident?: (incident: SecurityIncident) => void) {
    this.incidentLogCallback = onIncident;
  }

  public setIncidentCallback(cb: (incident: SecurityIncident) => void) {
    this.incidentLogCallback = cb;
  }

  private getInitialRecoveryStages(): RecoveryStage[] {
    return [
      {
        step: 1,
        title: 'Containment & Network Isolation',
        description: 'Sever infected VLANs, isolate compromised hospital EMR/PACS subnets, and air-gap cloud database gateway.',
        status: 'PENDING',
      },
      {
        step: 2,
        title: 'Process Termination & Credential Revocation',
        description: 'Terminate malicious encryptor daemon PID, invalidate Kerberos tickets, and rotate all database master credentials.',
        status: 'PENDING',
      },
      {
        step: 3,
        title: 'Mount Immutable WORM Snapshot Vault',
        description: 'Verify Write-Once-Read-Many cryptographic signature and mount tamper-proof backup image into sterile recovery environment.',
        status: 'PENDING',
      },
      {
        step: 4,
        title: 'Block-Level Data Rollback & Reseed',
        description: 'Restore encrypted databases and DICOM image stores from pre-infection Merkle-verified backup blocks.',
        status: 'PENDING',
      },
      {
        step: 5,
        title: 'Cryptographic Integrity Verification & Clinical Resumption',
        description: 'Re-compute SHA-256 file hashes against verified golden baseline, validate database relations, and restore clinical access.',
        status: 'PENDING',
      },
    ];
  }

  public getFiles(): MonitoredFile[] {
    return [...this.files];
  }

  public getSnapshots(): ImmutableBackupSnapshot[] {
    return [...this.snapshots];
  }

  public getRecoveryStages(): RecoveryStage[] {
    return [...this.recoveryStages];
  }

  public getStatus() {
    const compromisedCount = this.files.filter(f => f.status === 'COMPROMISED').length;
    const healthyCount = this.files.filter(f => f.status === 'HEALTHY' || f.status === 'VERIFIED').length;

    return {
      attackActive: this.attackActive,
      attackVariant: this.attackVariant,
      compromisedCount,
      healthyCount,
      totalFiles: this.files.length,
      ransomNote: this.ransomNote,
      recoveryInProgress: this.recoveryInProgress,
      allRecovered: compromisedCount === 0 && this.recoveryStages[4].status === 'COMPLETED'
    };
  }

  // File Integrity Monitoring: Run manual or scheduled FIM scan
  public scanFileIntegrity() {
    const now = new Date().toISOString();
    let anomaliesDetected = 0;

    this.files.forEach(file => {
      file.lastVerified = now;
      if (file.currentSha256 !== file.originalSha256) {
        file.status = 'COMPROMISED';
        file.entropy = 7.92; // High entropy characteristic of encrypted data
        file.isEncrypted = true;
        anomaliesDetected++;
      }
    });

    if (anomaliesDetected > 0 && this.incidentLogCallback) {
      this.incidentLogCallback({
        id: uuidv4(),
        timestamp: now,
        subsystem: 'RANSOMWARE',
        severity: 'CRITICAL',
        headline: `FIM Integrity Scan: ${anomaliesDetected} Critical Hospital Files Tampered`,
        description: `Cryptographic SHA-256 hash mismatch detected during File Integrity Monitoring scan across MediLink EMR databases and PACS archives. High file entropy (>7.9) detected.`,
        source: 'MediLink Host FIM Daemon',
        actionTaken: 'Triggered immediate hospital SOC warning and automated isolation proposal.'
      });
    }

    return { totalScanned: this.files.length, anomaliesDetected };
  }

  // Simulate Ransomware Incursion
  public simulateRansomwareAttack(targetFilesCount: number = 4) {
    this.attackActive = true;
    this.recoveryStages = this.getInitialRecoveryStages();
    this.ransomNote = `ATTENTION MEDILINK HEALTH ADMINISTRATION:
All critical patient databases, PACS imaging volumes, and HL7 queues have been encrypted with military-grade AES-256 + RSA-4096.
Decryption key stored on darknet command server.
Do not restart servers or tamper with .medilock files.
Contact syndicate support at medilock@tor-hospital-breach.onion`;

    // Encrypt target files
    const targets = this.files.slice(0, targetFilesCount);
    targets.forEach((file, index) => {
      const maliciousHash = sha256(`ENCRYPTED_BY_MEDILOCK_${file.filename}_${Date.now()}_${index}`);
      file.currentSha256 = maliciousHash;
      file.filename = file.filename.replace(/\.[^/.]+$/, "") + ".medilock";
      file.status = 'COMPROMISED';
      file.isEncrypted = true;
      file.entropy = 7.96;
      file.lastVerified = new Date().toISOString();
    });

    if (this.incidentLogCallback) {
      this.incidentLogCallback({
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        subsystem: 'RANSOMWARE',
        severity: 'CRITICAL',
        headline: 'CRITICAL ALERT: Ransomware Cryptor Triggered on EMR & PACS Volumes',
        description: `Multiple high-severity file modifications and extension renames (.medilock) observed on MediLink Central and St. Jude clinical servers. Entropy jumped to 7.96.`,
        source: 'Automated Host Behavioral Sensor',
        actionTaken: 'Emergency containment recommended. Immutable WORM snapshots alerted for restore readiness.'
      });
    }

    return this.getStatus();
  }

  // Attempt to tamper with Immutable Backup (demonstrates WORM security)
  public attemptTamperImmutableBackup(snapshotId: string): { success: boolean; message: string } {
    const snap = this.snapshots.find(s => s.id === snapshotId);
    if (!snap) return { success: false, message: 'Snapshot not found' };

    const now = new Date().toISOString();

    if (this.incidentLogCallback) {
      this.incidentLogCallback({
        id: uuidv4(),
        timestamp: now,
        subsystem: 'RANSOMWARE',
        severity: 'CRITICAL',
        headline: 'SECURITY VIOLATION: Unauthorized Tamper Attempt on WORM Immutable Vault',
        description: `Adversary attempted unauthorized deletion/encryption on Write-Once-Read-Many snapshot ${snap.snapshotName}. S3 Object Lock & Hardware Retention compliance rejected the request. Cryptographic Merkle Root preserved.`,
        source: 'Immutable Storage Controller (WORM)',
        actionTaken: 'Access blocked at hardware firmware layer. IP logged and security incident escalated.'
      });
    }

    return {
      success: false,
      message: `[IMMUTABLE_STORAGE_VIOLATION] Hardware retention lock active (Retention: ${snap.retentionYears} Years). Snapshot is cryptographically sealed with Merkle Root ${snap.merkleRootHash}. Write/Delete operations strictly forbidden.`
    };
  }

  // Trigger Recovery Step by Step or Full Sequence
  public async executeRecoveryPipeline(): Promise<RecoveryStage[]> {
    this.recoveryInProgress = true;
    const now = new Date().toISOString();

    if (this.incidentLogCallback) {
      this.incidentLogCallback({
        id: uuidv4(),
        timestamp: now,
        subsystem: 'RANSOMWARE',
        severity: 'INFO',
        headline: 'Disaster Recovery: Initiating Automated 5-Stage Healthcare Rollback',
        description: 'Hospital Incident Commander triggered automated containment, backup mount, and clinical verification sequence.',
        source: 'MediLink Resilience Orchestrator',
        actionTaken: 'Starting Stage 1: Network Containment & Isolation'
      });
    }

    // Stage 1: Containment
    this.recoveryStages[0].status = 'IN_PROGRESS';
    this.recoveryStages[0].startedAt = new Date().toISOString();
    await this.delay(600);
    this.recoveryStages[0].status = 'COMPLETED';
    this.recoveryStages[0].completedAt = new Date().toISOString();
    this.recoveryStages[0].details = 'All 6 hospital subnets isolated. Infected VLAN 40 & VLAN 80 severed from internet edge.';

    // Stage 2: Process Termination
    this.recoveryStages[1].status = 'IN_PROGRESS';
    this.recoveryStages[1].startedAt = new Date().toISOString();
    await this.delay(700);
    this.recoveryStages[1].status = 'COMPLETED';
    this.recoveryStages[1].completedAt = new Date().toISOString();
    this.recoveryStages[1].details = 'Encryptor PID 4092 terminated. Compromised administrative domain tokens revoked.';

    // Stage 3: Mount Immutable WORM Snapshot
    this.recoveryStages[2].status = 'IN_PROGRESS';
    this.recoveryStages[2].startedAt = new Date().toISOString();
    await this.delay(800);
    const goldenSnap = this.snapshots[0];
    this.recoveryStages[2].status = 'COMPLETED';
    this.recoveryStages[2].completedAt = new Date().toISOString();
    this.recoveryStages[2].verificationHash = goldenSnap.merkleRootHash;
    this.recoveryStages[2].details = `Mounted WORM Snapshot: ${goldenSnap.snapshotName} (Merkle Root: ${goldenSnap.merkleRootHash.substring(0, 16)}...)`;

    // Stage 4: Block-Level Rollback
    this.recoveryStages[3].status = 'IN_PROGRESS';
    this.recoveryStages[3].startedAt = new Date().toISOString();
    await this.delay(1000);
    
    // Restore files to baseline
    this.files = JSON.parse(JSON.stringify(INITIAL_MONITORED_FILES));
    this.recoveryStages[3].status = 'COMPLETED';
    this.recoveryStages[3].completedAt = new Date().toISOString();
    this.recoveryStages[3].details = 'Restored 22.01 GB of database tables and DICOM patient volumes from golden snapshot blocks.';

    // Stage 5: Verification & Resumption
    this.recoveryStages[4].status = 'IN_PROGRESS';
    this.recoveryStages[4].startedAt = new Date().toISOString();
    await this.delay(900);
    
    this.files.forEach(f => {
      f.status = 'VERIFIED';
      f.lastVerified = new Date().toISOString();
    });

    this.recoveryStages[4].status = 'COMPLETED';
    this.recoveryStages[4].completedAt = new Date().toISOString();
    this.recoveryStages[4].verificationHash = 'SHA256_ALL_FILES_100_PERCENT_MATCH';
    this.recoveryStages[4].details = 'All SHA-256 cryptographic checksums match pristine baseline. 0 corrupted rows. Clinical systems certified operational.';

    this.attackActive = false;
    this.recoveryInProgress = false;
    this.ransomNote = '';

    if (this.incidentLogCallback) {
      this.incidentLogCallback({
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        subsystem: 'RANSOMWARE',
        severity: 'INFO',
        headline: 'SUCCESS: MediLink Disaster Recovery Completed - Systems Certified',
        description: 'All compromised hospital databases and imaging PACS restored with zero data loss from WORM snapshot. Clinical EMR access certified green.',
        source: 'MediLink Resilience Orchestrator',
        actionTaken: 'Network isolation lifted; operational telemetry normal.'
      });
    }

    return [...this.recoveryStages];
  }

  private delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
