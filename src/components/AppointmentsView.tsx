import React, { useState } from 'react';
import { Calendar, Search, Plus, Edit2, Trash2, X, AlertCircle } from 'lucide-react';
import {
  AppointmentRecord,
  AppointmentStatus,
  AppointmentType,
  AuthUser,
  DoctorRecord,
  HospitalFacility,
  PatientRecord,
} from '../types';
import { apiFetch } from '../api/client';

interface AppointmentsViewProps {
  user: AuthUser;
  appointments: AppointmentRecord[];
  patients: PatientRecord[];
  doctors: DoctorRecord[];
  facilities: HospitalFacility[];
  selectedFacility: string;
  onRefresh: () => void;
}

const APT_TYPES: AppointmentType[] = ['CONSULTATION', 'FOLLOW_UP', 'SURGERY', 'DIAGNOSTIC', 'EMERGENCY'];
const APT_STATUSES: AppointmentStatus[] = ['SCHEDULED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

export const AppointmentsView: React.FC<AppointmentsViewProps> = ({
  user,
  appointments,
  patients,
  doctors,
  facilities,
  selectedFacility,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AppointmentRecord | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    patientId: '',
    doctorId: '',
    hospitalId: 'hosp-central',
    department: 'General Medicine',
    scheduledAt: `${new Date().toISOString().slice(0, 10)}T10:00`,
    durationMinutes: 30,
    type: 'CONSULTATION' as AppointmentType,
    status: 'SCHEDULED' as AppointmentStatus,
    reason: '',
    notes: '',
  });

  const canDelete = user.role === 'ADMIN' || user.role === 'RECEPTIONIST';

  const filtered = appointments.filter((a) => {
    const matchesFac = selectedFacility === 'ALL' || a.hospitalId === selectedFacility;
    const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      a.appointmentCode.toLowerCase().includes(q) ||
      a.patientName.toLowerCase().includes(q) ||
      a.doctorName.toLowerCase().includes(q) ||
      a.reason.toLowerCase().includes(q);
    return matchesFac && matchesStatus && matchesSearch;
  });

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      patientId: patients[0]?.id || '',
      doctorId: doctors[0]?.id || '',
      hospitalId: selectedFacility !== 'ALL' ? selectedFacility : (facilities[0]?.id || 'hosp-central'),
      department: doctors[0]?.department || 'General Medicine',
      scheduledAt: `${new Date().toISOString().slice(0, 10)}T10:00`,
      durationMinutes: 30,
      type: 'CONSULTATION',
      status: 'SCHEDULED',
      reason: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (a: AppointmentRecord) => {
    setEditing(a);
    setError('');
    setForm({
      patientId: a.patientId,
      doctorId: a.doctorId,
      hospitalId: a.hospitalId,
      department: a.department,
      scheduledAt: a.scheduledAt,
      durationMinutes: a.durationMinutes,
      type: a.type,
      status: a.status,
      reason: a.reason,
      notes: a.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { ...form, durationMinutes: Number(form.durationMinutes) };
      if (editing) {
        await apiFetch(`/api/appointments/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/appointments', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save appointment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (a: AppointmentRecord) => {
    if (!window.confirm(`Delete appointment ${a.appointmentCode} for ${a.patientName}?`)) return;
    try {
      await apiFetch(`/api/appointments/${a.id}`, { method: 'DELETE' });
      onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 p-4 rounded shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-200 mb-3 gap-2">
          <div className="flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-indigo-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Clinical Appointments & Procedure Scheduling
              </h2>
              <p className="text-xs text-slate-500">
                Real-time outpatient consultations, diagnostic slots, and surgical scheduling
              </p>
            </div>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center space-x-1.5 bg-[#0b2038] hover:bg-[#143154] text-white text-xs font-semibold px-3 py-2 rounded transition"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Appointment</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by Code, Patient, Physician, or Reason..."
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
              {APT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Showing {filtered.length} of {appointments.length} appointments
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="hms-table">
            <thead>
              <tr>
                <th>Code & Type</th>
                <th>Patient</th>
                <th>Physician & Dept</th>
                <th>Facility & Time</th>
                <th>Reason</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const hosp = facilities.find(f => f.id === a.hospitalId);
                return (
                  <tr key={a.id}>
                    <td>
                      <div className="font-mono text-[11px] font-semibold text-indigo-700">{a.appointmentCode}</div>
                      <div className="text-[10px] text-slate-500 font-semibold">{a.type} ({a.durationMinutes}m)</div>
                    </td>
                    <td>
                      <div className="font-bold text-slate-800">{a.patientName}</div>
                      <div className="text-[10px] font-mono text-slate-500">{a.patientMrn}</div>
                    </td>
                    <td>
                      <div className="text-slate-800 font-medium">{a.doctorName}</div>
                      <div className="text-[10px] text-slate-500">{a.department}</div>
                    </td>
                    <td>
                      <div className="font-medium text-slate-700">{hosp?.code || a.hospitalId}</div>
                      <div className="text-[10px] font-mono text-slate-500">{a.scheduledAt.replace('T', ' ')}</div>
                    </td>
                    <td className="max-w-[220px]">
                      <div className="text-slate-800 truncate" title={a.reason}>{a.reason}</div>
                      {a.notes && <div className="text-[10px] text-slate-400 truncate">{a.notes}</div>}
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        a.status === 'IN_PROGRESS' ? 'bg-amber-100 text-amber-800' :
                        a.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                        a.status === 'CANCELLED' ? 'bg-rose-100 text-rose-800' :
                        a.status === 'CHECKED_IN' ? 'bg-indigo-100 text-indigo-800' :
                        'bg-sky-100 text-sky-800'
                      }`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="text-right space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => openEdit(a)}
                        className="p-1.5 rounded hover:bg-sky-50 text-sky-700"
                        title="Edit appointment"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(a)}
                          className="p-1.5 rounded hover:bg-rose-50 text-rose-700"
                          title="Delete appointment"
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
                  <td colSpan={7} className="text-center text-slate-400 py-8">
                    No appointments match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md shadow-xl border border-slate-200 w-full max-w-xl">
            <div className="px-5 py-3 bg-[#0b2038] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wide">
                {editing ? `Edit Appointment: ${editing.appointmentCode}` : 'Schedule Appointment'}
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient *</label>
                  <select required value={form.patientId} onChange={e => setForm({ ...form, patientId: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {patients.map(p => <option key={p.id} value={p.id}>{p.fullName} ({p.mrn})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Attending Physician *</label>
                  <select required value={form.doctorId} onChange={e => setForm({ ...form, doctorId: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {doctors.map(d => <option key={d.id} value={d.id}>{d.fullName} ({d.specialty})</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Facility *</label>
                  <select value={form.hospitalId} onChange={e => setForm({ ...form, hospitalId: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {facilities.map(f => <option key={f.id} value={f.id}>{f.code} - {f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department *</label>
                  <input required value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Date & Time *</label>
                  <input type="datetime-local" required value={form.scheduledAt} onChange={e => setForm({ ...form, scheduledAt: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Duration (m) *</label>
                  <input type="number" min={5} max={480} required value={form.durationMinutes} onChange={e => setForm({ ...form, durationMinutes: Number(e.target.value) })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Type *</label>
                  <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as AppointmentType })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {APT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Reason for Visit *</label>
                  <input required value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status *</label>
                  <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as AppointmentStatus })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {APT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clinical / Scheduling Notes</label>
                <textarea rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
              </div>
              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-1.5 rounded border border-slate-300 text-slate-700">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-1.5 rounded bg-[#0b2038] text-white font-semibold disabled:opacity-60">
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Schedule Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
