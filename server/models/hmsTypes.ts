export type UserRole = 'ADMIN' | 'DOCTOR' | 'NURSE' | 'RECEPTIONIST';

export interface UserAccount {
  id: string;
  username: string;
  passwordHash: string;
  salt: string;
  fullName: string;
  role: UserRole;
  department: string;
  facilityId: string;
  active: boolean;
  failedAttempts: number;
  lockedUntil?: number;
}

export interface SessionRecord {
  id: string;
  userId: string;
  username: string;
  fullName: string;
  role: UserRole;
  department: string;
  facilityId: string;
  csrfToken: string;
  createdAt: number;
  expiresAt: number;
  lastActiveAt: number;
}

export type PatientStatus = 'INPATIENT' | 'OUTPATIENT' | 'CRITICAL' | 'DISCHARGED';
export type BloodType = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export interface PatientRecord {
  id: string;
  mrn: string;
  fullName: string;
  dateOfBirth: string;
  age: number;
  gender: 'M' | 'F' | 'Other';
  bloodType: BloodType;
  phone: string;
  email: string;
  address: string;
  emergencyContact: string;
  ssnEncrypted: string; // Stored AES-256-GCM encrypted
  ssnMasked?: string;   // Computed on read
  hospitalId: string;
  roomNumber: string;
  attendingPhysicianId: string;
  attendingPhysicianName: string;
  diagnosis: string;
  status: PatientStatus;
  admissionDate: string;
  vitals: {
    heartRate: number;
    bp: string;
    spo2: number;
    temp: number;
  };
  createdAt: string;
  updatedAt: string;
}

export type DoctorStatus = 'ACTIVE' | 'ON_CALL' | 'IN_SURGERY' | 'OFF_DUTY';

export interface DoctorRecord {
  id: string;
  npi: string;
  fullName: string;
  specialty: string;
  department: string;
  hospitalId: string;
  phone: string;
  email: string;
  licenseNumber: string;
  status: DoctorStatus;
  shift: string;
  yearsExperience: number;
  createdAt: string;
  updatedAt: string;
}

export type AppointmentType = 'CONSULTATION' | 'FOLLOW_UP' | 'SURGERY' | 'DIAGNOSTIC' | 'EMERGENCY';
export type AppointmentStatus = 'SCHEDULED' | 'CHECKED_IN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface AppointmentRecord {
  id: string;
  appointmentCode: string;
  patientId: string;
  patientName: string;
  patientMrn: string;
  doctorId: string;
  doctorName: string;
  hospitalId: string;
  department: string;
  scheduledAt: string;
  durationMinutes: number;
  type: AppointmentType;
  status: AppointmentStatus;
  reason: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type StaffRole = 'NURSE' | 'LAB_TECH' | 'PHARMACIST' | 'RECEPTIONIST' | 'RADIOLOGY_TECH' | 'ADMINISTRATOR';
export type StaffStatus = 'ON_DUTY' | 'ON_LEAVE' | 'OFF_DUTY';

export interface StaffRecord {
  id: string;
  employeeId: string;
  fullName: string;
  staffRole: StaffRole;
  department: string;
  hospitalId: string;
  shift: 'DAY' | 'NIGHT' | 'SWING';
  phone: string;
  email: string;
  status: StaffStatus;
  certification: string;
  createdAt: string;
  updatedAt: string;
}

export type MedicalRecordType =
  | 'PROGRESS_NOTE'
  | 'LAB_RESULT'
  | 'PRESCRIPTION'
  | 'IMAGING_REPORT'
  | 'DISCHARGE_SUMMARY';

export interface MedicalRecord {
  id: string;
  recordCode: string;
  patientId: string;
  patientName: string;
  patientMrn: string;
  doctorId: string;
  doctorName: string;
  hospitalId: string;
  recordDate: string;
  recordType: MedicalRecordType;
  diagnosis: string;
  icd10Code: string;
  treatmentPlan: string;
  clinicalNotesEncrypted: string; // Stored AES-256-GCM encrypted
  clinicalNotes?: string;         // Decrypted for authorized clinical roles
  confidential: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AuditCategory = 'AUTH' | 'CRUD' | 'RBAC' | 'SECURITY_BLOCK' | 'CRYPTO';
export type AuditSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  category: AuditCategory;
  severity: AuditSeverity;
  actorUsername: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  ipAddress: string;
  details: string;
  prevHash: string;
  entryHash: string;
}
