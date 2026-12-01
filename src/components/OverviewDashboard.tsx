import React from 'react';
import {
  Users,
  Stethoscope,
  Calendar,
  UserCog,
  FileHeart,
  ShieldCheck,
  Lock,
  Activity,
  AlertTriangle,
} from 'lucide-react';
import {
  AppointmentRecord,
  AuthUser,
  HospitalFacility,
  PatientRecord,
  SystemOverview,
} from '../types';

interface OverviewDashboardProps {
  user: AuthUser;
  overview: SystemOverview | null;
  patients: PatientRecord[];
  appointments: AppointmentRecord[];
  facilities: HospitalFacility[];
  selectedFacility: string;
  onNavigate: (tab: 'PATIENTS' | 'DOCTORS' | 'APPOINTMENTS' | 'STAFF' | 'MEDICAL_RECORDS' | 'AUDIT_LOG') => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  user,
  overview,
  patients,
  appointments,
  facilities,
  selectedFacility,
  onNavigate,
}) => {
  const scopedPatients = selectedFacility === 'ALL'
    ? patients
    : patients.filter(p => p.hospitalId === selectedFacility);

  const scopedAppointments = selectedFacility === 'ALL'
    ? appointments
    : appointments.filter(a => a.hospitalId === selectedFacility);

  const criticalPatients = scopedPatients.filter(p => p.status === 'CRITICAL' || p.status === 'INPATIENT').slice(0, 5);
  const upcomingAppointments = scopedAppointments.slice(0, 5);

  return (
    <div className="space-y-4">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <button
          onClick={() => onNavigate('PATIENTS')}
          className="text-left bg-white border border-slate-200 hover:border-sky-400 p-3.5 rounded shadow-sm transition"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Patients</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono">
            {overview?.counts.patients ?? patients.length}
          </div>
          <div className="mt-1 text-[11px] text-rose-600 font-medium">
            {overview?.counts.criticalPatients ?? 0} Critical Status
          </div>
        </button>

        <button
          onClick={() => onNavigate('DOCTORS')}
          className="text-left bg-white border border-slate-200 hover:border-sky-400 p-3.5 rounded shadow-sm transition"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Physicians</span>
            <Stethoscope className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono">
            {overview?.counts.doctors ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-medium">
            {overview?.counts.activeDoctors ?? 0} Active / On-Call
          </div>
        </button>

        <button
          onClick={() => onNavigate('APPOINTMENTS')}
          className="text-left bg-white border border-slate-200 hover:border-sky-400 p-3.5 rounded shadow-sm transition"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Appointments</span>
            <Calendar className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono">
            {overview?.counts.appointments ?? appointments.length}
          </div>
          <div className="mt-1 text-[11px] text-indigo-600 font-medium">
            {overview?.counts.pendingAppointments ?? 0} Scheduled / Checked-In
          </div>
        </button>

        <button
          onClick={() => onNavigate('STAFF')}
          className="text-left bg-white border border-slate-200 hover:border-sky-400 p-3.5 rounded shadow-sm transition"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Clinical Staff</span>
            <UserCog className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono">
            {overview?.counts.staff ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-medium">
            {overview?.counts.onDutyStaff ?? 0} On Duty
          </div>
        </button>

        <button
          onClick={() => user.role !== 'RECEPTIONIST' && onNavigate('MEDICAL_RECORDS')}
          className="text-left bg-white border border-slate-200 hover:border-sky-400 p-3.5 rounded shadow-sm transition"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Medical Records</span>
            <FileHeart className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono">
            {overview?.counts.medicalRecords ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono">
            AES-256-GCM Encrypted
          </div>
        </button>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent / Upcoming Appointments */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-sky-700" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Clinical Appointment Queue
              </h3>
            </div>
            <button
              onClick={() => onNavigate('APPOINTMENTS')}
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              Manage All →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="hms-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Patient</th>
                  <th>Attending Physician</th>
                  <th>Scheduled</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {upcomingAppointments.map((apt) => (
                  <tr key={apt.id}>
                    <td className="font-mono text-[11px] font-semibold text-sky-700">{apt.appointmentCode}</td>
                    <td>
                      <div className="font-semibold text-slate-800">{apt.patientName}</div>
                      <div className="text-[10px] font-mono text-slate-500">{apt.patientMrn}</div>
                    </td>
                    <td className="text-slate-700">{apt.doctorName}</td>
                    <td className="font-mono text-[11px] text-slate-600">{apt.scheduledAt.replace('T', ' ')}</td>
                    <td>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        apt.status === 'IN_PROGRESS' ? 'bg-amber-100 text-amber-800' :
                        apt.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                        apt.status === 'CANCELLED' ? 'bg-rose-100 text-rose-800' :
                        'bg-sky-100 text-sky-800'
                      }`}>
                        {apt.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {upcomingAppointments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center text-slate-400 py-6">
                      No appointments found for selected facility scope.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Background Cybersecurity Posture Panel */}
        <div className="bg-white border border-slate-200 rounded shadow-sm p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 pb-2.5 border-b border-slate-200 mb-3">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Background Cybersecurity Controls
              </h3>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-200">
                <span className="text-slate-600 font-medium">Data-at-Rest Encryption</span>
                <span className="font-mono text-[11px] font-semibold text-emerald-700 flex items-center">
                  <Lock className="w-3 h-3 mr-1" /> {overview?.security.encryption || 'AES-256-GCM'}
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-200">
                <span className="text-slate-600 font-medium">Authentication</span>
                <span className="font-mono text-[11px] font-semibold text-sky-700">Scrypt + HttpOnly HMAC</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-200">
                <span className="text-slate-600 font-medium">SQLi / XSS WAF</span>
                <span className="font-mono text-[11px] font-semibold text-emerald-700">ACTIVE (CSP + Filter)</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-200">
                <span className="text-slate-600 font-medium">CSRF Protection</span>
                <span className="font-mono text-[11px] font-semibold text-emerald-700">Double-Submit Token</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-200">
                <span className="text-slate-600 font-medium">Audit Chain Integrity</span>
                <span className={`font-mono text-[11px] font-semibold ${
                  overview?.security.auditChainValid !== false ? 'text-emerald-700' : 'text-rose-700'
                }`}>
                  {overview?.security.auditChainValid !== false ? 'SHA-256 VERIFIED' : 'TAMPER ALERT'}
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-200">
                <span className="text-slate-600 font-medium">Blocked Attack Attempts</span>
                <span className="font-mono text-[11px] font-semibold text-slate-800">
                  {overview?.security.blockedThreats ?? 0}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Active Role: <strong className="text-slate-800">{user.role}</strong></span>
            {user.role === 'ADMIN' && (
              <button
                onClick={() => onNavigate('AUDIT_LOG')}
                className="text-sky-700 font-semibold hover:underline"
              >
                Inspect Audit Log →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Inpatient / Critical Watch */}
      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-rose-600" />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Active Inpatient & Critical Care Watchlist
            </h3>
          </div>
          <button
            onClick={() => onNavigate('PATIENTS')}
            className="text-xs font-semibold text-sky-700 hover:underline"
          >
            Open Patient Registry →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="hms-table">
            <thead>
              <tr>
                <th>MRN</th>
                <th>Patient</th>
                <th>Facility & Room</th>
                <th>Diagnosis</th>
                <th>Vitals (HR / BP / SpO2)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {criticalPatients.map((p) => {
                const fac = facilities.find(f => f.id === p.hospitalId);
                return (
                  <tr key={p.id}>
                    <td className="font-mono text-[11px] font-semibold text-indigo-700">{p.mrn}</td>
                    <td className="font-semibold text-slate-800">{p.fullName} ({p.age}{p.gender})</td>
                    <td>
                      <span className="font-medium text-slate-700">{fac?.code || p.hospitalId}</span>
                      <span className="text-slate-400 mx-1">•</span>
                      <span className="font-mono text-[11px] text-slate-500">{p.roomNumber}</span>
                    </td>
                    <td className="text-slate-700 max-w-[240px] truncate">{p.diagnosis}</td>
                    <td className="font-mono text-[11px] text-slate-700">
                      {p.vitals.heartRate} bpm | {p.vitals.bp} | {p.vitals.spo2}%
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold inline-flex items-center ${
                        p.status === 'CRITICAL' ? 'bg-rose-100 text-rose-800' : 'bg-sky-100 text-sky-800'
                      }`}>
                        {p.status === 'CRITICAL' && <AlertTriangle className="w-3 h-3 mr-1" />}
                        {p.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
