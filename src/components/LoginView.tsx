import React, { useState } from 'react';
import { Shield, Lock, KeyRound, AlertCircle, CheckCircle2, UserCheck } from 'lucide-react';
import { AuthUser } from '../types';
import { apiFetch, setCsrfToken } from '../api/client';

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser) => void;
}

const DEMO_ACCOUNTS = [
  { label: 'Admin / SecOps', username: 'admin', password: 'Admin@MediLink2026!', role: 'ADMIN' },
  { label: 'Physician (Dr. Vance)', username: 'dr.vance', password: 'Doctor@MediLink2026!', role: 'DOCTOR' },
  { label: 'Clinical Nurse', username: 'nurse.chen', password: 'Nurse@MediLink2026!', role: 'NURSE' },
  { label: 'Front Desk', username: 'desk.patel', password: 'Desk@MediLink2026!', role: 'RECEPTIONIST' },
];

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Admin@MediLink2026!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUser; csrfToken: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setCsrfToken(res.csrfToken);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#071526] flex flex-col justify-between">
      {/* Top Clinical Status Strip */}
      <div className="bg-[#0b2038] border-b border-[#1e3a5f] px-6 py-2 flex items-center justify-between text-xs text-slate-300">
        <div className="flex items-center space-x-3">
          <span className="font-bold tracking-wider text-white">MEDILINK HEALTH SYSTEM</span>
          <span className="text-slate-500">|</span>
          <span>Enterprise Clinical Hospital Management & EHR Portal</span>
        </div>
        <div className="flex items-center space-x-2 text-emerald-400 font-mono text-[11px]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>HIPAA §164.312 • AES-256-GCM • RBAC • WAF PROTECTED</span>
        </div>
      </div>

      {/* Main Login Card */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-5 bg-white rounded-md shadow-xl border border-slate-200 overflow-hidden">
          {/* Left Clinical Security Panel */}
          <div className="md:col-span-2 bg-[#0b2038] text-white p-6 flex flex-col justify-between border-r border-[#1e3a5f]">
            <div>
              <div className="flex items-center space-x-2.5 mb-4">
                <div className="p-2 bg-[#143154] border border-[#254d7d] rounded text-sky-400">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-base font-bold uppercase tracking-tight">MediLink Health</h1>
                  <p className="text-[11px] text-sky-300 font-mono">HMS CLINICAL SUITE v2.0</p>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed mb-5">
                Unified Hospital Management System across 6 regional hospitals and 14 diagnostic laboratories.
              </p>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-start space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="text-slate-200">Scrypt Salted Auth & HttpOnly Signed Sessions</span>
                </div>
                <div className="flex items-start space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="text-slate-200">AES-256-GCM Field Encryption for PII & EHR Notes</span>
                </div>
                <div className="flex items-start space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="text-slate-200">Active SQLi, XSS & CSRF Protection Middleware</span>
                </div>
                <div className="flex items-start space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="text-slate-200">SHA-256 Hash-Chained Tamper-Evident Audit Log</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#1e3a5f] text-[11px] text-slate-400 font-mono">
              Authorized Healthcare Personnel Only. All actions are logged and audited.
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="md:col-span-3 p-6 md:p-8">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-slate-900">Clinician & Staff Sign In</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Authenticate with your MediLink credentials to access patient, scheduling, and EHR modules.
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                <div className="relative">
                  <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. admin or dr.vance"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-sky-600 focus:border-sky-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-sky-600 focus:border-sky-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#0b2038] hover:bg-[#143154] text-white text-xs font-semibold py-2.5 px-4 rounded transition flex items-center justify-center space-x-2 disabled:opacity-60"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{loading ? 'Verifying Credentials...' : 'Sign In to Clinical Workspace'}</span>
              </button>
            </form>

            {/* Quick Role Selector for Testing RBAC */}
            <div className="mt-6 pt-4 border-t border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Demo RBAC Accounts (Click to Fill)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => {
                      setUsername(acc.username);
                      setPassword(acc.password);
                      setError('');
                    }}
                    className="text-left p-2 rounded border border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 transition"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-800">{acc.label}</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                        {acc.role}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 mt-0.5">{acc.username}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#0b2038] border-t border-[#1e3a5f] px-6 py-2 text-center text-[11px] text-slate-400">
        MediLink Health Network • Enterprise Hospital Management System
      </div>
    </div>
  );
};
