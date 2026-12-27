import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  Sparkles,
  Camera,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';
import { User } from '../types';
import { detectInAppBrowser } from '../utils/inAppBrowser';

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
  onGoogleLogin,
  onOpenLogoManager,
  onShowToast,
  pendingScanClass
}) => {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const inAppInfo = useMemo(() => detectInAppBrowser(), []);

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

        {/* In-App Browser Warning (WhatsApp / Telegram / Facebook / Instagram / WebView) */}
        {inAppInfo.isInApp && (
          <div className="mx-5 mt-4 p-3.5 rounded-2xl bg-rose-950/90 border-2 border-amber-400 text-amber-50 flex items-start gap-2.5 shadow-md">
            <div className="p-1.5 bg-amber-400 text-[#240509] rounded-xl flex-shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="text-left">
              <h4 className="text-[11px] font-black uppercase text-amber-300 tracking-wide">
                Pelayar Dalam Aplikasi ({inAppInfo.appName}) Dikesan
              </h4>
              <p className="text-[10.5px] text-amber-100/95 mt-0.5 leading-relaxed">
                Sila tekan ikon menu <strong>(&#8942;)</strong> atau <strong>Kongsi</strong> dan pilih <strong>&ldquo;Buka dalam Chrome / Safari&rdquo;</strong> supaya log masuk Google/DELIMa, kamera langsung, dan lokasi GPS berfungsi dengan sempurna.
              </p>
            </div>
          </div>
        )}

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

        {/* Single Official Login Entrance: Google / DELIMa (Live) */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-[#1a0307] border border-amber-500/35 text-center space-y-3.5">
            <div className="space-y-1">
              <h2 className="text-sm font-black uppercase tracking-wide text-amber-300">
                Pintu Masuk Rasmi G-TEPAT (Live)
              </h2>
              <p className="text-[11px] text-amber-100/80 leading-relaxed">
                Gunakan akaun <strong>DELIMa KPM (@moe-dl.edu.my)</strong> atau <strong>Google</strong> anda. Peranan Pentadbir &amp; Guru dikesan secara automatik dan semua imbasan QR terus disegerak ke Monitoring Live.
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

            {formError && (
              <p className="text-[11px] font-bold text-rose-200 bg-rose-950/80 border border-rose-400/50 rounded-xl px-3 py-2 text-center">
                {formError}
              </p>
            )}
          </div>

          <div className="p-3 rounded-2xl bg-emerald-950/50 border border-emerald-500/30 flex items-start gap-2.5 text-left">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-[10.5px] text-emerald-100/90 leading-relaxed">
              Demi keselamatan dan ketepatan rekod, log masuk kata laluan setempat telah ditutup. Semua akses menggunakan pengesahan rasmi <strong>Google / DELIMa</strong> supaya tiada rekod tercicir daripada Monitoring Live.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
