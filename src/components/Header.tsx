import React from 'react';
import { Shield, Lock, ShieldCheck, LogOut, User } from 'lucide-react';
import { AuthUser, HospitalFacility, SystemOverview } from '../types';

interface HeaderProps {
  user: AuthUser;
  facilities: HospitalFacility[];
  selectedFacility: string;
  onSelectFacility: (id: string) => void;
  overview: SystemOverview | null;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  facilities,
  selectedFacility,
  onSelectFacility,
  overview,
  onLogout,
}) => {
  return (
    <header className="bg-[#0b2038] text-white border-b border-[#1e3a5f] shadow-sm select-none">
      {/* Topmost Institution Status Bar */}
      <div className="bg-[#071526] px-4 py-1 text-xs flex flex-wrap items-center justify-between border-b border-[#132d4e] text-slate-400 gap-2">
        <div className="flex items-center space-x-3">
          <span className="font-semibold text-slate-300 tracking-wider">MEDILINK HEALTH SYSTEM</span>
          <span className="text-slate-500">|</span>
          <span>Enterprise Hospital Management & EHR Suite</span>
          <span className="text-slate-500">|</span>
          <span className="text-emerald-400 flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block mr-1.5 animate-pulse" />
            HIPAA §164.312 Compliant
          </span>
        </div>
        <div className="flex items-center space-x-4 font-mono text-[11px]">
          <span>NETWORK: 6 HOSPITALS / 14 DIAGNOSTIC LABS</span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-300">
            AUDIT CHAIN: {overview?.security.auditChainValid !== false ? 'VERIFIED' : 'ALERT'} ({overview?.security.auditEntries ?? 0})
          </span>
        </div>
      </div>

      {/* Main Header Bar */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-[#143154] border border-[#254d7d] rounded text-sky-400 flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-bold tracking-tight text-white uppercase">MediLink Health</h1>
              <span className="bg-sky-950 text-sky-300 text-[10px] font-semibold px-2 py-0.5 rounded border border-sky-800">
                CLINICAL HMS
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Patients • Physicians • Appointments • Clinical Staff • Encrypted EHR
            </p>
          </div>
        </div>

        {/* Center Facility Selector */}
        <div className="flex items-center space-x-2 bg-[#122842] px-3 py-1.5 rounded border border-[#20436d]">
          <span className="text-xs text-slate-300 font-medium">FACILITY SCOPE:</span>
          <select
            value={selectedFacility}
            onChange={(e) => onSelectFacility(e.target.value)}
            className="bg-[#0b2038] text-white text-xs font-medium px-2.5 py-1 rounded border border-[#2d5687] focus:outline-none focus:ring-1 focus:ring-sky-500"
          >
            <option value="ALL">All Network Facilities (6 Hospitals + 14 Labs)</option>
            <optgroup label="Hospitals (Acute & Inpatient)">
              {facilities.filter(f => f.type === 'HOSPITAL').map(h => (
                <option key={h.id} value={h.id}>{h.code} - {h.name}</option>
              ))}
            </optgroup>
            <optgroup label="Diagnostic & Pathology Labs">
              {facilities.filter(f => f.type === 'DIAGNOSTIC_LAB').map(l => (
                <option key={l.id} value={l.id}>{l.code} - {l.name}</option>
              ))}
            </optgroup>
          </select>
        </div>

        {/* Right Security Badges & User Profile */}
        <div className="flex items-center space-x-2.5">
          <div className="hidden xl:flex items-center space-x-1.5 px-2.5 py-1 rounded border bg-[#10243d] border-[#1d4068] text-slate-300 text-xs">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>AES-256-GCM</span>
          </div>
          <div className="hidden xl:flex items-center space-x-1.5 px-2.5 py-1 rounded border bg-[#10243d] border-[#1d4068] text-slate-300 text-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
            <span>WAF + CSRF</span>
          </div>

          <div className="flex items-center space-x-2 bg-[#122842] px-2.5 py-1 rounded border border-[#20436d]">
            <User className="w-3.5 h-3.5 text-sky-300" />
            <div className="leading-tight">
              <div className="text-xs font-semibold text-white">{user.fullName}</div>
              <div className="text-[10px] font-mono text-sky-300">{user.role}</div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="flex items-center space-x-1 bg-slate-800 hover:bg-rose-700 text-slate-200 hover:text-white text-xs font-medium px-2.5 py-1.5 rounded border border-slate-600 hover:border-rose-500 transition"
            title="Sign out and terminate session"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
