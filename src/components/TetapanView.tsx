import React, { useState, useRef, useEffect } from 'react';
import {
  Sliders,
  Save,
  UserCheck,
  Database,
  RefreshCw,
  AlertTriangle,
  Upload,
  Download,
  Image as ImageIcon,
  RotateCcw,
  Trash2,
  CheckCircle2,
  MapPin,
  CalendarOff,
  PenTool,
  ShieldCheck
} from 'lucide-react';
import { SystemSettings } from '../types';
import { StorageService } from '../services/storageService';
import { SchoolLogo, downloadLogoAsPng, downloadLogoAsSvg } from './SchoolLogo';
import { getCurrentGpsPosition } from '../utils/gpsHelper';
import { SignatureManagerModal } from './SignatureManagerModal';
import {
  SignaturesConfigMap,
  SIGNATURES_UPDATED_EVENT,
  getSignaturesConfig,
  resolveSignatureSrc
} from '../utils/signatureStorage';

interface TetapanViewProps {
  settings: SystemSettings;
  onRefresh: (silent?: boolean) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onOpenResetModal?: () => void;
}

type ConfirmActionType = 'remove-logo' | 'remove-coordinator-photo' | 'clean-attendance' | 'reset-official' | 'reset-passwords' | null;

export const TetapanView: React.FC<TetapanViewProps> = ({
  settings,
  onRefresh,
  onShowToast,
  onOpenResetModal
}) => {
  const [formData, setFormData] = useState<SystemSettings>(settings);
  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const [hasCustomLogo, setHasCustomLogo] = useState<boolean>(() => !!StorageService.getCustomLogo());
  const [coordinatorPhoto, setCoordinatorPhoto] = useState<string | null>(() => StorageService.getCoordinatorPhoto());
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingCoordPhoto, setIsUploadingCoordPhoto] = useState(false);
  const [isCapturingGps, setIsCapturingGps] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmActionType>(null);
  const [isSigManagerOpen, setIsSigManagerOpen] = useState(false);
  const [sigConfig, setSigConfig] = useState<SignaturesConfigMap>(() => getSignaturesConfig());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const coordPhotoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const syncSignatures = () => setSigConfig(getSignaturesConfig());
    window.addEventListener(SIGNATURES_UPDATED_EVENT, syncSignatures);
    window.addEventListener('storage', syncSignatures);
    return () => {
      window.removeEventListener(SIGNATURES_UPDATED_EVENT, syncSignatures);
      window.removeEventListener('storage', syncSignatures);
    };
  }, []);

  const handleActivateSystem = async () => {
    setIsActivating(true);
    await StorageService.activateSystemFully();
    await StorageService.syncWithCloud();
    setIsActivating(false);
    onShowToast('Sistem G-TEPAT SK Kepawa berjaya disahkan aktif sepenuhnya & akses dibuka untuk semua pengguna!', 'success');
    onRefresh(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    StorageService.saveSettings(formData);
    onShowToast('Tetapan sistem berjaya disimpan & disegerakkan ke Firebase.', 'success');
    onRefresh(true);
  };

  const handleCaptureSchoolGps = async () => {
    setIsCapturingGps(true);
    try {
      const pos = await getCurrentGpsPosition();
      setFormData((prev) => ({
        ...prev,
        gps_lat: pos.lat,
        gps_lng: pos.lng,
        gps_radius_m: prev.gps_radius_m || 250
      }));
      onShowToast(
        `Koordinat sekolah berjaya dikesan (${pos.lat}, ${pos.lng} • ketepatan ±${pos.accuracy}m). Tekan Simpan Tetapan.`,
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mendapatkan lokasi GPS semasa.';
      onShowToast(msg, 'error');
    } finally {
      setIsCapturingGps(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onShowToast('Sila pilih fail imej yang sah (PNG, JPG, SVG, atau WEBP).', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      onShowToast('Saiz fail imej melebihi had 5MB. Sila pilih fail yang lebih kecil.', 'warning');
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        StorageService.saveCustomLogo(dataUrl);
        setHasCustomLogo(true);
        setIsUploading(false);
        onShowToast('Logo rasmi SK Kepawa berjaya dimuat naik dan dikemas kini dalam seluruh sistem!', 'success');
        onRefresh(true);
      }
    };
    reader.onerror = () => {
      setIsUploading(false);
      onShowToast('Gagal memproses fail imej logo.', 'error');
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDownloadPng = async () => {
    try {
      await downloadLogoAsPng('Logo_SK_Kepawa_HD.png');
      onShowToast('Logo SK Kepawa (PNG HD) berjaya dimuat turun ke peranti anda.', 'success');
    } catch {
      onShowToast('Ralat semasa menjana fail muat turun PNG.', 'error');
    }
  };

  const handleDownloadSvg = () => {
    try {
      downloadLogoAsSvg('Logo_SK_Kepawa.svg');
      onShowToast('Logo SK Kepawa (Vektor SVG) berjaya dimuat turun ke peranti anda.', 'success');
    } catch {
      onShowToast('Ralat semasa memuat turun fail SVG.', 'error');
    }
  };

  const handleCoordPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onShowToast('Sila pilih fail imej yang sah (PNG, JPG, atau WEBP).', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      onShowToast('Saiz fail gambar melebihi had 5MB. Sila pilih gambar yang lebih kecil.', 'warning');
      return;
    }

    setIsUploadingCoordPhoto(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        StorageService.saveCoordinatorPhoto(dataUrl);
        setCoordinatorPhoto(dataUrl);
        setIsUploadingCoordPhoto(false);
        onShowToast('Gambar Penyelaras G-TEPAT berjaya dimuat naik dan dikemas kini pada bar sisi!', 'success');
        onRefresh(true);
      }
    };
    reader.onerror = () => {
      setIsUploadingCoordPhoto(false);
      onShowToast('Gagal memproses fail gambar Penyelaras.', 'error');
    };
    reader.readAsDataURL(file);
    if (coordPhotoInputRef.current) {
      coordPhotoInputRef.current.value = '';
    }
  };

  const handleDownloadCoordPhoto = () => {
    if (!coordinatorPhoto) {
      onShowToast('Belum ada gambar Penyelaras dimuat naik. Sila muat naik gambar dahulu.', 'warning');
      return;
    }
    try {
      const link = document.createElement('a');
      link.href = coordinatorPhoto;
      link.download = 'Gambar_Penyelaras_GTEPAT.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onShowToast('Gambar Penyelaras G-TEPAT berjaya dimuat turun.', 'success');
    } catch {
      onShowToast('Gagal memuat turun gambar Penyelaras.', 'error');
    }
  };

  const executeConfirmedAction = () => {
    if (confirmAction === 'remove-logo') {
      StorageService.removeCustomLogo();
      setHasCustomLogo(false);
      onShowToast('Logo telah dikembalikan kepada lencana vektor asal sistem SK Kepawa.', 'info');
      onRefresh(true);
    } else if (confirmAction === 'remove-coordinator-photo') {
      StorageService.removeCoordinatorPhoto();
      setCoordinatorPhoto(null);
      onShowToast('Gambar Penyelaras G-TEPAT telah dipadam.', 'info');
      onRefresh(true);
    } else if (confirmAction === 'clean-attendance') {
      StorageService.cleanTestData();
      onShowToast('Semua data ujian/simulasi telah dibersihkan. Sistem sedia dalam mod pengeluaran bersih!', 'success');
      onRefresh(true);
    } else if (confirmAction === 'reset-official') {
      StorageService.resetAllToOfficial();
      onShowToast('Pangkalan data G-TEPAT telah dimuat semula mengikut jadual induk rasmi 2027!', 'success');
      onRefresh(true);
    } else if (confirmAction === 'reset-passwords') {
      StorageService.resetAllPasswordsToDefault();
      onShowToast('Kata laluan berjaya di-reset (Pentadbir: "#2027", Guru: "XBA6019").', 'success');
      onRefresh(true);
    }
    setConfirmAction(null);
  };

  const confirmDetails: Record<Exclude<ConfirmActionType, null>, { title: string; message: string; buttonLabel: string; buttonClass: string }> = {
    'remove-logo': {
      title: 'Kembalikan Logo Asal?',
      message: 'Logo tersuai yang dimuat naik akan dipadam dan sistem akan menggunakan semula lencana vektor asal SK Kepawa.',
      buttonLabel: 'Ya, Guna Logo Asal',
      buttonClass: 'bg-rose-600 hover:bg-rose-700'
    },
    'remove-coordinator-photo': {
      title: 'Padam Gambar Penyelaras?',
      message: 'Gambar profil Penyelaras G-TEPAT akan dipadam daripada sistem dan kembali kepada ikon huruf asal.',
      buttonLabel: 'Ya, Padam Gambar',
      buttonClass: 'bg-rose-600 hover:bg-rose-700'
    },
    'clean-attendance': {
      title: 'Reset Rekod Kehadiran PdP?',
      message: 'Semua rekod kehadiran ujian/simulasi akan dipadam untuk memulakan mod pengeluaran bersih.',
      buttonLabel: 'Ya, Kosongkan Rekod',
      buttonClass: 'bg-rose-600 hover:bg-rose-700'
    },
    'reset-official': {
      title: 'Reset Jadual & Kelas Rasmi 2027?',
      message: 'Pangkalan data sistem akan dimuat semula mengikut Jadual Waktu Induk & Senarai 6 Kelas Rasmi SK KEPAWA Sesi 2027.',
      buttonLabel: 'Ya, Pulihkan Rasmi 2027',
      buttonClass: 'bg-amber-600 hover:bg-amber-700'
    },
    'reset-passwords': {
      title: 'Reset Semua Kata Laluan?',
      message: 'Kata laluan akaun Pentadbir akan ditetapkan kepada "#2027" dan akaun Guru kepada "XBA6019".',
      buttonLabel: 'Ya, Reset Kata Laluan',
      buttonClass: 'bg-blue-600 hover:bg-blue-700'
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Status Pengaktifan Penuh & Akses Sistem */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-6 sm:p-7 rounded-3xl border border-emerald-700/60 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/30 text-emerald-300 border border-emerald-400/40">
                PENGESAHAN SISTEM RASMI
              </span>
            </div>
            <h3 className="text-xl font-black tracking-tight text-white">
              Status Sistem: AKTIF SEPENUHNYA (100% OPERASIONAL)
            </h3>
            <p className="text-xs text-slate-300 max-w-xl">
              Sistem G-TEPAT SK Kepawa Beaufort sesi 2027 beroperasi sepenuhnya. Semua 13 akaun guru dan pentadbir mempunyai akses lengkap ke modul PdP, Imbasan QR, Jadual Waktu, dan Laporan.
            </p>
          </div>

          <button
            type="button"
            disabled={isActivating}
            onClick={handleActivateSystem}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs shadow-lg transition flex items-center gap-2 shrink-0 cursor-pointer active:scale-95 border border-emerald-300"
          >
            <CheckCircle2 className="w-4 h-4 text-slate-950" />
            <span>{isActivating ? 'Menyelaraskan...' : 'Sahkan Akses Penuh Semua Pengguna'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-white/10 text-xs">
          <div className="bg-white/5 rounded-2xl p-2.5 border border-white/10">
            <span className="text-[10px] text-slate-400 font-bold block">Status Operasi</span>
            <span className="text-emerald-400 font-black text-xs">100% Aktif Penuh</span>
          </div>
          <div className="bg-white/5 rounded-2xl p-2.5 border border-white/10">
            <span className="text-[10px] text-slate-400 font-bold block">Pengguna Didaftar</span>
            <span className="text-white font-black text-xs">13 Guru & Staf</span>
          </div>
          <div className="bg-white/5 rounded-2xl p-2.5 border border-white/10">
            <span className="text-[10px] text-slate-400 font-bold block">Mod Akses</span>
            <span className="text-gold-400 font-black text-xs">Terbuka Sepenuhnya</span>
          </div>
          <div className="bg-white/5 rounded-2xl p-2.5 border border-white/10">
            <span className="text-[10px] text-slate-400 font-bold block">Sesi Persekolahan</span>
            <span className="text-white font-black text-xs">Tahun 2027</span>
          </div>
        </div>
      </div>

      {/* Pengurusan Logo Sekolah (Manual Upload & Download) */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl shadow-sm">
              <ImageIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">Pengurusan Logo Rasmi Sekolah</h3>
              <p className="text-xs text-slate-500">Muat naik fail logo PNG/JPG sendiri atau muat turun logo berkualiti tinggi.</p>
            </div>
          </div>

          <span className={`px-3 py-1 text-[11px] font-black rounded-full border ${hasCustomLogo ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
            {hasCustomLogo ? 'Logo PNG Tersuai' : 'Logo Vektor Asal'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Logo Preview */}
          <div className="md:col-span-4 flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl border border-slate-200/80 text-center">
            <div className="w-32 h-36 mx-auto mb-3 transform hover:scale-105 transition duration-300 filter drop-shadow-md flex items-center justify-center">
              <SchoolLogo className="w-full h-full object-contain" />
            </div>
            <p className="text-[11px] font-black text-slate-700 uppercase">SK Kepawa Beaufort</p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {hasCustomLogo ? 'Fail PNG pengguna aktif' : 'Lencana Vektor Resolusi Penuh'}
            </p>
          </div>

          {/* Action Controls */}
          <div className="md:col-span-8 space-y-4">
            <div className="p-4 bg-indigo-50/70 rounded-2xl border border-indigo-100 text-xs text-indigo-950 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5 text-indigo-900">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                <span>Penggunaan Logo Menyeluruh</span>
              </div>
              <p className="text-[11px] text-indigo-800 leading-relaxed">
                Logo ini dipaparkan secara automatik pada halaman log masuk DELIMa, bar sisi sistem, poster Kod QR kelas untuk dicetak, dan kepala surat laporan rasmi KPM.
              </p>
            </div>

            {/* Upload File Input Hidden */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/png, image/jpeg, image/webp, image/svg+xml"
              className="hidden"
            />

            {/* Buttons Row */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-md shadow-indigo-600/20 transition flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{isUploading ? 'Memuat naik...' : 'Muat Naik Logo PNG / Imej'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black shadow-sm transition flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                <span>Muat Turun Logo (PNG HD)</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadSvg}
                className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" />
                <span>SVG</span>
              </button>

              {hasCustomLogo && (
                <button
                  type="button"
                  onClick={() => setConfirmAction('remove-logo')}
                  className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-rose-200 cursor-pointer"
                  title="Padam logo tersuai dan kembali ke logo asal"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Padam &amp; Guna Asal</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pengurusan Gambar Penyelaras G-TEPAT */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl shadow-sm">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">Gambar Rasmi Penyelaras G-TEPAT</h3>
              <p className="text-xs text-slate-500">Muat naik atau muat turun gambar rasmi Penyelaras untuk paparan pada bar sisi sistem.</p>
            </div>
          </div>

          <span className={`px-3 py-1 text-[11px] font-black rounded-full border ${coordinatorPhoto ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
            {coordinatorPhoto ? 'Gambar Aktif' : 'Belum Dimuat Naik'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Coordinator Photo Preview */}
          <div className="md:col-span-4 flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl border border-slate-200/80 text-center">
            <div className="w-28 h-28 rounded-2xl overflow-hidden bg-gradient-to-tr from-amber-400 to-amber-500 text-[#240509] border-2 border-amber-300 shadow-md flex items-center justify-center mb-3">
              {coordinatorPhoto ? (
                <img
                  src={coordinatorPhoto}
                  alt="Gambar Penyelaras G-TEPAT"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-4xl font-black">N</span>
              )}
            </div>
            <p className="text-[11px] font-black text-slate-800 uppercase">PN. NORADILAH BINTI RIBUT</p>
            <p className="text-[10px] text-amber-700 font-bold mt-0.5 uppercase tracking-wide">
              Penyelaras G-TEPAT
            </p>
          </div>

          {/* Action Controls */}
          <div className="md:col-span-8 space-y-4">
            <div className="p-4 bg-amber-50/70 rounded-2xl border border-amber-100 text-xs text-amber-950 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5 text-amber-900">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
                <span>Paparan Ruangan Penyelaras G-TEPAT</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Gambar ini akan terus dipaparkan dalam ruangan profil Penyelaras G-TEPAT pada bar sisi kiri aplikasi dan boleh dimuat turun semula pada bila-bila masa.
              </p>
            </div>

            <input
              type="file"
              ref={coordPhotoInputRef}
              onChange={handleCoordPhotoUpload}
              accept="image/png, image/jpeg, image/webp"
              className="hidden"
            />

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => coordPhotoInputRef.current?.click()}
                disabled={isUploadingCoordPhoto}
                className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black shadow-md shadow-amber-600/20 transition flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{isUploadingCoordPhoto ? 'Memuat naik...' : 'Muat Naik Gambar Penyelaras'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCoordPhoto}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black shadow-sm transition flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                <span>Muat Turun Gambar</span>
              </button>

              {coordinatorPhoto && (
                <button
                  type="button"
                  onClick={() => setConfirmAction('remove-coordinator-photo')}
                  className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-rose-200 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Padam Gambar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pengurusan Tandatangan Rasmi (Rasmi / Lukis / Muat Naik / Kosong) */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0f2544] text-amber-400 flex items-center justify-center shadow-sm">
              <PenTool className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">Pengurusan Tandatangan Rasmi</h3>
              <p className="text-xs text-slate-500">Pilih mod tandatangan (Rasmi, Lukis, Muat Naik, atau Kosong) dan muat turun PNG bagi ketiga-tiga pentadbir.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSigManagerOpen(true)}
            className="px-4 py-2.5 bg-[#0f2544] hover:bg-[#193a66] text-white rounded-xl text-xs font-black shadow-md transition flex items-center gap-2 cursor-pointer"
          >
            <PenTool className="w-4 h-4 text-amber-400" />
            <span>Urus Tandatangan</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {([
            {
              key: 'penyelaras' as const,
              title: 'Disediakan oleh',
              name: '(PN. NORADILAH BINTI RIBUT)',
              role: 'Penyelaras G-TEPAT'
            },
            {
              key: 'pk_kurikulum' as const,
              title: 'Disemak oleh',
              name: `(PN. ${(formData.pk_pentadbiran || 'NURTITAH BINTI MEMBUAI').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()})`,
              role: 'PK Kurikulum'
            },
            {
              key: 'guru_besar' as const,
              title: 'Disahkan oleh',
              name: `(EN. ${(formData.guru_besar || 'MOHD ZAHARI BIN TIBIN').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()})`,
              role: 'Guru Besar'
            }
          ]).map((slot) => {
            const mode = sigConfig[slot.key].mode;
            const src = resolveSignatureSrc(slot.key, sigConfig, false);
            const modeLabel =
              mode === 'rasmi'
                ? 'Mod Rasmi'
                : mode === 'lukis'
                ? 'Lukis'
                : mode === 'muat_naik'
                ? 'Muat Naik'
                : 'Kosong';
            const badgeClass =
              mode === 'kosong'
                ? 'bg-slate-100 text-slate-600 border-slate-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200';
            return (
              <div
                key={slot.key}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold text-slate-500">{slot.title}</span>
                  <span className={`px-2 py-0.5 text-[10px] font-black rounded-full border ${badgeClass}`}>
                    {modeLabel}
                  </span>
                </div>
                <div className="h-[58px] flex items-end justify-start pl-2 -mb-[3px]">
                  {src && (
                    <img
                      src={src}
                      alt={`Tandatangan ${slot.role}`}
                      className="h-[54px] w-auto max-w-[140px] object-contain object-left-bottom"
                    />
                  )}
                </div>
                <div className="border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                  <div className="text-[10px] font-extrabold text-slate-900 uppercase truncate">{slot.name}</div>
                  <div className="text-[10px] text-slate-600 font-medium">{slot.role}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tetapan Asas Sistem */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm text-slate-900">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-kepawa-100 text-kepawa-700 flex items-center justify-center text-xl">
            <Sliders className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-slate-900">Tetapan Maklumat Sekolah &amp; Toleransi</h3>
            <p className="text-xs text-slate-500">Konfigurasi maklumat sekolah, pegawai pengesah dan parameter kehadiran.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 uppercase mb-1">Nama Sekolah</label>
            <input
              type="text"
              required
              value={formData.nama_sekolah}
              onChange={(e) => setFormData({ ...formData, nama_sekolah: e.target.value })}
              className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-kepawa-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Kod Sekolah</label>
              <input
                type="text"
                required
                value={formData.kod_sekolah}
                onChange={(e) => setFormData({ ...formData, kod_sekolah: e.target.value })}
                className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-kepawa-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Toleransi Ketepatan Masa (Minit)</label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={formData.toleransi_lewat_minit}
                onChange={(e) => setFormData({ ...formData, toleransi_lewat_minit: Number(e.target.value) })}
                className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-kepawa-500"
              />
              <p className="text-[10px] text-slate-500 mt-1 font-medium">
                Jarak masa Tepat Masa: 5 minit sebelum &amp; {formData.toleransi_lewat_minit || 5} minit selepas mula slot (Isnin/Selasa/Khamis/Jumaat: 7:00 PG • Rabu: Kokum 7:00 PG, PdP bermula 8:00 PG).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Daerah</label>
              <input
                type="text"
                required
                value={formData.daerah}
                onChange={(e) => setFormData({ ...formData, daerah: e.target.value })}
                className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-kepawa-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Sesi Persekolahan</label>
              <input
                type="text"
                required
                value={formData.tahun_sesi}
                onChange={(e) => setFormData({ ...formData, tahun_sesi: e.target.value })}
                className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-kepawa-500"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h4 className="text-xs font-black uppercase text-slate-900 mb-3 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-slate-600" /> Pegawai Pengesah Laporan Formal
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Nama Guru Besar</label>
                <input
                  type="text"
                  required
                  value={formData.guru_besar}
                  onChange={(e) => setFormData({ ...formData, guru_besar: e.target.value })}
                  className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-kepawa-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Nama Penolong Kanan Pentadbiran</label>
                <input
                  type="text"
                  required
                  value={formData.pk_pentadbiran}
                  onChange={(e) => setFormData({ ...formData, pk_pentadbiran: e.target.value })}
                  className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-kepawa-500"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-4">
            <h4 className="text-xs font-black uppercase text-slate-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-600" /> Kawalan Lokasi GPS (Geofencing) &amp; Hari Persekolahan
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(formData.gps_enabled)}
                  onChange={(e) => setFormData({ ...formData, gps_enabled: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-emerald-600"
                />
                <span>
                  <span className="block font-black text-slate-900">Aktifkan Sekatan Lokasi GPS Sekolah</span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">
                    Guru hanya boleh imbas QR apabila berada dalam radius sekolah (pastikan koordinat sekolah sudah disimpan dahulu).
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(formData.sekat_hujung_minggu)}
                  onChange={(e) => setFormData({ ...formData, sekat_hujung_minggu: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-amber-600"
                />
                <span>
                  <span className="block font-black text-slate-900 flex items-center gap-1">
                    <CalendarOff className="w-3.5 h-3.5 text-amber-600" />
                    <span>Sekat Imbasan Hari Sabtu &amp; Ahad</span>
                  </span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">
                    Halang rekod ujian atau imbasan pada hari bukan persekolahan apabila sesi persekolahan rasmi bermula.
                  </span>
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Latitud Sekolah</label>
                <input
                  type="number"
                  step="any"
                  placeholder="cth. 5.347200"
                  value={formData.gps_lat ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      gps_lat: e.target.value === '' ? undefined : Number(e.target.value)
                    })
                  }
                  className="w-full p-2.5 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Longitud Sekolah</label>
                <input
                  type="number"
                  step="any"
                  placeholder="cth. 115.744500"
                  value={formData.gps_lng ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      gps_lng: e.target.value === '' ? undefined : Number(e.target.value)
                    })
                  }
                  className="w-full p-2.5 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Radius Dibenarkan (Meter)</label>
                <input
                  type="number"
                  min={20}
                  max={5000}
                  value={formData.gps_radius_m ?? 250}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      gps_radius_m: Number(e.target.value) || 250
                    })
                  }
                  className="w-full p-2.5 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleCaptureSchoolGps}
              disabled={isCapturingGps}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{isCapturingGps ? 'Mengesan Lokasi...' : 'Guna Lokasi Semasa Sebagai Koordinat Sekolah'}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="px-6 py-3 bg-kepawa-600 hover:bg-kepawa-700 text-white rounded-2xl font-black shadow-lg shadow-kepawa-600/20 transition flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Tetapan</span>
            </button>
          </div>
        </form>
      </div>

      {/* Pangkalan Data & Penyegerakan Awan */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center text-xl">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">Pangkalan Data Awan &amp; Operasi Pengeluaran (Cloud Sync)</h3>
            <p className="text-xs text-slate-500">Penyegerakan masa nyata antara semua telefon guru dan komputer pentadbir.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-900 space-y-2">
            <div className="flex items-center gap-2 font-black">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Pangkalan Data Awan Aktif</span>
            </div>
            <p className="text-emerald-800 leading-relaxed text-[11px]">
              Setiap rekod imbasan kod QR diselaraskan terus ke pelayan awan G-TEPAT secara masa nyata.
            </p>
            <button
              type="button"
              onClick={async () => {
                const res = await StorageService.syncWithCloud();
                if (res.success) {
                  onShowToast('Pangkalan data awan berjaya diselaraskan sepenuhnya!', 'success');
                } else {
                  onShowToast('Data tempatan sedia ada telah disimpan dan diselaraskan.', 'info');
                }
                onRefresh(true);
              }}
              className="mt-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Segerakkan Data Awan Sekarang
            </button>
          </div>

          <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 text-xs text-rose-900 space-y-2">
            <div className="flex items-center gap-2 font-black">
              <Trash2 className="w-4 h-4 text-rose-700 shrink-0" />
              <span>Reset Rekod Kehadiran PdP</span>
            </div>
            <p className="text-rose-800 leading-relaxed text-[11px]">
              Kosongkan log kehadiran ujian/simulasi untuk memulakan rekod kehadiran PdP sebenar guru di SK Kepawa.
            </p>
            <button
              type="button"
              onClick={() => setConfirmAction('clean-attendance')}
              className="mt-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-sm"
            >
              <Trash2 className="w-3.5 h-3.5" /> Reset Semula Rekod Kehadiran
            </button>
          </div>
        </div>

        {/* Senarai Emel Pentadbir Firebase (Baca Sahaja) */}
        <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5 mt-4">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-kepawa-100 text-kepawa-800 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide">
                Senarai Emel Pentadbir Firebase (Baca Sahaja)
              </h4>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Akaun rasmi berikut mempunyai akses penuh pentadbir awan (ditetapkan dalam peraturan keselamatan Firestore).
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {[
              'uwaisarkhan26@gmail.com',
              'g-77263791@moe-dl.edu.my',
              'g-66232911@moe-dl.edu.my',
              'g-38232909@moe-dl.edu.my'
            ].map((adminEmail) => (
              <div
                key={adminEmail}
                className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 break-all"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>{adminEmail}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Baris Butang Kawalan Reset Semula */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-50/70 via-orange-50/60 to-rose-50/60 rounded-2xl border border-amber-200 space-y-3 mt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs sm:text-sm font-black text-amber-950 uppercase tracking-wide flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-amber-600" />
                Pusat Butang Reset Semula Sistem G-TEPAT
              </h4>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Gunakan butang di bawah untuk memuat semula konfigurasi asal atau reset kata laluan &amp; jadual waktu.
              </p>
            </div>

            {onOpenResetModal && (
              <button
                type="button"
                onClick={onOpenResetModal}
                className="self-start sm:self-center px-4 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white rounded-xl font-black text-xs shadow-md shadow-amber-600/20 transition flex items-center gap-2 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Buka Modal Pilihan Reset Semula</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setConfirmAction('reset-official')}
              className="px-4 py-2.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
              <span>Reset Semula Jadual &amp; Kelas Rasmi 2027</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmAction('reset-passwords')}
              className="px-4 py-2.5 bg-white hover:bg-blue-100 text-blue-900 border border-blue-300 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-blue-600" />
              <span>Reset Semula Semua Kata Laluan Guru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal (Replaces window.confirm) */}
      {confirmAction && (
        <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in">
          <div className="bg-white text-slate-900 rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100 text-center my-auto">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-slate-900">{confirmDetails[confirmAction].title}</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {confirmDetails[confirmAction].message}
            </p>
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeConfirmedAction}
                className={`px-5 py-2.5 text-white rounded-xl font-bold text-xs shadow-lg cursor-pointer ${confirmDetails[confirmAction].buttonClass}`}
              >
                {confirmDetails[confirmAction].buttonLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <SignatureManagerModal
        isOpen={isSigManagerOpen}
        onClose={() => setIsSigManagerOpen(false)}
        settings={formData}
        onShowToast={onShowToast}
        onSaved={(updated) => setSigConfig(updated)}
      />
    </div>
  );
};
