import React, { useState, useMemo } from 'react';
import { 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  Key, 
  Sparkles, 
  Camera, 
  ShieldCheck,
  GraduationCap
} from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';
import { INITIAL_USERS } from '../data/initialData';
import { User } from '../types';

interface LoginViewProps {
  onLogin: (
    email: string, 
    pass: string, 
    remember: boolean, 
    securityPasscode?: string, 
    portalType?: 'admin' | 'guru'
  ) => Promise<{ success: boolean; message: string }>;
  onGoogleLogin?: () => Promise<{ success: boolean; message: string }>;
  onOpenTestAccounts: () => void;
  onOpenLogoManager?: () => void;
  onOpenResetPassword?: (user?: User) => void;
  onOpenResetModal?: () => void;
  onOpenShareApp?: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  pendingScanClass?: string | null;
  onSetPendingScanClass?: (className: string) => void;
  users?: User[];
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  onGoogleLogin,
  onOpenLogoManager,
  onOpenResetPassword,
  onShowToast,
  pendingScanClass,
  users = INITIAL_USERS
}) => {
  const [showEmergencyLogin, setShowEmergencyLogin] = useState(false);
  const [activePanel, setActivePanel] = useState<'admin' | 'guru'>('guru');

  // Admin Panel states (emergency/offline fallback only)
  const [adminIdentifier, setAdminIdentifier] = useState('g-77263791@moe-dl.edu.my');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  // Other Users / Guru Panel states (emergency/offline fallback only)
  const [guruIdentifier, setGuruIdentifier] = useState('');
  const [guruPassword, setGuruPassword] = useState('');
  const [showGuruPassword, setShowGuruPassword] = useState(false);

  // General states
  const [isFormLoading, setIsFormLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [rememberMe] = useState(true);

  const activeUsers = users && users.length > 0 ? users : INITIAL_USERS;

  const adminUsers = useMemo(() => {
    return activeUsers.filter(u =>
      u.role === 'admin' ||
      u.role === 'pentadbir' ||
      u.role === 'penyelaras'
    );
  }, [activeUsers]);

  const handleAdminSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError(null);

    const targetEmail = (adminIdentifier || '').trim() || 'g-77263791@moe-dl.edu.my';
    const targetPass = (adminPassword || '').trim();
    if (!targetPass) {
      const msg = 'Sila masukkan kata laluan pentadbir (lalai: #2027).';
      setFormError(msg);
      onShowToast(msg, 'warning');
      return;
    }

    setIsFormLoading(true);
    try {
      const res = await onLogin(targetEmail, targetPass, rememberMe, targetPass, 'admin');
      if (res.success) {
        onShowToast(res.message, 'success');
      } else {
        setFormError(res.message);
        onShowToast(res.message, 'error');
      }
    } finally {
      setIsFormLoading(false);
    }
  };

  const handleGuruSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError(null);

    const targetEmail = (guruIdentifier || '').trim();
    if (!targetEmail) {
      const msg = 'Sila pilih nama anda atau masukkan ID DELIMa / emel dahulu.';
      setFormError(msg);
      onShowToast(msg, 'warning');
      return;
    }

    const targetPass = (guruPassword || '').trim() || 'XBA6019';

    setIsFormLoading(true);
    try {
      const res = await onLogin(targetEmail, targetPass, rememberMe, undefined, 'guru');
      if (res.success) {
        onShowToast(res.message, 'success');
      } else {
        setFormError(res.message);
        onShowToast(res.message, 'error');
      }
    } finally {
      setIsFormLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-3 sm:p-6 py-6 sm:py-10 bg-gradient-to-br from-[#120204] via-[#3b0912] to-[#120204] relative overflow-y-auto">
      {/* Background aesthetics */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#8f1028]/30 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main Container Card */}
      <div className="w-full max-w-lg bg-[#240509] rounded-3xl shadow-[0_0_32px_rgba(245,158,11,0.16)] overflow-hidden border-2 border-amber-400/55 z-10 animate-fade-in text-white">

        {/* System Active Confirmation Banner */}
        <div className="bg-gradient-to-r from-[#4f0d18] via-[#6e0c1f] to-[#4f0d18] text-white px-4 py-2.5 border-b border-amber-400/40 flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-80"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
            </span>
            <div className="text-left">
              <span className="text-[11px] sm:text-xs font-black tracking-tight text-amber-300 flex items-center gap-1.5">
                <span>STATUS: SISTEM AKTIF SEPENUHNYA (LIVE)</span>
              </span>
              <span className="text-[10px] text-amber-100/85 font-medium block">
                Akses dibuka untuk semua 13 Guru &amp; Pentadbir SK Kepawa Sesi 2027
              </span>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-[#240509] text-[10px] font-black border border-amber-200 shrink-0">
            TERBUKA
          </span>
        </div>

        {/* Header Branding */}
        <div className="p-6 pb-4 text-center bg-gradient-to-b from-[#2f070e] to-[#240509] border-b border-amber-500/25 relative">
          <div className="relative inline-block group">
            <div
              onClick={onOpenLogoManager}
              className={`w-24 h-28 mx-auto mb-1.5 transform hover:scale-105 transition duration-300 filter drop-shadow-md flex items-center justify-center ${onOpenLogoManager ? 'cursor-pointer' : ''}`}
              title="Klik untuk menukar atau memuat naik logo sekolah"
            >
              <SchoolLogo className="w-full h-full object-contain" />
            </div>

            {onOpenLogoManager && (
              <button
                type="button"
                onClick={onOpenLogoManager}
                className="absolute bottom-1 right-0 p-1 bg-amber-400 hover:bg-amber-300 text-[#240509] rounded-full shadow-lg border-2 border-[#240509] transform transition hover:scale-110 group-hover:opacity-100 opacity-90 cursor-pointer"
                title="Tukar Logo Rasmi Sekolah"
              >
                <Camera className="w-3 h-3" />
              </button>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">SK KEPAWA BEAUFORT</h1>
          <div className="mt-1 flex items-center justify-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-[#240509]">
              G-TEPAT 2027
            </span>
            <span className="text-[11px] font-semibold text-amber-100/80">Kod Sekolah: XBA6019</span>
          </div>
          <p className="mt-1 text-[11px] font-bold text-amber-300 italic">
            “Tepat Masa, Tepat Kelas, Tepat PdP.”
          </p>
        </div>

        {/* Pending QR Scan Detected Notification */}
        {pendingScanClass && (
          <div className="mx-5 mt-4 p-3 rounded-2xl bg-amber-500/15 border-2 border-amber-400 text-amber-100 flex items-start gap-2.5 shadow-md">
            <div className="p-1.5 bg-amber-400 text-[#240509] rounded-xl flex-shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-[11px] font-black uppercase text-amber-300 tracking-wider">
                IMBASAN KOD QR DIKESAN: KELAS {pendingScanClass}
              </h4>
              <p className="text-[10px] text-amber-100/90 mt-0.5 font-medium">
                Tekan butang Google / DELIMa di bawah untuk mengesahkan serta merekod kehadiran kelas ini terus ke Monitoring Live.
              </p>
            </div>
          </div>
        )}

        {/* Single Primary Login Entrance: Google / DELIMa (Live) */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-[#1a0307] border border-amber-500/35 text-center space-y-3.5">
            <div className="space-y-1">
              <h2 className="text-sm font-black uppercase tracking-wide text-amber-300">
                Pintu Masuk Rasmi G-TEPAT (Live)
              </h2>
              <p className="text-[11px] text-amber-100/80 leading-relaxed">
                Gunakan akaun <strong>DELIMa KPM (@moe-dl.edu.my)</strong> atau <strong>Google</strong> anda. Peranan Pentadbir &amp; Guru dikesan secara automatik dan imbasan QR terus masuk ke Monitoring Live.
              </p>
            </div>

            {onGoogleLogin && (
              <button
                type="button"
                disabled={isGoogleLoading}
                onClick={async () => {
                  setFormError(null);
                  setIsGoogleLoading(true);
                  try {
                    const res = await onGoogleLogin();
                    if (!res.success) setFormError(res.message);
                    onShowToast(res.message, res.success ? 'success' : 'warning');
                  } finally {
                    setIsGoogleLoading(false);
                  }
                }}
                className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-emerald-50 disabled:opacity-60 text-slate-900 font-black text-xs sm:text-sm shadow-lg border-2 border-emerald-400 transition flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.98]"
              >
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                  G
                </span>
                <span>{isGoogleLoading ? 'MENYAMBUNG KE GOOGLE...' : 'LOG MASUK GOOGLE / DELIMa (LIVE)'}</span>
                <ArrowRight className="w-4 h-4 text-emerald-700 shrink-0" />
              </button>
            )}

            {formError && !showEmergencyLogin && (
              <p className="text-[11px] font-bold text-rose-200 bg-rose-950/80 border border-rose-400/50 rounded-xl px-3 py-2 text-center">
                {formError}
              </p>
            )}
          </div>

          {/* Discreet Toggle for Emergency / Offline Fallback Login */}
          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setShowEmergencyLogin(prev => !prev);
                setFormError(null);
              }}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-200/75 hover:text-amber-300 underline underline-offset-4 cursor-pointer transition"
            >
              <Key className="w-3 h-3" />
              <span>
                {showEmergencyLogin
                  ? 'Tutup Log Masuk Luar Talian / Kecemasan'
                  : 'Log Masuk Luar Talian / Kecemasan'}
              </span>
            </button>
          </div>

          {/* Collapsed Emergency / Offline Password Login Panel */}
          {showEmergencyLogin && (
            <div className="space-y-3 pt-2 border-t border-amber-500/25 animate-fade-in">
              <p className="text-[10px] text-center text-amber-200/80 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
                Mod sandaran setempat sahaja (rekod tidak disegerak langsung ke peranti lain sehingga sambung Google / DELIMa).
              </p>

              <div className="grid grid-cols-2 p-1 bg-[#160206] rounded-xl border border-amber-500/35 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setActivePanel('admin');
                    setFormError(null);
                  }}
                  className={`py-2 px-2 rounded-lg font-black text-[11px] transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    activePanel === 'admin'
                      ? 'bg-amber-400 text-[#240509]'
                      : 'text-amber-100/80 hover:text-amber-300'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Pentadbir</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePanel('guru');
                    setFormError(null);
                  }}
                  className={`py-2 px-2 rounded-lg font-black text-[11px] transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    activePanel === 'guru'
                      ? 'bg-amber-400 text-[#240509]'
                      : 'text-amber-100/80 hover:text-amber-300'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Guru / Staf</span>
                </button>
              </div>

              {activePanel === 'admin' ? (
                <form onSubmit={handleAdminSubmit} noValidate className="space-y-3 bg-[#1a0307] p-3.5 rounded-2xl border border-amber-500/35">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-amber-200 mb-1 flex items-center gap-1">
                      <Mail className="w-3 h-3 text-amber-400" />
                      <span>ID DELIMa Pentadbir</span>
                    </label>
                    <select
                      value={adminUsers.some(a => a.email === adminIdentifier) ? adminIdentifier : ''}
                      onChange={(e) => {
                        if (e.target.value) {
                          setAdminIdentifier(e.target.value);
                          setFormError(null);
                        }
                      }}
                      className="w-full mb-2 px-3 py-2 bg-[#2d070e] border border-amber-500/50 rounded-xl text-xs font-bold text-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
                    >
                      <option value="">-- Pilih Akaun Pentadbir --</option>
                      {adminUsers.map(a => (
                        <option key={a.id} value={a.email}>
                          {a.nama} ({a.role === 'admin' ? 'Guru Besar' : a.role === 'pentadbir' ? 'PK Pentadbiran' : 'Penyelaras'})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={adminIdentifier}
                      onChange={(e) => {
                        setAdminIdentifier(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="g-77263791@moe-dl.edu.my atau nama..."
                      className="w-full px-3 py-2 bg-[#fffdf7] border border-amber-500/60 rounded-xl text-xs font-semibold text-[#240509] focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-amber-200 mb-1 flex items-center gap-1">
                      <Lock className="w-3 h-3 text-amber-400" />
                      <span>Kata Laluan Pentadbir</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showAdminPassword ? 'text' : 'password'}
                        value={adminPassword}
                        onChange={(e) => {
                          setAdminPassword(e.target.value);
                          setFormError(null);
                        }}
                        placeholder="Masukkan kata laluan pentadbir..."
                        className="w-full px-3 py-2 pr-9 bg-[#fffdf7] border border-amber-500/60 rounded-xl text-xs font-mono font-semibold text-[#240509] focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPassword(!showAdminPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-[#240509] cursor-pointer"
                      >
                        {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {formError && (
                    <p className="text-[11px] font-bold text-rose-200 bg-rose-950/80 border border-rose-400/50 rounded-xl px-3 py-2 text-center">
                      {formError}
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={isFormLoading}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-60 text-[#240509] font-black text-xs uppercase cursor-pointer"
                    >
                      {isFormLoading ? 'MENGESAHKAN...' : 'LOG MASUK PENTADBIR'}
                    </button>
                    {onOpenResetPassword && (
                      <button
                        type="button"
                        onClick={() => {
                          const targetAdmin = adminUsers.find(a =>
                            a.email.toLowerCase() === adminIdentifier.toLowerCase() ||
                            a.username.toLowerCase() === adminIdentifier.toLowerCase()
                          ) || adminUsers[0];
                          onOpenResetPassword(targetAdmin);
                        }}
                        className="px-3 py-2.5 rounded-xl bg-[#32070e] hover:bg-[#490d17] border border-amber-500/40 text-amber-300 text-[11px] font-bold cursor-pointer"
                      >
                        Tukar
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <form onSubmit={handleGuruSubmit} noValidate className="space-y-3 bg-[#1a0307] p-3.5 rounded-2xl border border-amber-500/35">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-amber-200 mb-1 flex items-center gap-1">
                      <GraduationCap className="w-3 h-3 text-amber-400" />
                      <span>Nama Guru / ID DELIMa</span>
                    </label>
                    <select
                      value={activeUsers.some(u => u.email === guruIdentifier) ? guruIdentifier : ''}
                      onChange={(e) => {
                        if (e.target.value) {
                          setGuruIdentifier(e.target.value);
                          setFormError(null);
                        }
                      }}
                      className="w-full mb-2 px-3 py-2 bg-[#2d070e] border border-amber-500/50 rounded-xl text-xs font-bold text-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
                    >
                      <option value="">-- Pilih Nama Guru / Staf --</option>
                      {activeUsers.map(u => (
                        <option key={u.id} value={u.email}>
                          {u.nama} ({u.email})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={guruIdentifier}
                      onChange={(e) => {
                        setGuruIdentifier(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="Atau taip ID DELIMa / nama guru..."
                      className="w-full px-3 py-2 bg-[#fffdf7] border border-amber-500/60 rounded-xl text-xs font-semibold text-[#240509] focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-amber-200 mb-1 flex items-center gap-1">
                      <Lock className="w-3 h-3 text-amber-400" />
                      <span>Kata Laluan Guru</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showGuruPassword ? 'text' : 'password'}
                        placeholder="Masukkan kata laluan..."
                        value={guruPassword}
                        onChange={(e) => {
                          setGuruPassword(e.target.value);
                          setFormError(null);
                        }}
                        className="w-full px-3 py-2 pr-9 bg-[#fffdf7] border border-amber-500/60 rounded-xl text-xs font-mono font-medium text-[#240509] focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowGuruPassword(!showGuruPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-[#240509] cursor-pointer"
                      >
                        {showGuruPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {formError && (
                    <p className="text-[11px] font-bold text-rose-200 bg-rose-950/80 border border-rose-400/50 rounded-xl px-3 py-2 text-center">
                      {formError}
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={isFormLoading}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-60 text-[#240509] font-black text-xs uppercase cursor-pointer"
                    >
                      {isFormLoading ? 'MENGESAHKAN...' : 'LOG MASUK GURU'}
                    </button>
                    {onOpenResetPassword && (
                      <button
                        type="button"
                        onClick={() => onOpenResetPassword()}
                        className="px-3 py-2.5 rounded-xl bg-[#32070e] hover:bg-[#490d17] border border-amber-500/40 text-amber-300 text-[11px] font-bold cursor-pointer"
                      >
                        Tukar
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
