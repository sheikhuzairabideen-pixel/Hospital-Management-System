import {
  AppointmentStatus,
  AppointmentType,
  BloodType,
  DoctorStatus,
  MedicalRecordType,
  PatientStatus,
  StaffRole,
  StaffStatus,
} from '../models/hmsTypes.js';

const BLOOD_TYPES: BloodType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const PATIENT_STATUSES: PatientStatus[] = ['INPATIENT', 'OUTPATIENT', 'CRITICAL', 'DISCHARGED'];
const DOCTOR_STATUSES: DoctorStatus[] = ['ACTIVE', 'ON_CALL', 'IN_SURGERY', 'OFF_DUTY'];
const APPOINTMENT_TYPES: AppointmentType[] = ['CONSULTATION', 'FOLLOW_UP', 'SURGERY', 'DIAGNOSTIC', 'EMERGENCY'];
const APPOINTMENT_STATUSES: AppointmentStatus[] = ['SCHEDULED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
const STAFF_ROLES: StaffRole[] = ['NURSE', 'LAB_TECH', 'PHARMACIST', 'RECEPTIONIST', 'RADIOLOGY_TECH', 'ADMINISTRATOR'];
const STAFF_STATUSES: StaffStatus[] = ['ON_DUTY', 'ON_LEAVE', 'OFF_DUTY'];
const RECORD_TYPES: MedicalRecordType[] = [
  'PROGRESS_NOTE',
  'LAB_RESULT',
  'PRESCRIPTION',
  'IMAGING_REPORT',
  'DISCHARGE_SUMMARY',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-() ]{7,24}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}/;

export interface ValidationResult<T> {
  ok: boolean;
  errors: string[];
  data?: T;
}

function cleanStr(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function isNonEmpty(val: string, min = 1, max = 200): boolean {
  return val.length >= min && val.length <= max;
}

export function validatePatientPayload(body: Record<string, unknown>, isPartial = false): ValidationResult<Record<string, unknown>> {
  const errors: string[] = [];
  const out: Record<string, unknown> = {};

  if (!isPartial || body.fullName !== undefined) {
    const fullName = cleanStr(body.fullName);
    if (!isNonEmpty(fullName, 2, 100)) errors.push('Full name must be between 2 and 100 characters.');
    else out.fullName = fullName;
  }

  if (!isPartial || body.dateOfBirth !== undefined) {
    const dob = cleanStr(body.dateOfBirth);
    if (!DATE_RE.test(dob)) errors.push('Date of birth must be in YYYY-MM-DD format.');
    else out.dateOfBirth = dob;
  }

  if (!isPartial || body.age !== undefined) {
    const age = Number(body.age);
    if (!Number.isFinite(age) || age < 0 || age > 130) errors.push('Age must be between 0 and 130.');
    else out.age = Math.round(age);
  }

  if (!isPartial || body.gender !== undefined) {
    const gender = cleanStr(body.gender);
    if (!['M', 'F', 'Other'].includes(gender)) errors.push('Gender must be M, F, or Other.');
    else out.gender = gender;
  }

  if (!isPartial || body.bloodType !== undefined) {
    const bt = cleanStr(body.bloodType) as BloodType;
    if (!BLOOD_TYPES.includes(bt)) errors.push('Invalid blood type.');
    else out.bloodType = bt;
  }

  if (!isPartial || body.phone !== undefined) {
    const phone = cleanStr(body.phone);
    if (!PHONE_RE.test(phone)) errors.push('Phone number must be 7-24 valid characters.');
    else out.phone = phone;
  }

  if (!isPartial || body.email !== undefined) {
    const email = cleanStr(body.email);
    if (email && !EMAIL_RE.test(email)) errors.push('Invalid email address.');
    else out.email = email || 'unassigned@medilink.local';
  }

  if (!isPartial || body.address !== undefined) {
    const address = cleanStr(body.address);
    if (!isNonEmpty(address, 3, 250)) errors.push('Address must be 3-250 characters.');
    else out.address = address;
  }

  if (body.emergencyContact !== undefined) {
    const ec = cleanStr(body.emergencyContact);
    if (ec.length > 150) errors.push('Emergency contact must be under 150 characters.');
    else out.emergencyContact = ec;
  } else if (!isPartial) {
    out.emergencyContact = 'On File';
  }

  if (body.ssn !== undefined) {
    const ssn = cleanStr(body.ssn);
    if (ssn && ssn.length > 20) errors.push('SSN/National ID exceeds maximum length.');
    else if (ssn) out.ssn = ssn;
  }

  if (!isPartial || body.hospitalId !== undefined) {
    const hospitalId = cleanStr(body.hospitalId);
    if (!isNonEmpty(hospitalId, 2, 50)) errors.push('Facility ID is required.');
    else out.hospitalId = hospitalId;
  }

  if (!isPartial || body.roomNumber !== undefined) {
    const roomNumber = cleanStr(body.roomNumber);
    if (!isNonEmpty(roomNumber, 1, 40)) errors.push('Room/Unit is required.');
    else out.roomNumber = roomNumber;
  }

  if (body.attendingPhysicianId !== undefined) out.attendingPhysicianId = cleanStr(body.attendingPhysicianId);
  if (body.attendingPhysicianName !== undefined) out.attendingPhysicianName = cleanStr(body.attendingPhysicianName);

  if (!isPartial || body.diagnosis !== undefined) {
    const diagnosis = cleanStr(body.diagnosis);
    if (!isNonEmpty(diagnosis, 2, 250)) errors.push('Diagnosis must be 2-250 characters.');
    else out.diagnosis = diagnosis;
  }

  if (!isPartial || body.status !== undefined) {
    const status = cleanStr(body.status) as PatientStatus;
    if (!PATIENT_STATUSES.includes(status)) errors.push('Invalid patient status.');
    else out.status = status;
  }

  if (body.admissionDate !== undefined) {
    const ad = cleanStr(body.admissionDate);
    if (!DATE_RE.test(ad)) errors.push('Admission date must be YYYY-MM-DD.');
    else out.admissionDate = ad;
  }

  if (body.vitals && typeof body.vitals === 'object') {
    const v = body.vitals as Record<string, unknown>;
    const hr = Number(v.heartRate ?? 75);
    const spo2 = Number(v.spo2 ?? 98);
    const temp = Number(v.temp ?? 36.8);
    const bp = cleanStr(v.bp || '120/80');
    if (hr < 20 || hr > 250) errors.push('Heart rate must be 20-250 bpm.');
    if (spo2 < 50 || spo2 > 100) errors.push('SpO2 must be 50-100%.');
    if (temp < 30 || temp > 45) errors.push('Temperature must be 30-45 °C.');
    if (!/^\d{2,3}\/\d{2,3}$/.test(bp)) errors.push('Blood pressure must be in systolic/diastolic format (e.g. 120/80).');
    out.vitals = { heartRate: hr, spo2, temp, bp };
  }

  return { ok: errors.length === 0, errors, data: out };
}

export function validateDoctorPayload(body: Record<string, unknown>, isPartial = false): ValidationResult<Record<string, unknown>> {
  const errors: string[] = [];
  const out: Record<string, unknown> = {};

  if (!isPartial || body.fullName !== undefined) {
    const fullName = cleanStr(body.fullName);
    if (!isNonEmpty(fullName, 2, 100)) errors.push('Doctor full name must be 2-100 characters.');
    else out.fullName = fullName;
  }

  if (!isPartial || body.npi !== undefined) {
    const npi = cleanStr(body.npi);
    if (!/^\d{6,12}$/.test(npi)) errors.push('NPI must be 6-12 digits.');
    else out.npi = npi;
  }

  if (!isPartial || body.specialty !== undefined) {
    const specialty = cleanStr(body.specialty);
    if (!isNonEmpty(specialty, 2, 80)) errors.push('Specialty is required.');
    else out.specialty = specialty;
  }

  if (!isPartial || body.department !== undefined) {
    const department = cleanStr(body.department);
    if (!isNonEmpty(department, 2, 80)) errors.push('Department is required.');
    else out.department = department;
  }

  if (!isPartial || body.hospitalId !== undefined) {
    const hospitalId = cleanStr(body.hospitalId);
    if (!isNonEmpty(hospitalId, 2, 50)) errors.push('Facility ID is required.');
    else out.hospitalId = hospitalId;
  }

  if (!isPartial || body.phone !== undefined) {
    const phone = cleanStr(body.phone);
    if (!PHONE_RE.test(phone)) errors.push('Valid phone number is required.');
    else out.phone = phone;
  }

  if (!isPartial || body.email !== undefined) {
    const email = cleanStr(body.email);
    if (!EMAIL_RE.test(email)) errors.push('Valid email is required.');
    else out.email = email;
  }

  if (!isPartial || body.licenseNumber !== undefined) {
    const lic = cleanStr(body.licenseNumber);
    if (!isNonEmpty(lic, 3, 40)) errors.push('Medical license number is required.');
    else out.licenseNumber = lic;
  }

  if (!isPartial || body.status !== undefined) {
    const status = cleanStr(body.status) as DoctorStatus;
    if (!DOCTOR_STATUSES.includes(status)) errors.push('Invalid doctor status.');
    else out.status = status;
  }

  if (!isPartial || body.shift !== undefined) {
    const shift = cleanStr(body.shift);
    if (!isNonEmpty(shift, 2, 60)) errors.push('Shift is required.');
    else out.shift = shift;
  }

  if (!isPartial || body.yearsExperience !== undefined) {
    const yrs = Number(body.yearsExperience);
    if (!Number.isFinite(yrs) || yrs < 0 || yrs > 70) errors.push('Years of experience must be 0-70.');
    else out.yearsExperience = Math.round(yrs);
  }

  return { ok: errors.length === 0, errors, data: out };
}

export function validateAppointmentPayload(body: Record<string, unknown>, isPartial = false): ValidationResult<Record<string, unknown>> {
  const errors: string[] = [];
  const out: Record<string, unknown> = {};

  if (!isPartial || body.patientId !== undefined) {
    const patientId = cleanStr(body.patientId);
    if (!isNonEmpty(patientId, 2, 60)) errors.push('Patient selection is required.');
    else out.patientId = patientId;
  }

  if (!isPartial || body.doctorId !== undefined) {
    const doctorId = cleanStr(body.doctorId);
    if (!isNonEmpty(doctorId, 2, 60)) errors.push('Doctor selection is required.');
    else out.doctorId = doctorId;
  }

  if (!isPartial || body.hospitalId !== undefined) {
    const hospitalId = cleanStr(body.hospitalId);
    if (!isNonEmpty(hospitalId, 2, 50)) errors.push('Facility ID is required.');
    else out.hospitalId = hospitalId;
  }

  if (!isPartial || body.department !== undefined) {
    const department = cleanStr(body.department);
    if (!isNonEmpty(department, 2, 80)) errors.push('Department is required.');
    else out.department = department;
  }

  if (!isPartial || body.scheduledAt !== undefined) {
    const scheduledAt = cleanStr(body.scheduledAt);
    if (!DATE_RE.test(scheduledAt)) errors.push('Scheduled date/time must be valid ISO date.');
    else out.scheduledAt = scheduledAt;
  }

  if (!isPartial || body.durationMinutes !== undefined) {
    const dur = Number(body.durationMinutes);
    if (!Number.isFinite(dur) || dur < 5 || dur > 480) errors.push('Duration must be 5-480 minutes.');
    else out.durationMinutes = Math.round(dur);
  }

  if (!isPartial || body.type !== undefined) {
    const type = cleanStr(body.type) as AppointmentType;
    if (!APPOINTMENT_TYPES.includes(type)) errors.push('Invalid appointment type.');
    else out.type = type;
  }

  if (!isPartial || body.status !== undefined) {
    const status = cleanStr(body.status) as AppointmentStatus;
    if (!APPOINTMENT_STATUSES.includes(status)) errors.push('Invalid appointment status.');
    else out.status = status;
  }

  if (!isPartial || body.reason !== undefined) {
    const reason = cleanStr(body.reason);
    if (!isNonEmpty(reason, 2, 200)) errors.push('Reason for visit must be 2-200 characters.');
    else out.reason = reason;
  }

  if (body.notes !== undefined) {
    const notes = cleanStr(body.notes);
    if (notes.length > 1000) errors.push('Notes must be under 1000 characters.');
    else out.notes = notes;
  }

  return { ok: errors.length === 0, errors, data: out };
}

export function validateStaffPayload(body: Record<string, unknown>, isPartial = false): ValidationResult<Record<string, unknown>> {
  const errors: string[] = [];
  const out: Record<string, unknown> = {};

  if (!isPartial || body.fullName !== undefined) {
    const fullName = cleanStr(body.fullName);
    if (!isNonEmpty(fullName, 2, 100)) errors.push('Staff full name must be 2-100 characters.');
    else out.fullName = fullName;
  }

  if (!isPartial || body.staffRole !== undefined) {
    const role = cleanStr(body.staffRole) as StaffRole;
    if (!STAFF_ROLES.includes(role)) errors.push('Invalid staff role.');
    else out.staffRole = role;
  }

  if (!isPartial || body.department !== undefined) {
    const dept = cleanStr(body.department);
    if (!isNonEmpty(dept, 2, 80)) errors.push('Department is required.');
    else out.department = dept;
  }

  if (!isPartial || body.hospitalId !== undefined) {
    const hospitalId = cleanStr(body.hospitalId);
    if (!isNonEmpty(hospitalId, 2, 50)) errors.push('Facility ID is required.');
    else out.hospitalId = hospitalId;
  }

  if (!isPartial || body.shift !== undefined) {
    const shift = cleanStr(body.shift);
    if (!['DAY', 'NIGHT', 'SWING'].includes(shift)) errors.push('Shift must be DAY, NIGHT, or SWING.');
    else out.shift = shift;
  }

  if (!isPartial || body.phone !== undefined) {
    const phone = cleanStr(body.phone);
    if (!PHONE_RE.test(phone)) errors.push('Valid phone number is required.');
    else out.phone = phone;
  }

  if (!isPartial || body.email !== undefined) {
    const email = cleanStr(body.email);
    if (!EMAIL_RE.test(email)) errors.push('Valid email is required.');
    else out.email = email;
  }

  if (!isPartial || body.status !== undefined) {
    const status = cleanStr(body.status) as StaffStatus;
    if (!STAFF_STATUSES.includes(status)) errors.push('Invalid staff status.');
    else out.status = status;
  }

  if (body.certification !== undefined) {
    const cert = cleanStr(body.certification);
    if (cert.length > 100) errors.push('Certification must be under 100 characters.');
    else out.certification = cert;
  }

  return { ok: errors.length === 0, errors, data: out };
}

export function validateMedicalRecordPayload(body: Record<string, unknown>, isPartial = false): ValidationResult<Record<string, unknown>> {
  const errors: string[] = [];
  const out: Record<string, unknown> = {};

  if (!isPartial || body.patientId !== undefined) {
    const patientId = cleanStr(body.patientId);
    if (!isNonEmpty(patientId, 2, 60)) errors.push('Patient selection is required.');
    else out.patientId = patientId;
  }

  if (!isPartial || body.doctorId !== undefined) {
    const doctorId = cleanStr(body.doctorId);
    if (!isNonEmpty(doctorId, 2, 60)) errors.push('Attending doctor is required.');
    else out.doctorId = doctorId;
  }

  if (!isPartial || body.hospitalId !== undefined) {
    const hospitalId = cleanStr(body.hospitalId);
    if (!isNonEmpty(hospitalId, 2, 50)) errors.push('Facility ID is required.');
    else out.hospitalId = hospitalId;
  }

  if (!isPartial || body.recordDate !== undefined) {
    const recordDate = cleanStr(body.recordDate);
    if (!DATE_RE.test(recordDate)) errors.push('Record date must be YYYY-MM-DD.');
    else out.recordDate = recordDate;
  }

  if (!isPartial || body.recordType !== undefined) {
    const recordType = cleanStr(body.recordType) as MedicalRecordType;
    if (!RECORD_TYPES.includes(recordType)) errors.push('Invalid medical record type.');
    else out.recordType = recordType;
  }

  if (!isPartial || body.diagnosis !== undefined) {
    const diagnosis = cleanStr(body.diagnosis);
    if (!isNonEmpty(diagnosis, 2, 250)) errors.push('Diagnosis is required.');
    else out.diagnosis = diagnosis;
  }

  if (body.icd10Code !== undefined) {
    const icd = cleanStr(body.icd10Code);
    if (icd.length > 20) errors.push('ICD-10 code must be under 20 characters.');
    else out.icd10Code = icd;
  }

  if (!isPartial || body.treatmentPlan !== undefined) {
    const plan = cleanStr(body.treatmentPlan);
    if (!isNonEmpty(plan, 2, 500)) errors.push('Treatment plan must be 2-500 characters.');
    else out.treatmentPlan = plan;
  }

  if (!isPartial || body.clinicalNotes !== undefined) {
    const notes = cleanStr(body.clinicalNotes);
    if (!isNonEmpty(notes, 2, 2000)) errors.push('Clinical notes must be 2-2000 characters.');
    else out.clinicalNotes = notes;
  }

  if (body.confidential !== undefined) {
    out.confidential = Boolean(body.confidential);
  }

  return { ok: errors.length === 0, errors, data: out };
}
