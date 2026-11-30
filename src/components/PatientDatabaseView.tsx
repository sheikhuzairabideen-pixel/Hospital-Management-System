import React, { useState } from 'react';
import { PatientRecord, HospitalFacility } from '../types';
import { Database, Search, ShieldCheck, Heart, Activity, User, Hospital, AlertCircle } from 'lucide-react';

interface PatientDatabaseViewProps {
  patients: PatientRecord[];
  facilities: HospitalFacility[];
  selectedFacility: string;
}

export const PatientDatabaseView: React.FC<PatientDatabaseViewProps> = ({
  patients,
  facilities,
  selectedFacility
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredPatients = patients.filter(p => {
    const matchesFacility = selectedFacility === 'ALL' || p.hospitalId === selectedFacility;
    const matchesSearch = 
      p.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.mrn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.diagnosis.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFacility && matchesSearch;
  });

  return (
    <div className="space-y-4">
      {/* Cloud SQL Database Security & Compliance Banner */}
      <div className="bg-white border border-slate-200 p-4 rounded shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-200 mb-3 gap-2">
          <div className="flex items-center space-x-2">
            <Database className="w-5 h-5 text-indigo-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Master Cloud SQL Patient EHR Database (PostgreSQL HA Cluster)
              </h2>
              <p className="text-xs text-slate-500">
                Authoritative HIPAA/HITECH clinical patient repository • AES-256 Column Encryption • 480,000+ Distributed EHR Encounters
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-mono bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded border border-emerald-300 font-semibold flex items-center">
              <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" />
              SQL INJECTION WAF ACTIVE
            </span>
            <span className="text-[11px] font-mono bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded border border-indigo-200">
              PostgreSQL 16.4 • TLS 1.3
            </span>
          </div>
        </div>

        {/* Search Bar & Facility Filter */}
        <div className="flex items-center justify-between">
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by Patient Name, Medical Record Number (MRN), or Diagnosis..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Showing {filteredPatients.length} of {patients.length} active inpatient records
          </span>
        </div>
      </div>

      {/* Patient EMR Records Table */}
      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="hms-table text-xs">
            <thead>
              <tr>
                <th>MRN & Patient Name</th>
                <th>Age / Sex / Blood</th>
                <th>Hospital Facility & Room</th>
                <th>Attending Physician</th>
                <th>Admitted Clinical Diagnosis</th>
                <th>Live Bedside Vitals</th>
                <th>Medical IoT Device</th>
                <th>Data Classification</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map((patient) => {
                const hosp = facilities.find(f => f.id === patient.hospitalId);
                return (
                  <tr key={patient.id}>
                    <td>
                      <div className="font-bold text-slate-800 font-sans text-xs">{patient.fullName}</div>
                      <div className="text-[10px] font-mono text-indigo-700 font-semibold">{patient.mrn}</div>
                    </td>
                    <td>
                      <span className="text-slate-700 font-medium">
                        {patient.age}y • {patient.gender} • <span className="font-bold text-rose-700">{patient.bloodType}</span>
                      </span>
                    </td>
                    <td>
                      <div className="font-medium text-slate-800">{hosp?.code || patient.hospitalId}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{patient.roomNumber}</div>
                    </td>
                    <td className="text-slate-700 max-w-[180px] truncate" title={patient.attendingPhysician}>
                      {patient.attendingPhysician}
                    </td>
                    <td className="max-w-[200px]">
                      <div className="font-medium text-slate-800 text-[11px] truncate" title={patient.diagnosis}>
                        {patient.diagnosis}
                      </div>
                      <div className="text-[10px] text-slate-400">Admitted: {patient.admissionDate}</div>
                    </td>
                    <td>
                      <div className="font-mono text-[11px] text-slate-700 space-y-0.5">
                        <div className="flex items-center space-x-1.5">
                          <Heart className="w-3 h-3 text-rose-500" />
                          <span>HR: {patient.vitals.heartRate} bpm</span>
                          <span className="text-slate-400">|</span>
                          <span>BP: {patient.vitals.bloodPressure}</span>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          SpO2: {patient.vitals.spO2}% • Temp: {patient.vitals.temperatureF}°F
                        </div>
                      </div>
                    </td>
                    <td>
                      {patient.connectedIoTDevice ? (
                        <div>
                          <div className="text-[11px] font-medium text-slate-800 truncate max-w-[160px]" title={patient.connectedIoTDevice}>
                            {patient.connectedIoTDevice}
                          </div>
                          <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-50 px-1 rounded border border-emerald-200">
                            STREAMING NORMAL
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[10px]">None</span>
                      )}
                    </td>
                    <td>
                      <span className="text-[10px] font-bold font-mono bg-indigo-50 text-indigo-800 px-1.5 py-0.5 rounded border border-indigo-200">
                        {patient.dataClassification}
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
