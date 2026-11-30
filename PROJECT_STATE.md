# MediLink Health - Enterprise Cybersecurity Resilience System
## Project State & Architecture

### Environment Scope
- **Organization**: MediLink Health (Hospital Network)
- **Scale**: 6 Regional Hospitals & 14 Diagnostic & Pathology Laboratories
- **Simulated Infrastructure Assets**:
  - Public & Clinician Web Portal (TLS 1.3 / Reverse Proxy)
  - Cloud-based SQL Patient Database (HIPAA/HITECH compliant PostgreSQL schema with AES-256 column encryption)
  - IoT Medical Devices (Infusion pumps, telemetry monitors, ventilators, PACS modalities)
  - Clinical Staff Workstations (Emergency, Radiology, Inpatient Nursing Thin Clients with Smartcard MFA)
  - Enterprise Clinician VPN Gateway (Palo Alto remote access with Duo Push MFA)
  - Third-party MSP & Biomedical Vendor Access Gateway (Zero Trust JIT Bastion)

### Core Subsystems Developed & Verified
1. **DDoS Defense & Anomaly Engine (`server/engines/ddosEngine.ts`)**:
   - Token bucket rate limiting algorithm with path-specific thresholds and burst caps.
   - Real-time ingress packet monitoring and classification.
   - Anomaly threat scoring (0-100) based on packet velocity and source IP entropy.
   - Dynamic auto-mitigation returning HTTP 429 and quarantining botnet IPs into firewall blocklist.
   - Attack injection sandbox (Layer 7 HTTP flood, SYN flood, IoT spoofing).

2. **Ransomware Resilience & Immutable Backup Vault (`server/engines/ransomwareEngine.ts`)**:
   - Cryptographic SHA-256 File Integrity Monitoring (FIM) across EMR databases, PACS DICOM archives, HL7 streams, and pharmacy logs.
   - Live simulated ransomware incursion (`MedilinkLock.v4`), file extension changes, and entropy jumps (>7.9).
   - Write-Once-Read-Many (WORM) hardware retention locking simulating S3 Object Lock (7-year retention).
   - Tamper-proofing test verifying malicious write/delete attempts on immutable backups are blocked.
   - Automated 5-stage healthcare disaster recovery pipeline (Containment, Process Kill, Snapshot Mount, Block Rollback, SHA-256 Resumption Certification).

3. **Third-Party Security & Vendor Access (`server/engines/vendorAccessEngine.ts`)**:
   - Just-In-Time (JIT) access lifecycle for certified vendors (Siemens, Baxter, Nordic Consulting).
   - CISO authorization workflow provisioning time-bound ephemeral tokens with TTL auto-expiry.
   - Least-privilege network scoping (restricted to designated asset, port, and subnet).
   - Real-time session wiretap logging all commands and API calls.
   - Automatic scope breach detection and instant session revocation.
   - Cryptographically sealed Non-Repudiation certificates signed with HMAC-SHA256 and Merkle transcript hashes.

4. **Clinical Hospital Management System (HMS) Frontend (`src/`)**:
   - Enterprise clinical aesthetic inspired by Epic Hyperspace, Cerner Millennium, and Philips HealthSuite.
   - Information-dense layout, clinical typography, clear tabular status indicators.
   - Multi-facility selector (6 acute care hospitals + 14 diagnostic laboratories).
   - Interactive simulation drill modal for instant testing and demonstration.

### Remote Git Repository
- `https://github.com/sheikhuzairabideen-pixel/Hospital-Management-System.git`
