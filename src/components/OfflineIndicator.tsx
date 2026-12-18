import React, { useState } from 'react';
import { WifiOff, CloudUpload, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { StorageService } from '../services/storageService';

export const OfflineIndicator: React.FC = () => {
  const { isOnline, pendingCount } = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);

  const isLocalOnly = StorageService.isLocalOnlyMode();
  const showPendingCloud = isOnline && !isLocalOnly && pendingCount > 0;

  if (dismissed || (isOnline && !showPendingCloud)) return null;

  return (
    <div className="no-print fixed top-16 sm:top-auto sm:bottom-5 left-3 right-3 sm:right-auto sm:left-6 z-30 max-w-sm mx-auto sm:mx-0 animate-fade-in">
      {!isOnline ? (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#2b060c]/95 backdrop-blur-md border border-amber-400/70 px-3.5 py-2 text-xs font-bold text-amber-100 shadow-2xl shadow-black/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-black text-amber-300 uppercase">
                Mod Luar Talian (Tiada Internet)
              </div>
              <div className="text-[10px] text-amber-100/80">
                Data disimpan selamat di peranti anda.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1 rounded-lg text-amber-200/70 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
            aria-label="Tutup notifikasi luar talian"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#2b060c]/95 backdrop-blur-md border border-amber-400/60 px-3.5 py-2 text-xs font-bold text-amber-100 shadow-xl">
          <div className="flex items-center gap-2 min-w-0">
            <CloudUpload className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-[11px] truncate">
              Menyegerakkan {pendingCount} rekod tempatan...
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1 rounded-lg text-amber-200/70 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
            aria-label="Tutup notifikasi penyegerakan"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
