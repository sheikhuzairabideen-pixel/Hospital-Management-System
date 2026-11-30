import React from 'react';
import { Shield, ShieldAlert, Activity, Database, Server, Key, AlertTriangle, PlayCircle } from 'lucide-react';
import { HospitalFacility, DDoSTrafficStats } from '../types';

interface HeaderProps {
  facilities: HospitalFacility[];
  selectedFacility: string;
  onSelectFacility: (id: string) => void;
  ddosStats: DDoSTrafficStats | null;
  ransomwareActive: boolean;
  onOpenDrillModal: () => void;
  activeIncidentsCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  facilities,
  selectedFacility,
  onSelectFacility,
  ddosStats,
  ransomwareActive,
  onOpenDrillModal,
  activeIncidentsCount
}) => {
  const currentHospital = facilities.find(f => f.id === selectedFacility);

  return (
    <header className="bg-[#0b2038] text-white border-b border-[#1e3a5f] shadow-sm select-none">
      {/* Topmost Institution Status Bar */}
      <div className="bg-[#071526] px-4 py-1 text-xs flex items-center justify-between border-b border-[#132d4e] text-slate-400">
        <div className="flex items-center space-x-4">
          <span className="font-semibold text-slate-300 tracking-wider">MEDILINK HEALTH SYSTEM</span>
          <span className="text-slate-500">|</span>
          <span>Regional Healthcare Cyber Resilience Operations Center (C-SOC)</span>
          <span className="text-slate-500">|</span>
          <span className="text-emerald-400 flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block mr-1.5 animate-pulse"></span>
            HIPAA Security Rule §164.312 Compliant
          </span>
        </div>
        <div className="flex items-center space-x-4 font-mono text-[11px]">
          <span>NETWORK: 6 HOSPITALS / 14 DIAGNOSTIC LABS</span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-300">SYSTEM TIME (UTC-5): {new Date().toLocaleTimeString()}</span>
        </div>
      </div>

      {/* Main Header Bar */}
      <div className="px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-[#143154] border border-[#254d7d] rounded text-sky-400 flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-bold tracking-tight text-white uppercase">MediLink Health</h1>
              <span className="bg-sky-950 text-sky-300 text-[10px] font-semibold px-2 py-0.5 rounded border border-sky-800">
                CYBER RESILIENCE SUITE
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Distributed Hospital Infrastructure • DDoS Protection • Ransomware FIM & WORM • JIT Access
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

        {/* Right Status Badges & Drill Button */}
        <div className="flex items-center space-x-3">
          {/* Edge DDoS indicator */}
          <div className={`px-2.5 py-1 rounded border text-xs flex items-center space-x-1.5 ${
            ddosStats?.mitigationActive 
              ? 'bg-rose-950/80 border-rose-700 text-rose-300 animate-pulse'
              : 'bg-[#10243d] border-[#1d4068] text-slate-300'
          }`}>
            <Activity className="w-3.5 h-3.5" />
            <span>WAF / DDOS:</span>
            <span className={`font-semibold ${ddosStats?.mitigationActive ? 'text-rose-400' : 'text-emerald-400'}`}>
              {ddosStats?.mitigationActive ? 'MITIGATING' : 'PROTECTED'}
            </span>
          </div>

          {/* FIM / Ransomware indicator */}
          <div className={`px-2.5 py-1 rounded border text-xs flex items-center space-x-1.5 ${
            ransomwareActive
              ? 'bg-rose-950/80 border-rose-700 text-rose-300 animate-pulse'
              : 'bg-[#10243d] border-[#1d4068] text-slate-300'
          }`}>
            <Database className="w-3.5 h-3.5" />
            <span>EMR / FIM:</span>
            <span className={`font-semibold ${ransomwareActive ? 'text-rose-400' : 'text-emerald-400'}`}>
              {ransomwareActive ? 'INTEGRITY ALERT' : 'HASHES MATCH'}
            </span>
          </div>

          {/* Drill Launcher CTA */}
          <button
            onClick={onOpenDrillModal}
            className="flex items-center space-x-1.5 bg-rose-700 hover:bg-rose-600 active:bg-rose-800 text-white text-xs font-semibold px-3 py-1.5 rounded transition shadow-sm border border-rose-500"
          >
            <PlayCircle className="w-4 h-4" />
            <span>SIMULATE ATTACK DRILL</span>
          </button>
        </div>
      </div>
    </header>
  );
};
