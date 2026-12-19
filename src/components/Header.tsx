import React, { useState } from 'react';
import { Calendar, Users, Printer, Shield, UserCheck, GraduationCap, ChevronDown, Check, Menu, Image as ImageIcon, RefreshCw, RotateCcw, Camera, Share2, LogOut } from 'lucide-react';
import { SessionData, User } from '../types';
import { INITIAL_USERS } from '../data/initialData';
import { SchoolLogo } from './SchoolLogo';

interface HeaderProps {
  title: string;
  session: SessionData;
  onOpenTestAccounts: () => void;
  onOpenLogoManager?: () => void;
  onOpenPrintReport?: () => void;
  onOpenLiveMonitoring?: () => void;
  onOpenScanner?: () => void;
  onOpenResetModal?: () => void;
  onOpenShareApp?: () => void;
  onOpenLogout?: () => void;
  onSwitchUser?: (email: string) => void;
  onToggleMobileMenu?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  isFirebaseConnected?: boolean;
  firebaseEmail?: string | null;
  onConnectFirebase?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  session,
  onOpenTestAccounts,
  onOpenLogoManager,
  onOpenPrintReport,
  onOpenLiveMonitoring,
  onOpenScanner,
  onOpenResetModal,
  onOpenShareApp,
  onOpenLogout,
  onSwitchUser,
  onToggleMobileMenu,
  onRefresh,
  isRefreshing = false,
  isFirebaseConnected = false,
  firebaseEmail = null,
  onConnectFirebase
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const formattedDate = new Date().toLocaleDateString('ms-MY', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const isAdminOrPk = session.role === 'admin' || session.role === 'pentadbir' || session.role === 'penyelaras';

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return {
          bg: 'bg-amber-400/20 text-amber-300 border-amber-400/50',
          icon: Shield,
          label: 'ADMIN / GB'
        };
      case 'pentadbir':
        return {
          bg: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
          icon: UserCheck,
          label: 'PK PENTADBIRAN'
        };
      case 'penyelaras':
        return {
          bg: 'bg-[#4b0e18] text-amber-200 border-amber-500/40',
          icon: Shield,
          label: 'PENYELARAS G-TEPAT'
        };
      default:
        return {
          bg: 'bg-emerald-900/70 text-emerald-200 border-emerald-400/40',
          icon: GraduationCap,
          label: 'GURU PdP'
        };
    }
  };

  const badge = getRoleBadge(session.role);
  const BadgeIcon = badge.icon;

  return (
    <header className="sticky top-0 z-30 shadow-lg no-print">
      {/* Slim Top Utility Strip matching Reference Screenshot */}
      <div className="hidden sm:flex items-center justify-between px-4 sm:px-6 py-1.5 bg-[#120204] border-b border-amber-500/25 text-[10px] text-amber-100/80">
        <div className="flex items-center gap-2">
          <span className="font-black text-amber-400 tracking-wider uppercase">SEKOLAH KEBANGSAAN KEPAWA</span>
          <span className="text-amber-500/50">&bull;</span>
          <span className="font-semibold text-amber-100">Sesi Persekolahan 2027</span>
        </div>
        <div className="flex items-center gap-2 font-medium">
          <span>
            Kod Sekolah: <strong className="text-amber-400 font-black">XBA6019</strong>
          </span>
          <span className="text-amber-500/50">&bull;</span>
          <span>
            Guru Besar: <strong className="text-white">Mohd. Zahari bin Tibin</strong>
          </span>
          <span className="hidden lg:inline text-amber-500/50">&bull;</span>
          <span className="hidden lg:inline">
            PKP: <strong className="text-white">Nurtitah binti Membuai</strong>
          </span>
        </div>
      </div>

      {/* Main Maroon & Gold Header — Two-tier executive layout so every panel is visible without clipping */}
      <div className="bg-gradient-to-b from-[#33070e] to-[#26050b] border-b border-amber-500/35 text-white overflow-visible">
        {/* Tier 1: Page Identity, Live Status, Date & Account */}
        <div className="px-3 sm:px-5 lg:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            {onToggleMobileMenu && (
              <button
                onClick={onToggleMobileMenu}
                className="md:hidden p-1.5 rounded-xl bg-[#3a0a12] hover:bg-[#4e0e18] text-amber-300 transition active:scale-95 border border-amber-500/40 flex items-center justify-center shrink-0"
                aria-label="Buka Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <div className="w-7 h-8 rounded-lg bg-[#1a0307] border border-amber-500/40 p-0.5 flex-shrink-0 md:hidden flex items-center justify-center">
              <SchoolLogo className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[13px] sm:text-lg lg:text-xl font-black text-white tracking-tight truncate leading-tight">
                  {title}
                </h2>
                <span className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border shrink-0 ${badge.bg}`}>
                  <BadgeIcon className="w-3 h-3 shrink-0" />
                  <span>{badge.label}</span>
                </span>
                {isFirebaseConnected ? (
                  <span
                    className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-950/90 text-emerald-300 border border-emerald-400/50 shadow-xs shrink-0"
                    title={`Disegerakkan langsung ke Firebase (${firebaseEmail || 'Aktif'})`}
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>Firebase Live</span>
                  </span>
                ) : onConnectFirebase ? (
                  <button
                    type="button"
                    onClick={onConnectFirebase}
                    className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/50 shadow-xs shrink-0 cursor-pointer transition"
                    title="Sambungkan Akaun Google/DELIMa untuk Segerak Firebase Masa Nyata"
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                    <span>Aktifkan Firebase Live</span>
                  </button>
                ) : (
                  <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-950/80 text-emerald-300 border border-emerald-400/40 shadow-xs shrink-0">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>Sistem Aktif</span>
                  </span>
                )}
              </div>
              <span className={`inline-flex sm:hidden items-center gap-1 px-2 py-0.5 mt-0.5 rounded-full text-[9px] font-black uppercase border whitespace-nowrap ${badge.bg}`}>
                <BadgeIcon className="w-2.5 h-2.5 shrink-0" />
                <span>{badge.label}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Date Display on Desktop */}
            <span className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1a0307]/90 border border-amber-500/30 text-[11px] font-bold text-amber-100 whitespace-nowrap shrink-0">
              <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{formattedDate}</span>
            </span>

            {/* User Identity Display */}
            <div className="relative">
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="px-2 sm:px-3 py-1.5 rounded-xl bg-[#3a0a12] hover:bg-[#4e0e18] text-amber-100 text-xs font-bold transition flex items-center gap-2 border border-amber-500/40 shadow-sm cursor-pointer"
                title="Profil Pengguna & Tetapan Akaun"
              >
                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black bg-gradient-to-tr from-amber-400 to-amber-500 text-[#240509] shadow-sm shrink-0">
                  {session.nama.charAt(0)}
                </div>
                <div className="text-left hidden sm:block leading-tight">
                  <div className="text-white font-extrabold text-[11px] truncate max-w-[140px] xl:max-w-[190px]">
                    {session.nama}
                  </div>
                  <div className="text-[9px] text-amber-300/80 font-mono truncate max-w-[140px] xl:max-w-[190px]">
                    {session.email}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              </button>

              {isDropdownOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setIsDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] bg-[#240509] rounded-3xl shadow-2xl border border-amber-400/50 p-3 z-50 animate-fade-in text-xs text-white">
                    <div className="p-3 bg-[#360810] rounded-2xl border border-amber-500/30 mb-2">
                      <div className="font-extrabold text-white text-xs">{session.nama}</div>
                      <div className="text-[11px] text-amber-200/80 font-mono mt-0.5 break-all">{session.email}</div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${badge.bg}`}>
                          <BadgeIcon className="w-3 h-3" />
                          <span>{badge.label}</span>
                        </span>
                        {isFirebaseConnected && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-900/70 text-emerald-300 border border-emerald-400/50">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            <span>Firebase Live</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      {!isFirebaseConnected && onConnectFirebase && (
                        <button
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onConnectFirebase();
                          }}
                          className="md:hidden w-full text-left px-3 py-2 rounded-xl text-amber-300 hover:bg-[#3a0a12] font-bold text-xs flex items-center gap-2 transition cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                          <span>Aktifkan Firebase Live</span>
                        </button>
                      )}

                      {onOpenScanner && (
                        <button
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onOpenScanner();
                          }}
                          className="sm:hidden w-full text-left px-3 py-2 rounded-xl text-amber-300 hover:bg-[#3a0a12] font-bold text-xs flex items-center gap-2 transition cursor-pointer"
                        >
                          <Camera className="w-4 h-4 text-amber-400" />
                          <span>Imbas QR Kelas</span>
                        </button>
                      )}

                      {isAdminOrPk && onOpenLiveMonitoring && (
                        <button
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onOpenLiveMonitoring();
                          }}
                          className="sm:hidden w-full text-left px-3 py-2 rounded-xl text-amber-200 hover:bg-[#3a0a12] font-bold text-xs flex items-center gap-2 transition cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                          <span>Panel Monitoring Live</span>
                        </button>
                      )}

                      {onOpenShareApp && (
                        <button
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onOpenShareApp();
                          }}
                          className="sm:hidden w-full text-left px-3 py-2 rounded-xl text-emerald-300 hover:bg-[#3a0a12] font-bold text-xs flex items-center gap-2 transition cursor-pointer"
                        >
                          <Share2 className="w-4 h-4 text-emerald-400" />
                          <span>Pautan Guru (Telefon)</span>
                        </button>
                      )}

                      {isAdminOrPk && onOpenPrintReport && (
                        <button
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onOpenPrintReport();
                          }}
                          className="sm:hidden w-full text-left px-3 py-2 rounded-xl text-amber-200 hover:bg-[#3a0a12] font-bold text-xs flex items-center gap-2 transition cursor-pointer"
                        >
                          <Printer className="w-4 h-4 text-amber-400" />
                          <span>Cetak Laporan Formal</span>
                        </button>
                      )}

                      {isAdminOrPk && onOpenResetModal && (
                        <button
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onOpenResetModal();
                          }}
                          className="sm:hidden w-full text-left px-3 py-2 rounded-xl text-amber-200 hover:bg-[#3a0a12] font-bold text-xs flex items-center gap-2 transition cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4 text-amber-400" />
                          <span>Reset Semula Sistem</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setIsDropdownOpen(false);
                          onOpenTestAccounts();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-amber-200 hover:bg-[#3a0a12] font-bold text-xs flex items-center gap-2 transition cursor-pointer"
                      >
                        <Users className="w-4 h-4 text-amber-400" />
                        <span>Senarai Akaun DELIMa KPM</span>
                      </button>

                      {onOpenLogout && (
                        <button
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onOpenLogout();
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-rose-300 hover:bg-rose-950/60 font-bold text-xs flex items-center gap-2 transition cursor-pointer border-t border-amber-500/20 mt-1 pt-2"
                        >
                          <LogOut className="w-4 h-4 text-rose-400" />
                          <span>Log Keluar Sistem</span>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Refresh Button visible on Mobile top-right */}
            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={isRefreshing}
                className={`sm:hidden p-2 rounded-xl text-xs font-black transition flex items-center justify-center shadow-sm border cursor-pointer shrink-0 ${
                  isRefreshing
                    ? 'bg-amber-400/20 text-amber-200 border-amber-400/50'
                    : 'bg-[#3a0a12] hover:bg-[#4e0e18] text-amber-200 border-amber-500/40 active:scale-95'
                }`}
                title="Segar Semula Data"
                aria-label="Segar Semula Data"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            )}

            {/* Quick Log Keluar Button on Tablet/Desktop */}
            {onOpenLogout && (
              <button
                id="btn-header-log-keluar"
                onClick={onOpenLogout}
                className="hidden sm:inline-flex px-3 py-2 rounded-xl bg-rose-900/90 hover:bg-rose-800 text-white border border-rose-500/50 text-xs font-black transition items-center gap-1.5 active:scale-95 shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                title="Log Keluar Sistem"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-200" />
                <span>Log Keluar</span>
              </button>
            )}
          </div>
        </div>

        {/* Tier 2: Quick-Action Panel Toolbar — All panels neatly visible side-by-side on fullscreen & laptops */}
        <div className="hidden sm:flex items-center justify-between flex-wrap gap-2 px-4 sm:px-5 lg:px-6 py-2 bg-[#1a0307]/85 border-t border-amber-500/20">
          {/* Left Group: Primary Daily Operations */}
          <div className="flex items-center flex-wrap gap-2">
            {onOpenScanner && (
              <button
                id="btn-header-scan-qr"
                onClick={onOpenScanner}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] border border-amber-200 text-xs font-black transition inline-flex items-center gap-1.5 active:scale-95 shadow-sm shadow-amber-500/20 cursor-pointer whitespace-nowrap shrink-0"
                title="Buka Pengimbas Kod QR Pintu Kelas untuk Masuk Kelas"
              >
                <Camera className="w-3.5 h-3.5 text-[#240509]" />
                <span>Imbas QR Kelas</span>
              </button>
            )}

            {isAdminOrPk && onOpenLiveMonitoring && (
              <button
                id="btn-header-live-monitoring"
                onClick={onOpenLiveMonitoring}
                className="px-3 py-1.5 rounded-xl bg-[#3a0a12] hover:bg-[#4e0e18] text-amber-200 border border-amber-500/40 text-xs font-extrabold transition inline-flex items-center gap-1.5 active:scale-95 shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                title="Buka Panel Pemantauan Masa Nyata (Live Radar PdP)"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
                <span>Monitoring Live</span>
              </button>
            )}

            {onOpenShareApp && (
              <button
                id="btn-header-share-app"
                onClick={onOpenShareApp}
                className="px-3 py-1.5 rounded-xl bg-emerald-800/90 hover:bg-emerald-700 text-white border border-emerald-400/45 text-xs font-extrabold transition inline-flex items-center gap-1.5 active:scale-95 shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                title="Dapatkan Pautan Awam untuk Telefon Guru"
              >
                <Share2 className="w-3.5 h-3.5 text-emerald-200" />
                <span>Pautan Guru</span>
              </button>
            )}
          </div>

          {/* Right Group: Sync, Management & Reporting */}
          <div className="flex items-center flex-wrap gap-2">
            {onRefresh && (
              <button
                id="btn-header-segar-semula"
                onClick={onRefresh}
                disabled={isRefreshing}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition inline-flex items-center gap-1.5 shadow-xs border cursor-pointer whitespace-nowrap shrink-0 ${
                  isRefreshing
                    ? 'bg-amber-400/20 text-amber-200 border-amber-400/50'
                    : 'bg-[#320810] hover:bg-[#490d17] text-amber-100 border-amber-500/35 active:scale-95'
                }`}
                title="Segar Semula Data & Selaraskan dengan Pelayan Awan"
                aria-label="Segar Semula Data"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Menyegerakkan...' : 'Segar Semula'}</span>
              </button>
            )}

            {isAdminOrPk && onOpenResetModal && (
              <button
                id="btn-header-reset-semula"
                onClick={onOpenResetModal}
                className="px-3 py-1.5 rounded-xl bg-[#320810] hover:bg-[#490d17] text-amber-200 border border-amber-500/35 text-xs font-extrabold transition inline-flex items-center gap-1.5 active:scale-95 shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                title="Pusat Kawalan Reset Semula Sistem G-TEPAT (Jadual, Rekod Kehadiran, Kata Laluan)"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                <span>Reset Semula</span>
              </button>
            )}

            {isAdminOrPk && onOpenLogoManager && (
              <button
                onClick={onOpenLogoManager}
                className="px-3 py-1.5 rounded-xl bg-[#320810] hover:bg-[#490d17] text-amber-200 border border-amber-500/35 text-xs font-extrabold transition inline-flex items-center gap-1.5 active:scale-95 shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                title="Pengurusan & Muat Naik Logo Sekolah"
              >
                <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                <span>Logo Sekolah</span>
              </button>
            )}

            {isAdminOrPk && onOpenPrintReport && (
              <button
                onClick={onOpenPrintReport}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] border border-amber-200 text-xs font-black shadow-sm shadow-amber-500/20 transition inline-flex items-center gap-1.5 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5 text-[#240509]" />
                <span>Cetak Laporan</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
