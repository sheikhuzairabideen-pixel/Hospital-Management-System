# MediLink Health • Enterprise Hospital Cybersecurity Resilience Suite

[![Healthcare IT Resilience](https://img.shields.io/badge/Healthcare-HIPAA%20%26%20NIST%20Compliant-0284c7.svg)](#)
[![Zero Trust JIT](https://img.shields.io/badge/Zero%20Trust-JIT%20%26%20WORM%20Storage-7c3aed.svg)](#)
[![File Integrity Monitoring](https://img.shields.io/badge/FIM-SHA--256%20Merkle%20Verification-16a34a.svg)](#)
[![DDoS Defense](https://img.shields.io/badge/DDoS-Token%20Bucket%20%26%20WAF-dc2626.svg)](#)

A production-grade cybersecurity resilience platform designed specifically for **MediLink Health**, a regional hospital group operating **6 acute care hospitals** (2,070 total beds) and **14 diagnostic and pathology laboratories**.

The system simulates and secures a complex distributed clinical IT environment encompassing:
- **Public & Clinician Web Portal** (Edge WAF, TLS 1.3 reverse proxy)
- **Cloud-Based Master SQL Patient Database** (PostgreSQL HA with column-level AES-256 encryption)
- **IoT Medical Devices & Telemetry Mesh** (Baxter Sigma Spectrum infusion pumps, Siemens 3T MRI, Philips vitals monitors, fetal telemetry)
- **Clinical Staff Workstations** (Emergency, ICU, Surgery thin clients running Epic Hyperspace with smartcard MFA)
- **Clinician Remote VPN Gateway** (IPSec/WireGuard with Duo Push MFA)
- **Third-Party MSP & Biomedical Vendor Gateway** (Zero Trust Bastion with ephemeral JIT credentials)

---

## Architecture & Subsystems

```
                                  [ INTERNET / EXTERNAL TRAFFIC ]
                                                 │
                                                 ▼
                             ┌───────────────────────────────────────┐
                             │  Public Ingress WAF & Token Bucket    │
                             │  Rate Limiter & Anomaly Scoring       │
                             └───────────────────┬───────────────────┘
                                                 │
            ┌────────────────────────────────────┼────────────────────────────────────┐
            ▼                                    ▼                                    ▼
┌────────────────────────┐           ┌────────────────────────┐           ┌────────────────────────┐
│ Clinician VPN Gateway  │           │   MediLink Web Portal  │           │  Vendor & MSP Gateway  │
│ 198.51.100.42 (Duo MFA)│           │   198.51.100.24 (SSL)  │           │  10.240.99.1 (JIT ZTA) │
└───────────┬────────────┘           └───────────┬────────────┘           └───────────┬────────────┘
            │                                    │                                    │
            └────────────────────────────────────┼────────────────────────────────────┘
                                                 │
                                                 ▼
             ┌───────────────────────────────────────────────────────────────────────┐
             │            MediLink Health Core SD-WAN Backbone (6 Hospitals)         │
             └───────┬───────────────────────────┬───────────────────────────┬───────┘
                     │                           │                           │
                     ▼                           ▼                           ▼
        ┌─────────────────────────┐ ┌─────────────────────────┐ ┌─────────────────────────┐
        │  Master Cloud SQL EMR   │ │ Medical IoT Mesh (VLAN) │ │   Clinical Workstations │
        │  10.240.12.8 (Postgres) │ │ Smart Pumps, 3T MRI, DICOM│ │ Epic Hyperspace Thin    │
        └────────────┬────────────┘ └─────────────────────────┘ └─────────────────────────┘
                     │
                     ▼
        ┌─────────────────────────┐
        │ Immutable WORM Backup   │
        │ Vault (S3 Object Lock)  │
        └─────────────────────────┘
```

---

## 1. DDoS Defense & Adaptive Traffic Inspection
- **Token-Bucket Rate Limiter:** Enforces granular limits per endpoint (e.g. `/api/patient/search` restricted to 60 req/min with +10 burst allowance).
- **Traffic Monitoring:** Real-time metrics tracking ingress req/s, legitimate clinician traffic, dropped malicious packets, bandwidth usage (Mbps), and active TCP sockets.
- **Anomaly Detection:** Continuous calculation of anomaly threat score (0–100) based on sudden packet frequency spikes, source IP entropy shift, and endpoint concentration.
- **Live Auto-Mitigation:** Automatic HTTP 429 response enforcement, dynamic IP subnet blacklisting with automatic TTL expiration, and challenge-response simulation.
- **Attack Injection Sandbox:** Built-in triggers for Layer 7 HTTP floods, SYN floods, and IoT medical telemetry exhaustion.

---

## 2. Ransomware Resilience & Disaster Recovery Engine
- **File Integrity Monitoring (FIM):** Cryptographic SHA-256 baseline hashing across all critical hospital databases (`patient_master_ehr.db`), PACS DICOM volumes (`stjude_mri_neuro_volume.dcm`), HL7 interchange streams, and controlled substance pharmacy registries.
- **Anomaly & Entropy Detection:** Scans for sudden file entropy spikes (>7.8) and unauthorized file extension modifications (`.medilock`).
- **Immutable WORM Backup Vault:** Simulates Write-Once-Read-Many (WORM) hardware retention locking conforming to HIPAA 7-year records retention regulations.
  - **Tamper Immunity Verification:** Built-in validation test where simulated adversary attempts to delete or overwrite WORM snapshots are rejected at the hardware storage controller level.
- **Automated 5-Stage Healthcare Recovery Pipeline:**
  1. **Stage 1: Containment & Network Isolation** — Air-gap compromised clinical VLANs and isolate infected hospital subnets.
  2. **Stage 2: Process Kill & Credential Revocation** — Terminate malicious encryptor PIDs and invalidate administrative Kerberos tickets.
  3. **Stage 3: Mount Immutable WORM Snapshot Vault** — Cryptographically verify Merkle root hash and mount sterile golden backup images.
  4. **Stage 4: Block-Level Data Rollback** — Reseed patient databases and DICOM PACS imaging volumes with 0 data loss.
  5. **Stage 5: Cryptographic Integrity Verification & Certification** — Recompute SHA-256 hashes against golden baseline and certify clinical operations green.

---

## 3. Third-Party Security (MSP & Biomedical Vendor Access)
- **Just-In-Time (JIT) Workflow:** Certified vendors (Siemens Healthineers, Baxter Healthcare, Nordic Consulting) submit time-bound access requests with change ticket references and clinical justification.
- **Approval & Ephemeral Credentials:** Hospital CISO approves access, generating a cryptographically random session token with strict auto-expiration countdown.
- **Granular Least-Privilege Scoping:** Access strictly confined to designated ports (e.g., Port 2762 for Siemens DICOM, Port 8443 for Baxter Smart Pumps) and designated hospital host masks.
- **Live Session Keystroke & Wiretap Logging:** Real-time monitoring of all commands and API calls executed during the vendor session.
- **Automated Scope Violation Termination:** If a vendor attempts unauthorized actions (e.g. `SELECT patient_ssn FROM patient_master_ehr` or lateral port scanning), the Zero Trust broker immediately revokes the session, terminates credentials, and sounds a critical alarm.
- **Non-Repudiation Verification:** On session termination, a cryptographically signed **Non-Repudiation Certificate** is generated featuring:
  - Full session transcript SHA-256 hash
  - Hospital private key HMAC-SHA256 signature
  - NIST SP 800-161 & HIPAA Security Rule §164.312(b) audit attestation

---

## Hospital & Facility Network Scope

| Facility Code | Name | Beds / Type | Key Clinical Specialties |
|---|---|---|---|
| **ML-CENTRAL** | MediLink Central Hospital & Level 1 Trauma Center | 620 Beds | Emergency Trauma, Cardiothoracic Surgery, ICU Alpha & Beta |
| **ML-STJUDE** | MediLink St. Jude Memorial Hospital | 380 Beds | Neurology, Orthopedics, 3T MRI Neuro-imaging |
| **ML-MERCY** | MediLink Mercy Women & Children's Pavilion | 240 Beds | Level IV NICU, Labor & Delivery, Fetal Medicine |
| **ML-METRO** | MediLink Metro General & Oncology Institute | 450 Beds | Radiation Oncology, Bone Marrow Transplant, PET/CT |
| **ML-VALLEY** | MediLink Valley Community Hospital | 180 Beds | Family Medicine, Geriatric Acute Care, Telemetry |
| **ML-HARBOR** | MediLink Harbor Emergency & Surgical Center | 210 Beds | Hyperbaric Medicine, Vascular Resuscitation, Toxicology |
| **LAB-PATH-01 - 14**| 14 Diagnostic & Pathology Laboratories | Core Diagnostics | Pathology, DNA Sequencing, Hematology, Blood Bank |

---

## Getting Started

### Prerequisites
- Node.js (v18+)
- npm

### Installation
```bash
git clone https://github.com/sheikhuzairabideen-pixel/Hospital-Management-System.git
cd Hospital-Management-System
npm install
```

### Running in Development Mode
```bash
npm run dev
```
- Client runs on `http://localhost:3000` (Vite)
- Backend Resilience Core runs on `http://localhost:5000` (Express)

### Running Production Build
```bash
npm run build
npm start
```
Open `http://localhost:5000` to interact with the full hospital cybersecurity dashboard.

---

## Standards & Regulatory Compliance
- **HIPAA Security Rule §164.312:** Technical safeguards, encryption in transit/rest, access control, and audit integrity controls.
- **NIST SP 800-161:** Cybersecurity supply chain risk management for third-party medical software and external MSPs.
- **FDA Medical Device Cybersecurity (Premarket/Postmarket):** Infusion pump fleet telemetry validation and dose error reduction system (DERS) isolation.
