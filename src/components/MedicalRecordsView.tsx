import React, { useState } from 'react';
import { FileHeart, Search, Plus, Edit2, Trash2, X, Lock, Eye, AlertCircle } from 'lucide-react';
import {
  AuthUser,
  DoctorRecord,
  HospitalFacility,
  MedicalRecord,
  MedicalRecordType,
  PatientRecord,
} from '../types';
import { apiFetch } from '../api/client';

interface MedicalRecordsViewProps {
  user: AuthUser;
  records: MedicalRecord[];
  patients: PatientRecord[];
  doctors: DoctorRecord[];
  facilities: HospitalFacility[];
  selectedFacility: string;
  onRefresh: () => void;
}

const RECORD_TYPES: MedicalRecordType[] = [
  'PROGRESS_NOTE',
  'LAB_RESULT',
  'PRESCRIPTION',
  'IMAGING_REPORT',
  'DISCHARGE_SUMMARY',
];

export const MedicalRecordsView: React.FC<MedicalRecordsViewProps> = ({
  user,
  records,
  patients,
  doctors,
  facilities,
  selectedFacility,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState<MedicalRecord | null>(null);
  const [editing, setEditing] = useState<MedicalRecord | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    patientId: '',
    doctorId: '',
    hospitalId: 'hosp-central',
    recordDate: new Date().toISOString().slice(0, 10),
    recordType: 'PROGRESS_NOTE' as MedicalRecordType,
    diagnosis: '',
    icd10Code: '',
    treatmentPlan: '',
    clinicalNotes: '',
    confidential: true,
  });

  const canEditOrDelete = user.role === 'ADMIN' || user.role === 'DOCTOR';

  const filtered = records.filter((r) => {
    const matchesFac = selectedFacility === 'ALL' || r.hospitalId === selectedFacility;
    const matchesType = typeFilter === 'ALL' || r.recordType === typeFilter;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      r.recordCode.toLowerCase().includes(q) ||
      r.patientName.toLowerCase().includes(q) ||
      r.diagnosis.toLowerCase().includes(q) ||
      r.icd10Code.toLowerCase().includes(q);
    return matchesFac && matchesType && matchesSearch;
  });

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      patientId: patients[0]?.id || '',
      doctorId: doctors[0]?.id || '',
      hospitalId: selectedFacility !== 'ALL' ? selectedFacility : (facilities[0]?.id || 'hosp-central'),
      recordDate: new Date().toISOString().slice(0, 10),
      recordType: 'PROGRESS_NOTE',
      diagnosis: '',
      icd10Code: '',
      treatmentPlan: '',
      clinicalNotes: '',
      confidential: true,
    });
    setModalOpen(true);
  };

  const openEdit = (r: MedicalRecord) => {
    setEditing(r);
    setError('');
    setForm({
      patientId: r.patientId,
      doctorId: r.doctorId,
      hospitalId: r.hospitalId,
      recordDate: r.recordDate,
      recordType: r.recordType,
      diagnosis: r.diagnosis,
      icd10Code: r.icd10Code,
      treatmentPlan: r.treatmentPlan,
      clinicalNotes: r.clinicalNotes,
      confidential: r.confidential,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/api/medical-records/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch('/api/medical-records', {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save medical record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r: MedicalRecord) => {
    if (!window.confirm(`Delete medical record ${r.recordCode} for ${r.patientName}?`)) return;
    try {
      await apiFetch(`/api/medical-records/${r.id}`, { method: 'DELETE' });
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
            <FileHeart className="w-5 h-5 text-rose-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Electronic Health Records (EHR) & Clinical Notes
              </h2>
              <p className="text-xs text-slate-500">
                AES-256-GCM encrypted clinical narratives • RBAC restricted to Clinical Staff (Admin, Doctor, Nurse)
              </p>
            </div>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center space-x-1.5 bg-[#0b2038] hover:bg-[#143154] text-white text-xs font-semibold px-3 py-2 rounded transition"
          >
            <Plus className="w-4 h-4" />
            <span>Create Medical Record</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by EHR Code, Patient, Diagnosis, or ICD-10..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="ALL">All Record Types</option>
              {RECORD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Showing {filtered.length} of {records.length} encrypted records
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="hms-table">
            <thead>
              <tr>
                <th>EHR Code & Date</th>
                <th>Patient</th>
                <th>Authoring Physician</th>
                <th>Type & ICD-10</th>
                <th>Diagnosis & Treatment Plan</th>
                <th>Encryption</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="font-mono text-[11px] font-semibold text-indigo-700">{r.recordCode}</div>
                    <div className="text-[10px] font-mono text-slate-500">{r.recordDate}</div>
                  </td>
                  <td>
                    <div className="font-bold text-slate-800">{r.patientName}</div>
                    <div className="text-[10px] font-mono text-slate-500">{r.patientMrn}</div>
                  </td>
                  <td className="text-slate-700">{r.doctorName}</td>
                  <td>
                    <div className="font-semibold text-slate-700">{r.recordType}</div>
                    <div className="text-[10px] font-mono text-slate-500">ICD-10: {r.icd10Code}</div>
                  </td>
                  <td className="max-w-[260px]">
                    <div className="font-medium text-slate-800 truncate" title={r.diagnosis}>{r.diagnosis}</div>
                    <div className="text-[10px] text-slate-500 truncate" title={r.treatmentPlan}>{r.treatmentPlan}</div>
                  </td>
                  <td>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <Lock className="w-2.5 h-2.5 mr-1" /> AES-256-GCM
                    </span>
                  </td>
                  <td className="text-right space-x-1 whitespace-nowrap">
                    <button onClick={() => setViewing(r)} className="p-1.5 rounded hover:bg-slate-100 text-slate-700" title="View full decrypted record">
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    {canEditOrDelete && (
                      <>
                        <button onClick={() => openEdit(r)} className="p-1.5 rounded hover:bg-sky-50 text-sky-700" title="Edit record">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(r)} className="p-1.5 rounded hover:bg-rose-50 text-rose-700" title="Delete record">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-slate-400 py-8">
                    No medical records match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Decrypted Record Modal */}
      {viewing && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md shadow-xl border border-slate-200 w-full max-w-xl">
            <div className="px-5 py-3 bg-[#0b2038] text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold uppercase tracking-wide">{viewing.recordCode} • Decrypted Clinical Narrative</h3>
              </div>
              <button onClick={() => setViewing(null)} className="text-slate-300 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded border border-slate-200">
                <div><span className="text-slate-500">Patient:</span> <strong className="text-slate-800">{viewing.patientName} ({viewing.patientMrn})</strong></div>
                <div><span className="text-slate-500">Physician:</span> <strong className="text-slate-800">{viewing.doctorName}</strong></div>
                <div><span className="text-slate-500">Type:</span> <strong className="text-slate-800">{viewing.recordType}</strong></div>
                <div><span className="text-slate-500">Date / ICD-10:</span> <strong className="text-slate-800">{viewing.recordDate} ({viewing.icd10Code})</strong></div>
              </div>
              <div>
                <div className="font-semibold text-slate-700 mb-1">Diagnosis</div>
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 text-slate-800">{viewing.diagnosis}</div>
              </div>
              <div>
                <div className="font-semibold text-slate-700 mb-1">Treatment Plan</div>
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 text-slate-800">{viewing.treatmentPlan}</div>
              </div>
              <div>
                <div className="font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Clinical Notes (Decrypted on Authorized Read)</span>
                  <span className="text-[10px] font-mono text-emerald-700">AES-256-GCM</span>
                </div>
                <div className="p-3 bg-emerald-50/40 rounded border border-emerald-200 text-slate-800 leading-relaxed">
                  {viewing.clinicalNotes}
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <button onClick={() => setViewing(null)} className="px-4 py-1.5 rounded bg-[#0b2038] text-white font-semibold">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md shadow-xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-3 bg-[#0b2038] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wide">
                {editing ? `Edit Medical Record: ${editing.recordCode}` : 'Create Encrypted Medical Record'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-300 hover:text-white"><X className="w-4 h-4" /></button>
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
                  <label className="block font-semibold text-slate-700 mb-1">Authoring Physician *</label>
                  <select required value={form.doctorId} onChange={e => setForm({ ...form, doctorId: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {doctors.map(d => <option key={d.id} value={d.id}>{d.fullName}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Facility *</label>
                  <select value={form.hospitalId} onChange={e => setForm({ ...form, hospitalId: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {facilities.map(f => <option key={f.id} value={f.id}>{f.code}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Record Type *</label>
                  <select value={form.recordType} onChange={e => setForm({ ...form, recordType: e.target.value as MedicalRecordType })} className="w-full border border-slate-300 rounded px-2.5 py-1.5">
                    {RECORD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Record Date *</label>
                  <input type="date" required value={form.recordDate} onChange={e => setForm({ ...form, recordDate: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Diagnosis *</label>
                  <input required value={form.diagnosis} onChange={e => setForm({ ...form, diagnosis: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ICD-10 Code</label>
                  <input value={form.icd10Code} onChange={e => setForm({ ...form, icd10Code: e.target.value })} placeholder="e.g. I21.4" className="w-full border border-slate-300 rounded px-2.5 py-1.5 font-mono" />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Treatment Plan *</label>
                <input required value={form.treatmentPlan} onChange={e => setForm({ ...form, treatmentPlan: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clinical Notes (Encrypted AES-256-GCM at Rest) *</label>
                <textarea required rows={3} value={form.clinicalNotes} onChange={e => setForm({ ...form, clinicalNotes: e.target.value })} className="w-full border border-slate-300 rounded px-2.5 py-1.5" />
              </div>
              <label className="flex items-center space-x-2 text-slate-700 font-medium">
                <input type="checkbox" checked={form.confidential} onChange={e => setForm({ ...form, confidential: e.target.checked })} />
                <span>Mark as Confidential Protected Health Information (PHI)</span>
              </label>
              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-1.5 rounded border border-slate-300 text-slate-700">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-1.5 rounded bg-[#0b2038] text-white font-semibold disabled:opacity-60">
                  {saving ? 'Encrypting & Saving...' : editing ? 'Save Changes' : 'Create Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
