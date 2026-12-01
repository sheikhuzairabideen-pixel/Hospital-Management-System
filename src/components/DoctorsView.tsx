import React, { useState } from 'react';
import { Stethoscope, Search, Plus, Edit2, Trash2, X, AlertCircle } from 'lucide-react';
import { AuthUser, DoctorRecord, DoctorStatus, HospitalFacility } from '../types';
import { apiFetch } from '../api/client';

interface DoctorsViewProps {
  user: AuthUser;
  doctors: DoctorRecord[];
  facilities: HospitalFacility[];
  selectedFacility: string;
  onRefresh: () => void;
}

const DOCTOR_STATUSES: DoctorStatus[] = ['ACTIVE', 'ON_CALL', 'IN_SURGERY', 'OFF_DUTY'];

export const DoctorsView: React.FC<DoctorsViewProps> = ({
  user,
  doctors,
  facilities,
  selectedFacility,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DoctorRecord | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    npi: '',
    specialty: '',
    department: '',
    hospitalId: 'hosp-central',
    phone: '',
    email: '',
    licenseNumber: '',
    status: 'ACTIVE' as DoctorStatus,
    shift: '08:00 - 18:00',
    yearsExperience: 5,
  });

  const canCreate = user.role === 'ADMIN';
  const canEdit = user.role === 'ADMIN' || user.role === 'DOCTOR';
  const canDelete = user.role === 'ADMIN';

  const filtered = doctors.filter((d) => {
    const matchesFac = selectedFacility === 'ALL' || d.hospitalId === selectedFacility;
    const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      d.fullName.toLowerCase().includes(q) ||
      d.specialty.toLowerCase().includes(q) ||
      d.npi.includes(q);
    return matchesFac && matchesStatus && matchesSearch;
  });

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      fullName: '',
      npi: '',
      specialty: '',
      department: '',
      hospitalId: selectedFacility !== 'ALL' ? selectedFacility : (facilities[0]?.id || 'hosp-central'),
      phone: '',
      email: '',
      licenseNumber: '',
      status: 'ACTIVE',
      shift: '08:00 - 18:00',
      yearsExperience: 5,
    });
    setModalOpen(true);
  };

  const openEdit = (d: DoctorRecord) => {
    setEditing(d);
    setError('');
    setForm({
      fullName: d.fullName,
      npi: d.npi,
      specialty: d.specialty,
      department: d.department,
      hospitalId: d.hospitalId,
      phone: d.phone,
      email: d.email,
      licenseNumber: d.licenseNumber,
      status: d.status,
      shift: d.shift,
      yearsExperience: d.yearsExperience,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { ...form, yearsExperience: Number(form.yearsExperience) };
      if (editing) {
        await apiFetch(`/api/doctors/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/doctors', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save physician.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (d: DoctorRecord) => {
    if (!window.confirm(`Remove physician ${d.fullName}?`)) return;
    try {
      await apiFetch(`/api/doctors/${d.id}`, { method: 'DELETE' });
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
            <Stethoscope className="w-5 h-5 text-emerald-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Attending Physicians & Specialists Directory
              </h2>
              <p className="text-xs text-slate-500">
                Credentialed medical staff, NPI registry, shift schedules, and clinical availability
              </p>
            </div>
          </div>
          {canCreate && (
            <button
              onClick={openCreate}
              className="inline-flex items-center space-x-1.5 bg-[#0b2038] hover:bg-[#143154] text-white text-xs font-semibold px-3 py-2 rounded transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Physician</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by Name, Specialty, or NPI..."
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
              {DOCTOR_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Showing {filtered.length} of {doctors.length} physicians
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="hms-table">
            <thead>
              <tr>
                <th>Physician & NPI</th>
                <th>Specialty & Dept</th>
                <th>Facility</th>
                <th>License & Exp</th>
                <th>Contact</th>
                <th>Shift</th>
                <th>Status</th>
                {(canEdit || canDelete) && <th className="text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => {
                const hosp = facilities.find(f => f.id === d.hospitalId);
                return (
                  <tr key={d.id}>
                    <td>
                      <div className="font-bold text-slate-800">{d.fullName}</div>
                      <div className="text-[10px] font-mono text-slate-500">NPI: {d.npi}</div>
                    </td>
                    <td>
                      <div className="font-medium text-slate-800">{d.specialty}</div>
                      <div className="text-[10px] text-slate-500">{d.department}</div>
                    </td>
                    <td className="font-medium text-slate-700">{hosp?.code || d.hospitalId}</td>
                    <td>
                      <div className="font-mono text-[11px] text-slate-700">{d.licenseNumber}</div>
                      <div className="text-[10px] text-slate-500">{d.yearsExperience} yrs exp</div>
                    </td>
                    <td>
                      <div className="text-slate-700">{d.phone}</div>
                      <div className="text-[10px] text-slate-500">{d.email}</div>
                    </td>
                    <td className="font-mono text-[11px] text-slate-700">{d.shift}</td>
                    <td>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        d.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' :
                        d.status === 'ON_CALL' ? 'bg-sky-100 text-sky-800' :
                        d.status === 'IN_SURGERY' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-200 text-slate-700'
                      }`}>
                        {d.status}
                      </span>
                    </td>
                    {(canEdit || canDelete) && (
                      <td className="text-right space-x-1 whitespace-nowrap">
                        {canEdit && (
                          <button
                            onClick={() => openEdit(d)}
                            className="p-1.5 rounded hover:bg-sky-50 text-sky-700"
                            title="Edit physician"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDelete(d)}
                            className="p-1.5 rounded hover:bg-rose-50 text-rose-700"
                            title="Delete physician"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center text-slate-400 py-8">
                    No physicians match your filter criteria.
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
                {editing ? `Edit Physician: ${editing.fullName}` : 'Register Physician'}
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
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input required value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NPI (6-12 digits) *</label>
                  <input required value={form.npi} onChange={e => setForm({ ...form, npi: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5 font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Specialty *</label>
                  <input required value={form.specialty} onChange={e => setForm({ ...form, specialty: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department *</label>
                  <input required value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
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
                  <label className="block font-semibold text-slate-700 mb-1">License Number *</label>
                  <input required value={form.licenseNumber} onChange={e => setForm({ ...form, licenseNumber: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5 font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
                  <input required value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email *</label>
                  <input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status *</label>
                  <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as DoctorStatus })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {DOCTOR_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Shift *</label>
                  <input required value={form.shift} onChange={e => setForm({ ...form, shift: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Experience (yrs) *</label>
                  <input type="number" min={0} max={70} required value={form.yearsExperience} onChange={e => setForm({ ...form, yearsExperience: Number(e.target.value) })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-1.5 rounded border border-slate-300 text-slate-700">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-1.5 rounded bg-[#0b2038] text-white font-semibold disabled:opacity-60">
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Physician'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
