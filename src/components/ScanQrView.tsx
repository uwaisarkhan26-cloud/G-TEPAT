import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { 
  Camera, 
  Shield, 
  QrCode, 
  RefreshCw, 
  Upload, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles,
  SwitchCamera,
  Smartphone,
  History,
  Clock,
  Calendar
} from 'lucide-react';
import { ClassItem, SessionData, AttendanceRecord } from '../types';
import { Html5Qrcode, Html5QrcodeSupportedFormats, CameraDevice } from 'html5-qrcode';
import { evaluateScanTiming, formatSlotBadgeLabel } from '../utils/attendanceTiming';
import { resolveClassFromQrPayload } from '../utils/qrClassMatcher';
import { detectInAppBrowser } from '../utils/inAppBrowser';

interface ScanQrViewProps {
  classes: ClassItem[];
  session: SessionData;
  onScanSuccess: (className: string) => void;
  records?: AttendanceRecord[];
  toleransiMinit?: number;
  isFirebaseConnected?: boolean;
  onConnectFirebase?: () => void;
}

export const ScanQrView: React.FC<ScanQrViewProps> = ({
  classes,
  session,
  onScanSuccess,
  records = [],
  toleransiMinit = 5,
  isFirebaseConnected = false,
  onConnectFirebase
}) => {
  const [nowTime, setNowTime] = useState<Date>(() => new Date());
  const [scannerActive, setScannerActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [availableCameras, setAvailableCameras] = useState<CameraDevice[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [lastScannedResult, setLastScannedResult] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const canUploadQrFile =
    session.role === 'admin' ||
    session.role === 'pentadbir' ||
    session.role === 'penyelaras';

  const inAppInfo = useMemo(() => detectInAppBrowser(), []);

  // User's recent attendance records (instant proof & verification that teacher's scan was saved)
  const myRecords = useMemo(() => {
    const teacherName = (session?.nama || '').trim().toLowerCase();
    return (records || [])
      .filter(r => {
        const recordGuru = (r.guru || '').trim().toLowerCase();
        return recordGuru.includes(teacherName) || teacherName.includes(recordGuru) || recordGuru === teacherName;
      })
      .slice(0, 5);
  }, [records, session?.nama]);

  useEffect(() => {
    const timer = setInterval(() => setNowTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timingEval = useMemo(
    () => evaluateScanTiming(nowTime, toleransiMinit, 5),
    [nowTime, toleransiMinit]
  );
  
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const captureInputRef = useRef<HTMLInputElement | null>(null);
  const retryTimeoutRef = useRef<any>(null);
  const isStartingRef = useRef<boolean>(false);
  const manualCameraIdRef = useRef<string>('');
  const containerId = 'gtepat-qr-camera-stream';

  // Play crisp audio beep
  const playBeep = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);

      if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
      }
    } catch {
      // Audio context might be restricted before user gesture
    }
  };

  // Decode and match class
  const handleDecoded = useCallback((decodedText: string) => {
    if (isProcessing) return;
    setScanError(null);
    setIsProcessing(true);
    playBeep();
    setLastScannedResult(decodedText);

    // Stop scanner if active
    if (scannerRef.current && scannerRef.current.isScanning) {
      scannerRef.current.stop().catch(() => {});
      setScannerActive(false);
    }

    const matchResult = resolveClassFromQrPayload(decodedText, classes);
    if (!matchResult.matched || !matchResult.className) {
      setIsProcessing(false);
      setLastScannedResult(null);
      setScanError(
        `Kod QR "${matchResult.cleanedPayload || decodedText.trim()}" tidak dikenali sebagai kelas rasmi SK Kepawa. Sila pastikan anda mengimbas Poster Kod QR bilik darjah yang sah.`
      );
      return;
    }

    const resolvedClassName = matchResult.className;

    setTimeout(() => {
      try {
        onScanSuccess(resolvedClassName);
      } finally {
        setIsProcessing(false);
      }
    }, 700);
  }, [classes, isProcessing, onScanSuccess]);

  // Stop camera cleanly
  const stopScanner = async () => {
    try {
      if (scannerRef.current && scannerRef.current.isScanning) {
        await scannerRef.current.stop();
      }
    } catch (e) {
      console.warn('Error stopping scanner:', e);
    } finally {
      setScannerActive(false);
    }
  };

  // Start camera with single-flight lock (prevents Android/Samsung double-start race)
  const startScanner = async (overrideFacing?: 'environment' | 'user', overrideDeviceId?: string) => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;
    setCameraError(null);
    setIsProcessing(false);

    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }

    const activeFacing = overrideFacing || facingMode;
    const activeDeviceId = overrideDeviceId !== undefined ? overrideDeviceId : manualCameraIdRef.current;

    const runStart = async (attempt = 0): Promise<void> => {
      const containerEl = document.getElementById(containerId);
      if (!containerEl) {
        if (attempt < 12) {
          await new Promise(resolve => setTimeout(resolve, 100));
          return runStart(attempt + 1);
        }
        setCameraError('Ruang paparan kamera tidak dapat dimuatkan. Sila tekan butang "Aktifkan Kamera Sekarang" di bawah.');
        return;
      }

      try {
        await stopScanner();

        if (!scannerRef.current) {
          scannerRef.current = new Html5Qrcode(containerId, {
            formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
            verbose: false
          });
        }

        // Use facingMode directly unless user explicitly picked a camera ID (avoids multi-lens lockups on Samsung/Android)
        const cameraConfig: string | MediaTrackConstraints = activeDeviceId
          ? { deviceId: { exact: activeDeviceId } }
          : { facingMode: activeFacing };

        await scannerRef.current.start(
          cameraConfig,
          {
            fps: 15,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
              const qrboxSize = Math.max(180, Math.floor(minEdge * 0.72));
              return {
                width: qrboxSize,
                height: qrboxSize
              };
            },
            aspectRatio: 1.0
          },
          (decodedText) => {
            handleDecoded(decodedText);
          },
          () => {
            // frame scanning
          }
        );

        setScannerActive(true);

        // Enumerate cameras AFTER stream permission is granted (safe, no state-triggered restart)
        try {
          const devices = await Html5Qrcode.getCameras();
          if (devices && devices.length > 0) {
            setAvailableCameras(devices);
          }
        } catch {
          // ignore camera enumeration errors
        }
      } catch (err: any) {
        console.warn('Scanner start error:', err);
        setScannerActive(false);
        const errMsg = err?.message || String(err);
        if (errMsg.includes('NotAllowedError') || errMsg.includes('Permission') || errMsg.includes('denied')) {
          setCameraError(
            'Akses kamera disekat pada aplikasi pelayar telefon anda. Jika keluar mesej "Update permissions" / "Internet needs camera access", tekan "Update permissions" → Kebenaran (Permissions) → Kamera → Benarkan (Allow), kemudian tekan "Aktifkan Kamera Sekarang".'
          );
        } else if (errMsg.includes('NotFoundError') || errMsg.includes('DevicesNotFoundError')) {
          setCameraError('Tiada kamera dikesan pada pelayar ini. Anda masih boleh guna butang "Ambil Foto QR" di bawah.');
        } else if (errMsg.includes('NotReadableError') || errMsg.includes('Could not start video source')) {
          setCameraError('Kamera sedang digunakan oleh aplikasi lain atau pelayar menyekat video. Tutup aplikasi kamera lain atau guna "Ambil Foto QR".');
        } else {
          setCameraError('Kamera langsung belum aktif. Pastikan kebenaran Kamera pelayar (Chrome/Samsung Internet/Safari) telah dibenarkan, atau guna "Ambil Foto QR".');
        }
      }
    };

    try {
      await runStart();
    } finally {
      isStartingRef.current = false;
    }
  };

  // Request camera permission explicitly via user gesture
  const handleRequestCameraPermission = async () => {
    setCameraError(null);
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setCameraError('Akses kamera memerlukan sambungan HTTPS yang selamat. Sila buka pautan rasmi HTTPS atau guna butang "Ambil Foto QR".');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Pelayar dalam aplikasi ini (cth. pelayar WhatsApp/Telegram) tidak menyokong kamera langsung. Sila buka dalam Chrome / Safari / Samsung Internet, atau guna "Ambil Foto QR".');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode }
      });
      stream.getTracks().forEach(t => t.stop());
      await startScanner(facingMode, manualCameraIdRef.current);
    } catch (err: any) {
      console.warn('Camera request error:', err);
      const msg = err?.name || err?.message || '';
      if (String(msg).includes('NotAllowed') || String(msg).includes('Permission')) {
        setCameraError(
          'Kebenaran kamera belum dibenarkan oleh telefon/pelayar anda. Jika muncul butang "Update permissions" di bawah skrin, tekan butang tersebut → Permissions → Camera → Allow. Selepas itu, tekan "Aktifkan Kamera Sekarang".'
        );
      } else {
        await startScanner(facingMode, manualCameraIdRef.current);
      }
    }
  };

  // Toggle Camera Facing
  const toggleCameraFacing = async () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    manualCameraIdRef.current = '';
    setSelectedCameraId('');
    setFacingMode(nextFacing);
    await startScanner(nextFacing, '');
  };

  // Switch Selected Camera
  const handleCameraChange = async (newCameraId: string) => {
    manualCameraIdRef.current = newCameraId;
    setSelectedCameraId(newCameraId);
    await startScanner(facingMode, newCameraId);
  };

  // Start once on mount cleanly
  useEffect(() => {
    startScanner('environment', '');
    return () => {
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  // Handle File Upload (Admin / Pentadbir / Penyelaras only)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!canUploadQrFile) {
      e.target.value = '';
      setScanError('Akaun guru dihadkan kepada imbasan kamera langsung sahaja.');
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError(null);

    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode(containerId);
      }
      const result = await scannerRef.current.scanFile(file, true);
      handleDecoded(result);
    } catch {
      setScanError('Kod QR tidak dapat dibaca dari gambar yang dimuat naik. Sila pastikan gambar terang, jelas dan berfokus.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 sm:space-y-5 pb-12">
      {/* Top Banner Card */}
      <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm text-center">
        <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-tr from-gold-500 to-amber-400 text-slate-950 rounded-2xl flex items-center justify-center mx-auto mb-2 shadow-md shadow-gold-500/20">
          <Camera className="w-6 h-6 sm:w-7 sm:h-7 text-slate-950" />
        </div>
        <div className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-kepawa-50 text-kepawa-800 text-[10px] sm:text-xs font-black uppercase mb-1.5 max-w-full leading-tight">
          <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gold-600 shrink-0" />
          <span>
            PENGIMBAS KEHADIRAN PdP{' '}
            <span className="whitespace-nowrap">G-TEPAT 2027</span>
          </span>
        </div>
        <h3 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
          Imbas Kod QR Pintu Bilik Darjah
        </h3>
        <p className="text-[11px] sm:text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
          Halakan kamera ke <strong>Poster Kod QR di pintu kelas</strong> semasa masuk untuk merekod kehadiran tepat pada masanya.
        </p>

        {/* In-App Browser Warning (WhatsApp / Telegram / Social WebView) */}
        {inAppInfo.isInApp && (
          <div className="mt-3 p-3 rounded-2xl bg-rose-50 border-2 border-rose-400 text-rose-950 text-left max-w-xl mx-auto flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-snug">
              <div className="font-black">Dibuka Dalam Aplikasi {inAppInfo.appName} — Kamera / GPS Mungkin Disekat</div>
              <div className="text-rose-900 mt-0.5">
                Sila tekan menu <strong>(&#8942;)</strong> dan pilih <strong>&ldquo;Buka dalam Chrome / Safari&rdquo;</strong> untuk menggunakan pengimbas kamera langsung dan lokasi GPS dengan lancar.
              </div>
            </div>
          </div>
        )}

        {/* Firebase Live Sync Indicator for Cross-Device Monitoring */}
        {isFirebaseConnected ? (
          <div className="mt-3 px-3 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-bold max-w-xl mx-auto flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span>Segerak Live Aktif — Imbasan QR terus masuk ke Monitoring Live Admin.</span>
          </div>
        ) : (
          <div className="mt-3 p-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-left max-w-xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-[11px] leading-snug">
              <div className="font-black">Mod Setempat (Belum Sambung Firebase Live)</div>
              <div className="text-amber-900 mt-0.5">
                Log masuk dengan butang Google/DELIMa supaya imbasan QR terus dihantar ke Monitoring Live Admin.
              </div>
            </div>
            {onConnectFirebase && (
              <button
                type="button"
                onClick={onConnectFirebase}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black shrink-0 cursor-pointer transition"
              >
                Sambung Google / DELIMa
              </button>
            )}
          </div>
        )}

        {/* Live Scan Window Indicator (dynamic tolerance around slot start) */}
        <div className={`mt-3.5 p-3 rounded-2xl border text-left max-w-xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 ${
          timingEval.isOutsideSchoolHours
            ? 'bg-rose-50 border-rose-200 text-rose-950'
            : timingEval.status === 'TEPAT MASA'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
        }`}>
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
              timingEval.isOutsideSchoolHours
                ? 'bg-rose-600 text-white'
                : timingEval.status === 'TEPAT MASA'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-500 text-slate-950'
            }`}>
              <Clock className="w-4 h-4" />
            </div>
            <div className="text-[11px] leading-snug min-w-0 flex-1">
              <div className="font-black flex items-center justify-between sm:justify-start flex-wrap gap-1.5">
                <span className="truncate">
                  {timingEval.isOutsideSchoolHours
                    ? !timingEval.isSchoolDay
                      ? 'Di Luar Hari Persekolahan'
                      : 'Di Luar Waktu Sesi Sekolah'
                    : timingEval.isKokumWindow
                      ? `Kokurikulum Rabu 7.00–8.00 PG (${timingEval.activeSlot.id})`
                      : `${timingEval.activeSlot.id} (${timingEval.activeSlot.code})`}
                </span>
                <span className="font-mono px-1.5 py-0.5 rounded bg-white/90 border border-slate-200 text-[10px] text-slate-800 shrink-0">
                  {nowTime.toLocaleTimeString('en-GB', { hour12: false })}
                </span>
              </div>
              <div className="text-[11px] mt-1 font-medium text-slate-700 leading-relaxed">
                {timingEval.isOutsideSchoolHours ? (
                  <>{timingEval.reasonNote} &bull; Zon rasmi {timingEval.activeSlot.id}: <strong>{timingEval.windowDisplay}</strong></>
                ) : timingEval.isWednesday ? (
                  timingEval.isKokumWindow ? (
                    <>Thn 3–6: Sukan &amp; Permainan (07:00–08:00 PG · PdP W1 mula <strong>08:00</strong>) &bull; Thn 1 &amp; 2: PdP biasa (S1 <strong>07:00</strong>, S2 <strong>07:30</strong>)</>
                  ) : (
                    <>Zon Tepat Masa (±{toleransiMinit} min): <strong>{timingEval.windowDisplay}</strong> &bull; Thn 1 selepas rehat mula <strong>10:05</strong> &bull; Thn 3–6 PdP hingga <strong>13:20</strong></>
                  )
                ) : (
                  <>Zon Tepat Masa (±{toleransiMinit} min): <strong>{timingEval.windowDisplay}</strong> &bull; Thn 1 selepas rehat mula <strong>10:05</strong> (S6) &bull; Thn 2–6 mula <strong>09:50</strong></>
                )}
              </div>
            </div>
          </div>

          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wide shrink-0 text-center sm:self-center ${
            timingEval.isOutsideSchoolHours
              ? 'bg-rose-600 text-white'
              : timingEval.status === 'TEPAT MASA'
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-600 text-white'
          }`}>
            {timingEval.isOutsideSchoolHours
              ? 'Di Luar Waktu'
              : timingEval.isKokumWindow
                ? 'Sesi Kokum Rabu'
                : timingEval.status === 'TEPAT MASA'
                  ? 'Zon Tepat Masa'
                  : `Lewat (+>${toleransiMinit} Min)`}
          </span>
        </div>

        {/* Tab Selection Modes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3.5 p-1.5 bg-slate-100 rounded-2xl max-w-lg mx-auto">
          <button
            type="button"
            onClick={() => startScanner()}
            className="w-full py-2.5 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 bg-white text-slate-900 shadow-sm border border-slate-200 cursor-pointer active:scale-98"
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span>Kamera Langsung</span>
          </button>

          <button
            type="button"
            onClick={() => captureInputRef.current?.click()}
            className="w-full py-2.5 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-sm border border-amber-300 cursor-pointer active:scale-98"
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>Ambil Foto QR (Kamera Telefon)</span>
          </button>
        </div>
      </div>

      {/* Main Camera Viewfinder Card */}
      <div className="bg-slate-950 rounded-3xl p-3.5 sm:p-5 border-2 border-slate-800 shadow-2xl text-white text-center relative overflow-hidden">
          {/* Top Camera Controls Bar */}
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-800/80 text-xs">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${scannerActive ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
              <span className="font-bold text-slate-200">
                {scannerActive ? 'Kamera Pengimbas Aktif' : 'Kamera Bersedia'}
              </span>
            </div>

            {/* Camera Controls */}
            <div className="flex items-center gap-2">
              {availableCameras.length > 1 && (
                <select
                  value={selectedCameraId}
                  onChange={(e) => handleCameraChange(e.target.value)}
                  className="bg-slate-800 text-slate-200 text-[11px] font-bold rounded-xl px-2 py-1 border border-slate-700 focus:outline-none max-w-[120px]"
                >
                  <option value="">Auto ({facingMode === 'environment' ? 'Belakang' : 'Depan'})</option>
                  {availableCameras.map(cam => (
                    <option key={cam.id} value={cam.id}>
                      {cam.label || `Kamera ${cam.id.slice(0, 5)}`}
                    </option>
                  ))}
                </select>
              )}

              <button
                onClick={toggleCameraFacing}
                className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                title="Tukar Kamera Belakang / Hadapan"
              >
                <SwitchCamera className="w-3.5 h-3.5" />
                <span>{facingMode === 'environment' ? 'Belakang' : 'Depan'}</span>
              </button>

              <button
                onClick={() => startScanner()}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                title="Mulakan Semula Kamera"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Viewfinder Container */}
          <div className="relative w-full min-h-[290px] max-h-[400px] rounded-2xl bg-slate-900 overflow-hidden flex items-center justify-center border border-slate-800">
            <div id={containerId} className="w-full h-full overflow-hidden" />

            {/* Laser scanning crosshairs */}
            {scannerActive && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <div className="w-52 h-52 sm:w-60 sm:h-60 border-2 border-gold-400/90 rounded-2xl relative shadow-[0_0_20px_rgba(251,191,36,0.2)]">
                  {/* Corner accents */}
                  <div className="absolute top-0 left-0 w-5 h-5 border-t-4 border-l-4 border-gold-400 -mt-1 -ml-1 rounded-tl-lg" />
                  <div className="absolute top-0 right-0 w-5 h-5 border-t-4 border-r-4 border-gold-400 -mt-1 -mr-1 rounded-tr-lg" />
                  <div className="absolute bottom-0 left-0 w-5 h-5 border-b-4 border-l-4 border-gold-400 -mb-1 -ml-1 rounded-bl-lg" />
                  <div className="absolute bottom-0 right-0 w-5 h-5 border-b-4 border-r-4 border-gold-400 -mb-1 -mr-1 rounded-br-lg" />
                  
                  {/* Scanning Laser Line */}
                  <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent shadow-[0_0_12px_#fbbf24] animate-pulse mt-24" />
                </div>
                <p className="text-[11px] font-bold text-slate-300 mt-4 bg-slate-950/80 px-3 py-1 rounded-full border border-slate-800">
                  Selaraskan Kod QR Kelas ke dalam kotak di atas
                </p>
              </div>
            )}

            {/* Fallback / Error overlay */}
            {!scannerActive && (
              <div className="absolute inset-0 p-5 text-center z-10 flex flex-col items-center justify-center bg-slate-900/95 space-y-3 overflow-y-auto">
                <QrCode className="w-12 h-12 text-gold-400 animate-pulse mx-auto shrink-0" />
                <p className="text-sm font-black text-slate-100">
                  {cameraError ? 'Kebenaran Kamera Diperlukan' : 'Menghidupkan Pengimbas Kamera...'}
                </p>
                {cameraError && (
                  <p className="text-[11px] text-amber-200 max-w-sm mx-auto bg-amber-950/80 p-3 rounded-2xl border border-amber-700/80 leading-relaxed font-semibold">
                    {cameraError}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRequestCameraPermission}
                    className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 rounded-xl text-xs font-black shadow-lg transition inline-flex items-center gap-2 cursor-pointer active:scale-95"
                  >
                    <Camera className="w-4 h-4 text-slate-950" />
                    <span>Aktifkan Kamera Sekarang</span>
                  </button>
                  {canUploadQrFile && (
                    <button
                      type="button"
                      onClick={() => captureInputRef.current?.click()}
                      className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-black shadow-lg transition inline-flex items-center gap-2 cursor-pointer active:scale-95"
                    >
                      <Smartphone className="w-4 h-4 text-slate-950" />
                      <span>Ambil Foto QR</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Footer Info */}
          <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span>Guru: <strong className="text-white">{session.nama}</strong></span>
            </div>

            {canUploadQrFile ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs text-gold-400 hover:text-gold-300 font-bold flex items-center gap-1 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Muat Naik Fail QR</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                <Camera className="w-3.5 h-3.5 text-emerald-400" />
                <span>Kamera Langsung Sahaja</span>
              </span>
            )}
          </div>
        </div>

      {/* Hidden File Inputs (Admin / Pentadbir / Penyelaras only) */}
      {canUploadQrFile && (
        <>
          <input
            type="file"
            ref={captureInputRef}
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFileUpload}
          />
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            className="hidden"
            onChange={handleFileUpload}
          />
        </>
      )}

      {/* Scanned Result Card */}
      {lastScannedResult && (
        <div className="p-4 bg-emerald-50 border-2 border-emerald-400 rounded-3xl flex items-center gap-3 text-emerald-950 animate-fade-in shadow-md">
          <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="text-xs">
            <div className="font-black text-sm text-emerald-900">Kod QR Berjaya Dikesan & Disahkan!</div>
            <div className="font-mono text-xs text-emerald-700 mt-0.5">Payload: {lastScannedResult}</div>
            <div className="text-[11px] text-emerald-600 font-bold mt-1">Merekod kehadiran PdP anda sekarang...</div>
          </div>
        </div>
      )}

      {/* Inline Error Banner (replaces browser alert) */}
      {scanError && (
        <div className="p-3.5 bg-red-50 border-2 border-red-300 rounded-2xl flex items-start justify-between gap-3 text-red-900 text-xs shadow-sm">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span className="font-bold leading-relaxed">{scanError}</span>
          </div>
          <button
            type="button"
            onClick={() => setScanError(null)}
            className="text-red-500 hover:text-red-800 font-black px-1.5 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Teacher's Live Attendance Feed / Proof of Scan */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <History className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                Rekod Imbasan Kehadiran Anda
              </h4>
              <p className="text-[11px] text-slate-500">
                Pengesahan masa nyata bagi <strong className="text-slate-800">{session.nama}</strong>:
              </p>
            </div>
          </div>
          <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wider self-start sm:self-auto flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            Tersimpan & Disahkan
          </span>
        </div>

        {myRecords.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
            <Clock className="w-6 h-6 text-slate-400 mx-auto mb-2 opacity-60" />
            <p className="font-bold text-slate-700">Belum ada imbasan PdP hari ini.</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Sila imbas kod QR kelas di atas untuk mula merekod kehadiran kelas anda.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {myRecords.map((rec) => (
              <div key={rec.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs ${
                    rec.status === 'TEPAT MASA' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-black text-slate-900 flex items-center gap-2">
                      <span>{rec.kelas}</span>
                      <span className="text-[11px] font-bold text-slate-500">({rec.subjek})</span>
                    </div>
                    <div className="text-[10px] text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {rec.tarikh}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 font-mono font-bold text-slate-600"><Clock className="w-3 h-3" /> {rec.masa}</span>
                      <span>•</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono font-bold">
                        {formatSlotBadgeLabel(rec.slotId, rec.kelas)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    rec.status === 'TEPAT MASA'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}>
                    {rec.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Guide Card: How it works */}
      <div className="p-5 bg-gradient-to-br from-slate-900 to-kepawa-950 text-white rounded-3xl border border-slate-800 shadow-lg text-xs space-y-3">
        <div className="flex items-center gap-2 text-gold-400 font-black uppercase tracking-wider text-xs">
          <Smartphone className="w-4 h-4" />
          <span>Panduan Penggunaan Kod QR G-TEPAT 2027</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-slate-300">
          <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60">
            <h5 className="font-black text-white text-xs mb-1 flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-gold-400 text-slate-950 text-[10px] font-black flex items-center justify-center">1</span>
              Gunakan Menu "Imbas QR Kelas"
            </h5>
            <p className="text-[11px] leading-relaxed">
              Buka aplikasi G-TEPAT pada pelayar telefon pintar anda (Chrome/Safari), tekan menu <strong>Imbas QR Kelas</strong>, dan halakan kamera ke poster pintu bilik darjah.
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60">
            <h5 className="font-black text-white text-xs mb-1 flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black flex items-center justify-center">2</span>
              Imbas Pautan Web Pintar
            </h5>
            <p className="text-[11px] leading-relaxed">
              Jika menggunakan kamera biasa telefon anda (cth: Samsung Camera / Google Lens), imbas Kod QR berformat <em>Pautan Web</em> yang akan membuka aplikasi terus di telefon anda.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
