export type UserRole = 'ADMIN' | 'DOCTOR' | 'NURSE' | 'RECEPTIONIST';

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  department: string;
  facilityId: string;
}

export interface HospitalFacility {
  id: string;
  name: string;
  code: string;
  type: 'HOSPITAL' | 'DIAGNOSTIC_LAB';
  beds?: number;
  location: string;
  status: string;
  criticalServices: string[];
  activePatientCount: number;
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
  ssnMasked?: string;
  encryptedAtRest?: boolean;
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
  clinicalNotes: string;
  encryptedAtRest?: boolean;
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

export interface SystemOverview {
  counts: {
    patients: number;
    criticalPatients: number;
    doctors: number;
    activeDoctors: number;
    appointments: number;
    pendingAppointments: number;
    staff: number;
    onDutyStaff: number;
    medicalRecords: number;
  };
  security: {
    encryption: string;
    auth: string;
    csrfProtection: string;
    wafActive: boolean;
    auditChainValid: boolean;
    auditEntries: number;
    blockedThreats: number;
  };
}
