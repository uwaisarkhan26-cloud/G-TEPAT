import React, { useState, useMemo } from 'react';
import { 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  Key, 
  Sparkles, 
  Image as ImageIcon, 
  Camera, 
  RotateCcw,
  ShieldCheck,
  GraduationCap,
  Users,
  CheckCircle2,
  QrCode,
  X,
  Search,
  ChevronDown,
  ChevronUp,
  Shield,
  Share2
} from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';
import { PwaInstallBanner } from './PwaInstallBanner';
import { INITIAL_USERS, SUKAN_RABU_QR_CONFIG } from '../data/initialData';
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
  onOpenTestAccounts,
  onOpenLogoManager,
  onOpenResetPassword,
  onOpenResetModal,
  onOpenShareApp,
  onShowToast,
  pendingScanClass,
  onSetPendingScanClass,
  users = INITIAL_USERS
}) => {
  // Active Panel: 'admin' (Panel Pentadbir) or 'guru' (Panel Pengguna Lain / Guru)
  const [activePanel, setActivePanel] = useState<'admin' | 'guru'>('guru');

  // Admin Panel states
  const [adminIdentifier, setAdminIdentifier] = useState('g-77263791@moe-dl.edu.my');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  // Other Users / Guru Panel states
  const [guruIdentifier, setGuruIdentifier] = useState('');
  const [guruPassword, setGuruPassword] = useState('');
  const [showGuruPassword, setShowGuruPassword] = useState(false);
  // General states
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoginScannerOpen, setIsLoginScannerOpen] = useState(false);
  const [showLegacyNotice, setShowLegacyNotice] = useState(false);

  // Master users list
  const activeUsers = users && users.length > 0 ? users : INITIAL_USERS;

  // Admin users (Guru Besar, PK Pentadbiran, Penyelaras)
  const adminUsers = useMemo(() => {
    return activeUsers.filter(u => 
      u.role === 'admin' || 
      u.role === 'pentadbir' || 
      u.role === 'penyelaras'
    );
  }, [activeUsers]);

  // Handlers for Admin Login
  const handleAdminSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoading(true);

    const targetEmail = (adminIdentifier || '').trim() || 'g-77263791@moe-dl.edu.my';
    const targetPass = (adminPassword || '').trim();
    if (!targetPass) {
      setIsLoading(false);
      onShowToast('Sila masukkan kata laluan pentadbir.', 'warning');
      return;
    }

    const res = await onLogin(targetEmail, targetPass, rememberMe, targetPass, 'admin');
    setIsLoading(false);
    if (res.success) {
      onShowToast(res.message, 'success');
    } else {
      onShowToast(res.message, 'error');
    }
  };

  // Handlers for Other Users / Guru Login
  const handleGuruSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoading(true);

    const targetEmail = (guruIdentifier || '').trim();
    if (!targetEmail) {
      setIsLoading(false);
      onShowToast('Sila masukkan ID DELIMa atau emel anda.', 'warning');
      return;
    }

    const targetPass = (guruPassword || '').trim() || 'XBA6019';

    const res = await onLogin(targetEmail, targetPass, rememberMe, undefined, 'guru');
    setIsLoading(false);
    if (res.success) {
      onShowToast(res.message, 'success');
    } else {
      onShowToast(res.message, 'error');
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-3 sm:p-6 py-6 sm:py-10 bg-gradient-to-br from-[#120204] via-[#3b0912] to-[#120204] relative overflow-y-auto">
      {/* Background aesthetics */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#8f1028]/30 rounded-full blur-3xl pointer-events-none"></div>

      {/* Top action bar */}
      <div className="w-full max-w-xl flex flex-wrap items-center justify-between gap-2 mb-3 z-20 px-1">
        <div className="flex items-center gap-1.5">
          {onOpenLogoManager && (
            <button
              onClick={onOpenLogoManager}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#2b060c]/90 hover:bg-[#3e0913] text-amber-200 backdrop-blur-md text-[11px] font-bold border border-amber-500/40 transition flex items-center gap-1.5 shadow-md group cursor-pointer"
              title="Tukar Logo Sekolah"
            >
              <ImageIcon className="w-3.5 h-3.5 text-amber-400 group-hover:rotate-12 transition transform" />
              <span>Logo</span>
            </button>
          )}

          {onOpenResetModal && (
            <button
              onClick={onOpenResetModal}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#2b060c]/90 hover:bg-[#3e0913] text-amber-300 hover:text-white backdrop-blur-md text-[11px] font-black border border-amber-400/45 transition flex items-center gap-1.5 shadow-md cursor-pointer"
              title="Pusat Kawalan Reset Semula Sistem G-TEPAT"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsLoginScannerOpen(true)}
            className="px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] text-[11px] font-black border border-amber-200 transition flex items-center gap-1.5 shadow-md cursor-pointer active:scale-95"
            title="Imbas Kod QR Pintu Bilik Darjah Sebelum Log Masuk"
          >
            <Camera className="w-3.5 h-3.5 text-[#240509]" />
            <span>Imbas Pintu</span>
          </button>

          <button
            type="button"
            onClick={onOpenShareApp}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold border border-emerald-400/50 transition flex items-center gap-1.5 shadow-md cursor-pointer"
            title="Dapatkan Pautan Awam untuk WhatsApp Guru (Elak Ralat 403)"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-200" />
            <span>Pautan Guru</span>
          </button>

          <button
            onClick={onOpenTestAccounts}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#2b060c]/90 hover:bg-[#3e0913] text-amber-200 text-[11px] font-bold border border-amber-500/40 transition flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <Key className="w-3.5 h-3.5 text-amber-400" />
            <span>ID DELIMa</span>
          </button>
        </div>
      </div>

      {/* Quick PWA Home Screen Install Bar on Login Screen */}
      <div className="w-full max-w-xl z-20">
        <PwaInstallBanner />
      </div>

      {/* Main Container Card */}
      <div className="w-full max-w-xl bg-[#240509] rounded-3xl shadow-[0_0_32px_rgba(245,158,11,0.16)] overflow-hidden border-2 border-amber-400/55 z-10 animate-fade-in mb-6 text-white">
        
        {/* System Active Confirmation Banner */}
        <div className="bg-gradient-to-r from-[#4f0d18] via-[#6e0c1f] to-[#4f0d18] text-white px-4 py-2.5 border-b border-amber-400/40 flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-80"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
            </span>
            <div className="text-left">
              <span className="text-[11px] sm:text-xs font-black tracking-tight text-amber-300 flex items-center gap-1.5">
                <span>STATUS: SISTEM AKTIF SEPENUHNYA (100% OPERASIONAL)</span>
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
        <div className="p-5 pb-3 text-center bg-gradient-to-b from-[#2f070e] to-[#240509] border-b border-amber-500/25 relative">
          <div className="relative inline-block group">
            <div 
              onClick={onOpenLogoManager}
              className={`w-20 h-24 sm:w-24 sm:h-28 mx-auto mb-1 transform hover:scale-105 transition duration-300 filter drop-shadow-md flex items-center justify-center ${onOpenLogoManager ? 'cursor-pointer' : ''}`}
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
          <div className="mx-4 sm:mx-6 mt-3 p-3 rounded-2xl bg-amber-500/15 border-2 border-amber-400 text-amber-100 flex items-start gap-2.5 shadow-md">
            <div className="p-1.5 bg-amber-400 text-[#240509] rounded-xl flex-shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-[11px] font-black uppercase text-amber-300 tracking-wider">
                IMBASAN KOD QR DIKESAN: KELAS {pendingScanClass}
              </h4>
              <p className="text-[10px] text-amber-100/90 mt-0.5 font-medium">
                Sila masukkan ID DELIMa dan log masuk di bawah untuk mengesahkan serta merekod kehadiran PdP kelas ini secara automatik.
              </p>
            </div>
          </div>
        )}

        {/* 2 DEDICATED PANELS: 1 ADMIN PANEL & 1 OTHER USERS PANEL */}
        <div className="p-3 sm:p-5">
          {/* Panel Selector Tabs */}
          <div className="grid grid-cols-2 p-1.5 bg-[#160206] rounded-2xl mb-4 border border-amber-500/35 gap-1">
            {/* Tab 1: Panel Pentadbir (Admin) */}
            <button
              type="button"
              onClick={() => setActivePanel('admin')}
              className={`py-3 px-3 rounded-xl font-black text-xs transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                activePanel === 'admin'
                  ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-[#240509] shadow-md border border-amber-200'
                  : 'text-amber-100/80 hover:text-amber-300 hover:bg-[#32070e]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <ShieldCheck className={`w-4 h-4 ${activePanel === 'admin' ? 'text-[#240509]' : 'text-amber-400'}`} />
                <span className="tracking-tight">PANEL 1: PENTADBIR</span>
              </div>
              <span className="text-[10px] opacity-85 font-semibold">
                Guru Besar &amp; PK
              </span>
            </button>

            {/* Tab 2: Panel Pengguna Lain (Guru) */}
            <button
              type="button"
              onClick={() => setActivePanel('guru')}
              className={`py-3 px-3 rounded-xl font-black text-xs transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                activePanel === 'guru'
                  ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-[#240509] shadow-md border border-amber-200'
                  : 'text-amber-100/80 hover:text-amber-300 hover:bg-[#32070e]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <GraduationCap className={`w-4 h-4 ${activePanel === 'guru' ? 'text-[#240509]' : 'text-amber-400'}`} />
                <span className="tracking-tight">PANEL 2: PENGGUNA LAIN</span>
              </div>
              <span className="text-[10px] opacity-85 font-semibold">
                Guru &amp; Staf
              </span>
            </button>
          </div>

          {onGoogleLogin && (
            <div className="mb-4 p-3.5 rounded-2xl bg-emerald-950/65 border-2 border-emerald-400/70 space-y-2 shadow-lg">
              <div className="flex items-center justify-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-[#052e16] text-[9.5px] font-black uppercase tracking-wider">
                  Disyorkan &bull; Data Live Merentas Telefon
                </span>
              </div>
              <button
                type="button"
                disabled={isLoading}
                onClick={async () => {
                  setIsLoading(true);
                  const res = await onGoogleLogin();
                  setIsLoading(false);
                  onShowToast(res.message, res.success ? 'success' : 'warning');
                }}
                className="w-full py-3 px-4 rounded-xl bg-white hover:bg-emerald-50 text-slate-900 font-black text-xs shadow-md transition flex items-center justify-center gap-2.5 cursor-pointer active:scale-98"
              >
                <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-black flex items-center justify-center">G</span>
                <span>LOG MASUK GOOGLE / DELIMa (FIREBASE LIVE)</span>
              </button>
              <p className="text-[10px] text-center text-emerald-100/90 font-medium leading-relaxed">
                Gunakan akaun Google (@moe-dl.edu.my / Gmail) supaya setiap imbasan QR terus masuk ke Dashboard Admin secara masa nyata &amp; selamat.
              </p>
              <button
                type="button"
                onClick={() => setShowLegacyNotice((prev) => !prev)}
                className="w-full pt-1 text-[10px] font-bold text-amber-200/80 hover:text-amber-300 flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>{showLegacyNotice ? 'Sembunyikan Info Mod Tempatan' : 'Info Keselamatan Mod Kata Laluan Tempatan'}</span>
                {showLegacyNotice ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {showLegacyNotice && (
                <div className="p-2.5 rounded-xl bg-amber-950/60 border border-amber-400/40 text-[10px] text-amber-100/90 leading-relaxed">
                  Log masuk ID &amp; kata laluan di bawah hanya menyimpan data secara <strong>tempatan (dalam telefon ini sahaja)</strong> dan tidak disegerakkan secara <em>live</em> ke telefon pentadbir. Gunakan butang Google di atas untuk operasi sekolah sebenar.
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* PANEL 1: LOG MASUK PENTADBIR (ADMIN)                           */}
          {/* ============================================================== */}
          {activePanel === 'admin' && (
            <div className="space-y-4 animate-fade-in">
              {/* Admin Form */}
              <form onSubmit={handleAdminSubmit} className="space-y-3.5 bg-[#1a0307] p-4 rounded-2xl border border-amber-500/35">
                {/* ID DELIMa Field */}
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-amber-200 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-amber-400" />
                      <span>ID DELIMa Pentadbir</span>
                    </span>
                    <span className="text-[10px] text-amber-400 font-bold lowercase">
                      @moe-dl.edu.my
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={adminIdentifier}
                      onChange={(e) => setAdminIdentifier(e.target.value)}
                      placeholder="g-77263791@moe-dl.edu.my atau nama..."
                      className="w-full px-3.5 py-2.5 bg-[#fffdf7] border-2 border-amber-500/60 rounded-xl text-xs font-semibold text-[#240509] focus:outline-none focus:ring-2 focus:ring-amber-400 transition"
                      required
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-amber-200 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                      <span>Kata Laluan Pentadbir</span>
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      type={showAdminPassword ? 'text' : 'password'}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Masukkan kata laluan pentadbir..."
                      className="w-full px-3.5 py-2.5 pr-10 bg-[#fffdf7] border-2 border-amber-500/60 rounded-xl text-xs font-mono font-semibold text-[#240509] focus:outline-none focus:ring-2 focus:ring-amber-400 transition"
                      required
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

                {/* Submit Action */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/25 border border-amber-200 transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                  >
                    <span>LOG MASUK PENTADBIR</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>

              {/* Password Management & Reset Options for Admin */}
              <div className="p-3 bg-[#32070e] rounded-2xl border border-amber-500/35 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <Key className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-[11px] text-amber-100 font-bold">
                    Pengurusan Kata Laluan Pentadbir:
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenResetPassword) {
                      const targetAdmin = adminUsers.find(a => 
                        a.email.toLowerCase() === adminIdentifier.toLowerCase() ||
                        a.username.toLowerCase() === adminIdentifier.toLowerCase()
                      ) || adminUsers[0];
                      onOpenResetPassword(targetAdmin);
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] text-[11px] font-black transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Key className="w-3.5 h-3.5" />
                  <span>Tukar Kata Laluan</span>
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* PANEL 2: LOG MASUK PENGGUNA LAIN (GURU & STAF)                  */}
          {/* ============================================================== */}
          {activePanel === 'guru' && (
            <div className="space-y-4 animate-fade-in">
              {/* Clean Standard Guru Login Form */}
              <form onSubmit={handleGuruSubmit} className="space-y-3.5 bg-[#1a0307] p-4 rounded-2xl border border-amber-500/35">
                {/* Teacher ID/Email Input Field */}
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-amber-200 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                      <span>ID DELIMa / Emel Guru</span>
                    </span>
                    <span className="text-[10px] text-amber-400 font-bold lowercase">
                      @moe-dl.edu.my
                    </span>
                  </label>
                  <input
                    type="text"
                    value={guruIdentifier}
                    onChange={(e) => setGuruIdentifier(e.target.value)}
                    placeholder="Masukkan ID DELIMa atau emel anda..."
                    className="w-full px-3.5 py-2.5 bg-[#fffdf7] border-2 border-amber-500/60 rounded-xl text-xs font-semibold text-[#240509] focus:outline-none focus:ring-2 focus:ring-amber-400 transition"
                  />
                </div>

                {/* Password Field */}
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-amber-200 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                      <span>Kata Laluan Guru</span>
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      type={showGuruPassword ? 'text' : 'password'}
                      placeholder="Masukkan kata laluan..."
                      value={guruPassword}
                      onChange={(e) => setGuruPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-10 bg-[#fffdf7] border-2 border-amber-500/60 rounded-xl text-xs font-mono font-medium text-[#240509] focus:outline-none focus:ring-2 focus:ring-amber-400 transition"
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

                {/* Submit Action */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/25 border border-amber-200 transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                  >
                    <span>LOG MASUK GURU (TERUS KE IMBAS QR)</span>
                    <Camera className="w-4 h-4" />
                  </button>
                  <p className="text-[10px] text-center text-amber-100/75 mt-2 font-medium">
                    Akses terhad: Pengguna guru hanya boleh mengakses pengimbas Kod QR PdP bilik darjah.
                  </p>
                </div>
              </form>

              {/* Password management ribbon */}
              <div className="p-3 bg-[#32070e] rounded-2xl border border-amber-500/35 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-amber-100">
                  <Key className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-[11px] font-bold">Lupa atau ingin tukar kata laluan?</span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenResetPassword && onOpenResetPassword()}
                  className="text-amber-300 hover:text-amber-200 font-black text-[11px] underline cursor-pointer"
                >
                  Tukar Kata Laluan Guru
                </button>
              </div>
            </div>
          )}

          {/* Quick Footer Links */}
          <div className="mt-4 pt-3 border-t border-amber-500/25 flex flex-wrap items-center justify-between text-[11px] text-amber-100/75 gap-2">
            <span className="flex items-center gap-1 text-emerald-300 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Sistem Aktif 100% (Semua 13 Pengguna)
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenTestAccounts}
                className="text-amber-200 hover:text-amber-300 font-bold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Key className="w-3 h-3 text-amber-400" />
                <span>Senarai ID DELIMa</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenResetPassword && onOpenResetPassword()}
                className="text-amber-300 hover:text-amber-200 font-bold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-amber-400" />
                <span>Tukar / Reset Kata Laluan</span>
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Quick Classroom Door Scanner Modal */}
      {isLoginScannerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-[#240509] border-2 border-amber-400/55 rounded-3xl shadow-2xl max-w-md w-full p-5 sm:p-6 text-white space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-amber-500/30">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-400 text-[#240509] flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-amber-300 uppercase tracking-tight">
                    Imbas Kod QR Pintu Bilik Darjah
                  </h3>
                  <p className="text-[11px] text-amber-100/75">Pilih bilik darjah yang telah anda masuki</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLoginScannerOpen(false)}
                className="p-1.5 rounded-xl bg-[#3a0a12] text-amber-200 hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick 6 Classrooms */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { name: '1 JINGGA', year: 1, teacher: 'Noradilah binti Ribut' },
                { name: '2 BIRU', year: 2, teacher: 'Asnah binti Md Danil' },
                { name: '3 UNGU', year: 3, teacher: 'Normawati binti Ismail' },
                { name: '4 HIJAU', year: 4, teacher: 'Rohidah @ Noridah', highlight: '⭐ Mohamad Riman' },
                { name: '5 KUNING', year: 5, teacher: 'Dayang Sabariah', highlight: '⭐ Mohamad Aiman' },
                { name: '6 MERAH', year: 6, teacher: 'Norliana E Binti Musnin' }
              ].map(cls => (
                <button
                  key={cls.name}
                  type="button"
                  onClick={() => {
                    if (onSetPendingScanClass) {
                      onSetPendingScanClass(cls.name);
                    }
                    setIsLoginScannerOpen(false);
                    onShowToast(`Kod QR Pintu Kelas ${cls.name} dikesan! Sila masukkan ID DELIMa dan log masuk untuk mengesahkan kehadiran.`, 'success');
                  }}
                  className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
                    cls.highlight
                      ? 'bg-[#3a0a12] hover:bg-[#4e0e18] border-amber-400/60 text-amber-100'
                      : 'bg-[#1a0307] hover:bg-[#32070f] border-amber-500/30 text-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-white text-xs">{cls.name}</span>
                    <span className="px-1.5 py-0.2 bg-[#2b060c] rounded text-[9px] font-mono text-amber-400 font-bold border border-amber-500/30">
                      T{cls.year}
                    </span>
                  </div>
                  <span className="text-[10px] text-amber-100/70 truncate mt-0.5">{cls.teacher}</span>
                  {cls.highlight && (
                    <span className="text-[9px] font-black text-amber-300 mt-1">
                      {cls.highlight}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                if (onSetPendingScanClass) {
                  onSetPendingScanClass(SUKAN_RABU_QR_CONFIG.nama);
                }
                setIsLoginScannerOpen(false);
                onShowToast(`Kod QR Sukan & Permainan (Rabu 7.00–8.00 PG) dikesan! Sila log masuk untuk mengesahkan tugas anda.`, 'success');
              }}
              className="w-full p-3 rounded-2xl border-2 border-emerald-400/60 bg-emerald-950/70 hover:bg-emerald-900/80 text-left transition flex items-center justify-between gap-2 cursor-pointer"
            >
              <div>
                <div className="font-black text-amber-300 text-xs">{SUKAN_RABU_QR_CONFIG.nama}</div>
                <div className="text-[10px] text-emerald-200 font-semibold mt-0.5">
                  Rabu 07.00 – 08.00 Pagi • Semua Guru Bertanggungjawab &amp; Bertugas
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-amber-400 text-[#240509] text-[9px] font-black shrink-0">
                KOKUM
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
