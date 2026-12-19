import React, { useState, useEffect, useRef } from 'react';
import {
  PenTool,
  X,
  RotateCcw,
  Download,
  Upload,
  Eraser,
  Check,
  FileSignature,
  Slash
} from 'lucide-react';
import { SystemSettings } from '../types';
import {
  SignatureMode,
  SignatureSlotKey,
  SignaturesConfigMap,
  DEFAULT_SIGNATURES_CONFIG,
  OFFICIAL_SIGNATURE_PATHS,
  getSignaturesConfig,
  saveSignaturesConfig,
  processUploadedSignatureToTransparentPng,
  downloadSignaturePng
} from '../utils/signatureStorage';

interface SignatureManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SystemSettings;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onSaved?: (config: SignaturesConfigMap) => void;
}

interface DrawPadProps {
  initialDataUrl?: string | null;
  onSaveDrawing: (dataUrl: string) => void;
  onClearDrawing: () => void;
}

const SignatureDrawPad: React.FC<DrawPadProps> = ({
  onSaveDrawing,
  onClearDrawing
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(false);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    ctx.strokeStyle = '#0a0a0a';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    drawingRef.current = true;
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
    onClearDrawing();
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    // Crop tightly around drawn ink for crisp proportional placement on the line
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width: w, height: h } = canvas;
    const data = ctx.getImageData(0, 0, w, h).data;
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 15) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX >= minX && maxY >= minY) {
      const pad = 10;
      const cropX = Math.max(0, minX - pad);
      const cropY = Math.max(0, minY - pad);
      const cropW = Math.min(w - cropX, maxX - minX + 1 + pad * 2);
      const cropH = Math.min(h - cropY, maxY - minY + 1 + pad * 2);
      const out = document.createElement('canvas');
      out.width = cropW;
      out.height = cropH;
      const outCtx = out.getContext('2d');
      if (outCtx) {
        outCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
        onSaveDrawing(out.toDataURL('image/png'));
        return;
      }
    }
    onSaveDrawing(canvas.toDataURL('image/png'));
  };

  return (
    <div className="space-y-2.5">
      <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white overflow-hidden relative">
        <canvas
          ref={canvasRef}
          width={680}
          height={210}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="w-full h-36 sm:h-40 touch-none cursor-crosshair block"
        />
        {!hasStroke && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-medium text-slate-400">
            Lukis tandatangan di sini menggunakan jari atau tetikus...
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500">
          Latar belakang disimpan secara lutsinar agar garisan tidak terputus.
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClear}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Padam</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!hasStroke}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Guna Lukisan Ini</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const SignatureManagerModal: React.FC<SignatureManagerModalProps> = ({
  isOpen,
  onClose,
  settings,
  onShowToast,
  onSaved
}) => {
  const [config, setConfig] = useState<SignaturesConfigMap>(() => getSignaturesConfig());
  const fileInputsRef = useRef<Record<SignatureSlotKey, HTMLInputElement | null>>({
    penyelaras: null,
    pk_kurikulum: null,
    guru_besar: null
  });

  useEffect(() => {
    if (isOpen) {
      setConfig(getSignaturesConfig());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const pkName = `PN. ${(settings.pk_pentadbiran || 'NURTITAH BINTI MEMBUAI')
    .replace(/^(PN\.?|EN\.?)\s+/i, '')
    .toUpperCase()}`;
  const gbName = `EN. ${(settings.guru_besar || 'MOHD ZAHARI BIN TIBIN')
    .replace(/^(PN\.?|EN\.?)\s+/i, '')
    .toUpperCase()}`;

  const signers: Array<{
    key: SignatureSlotKey;
    label: string;
    name: string;
    role: string;
    previewHeightClass: string;
    overlapClass: string;
  }> = [
    {
      key: 'penyelaras',
      label: 'Disediakan oleh:',
      name: 'PN. NORADILAH BINTI RIBUT',
      role: 'Penyelaras G-TEPAT',
      previewHeightClass: 'h-[72px]',
      overlapClass: '-mb-[5px]'
    },
    {
      key: 'pk_kurikulum',
      label: 'Disemak oleh:',
      name: pkName,
      role: 'PK Kurikulum',
      previewHeightClass: 'h-[70px]',
      overlapClass: '-mb-[7px]'
    },
    {
      key: 'guru_besar',
      label: 'Disahkan oleh:',
      name: gbName,
      role: 'Guru Besar',
      previewHeightClass: 'h-[72px]',
      overlapClass: '-mb-[5px]'
    }
  ];

  const updateSlot = (slot: SignatureSlotKey, patch: Partial<{ mode: SignatureMode; customDataUrl: string | null }>) => {
    setConfig((prev) => ({
      ...prev,
      [slot]: {
        ...prev[slot],
        ...patch
      }
    }));
  };

  const setAllModes = (mode: 'rasmi' | 'kosong') => {
    setConfig({
      penyelaras: { mode, customDataUrl: mode === 'rasmi' ? null : config.penyelaras.customDataUrl },
      pk_kurikulum: { mode, customDataUrl: mode === 'rasmi' ? null : config.pk_kurikulum.customDataUrl },
      guru_besar: { mode, customDataUrl: mode === 'rasmi' ? null : config.guru_besar.customDataUrl }
    });
    onShowToast(
      mode === 'rasmi'
        ? 'Ketiga-tiga tandatangan ditetapkan ke Mod Rasmi.'
        : 'Ketiga-tiga tandatangan dikosongkan untuk tandatangan manual.',
      'info'
    );
  };

  const handleUpload = async (slot: SignatureSlotKey, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onShowToast('Sila pilih fail imej yang sah (PNG, JPG, atau WEBP).', 'error');
      return;
    }
    try {
      const transparentPng = await processUploadedSignatureToTransparentPng(file);
      updateSlot(slot, { mode: 'muat_naik', customDataUrl: transparentPng });
      onShowToast('Tandatangan berjaya dimuat naik & latar belakang dibersihkan secara automatik!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memproses imej tandatangan.';
      onShowToast(msg, 'error');
    }
  };

  const handleDownload = async (slot: SignatureSlotKey) => {
    const ok = await downloadSignaturePng(slot, config);
    if (ok) {
      onShowToast('Fail PNG tandatangan berjaya dimuat turun.', 'success');
    } else {
      onShowToast('Tiada tandatangan aktif untuk dimuat turun (Mod Kosong).', 'warning');
    }
  };

  const handleSaveAndClose = () => {
    saveSignaturesConfig(config);
    onSaved?.(config);
    onShowToast('Tetapan tandatangan rasmi berjaya disimpan & digunakan pada semua laporan!', 'success');
    onClose();
  };

  const modeButtons: Array<{ id: SignatureMode; label: string; icon: React.ReactNode }> = [
    { id: 'rasmi', label: 'Rasmi', icon: <FileSignature className="w-3.5 h-3.5" /> },
    { id: 'lukis', label: 'Lukis', icon: <PenTool className="w-3.5 h-3.5" /> },
    { id: 'muat_naik', label: 'Muat Naik', icon: <Upload className="w-3.5 h-3.5" /> },
    { id: 'kosong', label: 'Kosong', icon: <Slash className="w-3.5 h-3.5" /> }
  ];

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto">
      <div className="bg-slate-50 text-slate-900 w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-[#0f2544] text-white px-5 sm:px-6 py-4 flex items-start sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/50 text-amber-300 flex items-center justify-center shrink-0">
              <PenTool className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black tracking-tight truncate">
                Panel Pengurusan Tandatangan Rasmi
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-300">
                Pilih mod tandatangan (Rasmi, Lukis, Muat Naik, atau Kosong) serta muat turun PNG bagi setiap pengesahan laporan &amp; PDF.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
            aria-label="Tutup panel tandatangan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {/* Quick Presets */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <span className="text-xs sm:text-sm font-extrabold text-slate-800">
              Tetapan Pantas Ketiga-tiga Tandatangan:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAllModes('rasmi')}
                className="px-4 py-2 rounded-xl bg-[#0f2544] hover:bg-[#163460] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Semua Mod Rasmi</span>
              </button>
              <button
                type="button"
                onClick={() => setAllModes('kosong')}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Slash className="w-3.5 h-3.5" />
                <span>Semua Mod Kosong</span>
              </button>
            </div>
          </div>

          {/* Signer Cards */}
          {signers.map((signer) => {
            const slotCfg = config[signer.key];
            const activeSrc =
              slotCfg.mode === 'kosong'
                ? null
                : (slotCfg.mode === 'lukis' || slotCfg.mode === 'muat_naik') && slotCfg.customDataUrl
                  ? slotCfg.customDataUrl
                  : slotCfg.mode === 'rasmi'
                    ? OFFICIAL_SIGNATURE_PATHS[signer.key]
                    : null;

            return (
              <div
                key={signer.key}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">{signer.label}</p>
                    <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                      {signer.name}
                    </h4>
                    <p className="text-xs text-slate-500">{signer.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownload(signer.key)}
                    disabled={!activeSrc}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-45 text-slate-800 border border-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Muat Turun PNG</span>
                  </button>
                </div>

                {/* Mode Tabs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {modeButtons.map((btn) => {
                    const isSelected = slotCfg.mode === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => updateSlot(signer.key, { mode: btn.id })}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer transition ${
                          isSelected
                            ? 'bg-[#0f2544] text-white border-[#0f2544] shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {btn.icon}
                        <span>{btn.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Mode Content */}
                {slotCfg.mode === 'rasmi' && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                    Menggunakan imej tandatangan rasmi sekolah yang telah diproses tanpa latar belakang (warna hitam seragam).
                  </div>
                )}

                {slotCfg.mode === 'lukis' && (
                  <SignatureDrawPad
                    initialDataUrl={slotCfg.customDataUrl}
                    onSaveDrawing={(dataUrl) => {
                      updateSlot(signer.key, { mode: 'lukis', customDataUrl: dataUrl });
                      onShowToast(`Tandatangan lukisan bagi ${signer.name} berjaya disimpan.`, 'success');
                    }}
                    onClearDrawing={() => updateSlot(signer.key, { customDataUrl: null })}
                  />
                )}

                {slotCfg.mode === 'muat_naik' && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-slate-600">
                      <p className="font-bold text-slate-800">Muat naik gambar tandatangan (PNG/JPG/WEBP)</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Latar belakang putih akan ditukar kepada lutsinar secara automatik supaya garisan laporan kekal bersih.
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      className="hidden"
                      ref={(el) => {
                        fileInputsRef.current[signer.key] = el;
                      }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        handleUpload(signer.key, f);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputsRef.current[signer.key]?.click()}
                      className="px-4 py-2 rounded-xl bg-[#0f2544] hover:bg-[#163460] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Pilih Fail Imej</span>
                    </button>
                  </div>
                )}

                {slotCfg.mode === 'kosong' && (
                  <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600 font-medium">
                    Ruangan tandatangan dibiarkan kosong untuk ditandatangani secara manual selepas laporan dicetak.
                  </div>
                )}

                {/* Print & PDF Preview */}
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-black uppercase tracking-wider text-indigo-800">
                    Pratonton Cetakan &amp; PDF
                  </p>
                  <div className="rounded-xl border border-slate-200 bg-white px-4 py-4">
                    <div className="h-[76px] flex items-end justify-start pl-3">
                      {activeSrc ? (
                        <img
                          src={activeSrc}
                          alt={`Pratonton tandatangan ${signer.name}`}
                          className={`${signer.previewHeightClass} w-auto max-w-[185px] object-contain object-left-bottom ${signer.overlapClass}`}
                        />
                      ) : (
                        <span className="text-[11px] italic text-slate-400 pb-2">
                          {slotCfg.mode === 'kosong' ? '(Ruangan tandatangan manual)' : '(Belum ada imej dipilih)'}
                        </span>
                      )}
                    </div>
                    <div className="w-full max-w-[340px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                      <p className="text-xs font-extrabold uppercase text-slate-900">{signer.name}</p>
                      <p className="text-[11px] text-slate-600">{signer.role}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="bg-white border-t border-slate-200 px-5 sm:px-6 py-3.5 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSaveAndClose}
            className="px-5 py-2.5 rounded-xl bg-[#0f2544] hover:bg-[#163460] text-white text-xs font-black shadow-md cursor-pointer transition"
          >
            Selesai &amp; Guna Pada Laporan
          </button>
        </div>
      </div>
    </div>
  );
};
