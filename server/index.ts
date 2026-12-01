import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { INITIAL_HOSPITALS } from './engines/simulationData.js';
import { getDatabase, saveDatabase } from './data/store.js';
import {
  decryptField,
  encryptField,
  maskSSN,
  verifyPassword,
} from './security/crypto.js';
import {
  createSession,
  destroySession,
  requireAuth,
  requireCsrf,
  requireRole,
} from './security/authMiddleware.js';
import {
  sanitizeText,
  securityHeadersMiddleware,
  wafInspectionMiddleware,
} from './security/wafMiddleware.js';
import {
  validateAppointmentPayload,
  validateDoctorPayload,
  validateMedicalRecordPayload,
  validatePatientPayload,
  validateStaffPayload,
} from './security/validation.js';
import { getAuditLogs, logAudit, verifyAuditChain } from './security/auditLogger.js';
import {
  AppointmentRecord,
  DoctorRecord,
  MedicalRecord,
  PatientRecord,
  StaffRecord,
} from './models/hmsTypes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(securityHeadersMiddleware);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(wafInspectionMiddleware);

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || '127.0.0.1';
}

function formatPatientForClient(p: PatientRecord) {
  const decryptedSsn = p.ssnEncrypted ? decryptField(p.ssnEncrypted) : '';
  const { ssnEncrypted: _omit, ...rest } = p;
  return {
    ...rest,
    ssnMasked: decryptedSsn ? maskSSN(decryptedSsn) : '***-**-****',
    encryptedAtRest: Boolean(p.ssnEncrypted),
  };
}

function formatMedicalRecordForClient(r: MedicalRecord) {
  const { clinicalNotesEncrypted, ...rest } = r;
  return {
    ...rest,
    clinicalNotes: decryptField(clinicalNotesEncrypted),
    encryptedAtRest: Boolean(clinicalNotesEncrypted),
  };
}

// ==========================================
// 1. AUTHENTICATION & SESSION ENDPOINTS
// ==========================================

app.post('/api/auth/login', (req: Request, res: Response) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const ip = getClientIp(req);

  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }

  const db = getDatabase();
  const user = db.users.find(u => u.username.toLowerCase() === username);

  if (!user || !user.active) {
    logAudit({
      category: 'AUTH',
      severity: 'WARNING',
      actorUsername: username,
      actorRole: 'UNKNOWN',
      action: 'LOGIN_FAILED',
      resourceType: 'AUTH',
      resourceId: username,
      ipAddress: ip,
      details: 'Failed login attempt for unknown or inactive username.',
    });
    saveDatabase();
    res.status(401).json({ error: 'Invalid username or password.' });
    return;
  }

  if (user.lockedUntil && Date.now() < user.lockedUntil) {
    const remainingSec = Math.ceil((user.lockedUntil - Date.now()) / 1000);
    logAudit({
      category: 'AUTH',
      severity: 'CRITICAL',
      actorUsername: user.username,
      actorRole: user.role,
      action: 'LOGIN_BLOCKED_LOCKOUT',
      resourceType: 'AUTH',
      resourceId: user.id,
      ipAddress: ip,
      details: `Account temporarily locked due to repeated failed attempts (${remainingSec}s remaining).`,
    });
    saveDatabase();
    res.status(429).json({ error: `Account temporarily locked. Try again in ${remainingSec} seconds.` });
    return;
  }

  const valid = verifyPassword(password, user.salt, user.passwordHash);
  if (!valid) {
    user.failedAttempts = (user.failedAttempts || 0) + 1;
    if (user.failedAttempts >= 5) {
      user.lockedUntil = Date.now() + 2 * 60 * 1000;
      user.failedAttempts = 0;
    }
    logAudit({
      category: 'AUTH',
      severity: 'WARNING',
      actorUsername: user.username,
      actorRole: user.role,
      action: 'LOGIN_FAILED',
      resourceType: 'AUTH',
      resourceId: user.id,
      ipAddress: ip,
      details: 'Invalid password supplied.',
    });
    saveDatabase();
    res.status(401).json({ error: 'Invalid username or password.' });
    return;
  }

  user.failedAttempts = 0;
  user.lockedUntil = undefined;
  const session = createSession(user, res);

  logAudit({
    category: 'AUTH',
    severity: 'INFO',
    actorUsername: user.username,
    actorRole: user.role,
    action: 'LOGIN_SUCCESS',
    resourceType: 'AUTH',
    resourceId: session.id,
    ipAddress: ip,
    details: `Authenticated session established for ${user.fullName} (${user.role}).`,
  });
  saveDatabase();

  res.json({
    user: {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      department: user.department,
      facilityId: user.facilityId,
    },
    csrfToken: session.csrfToken,
  });
});

app.post('/api/auth/logout', requireAuth, requireCsrf, (req: Request, res: Response) => {
  const session = req.session!;
  logAudit({
    category: 'AUTH',
    severity: 'INFO',
    actorUsername: session.username,
    actorRole: session.role,
    action: 'LOGOUT',
    resourceType: 'AUTH',
    resourceId: session.id,
    ipAddress: getClientIp(req),
    details: `Session terminated by ${session.username}.`,
  });
  destroySession(session.id, res);
  saveDatabase();
  res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, (req: Request, res: Response) => {
  const s = req.session!;
  res.json({
    user: {
      id: s.userId,
      username: s.username,
      fullName: s.fullName,
      role: s.role,
      department: s.department,
      facilityId: s.facilityId,
    },
    csrfToken: s.csrfToken,
  });
});

// ==========================================
// 2. SYSTEM & FACILITIES OVERVIEW
// ==========================================

app.get('/api/system/facilities', requireAuth, (_req: Request, res: Response) => {
  res.json({
    hospitals: INITIAL_HOSPITALS.filter(f => f.type === 'HOSPITAL'),
    labs: INITIAL_HOSPITALS.filter(f => f.type === 'DIAGNOSTIC_LAB'),
    allFacilities: INITIAL_HOSPITALS,
  });
});

app.get('/api/system/overview', requireAuth, (_req: Request, res: Response) => {
  const db = getDatabase();
  const auditCheck = verifyAuditChain();
  const blockedCount = getAuditLogs(500).filter(l => l.category === 'SECURITY_BLOCK').length;

  res.json({
    counts: {
      patients: db.patients.length,
      criticalPatients: db.patients.filter(p => p.status === 'CRITICAL').length,
      doctors: db.doctors.length,
      activeDoctors: db.doctors.filter(d => d.status === 'ACTIVE' || d.status === 'ON_CALL').length,
      appointments: db.appointments.length,
      pendingAppointments: db.appointments.filter(a => a.status === 'SCHEDULED' || a.status === 'CHECKED_IN').length,
      staff: db.staff.length,
      onDutyStaff: db.staff.filter(s => s.status === 'ON_DUTY').length,
      medicalRecords: db.medicalRecords.length,
    },
    security: {
      encryption: 'AES-256-GCM',
      auth: 'Scrypt + HMAC-SHA256 HttpOnly Session',
      csrfProtection: 'Double-Submit + Timing-Safe Verification',
      wafActive: true,
      auditChainValid: auditCheck.valid,
      auditEntries: auditCheck.checkedCount,
      blockedThreats: blockedCount,
    },
  });
});

// ==========================================
// 3. PATIENTS CRUD
// ==========================================

app.get('/api/patients', requireAuth, requireRole('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), (req: Request, res: Response) => {
  const db = getDatabase();
  const facilityId = typeof req.query.facilityId === 'string' ? req.query.facilityId : '';
  const list = facilityId && facilityId !== 'ALL'
    ? db.patients.filter(p => p.hospitalId === facilityId)
    : db.patients;
  res.json({ patients: list.map(formatPatientForClient) });
});

app.post('/api/patients', requireAuth, requireCsrf, requireRole('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), (req: Request, res: Response) => {
  const validation = validatePatientPayload(req.body || {}, false);
  if (!validation.ok) {
    res.status(400).json({ error: validation.errors.join(' '), errors: validation.errors });
    return;
  }

  const db = getDatabase();
  const d = validation.data!;
  const now = new Date().toISOString();
  const doc = db.doctors.find(dr => dr.id === d.attendingPhysicianId);

  const newPatient: PatientRecord = {
    id: `pat-${uuidv4().slice(0, 8)}`,
    mrn: `MRN-${Math.floor(1000000 + Math.random() * 9000000)}`,
    fullName: sanitizeText(String(d.fullName)),
    dateOfBirth: String(d.dateOfBirth),
    age: Number(d.age),
    gender: d.gender as PatientRecord['gender'],
    bloodType: d.bloodType as PatientRecord['bloodType'],
    phone: sanitizeText(String(d.phone)),
    email: sanitizeText(String(d.email)),
    address: sanitizeText(String(d.address)),
    emergencyContact: sanitizeText(String(d.emergencyContact || 'On File')),
    ssnEncrypted: d.ssn ? encryptField(String(d.ssn)) : encryptField('000-00-0000'),
    hospitalId: String(d.hospitalId),
    roomNumber: sanitizeText(String(d.roomNumber)),
    attendingPhysicianId: doc ? doc.id : String(d.attendingPhysicianId || ''),
    attendingPhysicianName: doc ? doc.fullName : sanitizeText(String(d.attendingPhysicianName || 'Unassigned')),
    diagnosis: sanitizeText(String(d.diagnosis)),
    status: d.status as PatientRecord['status'],
    admissionDate: String(d.admissionDate || now.slice(0, 10)),
    vitals: (d.vitals as PatientRecord['vitals']) || { heartRate: 76, bp: '120/80', spo2: 98, temp: 36.8 },
    createdAt: now,
    updatedAt: now,
  };

  db.patients.unshift(newPatient);
  logAudit({
    category: 'CRUD',
    severity: 'INFO',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'CREATE_PATIENT',
    resourceType: 'PATIENT',
    resourceId: newPatient.id,
    ipAddress: getClientIp(req),
    details: `Created patient ${newPatient.fullName} (${newPatient.mrn}) with AES-256-GCM encrypted PII.`,
  });
  saveDatabase();

  res.status(201).json({ patient: formatPatientForClient(newPatient) });
});

app.put('/api/patients/:id', requireAuth, requireCsrf, requireRole('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), (req: Request, res: Response) => {
  const db = getDatabase();
  const idx = db.patients.findIndex(p => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Patient not found.' });
    return;
  }

  const validation = validatePatientPayload(req.body || {}, true);
  if (!validation.ok) {
    res.status(400).json({ error: validation.errors.join(' '), errors: validation.errors });
    return;
  }

  const existing = db.patients[idx];
  const d = validation.data!;
  const doc = d.attendingPhysicianId ? db.doctors.find(dr => dr.id === d.attendingPhysicianId) : undefined;

  const updated: PatientRecord = {
    ...existing,
    fullName: d.fullName !== undefined ? sanitizeText(String(d.fullName)) : existing.fullName,
    dateOfBirth: d.dateOfBirth !== undefined ? String(d.dateOfBirth) : existing.dateOfBirth,
    age: d.age !== undefined ? Number(d.age) : existing.age,
    gender: d.gender !== undefined ? (d.gender as PatientRecord['gender']) : existing.gender,
    bloodType: d.bloodType !== undefined ? (d.bloodType as PatientRecord['bloodType']) : existing.bloodType,
    phone: d.phone !== undefined ? sanitizeText(String(d.phone)) : existing.phone,
    email: d.email !== undefined ? sanitizeText(String(d.email)) : existing.email,
    address: d.address !== undefined ? sanitizeText(String(d.address)) : existing.address,
    emergencyContact: d.emergencyContact !== undefined ? sanitizeText(String(d.emergencyContact)) : existing.emergencyContact,
    ssnEncrypted: d.ssn ? encryptField(String(d.ssn)) : existing.ssnEncrypted,
    hospitalId: d.hospitalId !== undefined ? String(d.hospitalId) : existing.hospitalId,
    roomNumber: d.roomNumber !== undefined ? sanitizeText(String(d.roomNumber)) : existing.roomNumber,
    attendingPhysicianId: doc ? doc.id : (d.attendingPhysicianId !== undefined ? String(d.attendingPhysicianId) : existing.attendingPhysicianId),
    attendingPhysicianName: doc ? doc.fullName : (d.attendingPhysicianName !== undefined ? sanitizeText(String(d.attendingPhysicianName)) : existing.attendingPhysicianName),
    diagnosis: d.diagnosis !== undefined ? sanitizeText(String(d.diagnosis)) : existing.diagnosis,
    status: d.status !== undefined ? (d.status as PatientRecord['status']) : existing.status,
    admissionDate: d.admissionDate !== undefined ? String(d.admissionDate) : existing.admissionDate,
    vitals: d.vitals !== undefined ? (d.vitals as PatientRecord['vitals']) : existing.vitals,
    updatedAt: new Date().toISOString(),
  };

  db.patients[idx] = updated;
  logAudit({
    category: 'CRUD',
    severity: 'INFO',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'UPDATE_PATIENT',
    resourceType: 'PATIENT',
    resourceId: updated.id,
    ipAddress: getClientIp(req),
    details: `Updated patient record ${updated.fullName} (${updated.mrn}).`,
  });
  saveDatabase();

  res.json({ patient: formatPatientForClient(updated) });
});

app.delete('/api/patients/:id', requireAuth, requireCsrf, requireRole('ADMIN'), (req: Request, res: Response) => {
  const db = getDatabase();
  const idx = db.patients.findIndex(p => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Patient not found.' });
    return;
  }

  const [removed] = db.patients.splice(idx, 1);
  logAudit({
    category: 'CRUD',
    severity: 'WARNING',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'DELETE_PATIENT',
    resourceType: 'PATIENT',
    resourceId: removed.id,
    ipAddress: getClientIp(req),
    details: `Deleted patient ${removed.fullName} (${removed.mrn}).`,
  });
  saveDatabase();

  res.json({ success: true });
});

// ==========================================
// 4. DOCTORS CRUD
// ==========================================

app.get('/api/doctors', requireAuth, requireRole('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), (req: Request, res: Response) => {
  const db = getDatabase();
  const facilityId = typeof req.query.facilityId === 'string' ? req.query.facilityId : '';
  const list = facilityId && facilityId !== 'ALL'
    ? db.doctors.filter(d => d.hospitalId === facilityId)
    : db.doctors;
  res.json({ doctors: list });
});

app.post('/api/doctors', requireAuth, requireCsrf, requireRole('ADMIN'), (req: Request, res: Response) => {
  const validation = validateDoctorPayload(req.body || {}, false);
  if (!validation.ok) {
    res.status(400).json({ error: validation.errors.join(' '), errors: validation.errors });
    return;
  }

  const db = getDatabase();
  const d = validation.data!;
  const now = new Date().toISOString();

  const newDoctor: DoctorRecord = {
    id: `doc-${uuidv4().slice(0, 8)}`,
    npi: String(d.npi),
    fullName: sanitizeText(String(d.fullName)),
    specialty: sanitizeText(String(d.specialty)),
    department: sanitizeText(String(d.department)),
    hospitalId: String(d.hospitalId),
    phone: sanitizeText(String(d.phone)),
    email: sanitizeText(String(d.email)),
    licenseNumber: sanitizeText(String(d.licenseNumber)),
    status: d.status as DoctorRecord['status'],
    shift: sanitizeText(String(d.shift)),
    yearsExperience: Number(d.yearsExperience),
    createdAt: now,
    updatedAt: now,
  };

  db.doctors.unshift(newDoctor);
  logAudit({
    category: 'CRUD',
    severity: 'INFO',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'CREATE_DOCTOR',
    resourceType: 'DOCTOR',
    resourceId: newDoctor.id,
    ipAddress: getClientIp(req),
    details: `Registered physician ${newDoctor.fullName} (NPI: ${newDoctor.npi}).`,
  });
  saveDatabase();

  res.status(201).json({ doctor: newDoctor });
});

app.put('/api/doctors/:id', requireAuth, requireCsrf, requireRole('ADMIN', 'DOCTOR'), (req: Request, res: Response) => {
  const db = getDatabase();
  const idx = db.doctors.findIndex(dr => dr.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Doctor not found.' });
    return;
  }

  const validation = validateDoctorPayload(req.body || {}, true);
  if (!validation.ok) {
    res.status(400).json({ error: validation.errors.join(' '), errors: validation.errors });
    return;
  }

  const existing = db.doctors[idx];
  const d = validation.data!;

  const updated: DoctorRecord = {
    ...existing,
    npi: d.npi !== undefined ? String(d.npi) : existing.npi,
    fullName: d.fullName !== undefined ? sanitizeText(String(d.fullName)) : existing.fullName,
    specialty: d.specialty !== undefined ? sanitizeText(String(d.specialty)) : existing.specialty,
    department: d.department !== undefined ? sanitizeText(String(d.department)) : existing.department,
    hospitalId: d.hospitalId !== undefined ? String(d.hospitalId) : existing.hospitalId,
    phone: d.phone !== undefined ? sanitizeText(String(d.phone)) : existing.phone,
    email: d.email !== undefined ? sanitizeText(String(d.email)) : existing.email,
    licenseNumber: d.licenseNumber !== undefined ? sanitizeText(String(d.licenseNumber)) : existing.licenseNumber,
    status: d.status !== undefined ? (d.status as DoctorRecord['status']) : existing.status,
    shift: d.shift !== undefined ? sanitizeText(String(d.shift)) : existing.shift,
    yearsExperience: d.yearsExperience !== undefined ? Number(d.yearsExperience) : existing.yearsExperience,
    updatedAt: new Date().toISOString(),
  };

  db.doctors[idx] = updated;
  logAudit({
    category: 'CRUD',
    severity: 'INFO',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'UPDATE_DOCTOR',
    resourceType: 'DOCTOR',
    resourceId: updated.id,
    ipAddress: getClientIp(req),
    details: `Updated physician profile ${updated.fullName}.`,
  });
  saveDatabase();

  res.json({ doctor: updated });
});

app.delete('/api/doctors/:id', requireAuth, requireCsrf, requireRole('ADMIN'), (req: Request, res: Response) => {
  const db = getDatabase();
  const idx = db.doctors.findIndex(dr => dr.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Doctor not found.' });
    return;
  }

  const [removed] = db.doctors.splice(idx, 1);
  logAudit({
    category: 'CRUD',
    severity: 'WARNING',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'DELETE_DOCTOR',
    resourceType: 'DOCTOR',
    resourceId: removed.id,
    ipAddress: getClientIp(req),
    details: `Removed physician ${removed.fullName} (NPI: ${removed.npi}).`,
  });
  saveDatabase();

  res.json({ success: true });
});

// ==========================================
// 5. APPOINTMENTS CRUD
// ==========================================

app.get('/api/appointments', requireAuth, requireRole('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), (req: Request, res: Response) => {
  const db = getDatabase();
  const facilityId = typeof req.query.facilityId === 'string' ? req.query.facilityId : '';
  const list = facilityId && facilityId !== 'ALL'
    ? db.appointments.filter(a => a.hospitalId === facilityId)
    : db.appointments;
  res.json({ appointments: list });
});

app.post('/api/appointments', requireAuth, requireCsrf, requireRole('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), (req: Request, res: Response) => {
  const validation = validateAppointmentPayload(req.body || {}, false);
  if (!validation.ok) {
    res.status(400).json({ error: validation.errors.join(' '), errors: validation.errors });
    return;
  }

  const db = getDatabase();
  const d = validation.data!;
  const patient = db.patients.find(p => p.id === d.patientId);
  const doctor = db.doctors.find(dr => dr.id === d.doctorId);

  if (!patient || !doctor) {
    res.status(400).json({ error: 'Selected patient or doctor does not exist.' });
    return;
  }

  const now = new Date().toISOString();
  const newApt: AppointmentRecord = {
    id: `apt-${uuidv4().slice(0, 8)}`,
    appointmentCode: `APT-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    patientId: patient.id,
    patientName: patient.fullName,
    patientMrn: patient.mrn,
    doctorId: doctor.id,
    doctorName: doctor.fullName,
    hospitalId: String(d.hospitalId),
    department: sanitizeText(String(d.department)),
    scheduledAt: String(d.scheduledAt),
    durationMinutes: Number(d.durationMinutes),
    type: d.type as AppointmentRecord['type'],
    status: d.status as AppointmentRecord['status'],
    reason: sanitizeText(String(d.reason)),
    notes: sanitizeText(String(d.notes || '')),
    createdAt: now,
    updatedAt: now,
  };

  db.appointments.unshift(newApt);
  logAudit({
    category: 'CRUD',
    severity: 'INFO',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'CREATE_APPOINTMENT',
    resourceType: 'APPOINTMENT',
    resourceId: newApt.id,
    ipAddress: getClientIp(req),
    details: `Scheduled ${newApt.appointmentCode} for ${patient.fullName} with ${doctor.fullName}.`,
  });
  saveDatabase();

  res.status(201).json({ appointment: newApt });
});

app.put('/api/appointments/:id', requireAuth, requireCsrf, requireRole('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), (req: Request, res: Response) => {
  const db = getDatabase();
  const idx = db.appointments.findIndex(a => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }

  const validation = validateAppointmentPayload(req.body || {}, true);
  if (!validation.ok) {
    res.status(400).json({ error: validation.errors.join(' '), errors: validation.errors });
    return;
  }

  const existing = db.appointments[idx];
  const d = validation.data!;
  const patient = d.patientId ? db.patients.find(p => p.id === d.patientId) : undefined;
  const doctor = d.doctorId ? db.doctors.find(dr => dr.id === d.doctorId) : undefined;

  const updated: AppointmentRecord = {
    ...existing,
    patientId: patient ? patient.id : existing.patientId,
    patientName: patient ? patient.fullName : existing.patientName,
    patientMrn: patient ? patient.mrn : existing.patientMrn,
    doctorId: doctor ? doctor.id : existing.doctorId,
    doctorName: doctor ? doctor.fullName : existing.doctorName,
    hospitalId: d.hospitalId !== undefined ? String(d.hospitalId) : existing.hospitalId,
    department: d.department !== undefined ? sanitizeText(String(d.department)) : existing.department,
    scheduledAt: d.scheduledAt !== undefined ? String(d.scheduledAt) : existing.scheduledAt,
    durationMinutes: d.durationMinutes !== undefined ? Number(d.durationMinutes) : existing.durationMinutes,
    type: d.type !== undefined ? (d.type as AppointmentRecord['type']) : existing.type,
    status: d.status !== undefined ? (d.status as AppointmentRecord['status']) : existing.status,
    reason: d.reason !== undefined ? sanitizeText(String(d.reason)) : existing.reason,
    notes: d.notes !== undefined ? sanitizeText(String(d.notes)) : existing.notes,
    updatedAt: new Date().toISOString(),
  };

  db.appointments[idx] = updated;
  logAudit({
    category: 'CRUD',
    severity: 'INFO',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'UPDATE_APPOINTMENT',
    resourceType: 'APPOINTMENT',
    resourceId: updated.id,
    ipAddress: getClientIp(req),
    details: `Updated appointment ${updated.appointmentCode} (status: ${updated.status}).`,
  });
  saveDatabase();

  res.json({ appointment: updated });
});

app.delete('/api/appointments/:id', requireAuth, requireCsrf, requireRole('ADMIN', 'RECEPTIONIST'), (req: Request, res: Response) => {
  const db = getDatabase();
  const idx = db.appointments.findIndex(a => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }

  const [removed] = db.appointments.splice(idx, 1);
  logAudit({
    category: 'CRUD',
    severity: 'WARNING',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'DELETE_APPOINTMENT',
    resourceType: 'APPOINTMENT',
    resourceId: removed.id,
    ipAddress: getClientIp(req),
    details: `Deleted appointment ${removed.appointmentCode} for ${removed.patientName}.`,
  });
  saveDatabase();

  res.json({ success: true });
});

// ==========================================
// 6. STAFF CRUD
// ==========================================

app.get('/api/staff', requireAuth, requireRole('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), (req: Request, res: Response) => {
  const db = getDatabase();
  const facilityId = typeof req.query.facilityId === 'string' ? req.query.facilityId : '';
  const list = facilityId && facilityId !== 'ALL'
    ? db.staff.filter(s => s.hospitalId === facilityId)
    : db.staff;
  res.json({ staff: list });
});

app.post('/api/staff', requireAuth, requireCsrf, requireRole('ADMIN'), (req: Request, res: Response) => {
  const validation = validateStaffPayload(req.body || {}, false);
  if (!validation.ok) {
    res.status(400).json({ error: validation.errors.join(' '), errors: validation.errors });
    return;
  }

  const db = getDatabase();
  const d = validation.data!;
  const now = new Date().toISOString();

  const newStaff: StaffRecord = {
    id: `stf-${uuidv4().slice(0, 8)}`,
    employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
    fullName: sanitizeText(String(d.fullName)),
    staffRole: d.staffRole as StaffRecord['staffRole'],
    department: sanitizeText(String(d.department)),
    hospitalId: String(d.hospitalId),
    shift: d.shift as StaffRecord['shift'],
    phone: sanitizeText(String(d.phone)),
    email: sanitizeText(String(d.email)),
    status: d.status as StaffRecord['status'],
    certification: sanitizeText(String(d.certification || 'Standard Clinical Credential')),
    createdAt: now,
    updatedAt: now,
  };

  db.staff.unshift(newStaff);
  logAudit({
    category: 'CRUD',
    severity: 'INFO',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'CREATE_STAFF',
    resourceType: 'STAFF',
    resourceId: newStaff.id,
    ipAddress: getClientIp(req),
    details: `Added staff member ${newStaff.fullName} (${newStaff.staffRole}).`,
  });
  saveDatabase();

  res.status(201).json({ staffMember: newStaff });
});

app.put('/api/staff/:id', requireAuth, requireCsrf, requireRole('ADMIN'), (req: Request, res: Response) => {
  const db = getDatabase();
  const idx = db.staff.findIndex(s => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Staff member not found.' });
    return;
  }

  const validation = validateStaffPayload(req.body || {}, true);
  if (!validation.ok) {
    res.status(400).json({ error: validation.errors.join(' '), errors: validation.errors });
    return;
  }

  const existing = db.staff[idx];
  const d = validation.data!;

  const updated: StaffRecord = {
    ...existing,
    fullName: d.fullName !== undefined ? sanitizeText(String(d.fullName)) : existing.fullName,
    staffRole: d.staffRole !== undefined ? (d.staffRole as StaffRecord['staffRole']) : existing.staffRole,
    department: d.department !== undefined ? sanitizeText(String(d.department)) : existing.department,
    hospitalId: d.hospitalId !== undefined ? String(d.hospitalId) : existing.hospitalId,
    shift: d.shift !== undefined ? (d.shift as StaffRecord['shift']) : existing.shift,
    phone: d.phone !== undefined ? sanitizeText(String(d.phone)) : existing.phone,
    email: d.email !== undefined ? sanitizeText(String(d.email)) : existing.email,
    status: d.status !== undefined ? (d.status as StaffRecord['status']) : existing.status,
    certification: d.certification !== undefined ? sanitizeText(String(d.certification)) : existing.certification,
    updatedAt: new Date().toISOString(),
  };

  db.staff[idx] = updated;
  logAudit({
    category: 'CRUD',
    severity: 'INFO',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'UPDATE_STAFF',
    resourceType: 'STAFF',
    resourceId: updated.id,
    ipAddress: getClientIp(req),
    details: `Updated staff member ${updated.fullName}.`,
  });
  saveDatabase();

  res.json({ staffMember: updated });
});

app.delete('/api/staff/:id', requireAuth, requireCsrf, requireRole('ADMIN'), (req: Request, res: Response) => {
  const db = getDatabase();
  const idx = db.staff.findIndex(s => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Staff member not found.' });
    return;
  }

  const [removed] = db.staff.splice(idx, 1);
  logAudit({
    category: 'CRUD',
    severity: 'WARNING',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'DELETE_STAFF',
    resourceType: 'STAFF',
    resourceId: removed.id,
    ipAddress: getClientIp(req),
    details: `Removed staff member ${removed.fullName} (${removed.employeeId}).`,
  });
  saveDatabase();

  res.json({ success: true });
});

// ==========================================
// 7. MEDICAL RECORDS CRUD (AES-256-GCM ENCRYPTED)
// ==========================================

app.get('/api/medical-records', requireAuth, requireRole('ADMIN', 'DOCTOR', 'NURSE'), (req: Request, res: Response) => {
  const db = getDatabase();
  const facilityId = typeof req.query.facilityId === 'string' ? req.query.facilityId : '';
  const list = facilityId && facilityId !== 'ALL'
    ? db.medicalRecords.filter(r => r.hospitalId === facilityId)
    : db.medicalRecords;
  res.json({ medicalRecords: list.map(formatMedicalRecordForClient) });
});

app.post('/api/medical-records', requireAuth, requireCsrf, requireRole('ADMIN', 'DOCTOR', 'NURSE'), (req: Request, res: Response) => {
  const validation = validateMedicalRecordPayload(req.body || {}, false);
  if (!validation.ok) {
    res.status(400).json({ error: validation.errors.join(' '), errors: validation.errors });
    return;
  }

  const db = getDatabase();
  const d = validation.data!;
  const patient = db.patients.find(p => p.id === d.patientId);
  const doctor = db.doctors.find(dr => dr.id === d.doctorId);

  if (!patient || !doctor) {
    res.status(400).json({ error: 'Selected patient or doctor does not exist.' });
    return;
  }

  const now = new Date().toISOString();
  const newRecord: MedicalRecord = {
    id: `rec-${uuidv4().slice(0, 8)}`,
    recordCode: `EHR-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    patientId: patient.id,
    patientName: patient.fullName,
    patientMrn: patient.mrn,
    doctorId: doctor.id,
    doctorName: doctor.fullName,
    hospitalId: String(d.hospitalId),
    recordDate: String(d.recordDate),
    recordType: d.recordType as MedicalRecord['recordType'],
    diagnosis: sanitizeText(String(d.diagnosis)),
    icd10Code: sanitizeText(String(d.icd10Code || 'Z00.00')),
    treatmentPlan: sanitizeText(String(d.treatmentPlan)),
    clinicalNotesEncrypted: encryptField(sanitizeText(String(d.clinicalNotes))),
    confidential: Boolean(d.confidential),
    createdAt: now,
    updatedAt: now,
  };

  db.medicalRecords.unshift(newRecord);
  logAudit({
    category: 'CRUD',
    severity: 'INFO',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'CREATE_MEDICAL_RECORD',
    resourceType: 'MEDICAL_RECORD',
    resourceId: newRecord.id,
    ipAddress: getClientIp(req),
    details: `Created AES-256-GCM encrypted EHR ${newRecord.recordCode} for ${patient.fullName}.`,
  });
  saveDatabase();

  res.status(201).json({ medicalRecord: formatMedicalRecordForClient(newRecord) });
});

app.put('/api/medical-records/:id', requireAuth, requireCsrf, requireRole('ADMIN', 'DOCTOR'), (req: Request, res: Response) => {
  const db = getDatabase();
  const idx = db.medicalRecords.findIndex(r => r.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Medical record not found.' });
    return;
  }

  const validation = validateMedicalRecordPayload(req.body || {}, true);
  if (!validation.ok) {
    res.status(400).json({ error: validation.errors.join(' '), errors: validation.errors });
    return;
  }

  const existing = db.medicalRecords[idx];
  const d = validation.data!;
  const patient = d.patientId ? db.patients.find(p => p.id === d.patientId) : undefined;
  const doctor = d.doctorId ? db.doctors.find(dr => dr.id === d.doctorId) : undefined;

  const updated: MedicalRecord = {
    ...existing,
    patientId: patient ? patient.id : existing.patientId,
    patientName: patient ? patient.fullName : existing.patientName,
    patientMrn: patient ? patient.mrn : existing.patientMrn,
    doctorId: doctor ? doctor.id : existing.doctorId,
    doctorName: doctor ? doctor.fullName : existing.doctorName,
    hospitalId: d.hospitalId !== undefined ? String(d.hospitalId) : existing.hospitalId,
    recordDate: d.recordDate !== undefined ? String(d.recordDate) : existing.recordDate,
    recordType: d.recordType !== undefined ? (d.recordType as MedicalRecord['recordType']) : existing.recordType,
    diagnosis: d.diagnosis !== undefined ? sanitizeText(String(d.diagnosis)) : existing.diagnosis,
    icd10Code: d.icd10Code !== undefined ? sanitizeText(String(d.icd10Code)) : existing.icd10Code,
    treatmentPlan: d.treatmentPlan !== undefined ? sanitizeText(String(d.treatmentPlan)) : existing.treatmentPlan,
    clinicalNotesEncrypted: d.clinicalNotes !== undefined
      ? encryptField(sanitizeText(String(d.clinicalNotes)))
      : existing.clinicalNotesEncrypted,
    confidential: d.confidential !== undefined ? Boolean(d.confidential) : existing.confidential,
    updatedAt: new Date().toISOString(),
  };

  db.medicalRecords[idx] = updated;
  logAudit({
    category: 'CRUD',
    severity: 'INFO',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'UPDATE_MEDICAL_RECORD',
    resourceType: 'MEDICAL_RECORD',
    resourceId: updated.id,
    ipAddress: getClientIp(req),
    details: `Updated encrypted EHR ${updated.recordCode} for ${updated.patientName}.`,
  });
  saveDatabase();

  res.json({ medicalRecord: formatMedicalRecordForClient(updated) });
});

app.delete('/api/medical-records/:id', requireAuth, requireCsrf, requireRole('ADMIN', 'DOCTOR'), (req: Request, res: Response) => {
  const db = getDatabase();
  const idx = db.medicalRecords.findIndex(r => r.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Medical record not found.' });
    return;
  }

  const [removed] = db.medicalRecords.splice(idx, 1);
  logAudit({
    category: 'CRUD',
    severity: 'WARNING',
    actorUsername: req.session!.username,
    actorRole: req.session!.role,
    action: 'DELETE_MEDICAL_RECORD',
    resourceType: 'MEDICAL_RECORD',
    resourceId: removed.id,
    ipAddress: getClientIp(req),
    details: `Deleted EHR ${removed.recordCode} for ${removed.patientName}.`,
  });
  saveDatabase();

  res.json({ success: true });
});

// ==========================================
// 8. AUDIT LOGS (ADMIN ONLY)
// ==========================================

app.get('/api/audit-logs', requireAuth, requireRole('ADMIN'), (_req: Request, res: Response) => {
  res.json({
    logs: getAuditLogs(250),
    integrity: verifyAuditChain(),
  });
});

// Serve static frontend in production
const distPath = path.resolve(__dirname, '../dist');
app.use(express.static(distPath));

app.listen(PORT, () => {
  console.log(`\n[MEDILINK HMS SERVER] Running on http://localhost:${PORT}`);
  console.log(`[MEDILINK SECURITY] AES-256-GCM Encryption • Scrypt Auth • RBAC • CSRF • SQLi/XSS WAF • SHA-256 Audit Chain`);
});
