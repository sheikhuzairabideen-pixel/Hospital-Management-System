import React, { useState } from 'react';
import {
  Users,
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  Lock,
  Heart,
  AlertCircle,
} from 'lucide-react';
import {
  AuthUser,
  BloodType,
  DoctorRecord,
  HospitalFacility,
  PatientRecord,
  PatientStatus,
} from '../types';
import { apiFetch } from '../api/client';

interface PatientsViewProps {
  user: AuthUser;
  patients: PatientRecord[];
  doctors: DoctorRecord[];
  facilities: HospitalFacility[];
  selectedFacility: string;
  onRefresh: () => void;
}

const BLOOD_TYPES: BloodType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const STATUSES: PatientStatus[] = ['INPATIENT', 'OUTPATIENT', 'CRITICAL', 'DISCHARGED'];

export const PatientsView: React.FC<PatientsViewProps> = ({
  user,
  patients,
  doctors,
  facilities,
  selectedFacility,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PatientRecord | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    dateOfBirth: '1985-01-15',
    age: 41,
    gender: 'M' as 'M' | 'F' | 'Other',
    bloodType: 'O+' as BloodType,
    phone: '',
    email: '',
    address: '',
    emergencyContact: '',
    ssn: '',
    hospitalId: 'hosp-central',
    roomNumber: 'WARD-101',
    attendingPhysicianId: '',
    diagnosis: '',
    status: 'INPATIENT' as PatientStatus,
    admissionDate: new Date().toISOString().slice(0, 10),
    heartRate: 76,
    bp: '120/80',
    spo2: 98,
    temp: 36.8,
  });

  const filtered = patients.filter((p) => {
    const matchesFacility = selectedFacility === 'ALL' || p.hospitalId === selectedFacility;
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      p.fullName.toLowerCase().includes(q) ||
      p.mrn.toLowerCase().includes(q) ||
      p.diagnosis.toLowerCase().includes(q);
    return matchesFacility && matchesStatus && matchesSearch;
  });

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      fullName: '',
      dateOfBirth: '1985-01-15',
      age: 41,
      gender: 'M',
      bloodType: 'O+',
      phone: '',
      email: '',
      address: '',
      emergencyContact: '',
      ssn: '',
      hospitalId: selectedFacility !== 'ALL' ? selectedFacility : (facilities[0]?.id || 'hosp-central'),
      roomNumber: 'WARD-101',
      attendingPhysicianId: doctors[0]?.id || '',
      diagnosis: '',
      status: 'INPATIENT',
      admissionDate: new Date().toISOString().slice(0, 10),
      heartRate: 76,
      bp: '120/80',
      spo2: 98,
      temp: 36.8,
    });
    setModalOpen(true);
  };

  const openEdit = (p: PatientRecord) => {
    setEditing(p);
    setError('');
    setForm({
      fullName: p.fullName,
      dateOfBirth: p.dateOfBirth,
      age: p.age,
      gender: p.gender,
      bloodType: p.bloodType,
      phone: p.phone,
      email: p.email,
      address: p.address,
      emergencyContact: p.emergencyContact,
      ssn: '',
      hospitalId: p.hospitalId,
      roomNumber: p.roomNumber,
      attendingPhysicianId: p.attendingPhysicianId,
      diagnosis: p.diagnosis,
      status: p.status,
      admissionDate: p.admissionDate,
      heartRate: p.vitals.heartRate,
      bp: p.vitals.bp,
      spo2: p.vitals.spo2,
      temp: p.vitals.temp,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName,
        dateOfBirth: form.dateOfBirth,
        age: Number(form.age),
        gender: form.gender,
        bloodType: form.bloodType,
        phone: form.phone,
        email: form.email,
        address: form.address,
        emergencyContact: form.emergencyContact,
        ...(form.ssn ? { ssn: form.ssn } : {}),
        hospitalId: form.hospitalId,
        roomNumber: form.roomNumber,
        attendingPhysicianId: form.attendingPhysicianId,
        diagnosis: form.diagnosis,
        status: form.status,
        admissionDate: form.admissionDate,
        vitals: {
          heartRate: Number(form.heartRate),
          bp: form.bp,
          spo2: Number(form.spo2),
          temp: Number(form.temp),
        },
      };

      if (editing) {
        await apiFetch(`/api/patients/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/patients', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save patient.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: PatientRecord) => {
    if (!window.confirm(`Delete patient ${p.fullName} (${p.mrn})? This action is audited.`)) return;
    try {
      await apiFetch(`/api/patients/${p.id}`, { method: 'DELETE' });
      onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="bg-white border border-slate-200 p-4 rounded shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-200 mb-3 gap-2">
          <div className="flex items-center space-x-2">
            <Users className="w-5 h-5 text-sky-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Patient Registry & Clinical Admissions
              </h2>
              <p className="text-xs text-slate-500">
                Full CRUD patient management • SSN/National ID encrypted at rest with AES-256-GCM
              </p>
            </div>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center space-x-1.5 bg-[#0b2038] hover:bg-[#143154] text-white text-xs font-semibold px-3 py-2 rounded transition"
          >
            <Plus className="w-4 h-4" />
            <span>Admit / Register Patient</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by Name, MRN, or Diagnosis..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="ALL">All Statuses</option>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Showing {filtered.length} of {patients.length} patients
          </span>
        </div>
      </div>

      {/* Dense Clinical Table */}
      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="hms-table">
            <thead>
              <tr>
                <th>MRN & Patient Name</th>
                <th>Demographics & PII</th>
                <th>Facility & Room</th>
                <th>Attending Physician</th>
                <th>Diagnosis</th>
                <th>Bedside Vitals</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const hosp = facilities.find(f => f.id === p.hospitalId);
                return (
                  <tr key={p.id}>
                    <td>
                      <div className="font-bold text-slate-800">{p.fullName}</div>
                      <div className="text-[10px] font-mono text-indigo-700 font-semibold">{p.mrn}</div>
                    </td>
                    <td>
                      <div className="text-slate-700 font-medium">
                        {p.age}y • {p.gender} • <span className="font-bold text-rose-700">{p.bloodType}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 flex items-center">
                        <Lock className="w-2.5 h-2.5 mr-1 text-emerald-600" />
                        SSN: {p.ssnMasked || '***-**-****'}
                      </div>
                    </td>
                    <td>
                      <div className="font-medium text-slate-800">{hosp?.code || p.hospitalId}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{p.roomNumber}</div>
                    </td>
                    <td className="text-slate-700 max-w-[160px] truncate">{p.attendingPhysicianName}</td>
                    <td className="max-w-[200px]">
                      <div className="font-medium text-slate-800 truncate" title={p.diagnosis}>{p.diagnosis}</div>
                      <div className="text-[10px] text-slate-400">Admitted: {p.admissionDate}</div>
                    </td>
                    <td>
                      <div className="font-mono text-[11px] text-slate-700 flex items-center space-x-1.5">
                        <Heart className="w-3 h-3 text-rose-500" />
                        <span>{p.vitals.heartRate} | {p.vitals.bp} | {p.vitals.spo2}%</span>
                      </div>
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        p.status === 'CRITICAL' ? 'bg-rose-100 text-rose-800' :
                        p.status === 'INPATIENT' ? 'bg-sky-100 text-sky-800' :
                        p.status === 'OUTPATIENT' ? 'bg-amber-100 text-amber-800' :
                        'bg-emerald-100 text-emerald-800'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="text-right space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => openEdit(p)}
                        className="p-1.5 rounded hover:bg-sky-50 text-sky-700 border border-transparent hover:border-sky-200"
                        title="Edit patient"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {user.role === 'ADMIN' && (
                        <button
                          onClick={() => handleDelete(p)}
                          className="p-1.5 rounded hover:bg-rose-50 text-rose-700 border border-transparent hover:border-rose-200"
                          title="Delete patient (Admin only)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center text-slate-400 py-8">
                    No patient records match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-3 bg-[#0b2038] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wide">
                {editing ? `Edit Patient: ${editing.fullName}` : 'Register New Patient'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3 text-xs">
              {error && (
                <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-700 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Age *</label>
                  <input
                    type="number"
                    min={0}
                    max={130}
                    required
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender *</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value as 'M' | 'F' | 'Other' })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  >
                    <option value="M">M</option>
                    <option value="F">F</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Blood Type *</label>
                  <select
                    value={form.bloodType}
                    onChange={(e) => setForm({ ...form, bloodType: e.target.value as BloodType })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  >
                    {BLOOD_TYPES.map(bt => <option key={bt} value={bt}>{bt}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status *</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as PatientStatus })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  >
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="555-231-4401"
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    SSN / National ID {editing ? '(Leave blank to keep)' : ''}
                  </label>
                  <input
                    value={form.ssn}
                    onChange={(e) => setForm({ ...form, ssn: e.target.value })}
                    placeholder="Encrypted AES-256-GCM"
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Address *</label>
                  <input
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Emergency Contact</label>
                  <input
                    value={form.emergencyContact}
                    onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Facility *</label>
                  <select
                    value={form.hospitalId}
                    onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  >
                    {facilities.map(f => (
                      <option key={f.id} value={f.id}>{f.code} - {f.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Room / Unit *</label>
                  <input
                    required
                    value={form.roomNumber}
                    onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Attending Physician</label>
                  <select
                    value={form.attendingPhysicianId}
                    onChange={(e) => setForm({ ...form, attendingPhysicianId: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  >
                    <option value="">-- Select Physician --</option>
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>{d.fullName} ({d.specialty})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Primary Diagnosis *</label>
                <input
                  required
                  value={form.diagnosis}
                  onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                />
              </div>

              <div className="grid grid-cols-4 gap-3 bg-slate-50 p-3 rounded border border-slate-200">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">HR (bpm)</label>
                  <input
                    type="number"
                    value={form.heartRate}
                    onChange={(e) => setForm({ ...form, heartRate: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded px-2 py-1"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">BP (mmHg)</label>
                  <input
                    value={form.bp}
                    onChange={(e) => setForm({ ...form, bp: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2 py-1"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">SpO2 (%)</label>
                  <input
                    type="number"
                    value={form.spo2}
                    onChange={(e) => setForm({ ...form, spo2: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded px-2 py-1"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Temp (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.temp}
                    onChange={(e) => setForm({ ...form, temp: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded px-2 py-1"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-1.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded bg-[#0b2038] hover:bg-[#143154] text-white font-semibold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Register Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
