export type KawalanStatus =
  | 'HADIR_TEPAT'
  | 'HADIR_LEWAT'
  | 'HADIR_RELIEF'
  | 'HADIR_SAMBUNGAN'
  | 'RELIEF_BELUM_IMBAS'
  | 'BELUM_IMBAS'
  | 'BELUM_MULA';

export interface KawalanArchivedRow {
  key: string;
  tarikh: string;
  hari: 'Isnin' | 'Selasa' | 'Rabu' | 'Khamis' | 'Jumaat';
  slotId: string;
  masaPlain: string;
  kelas: string;
  subjekRaw: string;
  subjekNama: string;
  guruJadual: string;
  guruHadirDisplay: string;
  masaImbas: string;
  status: KawalanStatus;
  catatan: string;
  reliefTeacher?: string;
  linkedFromSlot?: string;
}

export interface KawalanSummaryStats {
  total: number;
  hadir: number;
  tepat: number;
  lewat: number;
  relief: number;
  belumImbas: number;
  belumMula: number;
  percent: number;
}

export interface KawalanWeeklyArchive {
  id: string;
  weekStart: string; // Monday YYYY-MM-DD
  weekEnd: string;   // Friday YYYY-MM-DD
  classScope: string; // 'all' or class name
  savedAt: string;   // ISO string
  saveType: 'auto' | 'manual';
  summary: KawalanSummaryStats;
  rows: KawalanArchivedRow[];
}

const ARCHIVE_STORAGE_KEY = 'gtepat_kawalan_weekly_archives_v1';
const MAX_SAVED_ARCHIVES = 16; // Keep up to 16 weekly snapshots (~4 months)
export const KAWALAN_ARCHIVE_UPDATED_EVENT = 'gtepat-kawalan-archive-updated';

export const getWeeklyArchives = (): KawalanWeeklyArchive[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is KawalanWeeklyArchive =>
          Boolean(item && item.id && item.weekStart && item.weekEnd && Array.isArray(item.rows))
      )
      .sort((a, b) => {
        const weekCmp = b.weekStart.localeCompare(a.weekStart);
        if (weekCmp !== 0) return weekCmp;
        return b.savedAt.localeCompare(a.savedAt);
      });
  } catch {
    return [];
  }
};

export const saveWeeklyArchive = (archive: KawalanWeeklyArchive): KawalanWeeklyArchive[] => {
  if (typeof window === 'undefined') return [];
  const existing = getWeeklyArchives();
  const filtered = existing.filter((item) => item.id !== archive.id);
  const next = [archive, ...filtered]
    .sort((a, b) => {
      const weekCmp = b.weekStart.localeCompare(a.weekStart);
      if (weekCmp !== 0) return weekCmp;
      return b.savedAt.localeCompare(a.savedAt);
    })
    .slice(0, MAX_SAVED_ARCHIVES);

  try {
    localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(KAWALAN_ARCHIVE_UPDATED_EVENT));
  } catch (err) {
    console.error('Gagal menyimpan arkib mingguan Kawalan Kelas:', err);
  }
  return next;
};

export const deleteWeeklyArchive = (id: string): KawalanWeeklyArchive[] => {
  if (typeof window === 'undefined') return [];
  const next = getWeeklyArchives().filter((item) => item.id !== id);
  try {
    localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(KAWALAN_ARCHIVE_UPDATED_EVENT));
  } catch (err) {
    console.error('Gagal memadam arkib mingguan:', err);
  }
  return next;
};

export const buildArchiveId = (weekStart: string, classScope: string): string => {
  const safeScope = (classScope || 'all').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  return `week_${weekStart}_${safeScope}`;
};
