import React, { useState } from 'react';
import { Share2, Copy, Check, ExternalLink, Smartphone, AlertTriangle, X, ShieldCheck } from 'lucide-react';

interface ShareAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const ShareAppModal: React.FC<ShareAppModalProps> = ({
  isOpen,
  onClose,
  onShowToast
}) => {
  const [copiedType, setCopiedType] = useState<string | null>(null);

  if (!isOpen) return null;

  // Reliable public URLs accessible by ANY teacher or phone without 403/404 errors:
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const isPublishedCloudRun =
    currentOrigin.includes('.run.app') &&
    !currentOrigin.includes('ais-dev-') &&
    !currentOrigin.includes('ais-pre-');
  const netlifyUrl = 'https://g-tepat.netlify.app';
  const primaryPublicUrl = isPublishedCloudRun ? currentOrigin : netlifyUrl;

  const handleCopy = (url: string, type: string) => {
    navigator.clipboard.writeText(url);
    setCopiedType(type);
    onShowToast(`Pautan ${type} berjaya disalin! Sedia dihantar ke WhatsApp guru.`, 'success');
    setTimeout(() => setCopiedType(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#240509] rounded-3xl shadow-2xl max-w-lg w-full p-5 sm:p-6 border-2 border-amber-400/55 text-white space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-amber-500/30">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-[#240509] flex items-center justify-center shadow-xs">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-amber-300 uppercase tracking-tight">
                Pautan Rasmi Akses Guru &amp; Telefon
              </h3>
              <p className="text-[11px] text-amber-100/75 font-medium">
                Pautan awam untuk kegunaan semua 13 Guru SK Kepawa
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-[#3a0a12] text-amber-200 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Warning Banner about 403/404 AI Studio */}
        <div className="p-3.5 rounded-2xl bg-[#3a0a12] border border-amber-400/55 text-amber-100 flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <div className="font-black text-amber-300 uppercase">
              Peringatan: Elakkan Pautan Dalaman &ldquo;aistudio&rdquo; / &ldquo;ais-pre&rdquo;
            </div>
            <p className="text-[11px] text-amber-100/85 mt-1 leading-relaxed">
              Pautan <code className="bg-[#180306] px-1 py-0.5 rounded font-mono font-bold text-amber-300">aistudio.google.com</code> atau <code className="bg-[#180306] px-1 py-0.5 rounded font-mono font-bold text-amber-300">ais-pre-...run.app</code> hanya aktif jika butang <strong>Publish / Share</strong> AI Studio diaktifkan. Jika belum, telefon guru akan memaparkan ralat 403/404.
            </p>
            <p className="text-[11px] font-bold text-amber-300 mt-1">
              Gunakan pautan rasmi Netlify di bawah untuk akses terus pada telefon guru:
            </p>
          </div>
        </div>

        {/* Primary Link 1: Netlify / Published URL */}
        <div className="p-4 rounded-2xl bg-[#180306] border border-emerald-400/50 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-black text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Pautan Utama Guru (Netlify Rasmi)</span>
            </span>
            <span className="px-2 py-0.5 bg-emerald-700 text-white text-[10px] font-bold rounded-full">
              Disyorkan
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={primaryPublicUrl}
              className="flex-1 bg-[#fffdf7] border border-amber-500/50 rounded-xl px-3 py-2 text-xs font-mono text-[#240509] font-semibold focus:outline-none truncate"
            />
            <button
              type="button"
              onClick={() => handleCopy(primaryPublicUrl, 'Utama')}
              className="px-3.5 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] font-black text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {copiedType === 'Utama' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedType === 'Utama' ? 'Disalin' : 'Salin'}</span>
            </button>
          </div>
        </div>

        {/* Info Box: Cloud Publish Note */}
        <div className="p-3.5 rounded-2xl bg-[#180306] border border-amber-500/35 text-[11px] text-amber-100/85 leading-relaxed">
          <div className="font-black text-amber-300 mb-1 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Tip Segerak Pelayan Awan (Jika Mahu Guna Pautan Publish AI Studio)</span>
          </div>
          Klik butang <strong>Publish</strong> di penjuru atas kanan AI Studio untuk menjana pautan rasmi <code className="bg-[#240509] px-1 rounded text-amber-200">*.run.app</code> yang kekal aktif bagi semua telefon guru.
        </div>

        {/* Action Button: WhatsApp Format */}
        <div className="pt-2 flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={() => {
              const msg = `*SISTEM KEHADIRAN G-TEPAT SK KEPAWA 2027*\n\nSila buka pautan rasmi di bawah pada pelayar telefon anda untuk imbasan kehadiran PdP bilik darjah:\n👉 ${primaryPublicUrl}\n\n*Akses Pantas Skrin Utama (PWA):*\n- Tekan butang *"Pasang ke Skrin Utama"* atau *"Add to Home Screen"* supaya boleh dibuka terus dari skrin utama telefon.\n\n*Log Masuk Guru:*\n- Gunakan ID DELIMa masing-masing (@moe-dl.edu.my)\n- Kata laluan sementara guru: XBA6019`;
              navigator.clipboard.writeText(msg);
              onShowToast('Mesej makluman WhatsApp berjaya disalin!', 'success');
            }}
            className="flex-1 py-3 px-4 bg-emerald-700 hover:bg-emerald-600 text-white border border-emerald-400/50 font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            <span>Salin Mesej Lengkap Untuk WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="py-3 px-5 bg-[#3a0a12] hover:bg-[#4e0e18] text-amber-200 border border-amber-500/40 font-bold text-xs rounded-xl transition cursor-pointer"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
