export type SignatureSlotKey = 'penyelaras' | 'pk_kurikulum' | 'guru_besar';
export type SignatureMode = 'rasmi' | 'lukis' | 'muat_naik' | 'kosong';

export interface SignatureSlotConfig {
  mode: SignatureMode;
  customDataUrl?: string | null;
}

export type SignaturesConfigMap = Record<SignatureSlotKey, SignatureSlotConfig>;

export const OFFICIAL_SIGNATURE_PATHS: Record<SignatureSlotKey, string> = {
  penyelaras: '/signatures/sign-penyelaras.png?v=2',
  pk_kurikulum: '/signatures/sign-pk-kurikulum.png?v=2',
  guru_besar: '/signatures/sign-guru-besar.png?v=2'
};

export const SIGNATURE_FILE_NAMES: Record<SignatureSlotKey, string> = {
  penyelaras: 'Tandatangan_Penyelaras_GTEPAT.png',
  pk_kurikulum: 'Tandatangan_PK_Kurikulum.png',
  guru_besar: 'Tandatangan_Guru_Besar.png'
};

const STORAGE_KEY = 'gtepat_signatures_config_v1';
export const SIGNATURES_UPDATED_EVENT = 'gtepat-signatures-updated';

export const DEFAULT_SIGNATURES_CONFIG: SignaturesConfigMap = {
  penyelaras: { mode: 'rasmi', customDataUrl: null },
  pk_kurikulum: { mode: 'rasmi', customDataUrl: null },
  guru_besar: { mode: 'rasmi', customDataUrl: null }
};

export function getSignaturesConfig(): SignaturesConfigMap {
  if (typeof window === 'undefined') return DEFAULT_SIGNATURES_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SIGNATURES_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      penyelaras: {
        mode: isValidMode(parsed?.penyelaras?.mode) ? parsed.penyelaras.mode : 'rasmi',
        customDataUrl: typeof parsed?.penyelaras?.customDataUrl === 'string' ? parsed.penyelaras.customDataUrl : null
      },
      pk_kurikulum: {
        mode: isValidMode(parsed?.pk_kurikulum?.mode) ? parsed.pk_kurikulum.mode : 'rasmi',
        customDataUrl: typeof parsed?.pk_kurikulum?.customDataUrl === 'string' ? parsed.pk_kurikulum.customDataUrl : null
      },
      guru_besar: {
        mode: isValidMode(parsed?.guru_besar?.mode) ? parsed.guru_besar.mode : 'rasmi',
        customDataUrl: typeof parsed?.guru_besar?.customDataUrl === 'string' ? parsed.guru_besar.customDataUrl : null
      }
    };
  } catch {
    return DEFAULT_SIGNATURES_CONFIG;
  }
}

function isValidMode(value: unknown): value is SignatureMode {
  return value === 'rasmi' || value === 'lukis' || value === 'muat_naik' || value === 'kosong';
}

export const SIGNATURES_LOCAL_SAVED_EVENT = 'gtepat-signatures-local-saved';

export function saveSignaturesConfig(config: SignaturesConfigMap, skipRemoteSync = false): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new Event(SIGNATURES_UPDATED_EVENT));
    if (!skipRemoteSync) {
      window.dispatchEvent(new Event(SIGNATURES_LOCAL_SAVED_EVENT));
    }
  } catch (err) {
    console.error('Failed to save signatures config:', err);
  }
}

/**
 * Resolves the image src to render for a given signature slot (null when mode === 'kosong').
 */
export function resolveSignatureSrc(
  slot: SignatureSlotKey,
  config?: SignaturesConfigMap,
  absolute = false
): string | null {
  const cfg = config || getSignaturesConfig();
  const entry = cfg[slot];
  if (!entry || entry.mode === 'kosong') return null;
  if ((entry.mode === 'lukis' || entry.mode === 'muat_naik') && entry.customDataUrl) {
    return entry.customDataUrl;
  }
  const rel = OFFICIAL_SIGNATURE_PATHS[slot];
  if (absolute && typeof window !== 'undefined') {
    return `${window.location.origin}${rel}`;
  }
  return rel;
}

/**
 * Removes near-white background pixels and normalizes dark ink into a clean transparent PNG.
 */
export function processUploadedSignatureToTransparentPng(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result;
      if (typeof src !== 'string') {
        reject(new Error('Gagal membaca fail imej.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxW = 720;
        const maxH = 380;
        let w = img.width || 400;
        let h = img.height || 200;
        const scale = Math.min(1, maxW / w, maxH / h);
        w = Math.max(1, Math.round(w * scale));
        h = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Kanvas pelayar tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;

        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const r = d[idx];
            const g = d[idx + 1];
            const b = d[idx + 2];
            const a = d[idx + 3];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;

            if (a < 30 || lum > 220) {
              d[idx + 3] = 0;
            } else {
              const alphaBoost = Math.min(255, Math.max(0, Math.round(((225 - lum) / 145) * 255)));
              d[idx] = 10;
              d[idx + 1] = 10;
              d[idx + 2] = 10;
              d[idx + 3] = Math.max(alphaBoost, a > 180 && lum < 160 ? 255 : alphaBoost);
              if (d[idx + 3] > 20) {
                if (x < minX) minX = x;
                if (y < minY) minY = y;
                if (x > maxX) maxX = x;
                if (y > maxY) maxY = y;
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        if (maxX >= minX && maxY >= minY) {
          const pad = 8;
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
            resolve(out.toDataURL('image/png'));
            return;
          }
        }
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('Fail imej tidak dapat dimuatkan.'));
      img.src = src;
    };
    reader.onerror = () => reject(new Error('Gagal membaca fail yang dipilih.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Downloads the currently resolved signature PNG for a signer slot.
 */
export async function downloadSignaturePng(
  slot: SignatureSlotKey,
  config?: SignaturesConfigMap
): Promise<boolean> {
  const src = resolveSignatureSrc(slot, config, false);
  if (!src) return false;
  const filename = SIGNATURE_FILE_NAMES[slot];
  if (src.startsWith('data:')) {
    const a = document.createElement('a');
    a.href = src;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  }
  const res = await fetch(src);
  if (!res.ok) return false;
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objUrl);
  return true;
}
