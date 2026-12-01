import React, { useState } from 'react';
import { UserCog, Search, Plus, Edit2, Trash2, X, AlertCircle } from 'lucide-react';
import { AuthUser, HospitalFacility, StaffRecord, StaffRole, StaffStatus } from '../types';
import { apiFetch } from '../api/client';

interface StaffViewProps {
  user: AuthUser;
  staff: StaffRecord[];
  facilities: HospitalFacility[];
  selectedFacility: string;
  onRefresh: () => void;
}

const STAFF_ROLES: StaffRole[] = ['NURSE', 'LAB_TECH', 'PHARMACIST', 'RECEPTIONIST', 'RADIOLOGY_TECH', 'ADMINISTRATOR'];
const STAFF_STATUSES: StaffStatus[] = ['ON_DUTY', 'ON_LEAVE', 'OFF_DUTY'];

export const StaffView: React.FC<StaffViewProps> = ({
  user,
  staff,
  facilities,
  selectedFacility,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffRecord | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    staffRole: 'NURSE' as StaffRole,
    department: '',
    hospitalId: 'hosp-central',
    shift: 'DAY' as 'DAY' | 'NIGHT' | 'SWING',
    phone: '',
    email: '',
    status: 'ON_DUTY' as StaffStatus,
    certification: '',
  });

  const isAdmin = user.role === 'ADMIN';

  const filtered = staff.filter((s) => {
    const matchesFac = selectedFacility === 'ALL' || s.hospitalId === selectedFacility;
    const matchesRole = roleFilter === 'ALL' || s.staffRole === roleFilter;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      s.fullName.toLowerCase().includes(q) ||
      s.employeeId.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q);
    return matchesFac && matchesRole && matchesSearch;
  });

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      fullName: '',
      staffRole: 'NURSE',
      department: '',
      hospitalId: selectedFacility !== 'ALL' ? selectedFacility : (facilities[0]?.id || 'hosp-central'),
      shift: 'DAY',
      phone: '',
      email: '',
      status: 'ON_DUTY',
      certification: '',
    });
    setModalOpen(true);
  };

  const openEdit = (s: StaffRecord) => {
    setEditing(s);
    setError('');
    setForm({
      fullName: s.fullName,
      staffRole: s.staffRole,
      department: s.department,
      hospitalId: s.hospitalId,
      shift: s.shift,
      phone: s.phone,
      email: s.email,
      status: s.status,
      certification: s.certification,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/api/staff/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch('/api/staff', {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save staff member.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: StaffRecord) => {
    if (!window.confirm(`Remove staff member ${s.fullName} (${s.employeeId})?`)) return;
    try {
      await apiFetch(`/api/staff/${s.id}`, { method: 'DELETE' });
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
            <UserCog className="w-5 h-5 text-amber-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Hospital Clinical & Operations Staff Roster
              </h2>
              <p className="text-xs text-slate-500">
                Nursing, pharmacy, pathology, radiology, and administrative personnel management
              </p>
            </div>
          </div>
          {isAdmin && (
            <button
              onClick={openCreate}
              className="inline-flex items-center space-x-1.5 bg-[#0b2038] hover:bg-[#143154] text-white text-xs font-semibold px-3 py-2 rounded transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Staff Member</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by Name, Employee ID, or Department..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="ALL">All Roles</option>
              {STAFF_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Showing {filtered.length} of {staff.length} staff members
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="hms-table">
            <thead>
              <tr>
                <th>Employee ID & Name</th>
                <th>Role & Certification</th>
                <th>Department & Facility</th>
                <th>Shift</th>
                <th>Contact</th>
                <th>Status</th>
                {isAdmin && <th className="text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const hosp = facilities.find(f => f.id === s.hospitalId);
                return (
                  <tr key={s.id}>
                    <td>
                      <div className="font-bold text-slate-800">{s.fullName}</div>
                      <div className="text-[10px] font-mono text-indigo-700 font-semibold">{s.employeeId}</div>
                    </td>
                    <td>
                      <div className="font-semibold text-slate-700">{s.staffRole}</div>
                      <div className="text-[10px] text-slate-500">{s.certification}</div>
                    </td>
                    <td>
                      <div className="text-slate-800">{s.department}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{hosp?.code || s.hospitalId}</div>
                    </td>
                    <td className="font-mono text-[11px] text-slate-700">{s.shift}</td>
                    <td>
                      <div className="text-slate-700">{s.phone}</div>
                      <div className="text-[10px] text-slate-500">{s.email}</div>
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        s.status === 'ON_DUTY' ? 'bg-emerald-100 text-emerald-800' :
                        s.status === 'ON_LEAVE' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-200 text-slate-700'
                      }`}>
                        {s.status}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="text-right space-x-1 whitespace-nowrap">
                        <button onClick={() => openEdit(s)} className="p-1.5 rounded hover:bg-sky-50 text-sky-700" title="Edit staff">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(s)} className="p-1.5 rounded hover:bg-rose-50 text-rose-700" title="Delete staff">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-slate-400 py-8">
                    No staff members match your filter criteria.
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
                {editing ? `Edit Staff: ${editing.fullName}` : 'Add Staff Member'}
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
                  <label className="block font-semibold text-slate-700 mb-1">Role *</label>
                  <select value={form.staffRole} onChange={e => setForm({ ...form, staffRole: e.target.value as StaffRole })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {STAFF_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department *</label>
                  <input required value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Facility *</label>
                  <select value={form.hospitalId} onChange={e => setForm({ ...form, hospitalId: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {facilities.map(f => <option key={f.id} value={f.id}>{f.code} - {f.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Shift *</label>
                  <select value={form.shift} onChange={e => setForm({ ...form, shift: e.target.value as 'DAY' | 'NIGHT' | 'SWING' })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    <option value="DAY">DAY</option>
                    <option value="NIGHT">NIGHT</option>
                    <option value="SWING">SWING</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status *</label>
                  <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as StaffStatus })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {STAFF_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Certification</label>
                  <input value={form.certification} onChange={e => setForm({ ...form, certification: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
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
              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-1.5 rounded border border-slate-300 text-slate-700">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-1.5 rounded bg-[#0b2038] text-white font-semibold disabled:opacity-60">
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
