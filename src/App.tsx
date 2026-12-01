import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutGrid,
  Users,
  Stethoscope,
  Calendar,
  UserCog,
  FileHeart,
  FileText,
} from 'lucide-react';
import {
  AppointmentRecord,
  AuditLogEntry,
  AuthUser,
  DoctorRecord,
  HospitalFacility,
  MedicalRecord,
  PatientRecord,
  StaffRecord,
  SystemOverview,
} from './types';
import { apiFetch, setCsrfToken } from './api/client';
import { LoginView } from './components/LoginView';
import { Header } from './components/Header';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PatientsView } from './components/PatientsView';
import { DoctorsView } from './components/DoctorsView';
import { AppointmentsView } from './components/AppointmentsView';
import { StaffView } from './components/StaffView';
import { MedicalRecordsView } from './components/MedicalRecordsView';
import { AuditLogView } from './components/AuditLogView';

type ActiveTab =
  | 'OVERVIEW'
  | 'PATIENTS'
  | 'DOCTORS'
  | 'APPOINTMENTS'
  | 'STAFF'
  | 'MEDICAL_RECORDS'
  | 'AUDIT_LOG';

export const App: React.FC = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('OVERVIEW');
  const [selectedFacility, setSelectedFacility] = useState<string>('ALL');

  const [facilities, setFacilities] = useState<HospitalFacility[]>([]);
  const [overview, setOverview] = useState<SystemOverview | null>(null);
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [doctors, setDoctors] = useState<DoctorRecord[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [staff, setStaff] = useState<StaffRecord[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [auditIntegrity, setAuditIntegrity] = useState<{ valid: boolean; checkedCount: number }>({
    valid: true,
    checkedCount: 0,
  });

  const loadAllData = useCallback(async (currentUser: AuthUser) => {
    try {
      const requests: Promise<unknown>[] = [
        apiFetch<{ allFacilities: HospitalFacility[] }>('/api/system/facilities'),
        apiFetch<SystemOverview>('/api/system/overview'),
        apiFetch<{ patients: PatientRecord[] }>('/api/patients'),
        apiFetch<{ doctors: DoctorRecord[] }>('/api/doctors'),
        apiFetch<{ appointments: AppointmentRecord[] }>('/api/appointments'),
        apiFetch<{ staff: StaffRecord[] }>('/api/staff'),
      ];

      const canViewRecords = currentUser.role !== 'RECEPTIONIST';
      const isAdmin = currentUser.role === 'ADMIN';

      if (canViewRecords) {
        requests.push(apiFetch<{ medicalRecords: MedicalRecord[] }>('/api/medical-records'));
      }
      if (isAdmin) {
        requests.push(apiFetch<{ logs: AuditLogEntry[]; integrity: { valid: boolean; checkedCount: number } }>('/api/audit-logs'));
      }

      const results = await Promise.all(requests);
      const facRes = results[0] as { allFacilities: HospitalFacility[] };
      const ovRes = results[1] as SystemOverview;
      const patRes = results[2] as { patients: PatientRecord[] };
      const docRes = results[3] as { doctors: DoctorRecord[] };
      const aptRes = results[4] as { appointments: AppointmentRecord[] };
      const stfRes = results[5] as { staff: StaffRecord[] };

      setFacilities(facRes.allFacilities || []);
      setOverview(ovRes);
      setPatients(patRes.patients || []);
      setDoctors(docRes.doctors || []);
      setAppointments(aptRes.appointments || []);
      setStaff(stfRes.staff || []);

      let idx = 6;
      if (canViewRecords) {
        const recRes = results[idx++] as { medicalRecords: MedicalRecord[] };
        setMedicalRecords(recRes.medicalRecords || []);
      } else {
        setMedicalRecords([]);
      }

      if (isAdmin) {
        const audRes = results[idx] as { logs: AuditLogEntry[]; integrity: { valid: boolean; checkedCount: number } };
        setAuditLogs(audRes.logs || []);
        setAuditIntegrity(audRes.integrity || { valid: true, checkedCount: 0 });
      } else {
        setAuditLogs([]);
      }
    } catch (err) {
      console.error('Failed to load HMS data:', err);
    }
  }, []);

  useEffect(() => {
    apiFetch<{ user: AuthUser; csrfToken: string }>('/api/auth/me')
      .then((res) => {
        setCsrfToken(res.csrfToken);
        setUser(res.user);
        loadAllData(res.user);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setCheckingAuth(false));
  }, [loadAllData]);

  const handleLoginSuccess = (loggedInUser: AuthUser) => {
    setUser(loggedInUser);
    setActiveTab('OVERVIEW');
    loadAllData(loggedInUser);
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setUser(null);
    setCsrfToken('');
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#071526] flex items-center justify-center text-slate-300 text-xs font-mono">
        Verifying MediLink Health Clinical Session...
      </div>
    );
  }

  if (!user) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode; visible: boolean }[] = [
    { id: 'OVERVIEW', label: 'Clinical Overview', icon: <LayoutGrid className="w-4 h-4" />, visible: true },
    { id: 'PATIENTS', label: `Patients (${patients.length})`, icon: <Users className="w-4 h-4" />, visible: true },
    { id: 'DOCTORS', label: `Doctors (${doctors.length})`, icon: <Stethoscope className="w-4 h-4" />, visible: true },
    { id: 'APPOINTMENTS', label: `Appointments (${appointments.length})`, icon: <Calendar className="w-4 h-4" />, visible: true },
    { id: 'STAFF', label: `Staff (${staff.length})`, icon: <UserCog className="w-4 h-4" />, visible: true },
    {
      id: 'MEDICAL_RECORDS',
      label: `Medical Records (${medicalRecords.length})`,
      icon: <FileHeart className="w-4 h-4" />,
      visible: user.role !== 'RECEPTIONIST',
    },
    {
      id: 'AUDIT_LOG',
      label: 'Security Audit Log',
      icon: <FileText className="w-4 h-4" />,
      visible: user.role === 'ADMIN',
    },
  ];

  return (
    <div className="min-h-screen bg-[#f1f5f9] flex flex-col text-slate-900">
      <Header
        user={user}
        facilities={facilities}
        selectedFacility={selectedFacility}
        onSelectFacility={setSelectedFacility}
        overview={overview}
        onLogout={handleLogout}
      />

      {/* Clinical Navigation Bar */}
      <nav className="bg-white border-b border-slate-200 px-4 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center space-x-1 overflow-x-auto">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition whitespace-nowrap ${
                    active
                      ? 'border-[#0284c7] text-[#0b2038] bg-sky-50/60'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span className={active ? 'text-[#0284c7]' : 'text-slate-400'}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
        {activeTab === 'OVERVIEW' && (
          <OverviewDashboard
            user={user}
            overview={overview}
            patients={patients}
            appointments={appointments}
            facilities={facilities}
            selectedFacility={selectedFacility}
            onNavigate={(tab) => setActiveTab(tab)}
          />
        )}
        {activeTab === 'PATIENTS' && (
          <PatientsView
            user={user}
            patients={patients}
            doctors={doctors}
            facilities={facilities}
            selectedFacility={selectedFacility}
            onRefresh={() => loadAllData(user)}
          />
        )}
        {activeTab === 'DOCTORS' && (
          <DoctorsView
            user={user}
            doctors={doctors}
            facilities={facilities}
            selectedFacility={selectedFacility}
            onRefresh={() => loadAllData(user)}
          />
        )}
        {activeTab === 'APPOINTMENTS' && (
          <AppointmentsView
            user={user}
            appointments={appointments}
            patients={patients}
            doctors={doctors}
            facilities={facilities}
            selectedFacility={selectedFacility}
            onRefresh={() => loadAllData(user)}
          />
        )}
        {activeTab === 'STAFF' && (
          <StaffView
            user={user}
            staff={staff}
            facilities={facilities}
            selectedFacility={selectedFacility}
            onRefresh={() => loadAllData(user)}
          />
        )}
        {activeTab === 'MEDICAL_RECORDS' && user.role !== 'RECEPTIONIST' && (
          <MedicalRecordsView
            user={user}
            records={medicalRecords}
            patients={patients}
            doctors={doctors}
            facilities={facilities}
            selectedFacility={selectedFacility}
            onRefresh={() => loadAllData(user)}
          />
        )}
        {activeTab === 'AUDIT_LOG' && user.role === 'ADMIN' && (
          <AuditLogView
            logs={auditLogs}
            chainValid={auditIntegrity.valid}
            checkedCount={auditIntegrity.checkedCount}
            onRefresh={() => loadAllData(user)}
          />
        )}
      </main>
    </div>
  );
};

export default App;
