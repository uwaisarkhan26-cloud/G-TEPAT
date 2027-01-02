import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  BookCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  UserCheck,
  RefreshCw,
  Printer,
  Download,
  FileSpreadsheet,
  PenTool,
  Users,
  QrCode,
  ArrowLeft,
  Info,
  Save,
  Archive,
  Trash2,
  Eye,
  CalendarRange,
  X
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AttendanceRecord,
  ClassItem,
  SubjectItem,
  SystemSettings,
  TimetableSlot,
  User
} from '../types';
import { SUKAN_RABU_QR_CONFIG, isSukanRabuTarget } from '../data/initialData';
import { StorageService, ReliefPersistedState } from '../services/storageService';
import {
  DEFAULT_LATE_TOLERANCE_MINUTES,
  getLocalDateString,
  getSlotWindows,
  isSukanRabuClass,
  isYear1Class
} from '../utils/attendanceTiming';
import {
  buildWeeklyReliefPlan,
  getReliefSlotDisplayMasaPlain,
  getReliefSlotKey,
  getReliefSlotSortOrder,
  isSameTeacherName
} from '../utils/reliefMatcher';
import { escapeHtml, printHtmlDocument } from '../utils/printHelper';
import { SchoolLogo, getSchoolLogoPngDataUrl } from './SchoolLogo';
import { SignatureManagerModal } from './SignatureManagerModal';
import {
  SignaturesConfigMap,
  SIGNATURES_UPDATED_EVENT,
  getSignaturesConfig,
  resolveSignatureSrc
} from '../utils/signatureStorage';
import {
  KawalanArchivedRow,
  KawalanStatus,
  KawalanSummaryStats,
  KawalanWeeklyArchive,
  KAWALAN_ARCHIVE_UPDATED_EVENT,
  buildArchiveId,
  deleteWeeklyArchive,
  getWeeklyArchives,
  saveWeeklyArchive
} from '../utils/kawalanArchiveStorage';

type WeekdayName = 'Isnin' | 'Selasa' | 'Rabu' | 'Khamis' | 'Jumaat';
type ViewMode = 'mingguan' | 'harian' | 'arkib';

const SCHOOL_WEEKDAYS: WeekdayName[] = ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'];

interface KawalanRow extends KawalanArchivedRow {
  isSemuaGuru: boolean;
  guruHadirList: string[];
  reliefReason?: string;
  matchedRecord?: AttendanceRecord;
  bilik?: string;
}

interface KawalanKelasViewProps {
  timetable: TimetableSlot[];
  records: AttendanceRecord[];
  classes: ClassItem[];
  subjects: SubjectItem[];
  users: User[];
  settings: SystemSettings;
  onRefresh: () => void;
  isRefreshing: boolean;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onNavigate?: (tab: string) => void;
}

const WEEKDAY_MAP: Record<number, WeekdayName | 'Sabtu' | 'Ahad'> = {
  0: 'Ahad',
  1: 'Isnin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Khamis',
  5: 'Jumaat',
  6: 'Sabtu'
};

const isSchoolWeekday = (day: string): day is WeekdayName =>
  day === 'Isnin' || day === 'Selasa' || day === 'Rabu' || day === 'Khamis' || day === 'Jumaat';

const parseLocalDate = (dateStr: string): Date => {
  const [y, m, d] = (dateStr || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0);
};

const shiftDateStr = (dateStr: string, deltaDays: number): string => {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateString(dt);
};

/** Returns the Monday..Friday dates for the school week containing dateStr. */
const getSchoolWeekDates = (dateStr: string): Array<{ hari: WeekdayName; tarikh: string }> => {
  const dt = parseLocalDate(dateStr);
  const dow = dt.getDay(); // 0 Sun .. 6 Sat
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(dt);
  monday.setDate(dt.getDate() + diffToMonday);
  return SCHOOL_WEEKDAYS.map((hari, idx) => {
    const dayDate = new Date(monday);
    dayDate.setDate(monday.getDate() + idx);
    return { hari, tarikh: getLocalDateString(dayDate) };
  });
};

const formatDisplayDateBM = (dateStr: string): string => {
  const dt = parseLocalDate(dateStr);
  const months = [
    'Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
    'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'
  ];
  return `${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
};

const formatShortDateBM = (dateStr: string): string => {
  const dt = parseLocalDate(dateStr);
  const months = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  return `${dt.getDate()} ${months[dt.getMonth()]}`;
};

const formatSavedAtBM = (iso: string): string => {
  try {
    const dt = new Date(iso);
    const datePart = formatShortDateBM(getLocalDateString(dt));
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    return `${datePart} ${dt.getFullYear()}, ${hh}:${mm}`;
  } catch {
    return iso;
  }
};

const normalizeUpper = (val?: string | null): string => (val || '').trim().toUpperCase();

const isSameClass = (a?: string | null, b?: string | null): boolean =>
  normalizeUpper(a) === normalizeUpper(b);

const isSemuaGuruSlot = (guru?: string | null): boolean => {
  const upper = normalizeUpper(guru);
  return upper.includes('SEMUA GURU') || upper.includes('GURU BERTUGAS');
};

const isSameSubjectCodeOrName = (
  aRaw: string,
  bRaw: string,
  subjectLookup: Map<string, string>
): boolean => {
  const a = normalizeUpper(aRaw);
  const b = normalizeUpper(bRaw);
  if (!a || !b) return false;
  if (a === b) return true;
  const aFull = normalizeUpper(subjectLookup.get(a) || a);
  const bFull = normalizeUpper(subjectLookup.get(b) || b);
  return aFull === bFull;
};

const isPresentStatus = (status: KawalanStatus): boolean =>
  status === 'HADIR_TEPAT' ||
  status === 'HADIR_LEWAT' ||
  status === 'HADIR_RELIEF' ||
  status === 'HADIR_SAMBUNGAN';

const computeSummary = (rows: Array<{ status: KawalanStatus }>): KawalanSummaryStats => {
  const total = rows.length;
  const hadir = rows.filter((r) => isPresentStatus(r.status)).length;
  const tepat = rows.filter(
    (r) => r.status === 'HADIR_TEPAT' || r.status === 'HADIR_SAMBUNGAN'
  ).length;
  const lewat = rows.filter((r) => r.status === 'HADIR_LEWAT').length;
  const relief = rows.filter(
    (r) => r.status === 'HADIR_RELIEF' || r.status === 'RELIEF_BELUM_IMBAS'
  ).length;
  const belumImbas = rows.filter((r) => r.status === 'BELUM_IMBAS').length;
  const belumMula = rows.filter((r) => r.status === 'BELUM_MULA').length;
  const percent = total > 0 ? Math.round((hadir / total) * 100) : 0;
  return { total, hadir, tepat, lewat, relief, belumImbas, belumMula, percent };
};

const getStatusMeta = (status: KawalanStatus) => {
  switch (status) {
    case 'HADIR_TEPAT':
      return {
        label: 'HADIR · TEPAT MASA',
        short: 'TEPAT MASA',
        cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
        printBg: '#dcfce7',
        printColor: '#166534',
        icon: CheckCircle2
      };
    case 'HADIR_SAMBUNGAN':
      return {
        label: 'HADIR · SAMBUNGAN',
        short: 'HADIR (SAMBUNGAN)',
        cls: 'bg-teal-500/20 text-teal-200 border-teal-400/50',
        printBg: '#ccfbf1',
        printColor: '#115e59',
        icon: CheckCircle2
      };
    case 'HADIR_LEWAT':
      return {
        label: 'HADIR · LEWAT',
        short: 'LEWAT',
        cls: 'bg-amber-500/20 text-amber-300 border-amber-400/50',
        printBg: '#fef3c7',
        printColor: '#92400e',
        icon: Clock
      };
    case 'HADIR_RELIEF':
      return {
        label: 'HADIR · i-RELIEF',
        short: 'i-RELIEF HADIR',
        cls: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
        printBg: '#e0f2fe',
        printColor: '#075985',
        icon: UserCheck
      };
    case 'RELIEF_BELUM_IMBAS':
      return {
        label: 'i-RELIEF · BELUM IMBAS',
        short: 'i-RELIEF (BELUM)',
        cls: 'bg-orange-500/20 text-orange-200 border-orange-400/50',
        printBg: '#ffedd5',
        printColor: '#9a3412',
        icon: UserCheck
      };
    case 'BELUM_MULA':
      return {
        label: 'BELUM MULA',
        short: 'BELUM MULA',
        cls: 'bg-slate-500/20 text-slate-300 border-slate-400/40',
        printBg: '#f1f5f9',
        printColor: '#475569',
        icon: Clock
      };
    case 'BELUM_IMBAS':
    default:
      return {
        label: 'BELUM IMBAS',
        short: 'BELUM IMBAS',
        cls: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
        printBg: '#ffe4e6',
        printColor: '#9f1239',
        icon: AlertCircle
      };
  }
};

const loadImageAsDataUrl = async (src: string | null): Promise<string | null> => {
  if (!src) return null;
  if (src.startsWith('data:')) return src;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 300;
        canvas.height = img.naturalHeight || 120;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
};

const fitImageInsideBox = (
  dataUrl: string,
  maxW: number,
  maxH: number,
  fallbackW: number,
  fallbackH: number
): Promise<{ w: number; h: number }> =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const nw = img.naturalWidth || 0;
      const nh = img.naturalHeight || 0;
      if (!nw || !nh) return resolve({ w: fallbackW, h: fallbackH });
      const ratio = nw / nh;
      let w = maxW;
      let h = w / ratio;
      if (h > maxH) {
        h = maxH;
        w = h * ratio;
      }
      resolve({ w, h });
    };
    img.onerror = () => resolve({ w: fallbackW, h: fallbackH });
    img.src = dataUrl;
  });

export const KawalanKelasView: React.FC<KawalanKelasViewProps> = ({
  timetable,
  records,
  classes,
  subjects,
  users,
  settings,
  onRefresh,
  isRefreshing,
  onShowToast,
  onNavigate
}) => {
  const todayStr = getLocalDateString();
  const [viewMode, setViewMode] = useState<ViewMode>('mingguan');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedWeekdayFilter, setSelectedWeekdayFilter] = useState<'all' | WeekdayName>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'hadir' | 'lewat' | 'relief' | 'belum'>('all');
  const [reliefState, setReliefState] = useState<ReliefPersistedState>(() =>
    StorageService.getReliefState()
  );
  const [sigConfig, setSigConfig] = useState<SignaturesConfigMap>(() => getSignaturesConfig());
  const [archives, setArchives] = useState<KawalanWeeklyArchive[]>(() => getWeeklyArchives());
  const [pendingDeleteArchiveId, setPendingDeleteArchiveId] = useState<string | null>(null);
  const [isSigManagerOpen, setIsSigManagerOpen] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [previewPayload, setPreviewPayload] = useState<{
    docTitle: string;
    subtitleText: string;
    periodLabel: string;
    scopeClass: string;
    rows: KawalanArchivedRow[];
    includeWeeklyMatrix: boolean;
    matrixWeekDays?: Array<{ hari: WeekdayName; tarikh: string }>;
    fileNameBase: string;
  } | null>(null);
  const lastAutoSaveSigRef = useRef<string>('');

  useEffect(() => {
    const syncRelief = () => setReliefState(StorageService.getReliefState());
    const syncSig = () => setSigConfig(getSignaturesConfig());
    const syncArchives = () => setArchives(getWeeklyArchives());
    window.addEventListener('gtepat-relief-updated', syncRelief);
    window.addEventListener(SIGNATURES_UPDATED_EVENT, syncSig);
    window.addEventListener(KAWALAN_ARCHIVE_UPDATED_EVENT, syncArchives);
    window.addEventListener('storage', syncRelief);
    window.addEventListener('storage', syncSig);
    window.addEventListener('storage', syncArchives);
    return () => {
      window.removeEventListener('gtepat-relief-updated', syncRelief);
      window.removeEventListener(SIGNATURES_UPDATED_EVENT, syncSig);
      window.removeEventListener(KAWALAN_ARCHIVE_UPDATED_EVENT, syncArchives);
      window.removeEventListener('storage', syncRelief);
      window.removeEventListener('storage', syncSig);
      window.removeEventListener('storage', syncArchives);
    };
  }, []);

  const derivedDayLabel = useMemo(() => WEEKDAY_MAP[parseLocalDate(selectedDate).getDay()], [selectedDate]);
  const isWeekend = !isSchoolWeekday(derivedDayLabel);

  const weekDays = useMemo(() => getSchoolWeekDates(selectedDate), [selectedDate]);
  const weekStart = weekDays[0].tarikh;
  const weekEnd = weekDays[4].tarikh;
  const weekRangeLabel = `${formatShortDateBM(weekStart)} – ${formatDisplayDateBM(weekEnd)}`;

  const subjectLookup = useMemo(() => {
    const map = new Map<string, string>();
    subjects.forEach((s) => {
      if (s.kod) map.set(normalizeUpper(s.kod), s.nama);
      if (s.nama) map.set(normalizeUpper(s.nama), s.nama);
    });
    map.set('BM', 'Bahasa Melayu');
    map.set('BI', 'Bahasa Inggeris');
    map.set('MT', 'Matematik');
    map.set('MAT', 'Matematik');
    map.set('SN', 'Sains');
    map.set('SAINS', 'Sains');
    map.set('PI', 'Pendidikan Islam');
    map.set('PAI', 'Pendidikan Islam');
    map.set('PM', 'Pendidikan Moral');
    map.set('BA', 'Bahasa Arab');
    map.set('SEJ', 'Sejarah');
    map.set('PJ', 'Pendidikan Jasmani');
    map.set('PK', 'Pendidikan Kesihatan');
    map.set('PJPK', 'Pendidikan Jasmani & Kesihatan');
    map.set('RBT', 'Reka Bentuk & Teknologi');
    map.set('PSV', 'Pendidikan Seni Visual');
    map.set('MZ', 'Pendidikan Muzik');
    map.set('TAS', 'Tasmik');
    map.set('AM', 'Alam & Manusia');
    map.set('PERHIMPUNAN', 'Perhimpunan Rasmi');
    map.set('KOKO', 'Kokurikulum / Sukan & Permainan');
    return map;
  }, [subjects]);

  const resolveSubjectName = useCallback(
    (raw: string): string => {
      const upper = normalizeUpper(raw);
      if (!upper) return '-';
      if (subjectLookup.has(upper)) return subjectLookup.get(upper)!;
      if (upper.includes('PERHIMPUNAN')) return 'Perhimpunan Rasmi';
      if (upper.includes('SUKAN') || upper.includes('KOKO')) return 'Sukan & Permainan (Kokurikulum)';
      if (upper.includes('KARAKTER')) return 'Pembentukan Karakter';
      if (upper.includes('TASM')) return 'Tasmik';
      return raw;
    },
    [subjectLookup]
  );

  const reliefPlan = useMemo(
    () => buildWeeklyReliefPlan(timetable, users, classes, reliefState?.absentTeachers || {}),
    [timetable, users, classes, reliefState]
  );

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => (a.darjah || 0) - (b.darjah || 0) || a.nama.localeCompare(b.nama)),
    [classes]
  );

  const recordsByDate = useMemo(() => {
    const map: Record<string, AttendanceRecord[]> = {};
    records.forEach((r) => {
      if (!map[r.tarikh]) map[r.tarikh] = [];
      map[r.tarikh].push(r);
    });
    return map;
  }, [records]);

  // Core auto-matching builder for a single (tarikh, hari, className)
  const buildClassDayRows = useCallback(
    (tarikh: string, hari: WeekdayName, className: string): KawalanRow[] => {
      const dayRecs = recordsByDate[tarikh] || [];
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const lateTol = settings?.toleransi_lewat_minit || DEFAULT_LATE_TOLERANCE_MINUTES;
      const slotWindows = getSlotWindows(lateTol, 5, className);
      const windowById = new Map(slotWindows.map((w) => [w.id, w]));

      const rawSlots = timetable
        .filter((t) => t.hari === hari && isSameClass(t.kelas, className))
        .sort((a, b) => {
          const diff = getReliefSlotSortOrder(a) - getReliefSlotSortOrder(b);
          if (diff !== 0) return diff;
          return (a.slotId || '').localeCompare(b.slotId || '');
        });

      const uniqueSlots: TimetableSlot[] = [];
      const seenSlotIds = new Set<string>();
      rawSlots.forEach((slot) => {
        const k = slot.slotId || slot.masa || '';
        if (!seenSlotIds.has(k)) {
          seenSlotIds.add(k);
          uniqueSlots.push(slot);
        }
      });

      const rows: KawalanRow[] = [];

      uniqueSlots.forEach((slot) => {
        const slotId = slot.slotId || 'S1';
        const masaPlain = getReliefSlotDisplayMasaPlain(slot);
        const subjekNama = resolveSubjectName(slot.subjek);
        const guruJadual = (slot.guru || '').trim();
        const semuaGuru = isSemuaGuruSlot(guruJadual);

        const isKokumRabu =
          hari === 'Rabu' &&
          isSukanRabuClass(className) &&
          (slotId === 'S1' || slotId === 'S2') &&
          (normalizeUpper(slot.subjek).includes('KOKO') ||
            normalizeUpper(slot.subjek).includes('SUKAN') ||
            semuaGuru);

        const classSlotScans = dayRecs.filter(
          (r) => isSameClass(r.kelas, className) && normalizeUpper(r.slotId) === normalizeUpper(slotId)
        );

        const sukanRabuScans = isKokumRabu
          ? dayRecs.filter(
              (r) =>
                isSukanRabuTarget(r.kelas) &&
                (normalizeUpper(r.slotId) === normalizeUpper(slotId) ||
                  normalizeUpper(r.slotId) === 'S1' ||
                  normalizeUpper(r.slotId) === 'S2')
            )
          : [];

        const relevantReliefKey = `${hari}_${getReliefSlotKey(slot)}`;
        const reliefEntry = reliefPlan.assignmentsByDayKey[relevantReliefKey];
        const reliefReasonRaw =
          reliefState?.slotReasons?.[relevantReliefKey] ||
          reliefState?.slotReasons?.[`${hari}_${className}_${slot.masa || slotId}`];
        const reliefReason =
          reliefReasonRaw === 'Lain-lain'
            ? (reliefState?.customReasons?.[relevantReliefKey] || '').trim() || 'Lain-lain'
            : reliefReasonRaw || (guruJadual ? 'Guru Tidak Hadir' : 'Slot Kosong');

        const win = windowById.get(slotId);
        const isFutureDate = tarikh > todayStr;
        const isTodayNotStarted =
          tarikh === todayStr && win && currentMinutes < win.earlyStartMinutes;

        let status: KawalanStatus = isFutureDate || isTodayNotStarted ? 'BELUM_MULA' : 'BELUM_IMBAS';
        let guruHadirDisplay = '-';
        let guruHadirList: string[] = [];
        let masaImbas = '-';
        let catatan = '';
        let matchedRecord: AttendanceRecord | undefined;
        let linkedFromSlot: string | undefined;

        if (semuaGuru || isKokumRabu) {
          const combined = [...classSlotScans, ...sukanRabuScans];
          const uniqueByTeacher = new Map<string, AttendanceRecord>();
          combined.forEach((rec) => {
            const tKey = normalizeUpper(rec.guru);
            const existing = uniqueByTeacher.get(tKey);
            if (!existing || (rec.masa || '').localeCompare(existing.masa || '') < 0) {
              uniqueByTeacher.set(tKey, rec);
            }
          });
          const uniqueScans = Array.from(uniqueByTeacher.values()).sort((a, b) =>
            (a.masa || '').localeCompare(b.masa || '')
          );

          if (uniqueScans.length > 0) {
            const first = uniqueScans[0];
            const hasOnTime = uniqueScans.some((r) => r.status === 'TEPAT MASA');
            matchedRecord = first;
            guruHadirList = uniqueScans.map((r) => r.guru);
            guruHadirDisplay =
              uniqueScans.length === 1
                ? first.guru
                : `${uniqueScans.length} Guru Hadir (${uniqueScans.map((r) => r.guru.split(' ')[0]).slice(0, 3).join(', ')}${uniqueScans.length > 3 ? '...' : ''})`;
            masaImbas = first.masa;
            status = hasOnTime ? 'HADIR_TEPAT' : 'HADIR_LEWAT';
            catatan = isKokumRabu
              ? `Rekod automatik QR ${SUKAN_RABU_QR_CONFIG.nama} (${uniqueScans.length} guru).`
              : `Rekod automatik sesi bersama (${uniqueScans.length} guru).`;
          } else {
            catatan = isKokumRabu
              ? 'Menunggu imbasan QR Sukan & Permainan Rabu (07:00–08:00 PG).'
              : isFutureDate || isTodayNotStarted
                ? 'Sesi belum bermula.'
                : 'Belum ada imbasan QR guru.';
          }
        } else {
          const exactMatch = classSlotScans.find((r) => isSameTeacherName(r.guru, guruJadual));
          const reliefScan = !exactMatch
            ? classSlotScans.find(
                (r) =>
                  (reliefEntry && isSameTeacherName(r.guru, reliefEntry.teacher)) ||
                  (r.catatan || '').includes('[i-RELIEF')
              )
            : undefined;
          const otherClassScan = !exactMatch && !reliefScan ? classSlotScans[0] : undefined;

          if (exactMatch) {
            matchedRecord = exactMatch;
            guruHadirList = [exactMatch.guru];
            guruHadirDisplay = exactMatch.guru;
            masaImbas = exactMatch.masa;
            status = exactMatch.status === 'TEPAT MASA' ? 'HADIR_TEPAT' : 'HADIR_LEWAT';
            catatan = exactMatch.catatan || 'Disahkan automatik melalui imbasan QR kelas.';
          } else if (reliefScan) {
            matchedRecord = reliefScan;
            guruHadirList = [reliefScan.guru];
            guruHadirDisplay = reliefScan.guru;
            masaImbas = reliefScan.masa;
            status = 'HADIR_RELIEF';
            catatan =
              reliefScan.catatan ||
              `Guru ganti (i-RELIEF) menggantikan ${guruJadual || 'guru asal'}.`;
          } else if (otherClassScan) {
            matchedRecord = otherClassScan;
            guruHadirList = [otherClassScan.guru];
            guruHadirDisplay = otherClassScan.guru;
            masaImbas = otherClassScan.masa;
            status = otherClassScan.status === 'TEPAT MASA' ? 'HADIR_TEPAT' : 'HADIR_LEWAT';
            catatan = otherClassScan.catatan || 'Direkod melalui imbasan QR kelas.';
          } else {
            const prevRow = rows[rows.length - 1];
            const currOrder = getReliefSlotSortOrder(slot);
            const prevIsSameBlock =
              prevRow &&
              prevRow.matchedRecord &&
              isPresentStatus(prevRow.status) &&
              isSameSubjectCodeOrName(prevRow.subjekRaw, slot.subjek, subjectLookup) &&
              isSameTeacherName(prevRow.guruJadual, guruJadual) &&
              getReliefSlotSortOrder({ slotId: prevRow.slotId }) === currOrder - 1;

            if (prevIsSameBlock && prevRow.matchedRecord) {
              matchedRecord = prevRow.matchedRecord;
              linkedFromSlot = prevRow.linkedFromSlot || prevRow.slotId;
              guruHadirList = [prevRow.matchedRecord.guru];
              guruHadirDisplay = prevRow.matchedRecord.guru;
              masaImbas = prevRow.masaImbas;
              status = prevRow.status === 'HADIR_RELIEF' ? 'HADIR_RELIEF' : 'HADIR_SAMBUNGAN';
              catatan = `Sambungan sesi berganda daripada imbasan ${linkedFromSlot} (${prevRow.masaImbas}).`;
            } else if (reliefEntry) {
              status = 'RELIEF_BELUM_IMBAS';
              catatan = `Guru asal tidak hadir (${reliefReason}). Ganti: ${reliefEntry.teacher} (belum imbas QR).`;
            } else {
              catatan =
                isFutureDate || isTodayNotStarted
                  ? 'Sesi PdP belum bermula.'
                  : 'Tiada imbasan QR direkodkan.';
            }
          }
        }

        rows.push({
          key: `${tarikh}_${className}_${slotId}`,
          tarikh,
          hari,
          slotId,
          masaPlain,
          kelas: className,
          subjekRaw: slot.subjek,
          subjekNama,
          guruJadual: guruJadual || '-',
          isSemuaGuru: semuaGuru || isKokumRabu,
          guruHadirDisplay,
          guruHadirList,
          masaImbas,
          status,
          catatan,
          reliefTeacher: reliefEntry?.teacher,
          reliefReason: reliefEntry ? reliefReason : undefined,
          linkedFromSlot,
          matchedRecord,
          bilik: slot.bilik
        });
      });

      return rows;
    },
    [recordsByDate, timetable, resolveSubjectName, reliefPlan, reliefState, subjectLookup, settings?.toleransi_lewat_minit, todayStr]
  );

  // Full week rows for all classes (Isnin..Jumaat)
  const weeklyAllClassRows = useMemo(() => {
    const out: KawalanRow[] = [];
    weekDays.forEach(({ hari, tarikh }) => {
      sortedClasses.forEach((cls) => {
        out.push(...buildClassDayRows(tarikh, hari, cls.nama));
      });
    });
    return out;
  }, [weekDays, sortedClasses, buildClassDayRows]);

  // Auto-save active week snapshot silently whenever it has scanned records
  useEffect(() => {
    if (weeklyAllClassRows.length === 0) return;
    const summary = computeSummary(weeklyAllClassRows);
    if (summary.hadir === 0) return;

    const sig = `${weekStart}|${summary.hadir}|${summary.lewat}|${summary.relief}|${summary.total}`;
    if (lastAutoSaveSigRef.current === sig) return;
    lastAutoSaveSigRef.current = sig;

    const id = buildArchiveId(weekStart, 'all');
    const existing = getWeeklyArchives().find((a) => a.id === id);
    const archivedRows: KawalanArchivedRow[] = weeklyAllClassRows.map((r) => ({
      key: r.key,
      tarikh: r.tarikh,
      hari: r.hari,
      slotId: r.slotId,
      masaPlain: r.masaPlain,
      kelas: r.kelas,
      subjekRaw: r.subjekRaw,
      subjekNama: r.subjekNama,
      guruJadual: r.guruJadual,
      guruHadirDisplay: r.guruHadirDisplay,
      masaImbas: r.masaImbas,
      status: r.status,
      catatan: r.catatan,
      reliefTeacher: r.reliefTeacher,
      linkedFromSlot: r.linkedFromSlot
    }));

    const next = saveWeeklyArchive({
      id,
      weekStart,
      weekEnd,
      classScope: 'all',
      savedAt: new Date().toISOString(),
      saveType: existing?.saveType === 'manual' ? 'manual' : 'auto',
      summary,
      rows: archivedRows
    });
    setArchives(next);
  }, [weeklyAllClassRows, weekStart, weekEnd]);

  // Rows for Harian mode
  const dailyAllClassRowsMap = useMemo(() => {
    const map: Record<string, KawalanRow[]> = {};
    if (!isSchoolWeekday(derivedDayLabel)) return map;
    sortedClasses.forEach((cls) => {
      map[cls.nama] = buildClassDayRows(selectedDate, derivedDayLabel, cls.nama);
    });
    return map;
  }, [sortedClasses, selectedDate, derivedDayLabel, buildClassDayRows]);

  const dailyAllRowsCombined = useMemo(
    () => sortedClasses.flatMap((c) => dailyAllClassRowsMap[c.nama] || []),
    [sortedClasses, dailyAllClassRowsMap]
  );

  // Scoped rows for current mode (before status filter)
  const weeklyScopedRows = useMemo(() => {
    return weeklyAllClassRows.filter((r) => {
      if (selectedClass !== 'all' && !isSameClass(r.kelas, selectedClass)) return false;
      if (selectedWeekdayFilter !== 'all' && r.hari !== selectedWeekdayFilter) return false;
      return true;
    });
  }, [weeklyAllClassRows, selectedClass, selectedWeekdayFilter]);

  const activeRows = useMemo(() => {
    if (viewMode === 'mingguan') return weeklyScopedRows;
    return selectedClass === 'all' ? dailyAllRowsCombined : dailyAllClassRowsMap[selectedClass] || [];
  }, [viewMode, weeklyScopedRows, selectedClass, dailyAllRowsCombined, dailyAllClassRowsMap]);

  const filteredRows = useMemo(() => {
    if (statusFilter === 'all') return activeRows;
    return activeRows.filter((row) => {
      if (statusFilter === 'hadir') return isPresentStatus(row.status);
      if (statusFilter === 'lewat') return row.status === 'HADIR_LEWAT';
      if (statusFilter === 'relief')
        return row.status === 'HADIR_RELIEF' || row.status === 'RELIEF_BELUM_IMBAS';
      if (statusFilter === 'belum')
        return row.status === 'BELUM_IMBAS' || row.status === 'BELUM_MULA';
      return true;
    });
  }, [activeRows, statusFilter]);

  const summaryStats = useMemo(() => computeSummary(activeRows), [activeRows]);

  // Matrix for weekly mode (class x Isnin..Jumaat)
  const weeklyMatrix = useMemo(() => {
    return sortedClasses.map((cls) => {
      const cells = weekDays.map(({ hari, tarikh }) => {
        const cRows = weeklyAllClassRows.filter(
          (r) => r.tarikh === tarikh && isSameClass(r.kelas, cls.nama)
        );
        return {
          hari,
          tarikh,
          ...computeSummary(cRows)
        };
      });
      const totalRows = weeklyAllClassRows.filter((r) => isSameClass(r.kelas, cls.nama));
      return {
        kelas: cls.nama,
        guruKelas: cls.guru_kelas || '-',
        cells,
        totals: computeSummary(totalRows)
      };
    });
  }, [sortedClasses, weekDays, weeklyAllClassRows]);

  const selectedClassMeta = useMemo(
    () => sortedClasses.find((c) => isSameClass(c.nama, selectedClass)),
    [sortedClasses, selectedClass]
  );

  // Manual save weekly snapshot button handler
  const handleManualSaveWeek = () => {
    const scopeRows =
      selectedClass === 'all'
        ? weeklyAllClassRows
        : weeklyAllClassRows.filter((r) => isSameClass(r.kelas, selectedClass));

    if (scopeRows.length === 0) {
      onShowToast('Tiada data jadual mingguan untuk disimpan.', 'warning');
      return;
    }

    const summary = computeSummary(scopeRows);
    const archivedRows: KawalanArchivedRow[] = scopeRows.map((r) => ({
      key: r.key,
      tarikh: r.tarikh,
      hari: r.hari,
      slotId: r.slotId,
      masaPlain: r.masaPlain,
      kelas: r.kelas,
      subjekRaw: r.subjekRaw,
      subjekNama: r.subjekNama,
      guruJadual: r.guruJadual,
      guruHadirDisplay: r.guruHadirDisplay,
      masaImbas: r.masaImbas,
      status: r.status,
      catatan: r.catatan,
      reliefTeacher: r.reliefTeacher,
      linkedFromSlot: r.linkedFromSlot
    }));

    const next = saveWeeklyArchive({
      id: buildArchiveId(weekStart, selectedClass),
      weekStart,
      weekEnd,
      classScope: selectedClass,
      savedAt: new Date().toISOString(),
      saveType: 'manual',
      summary,
      rows: archivedRows
    });
    setArchives(next);
    const scopeLabel = selectedClass === 'all' ? 'Semua Kelas' : selectedClass;
    onShowToast(
      `Rekod minggu ${weekRangeLabel} (${scopeLabel}) berjaya disimpan ke Arkib.`,
      'success'
    );
  };

  // CSV Export (works for both daily, weekly, and archived snapshots)
  const exportRowsToCsv = (
    rowsToExport: KawalanArchivedRow[],
    fileNameBase: string
  ) => {
    if (rowsToExport.length === 0) {
      onShowToast('Tiada rekod kawalan kelas untuk dieksport.', 'warning');
      return;
    }

    const headers = [
      'TARIKH',
      'HARI',
      'KELAS',
      'SLOT',
      'MASA',
      'MATA PELAJARAN',
      'GURU JADUAL',
      'GURU HADIR (IMBASAN QR)',
      'MASA IMBAS',
      'STATUS',
      'CATATAN'
    ];
    const csvEscape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    const lines = [
      headers.map(csvEscape).join(','),
      ...rowsToExport.map((row) =>
        [
          row.tarikh,
          row.hari,
          row.kelas,
          row.slotId,
          row.masaPlain,
          row.subjekNama,
          row.guruJadual,
          row.guruHadirDisplay,
          row.masaImbas,
          getStatusMeta(row.status).label,
          row.catatan
        ]
          .map(csvEscape)
          .join(',')
      )
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileNameBase}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onShowToast('Fail CSV Rekod Kawalan Kelas berjaya dimuat turun.', 'success');
  };

  // Reusable official A4 Landscape Printable HTML generator (Daily or Weekly)
  const generateAndPrint = async ({
    titleText,
    subtitleText,
    periodLabel,
    scopeClass,
    rowsToPrint,
    includeMatrix,
    matrixWeekDays
  }: {
    titleText: string;
    subtitleText: string;
    periodLabel: string;
    scopeClass: string;
    rowsToPrint: KawalanArchivedRow[];
    includeMatrix: boolean;
    matrixWeekDays?: Array<{ hari: WeekdayName; tarikh: string }>;
  }) => {
    if (rowsToPrint.length === 0) {
      onShowToast('Tiada jadual atau rekod untuk dicetak.', 'warning');
      return;
    }

    const logoDataUrl = await getSchoolLogoPngDataUrl();
    const penyelarasSrc = resolveSignatureSrc('penyelaras', sigConfig, true);
    const pkSrc = resolveSignatureSrc('pk_kurikulum', sigConfig, true);
    const gbSrc = resolveSignatureSrc('guru_besar', sigConfig, true);
    const stats = computeSummary(rowsToPrint);

    const scopeTitle =
      scopeClass === 'all' ? 'SEMUA KELAS' : `KELAS ${scopeClass}`;
    const clsMeta = sortedClasses.find((c) => isSameClass(c.nama, scopeClass));
    const guruKelasLabel = clsMeta?.guru_kelas || 'Semua Guru Kelas';
    const bilMuridLabel =
      scopeClass === 'all'
        ? `${sortedClasses.reduce((s, c) => s + (c.bil_murid || 0), 0)} Murid`
        : `${clsMeta?.bil_murid || 0} Murid`;

    let matrixHtml = '';
    if (includeMatrix && matrixWeekDays) {
      const classesInScope =
        scopeClass === 'all'
          ? sortedClasses.map((c) => c.nama)
          : [scopeClass];
      const matrixRows = classesInScope
        .map((cName) => {
          const cells = matrixWeekDays
            .map(({ tarikh }) => {
              const s = computeSummary(
                rowsToPrint.filter((r) => r.tarikh === tarikh && isSameClass(r.kelas, cName))
              );
              return `<td style="text-align:center;font-weight:700;">${s.hadir}/${s.total}<br/><span style="font-size:8px;color:${s.percent >= 80 ? '#166534' : s.percent > 0 ? '#92400e' : '#64748b'};">${s.percent}%</span></td>`;
            })
            .join('');
          const tot = computeSummary(rowsToPrint.filter((r) => isSameClass(r.kelas, cName)));
          return `<tr><td style="font-weight:800;">${escapeHtml(cName)}</td>${cells}<td style="text-align:center;font-weight:900;background:#f1f5f9;">${tot.hadir}/${tot.total} (${tot.percent}%)</td></tr>`;
        })
        .join('');

      matrixHtml = `
        <div style="font-size:9px;font-weight:900;color:#450a14;margin:8px 0 4px;text-transform:uppercase;">RUMUSAN KEHADIRAN MINGGUAN MENGIKUT KELAS &amp; HARI</div>
        <table style="margin-bottom:10px;">
          <thead>
            <tr>
              <th style="text-align:left;">KELAS</th>
              ${matrixWeekDays.map((d) => `<th>${escapeHtml(d.hari.toUpperCase())}<br/><span style="font-weight:400;font-size:7.5px;">${escapeHtml(formatShortDateBM(d.tarikh))}</span></th>`).join('')}
              <th>JUMLAH MINGGU</th>
            </tr>
          </thead>
          <tbody>${matrixRows}</tbody>
        </table>
      `;
    }

    const tableRowsHtml = rowsToPrint
      .map((row, idx) => {
        const meta = getStatusMeta(row.status);
        return `
          <tr>
            <td style="text-align:center;font-weight:700;">${idx + 1}</td>
            ${includeMatrix ? `<td style="white-space:nowrap;"><strong>${escapeHtml(row.hari)}</strong><br/><span style="font-size:8px;color:#475569;">${escapeHtml(formatShortDateBM(row.tarikh))}</span></td>` : ''}
            ${scopeClass === 'all' ? `<td style="font-weight:700;white-space:nowrap;">${escapeHtml(row.kelas)}</td>` : ''}
            <td style="text-align:center;white-space:nowrap;"><strong>${escapeHtml(row.slotId)}</strong><br/><span style="font-size:8px;color:#475569;">${escapeHtml(row.masaPlain)}</span></td>
            <td><strong>${escapeHtml(row.subjekNama)}</strong></td>
            <td>${escapeHtml(row.guruJadual)}${row.reliefTeacher ? `<br/><span style="font-size:8px;color:#9a3412;font-weight:700;">Ganti: ${escapeHtml(row.reliefTeacher)}</span>` : ''}</td>
            <td style="font-weight:${isPresentStatus(row.status) ? '700' : '400'};">${escapeHtml(row.guruHadirDisplay)}</td>
            <td style="text-align:center;font-family:monospace;font-size:9px;">${escapeHtml(row.masaImbas)}</td>
            <td style="text-align:center;">
              <span style="display:inline-block;padding:2px 5px;border-radius:4px;font-size:8px;font-weight:800;background:${meta.printBg};color:${meta.printColor};border:1px solid ${meta.printColor}33;white-space:nowrap;">
                ${escapeHtml(meta.short)}
              </span>
            </td>
            <td style="font-size:8.5px;color:#334155;">${escapeHtml(row.catatan)}</td>
          </tr>
        `;
      })
      .join('');

    const pkNameDisplay = `PN. ${(settings?.pk_pentadbiran || 'NURTITAH BINTI MEMBUAI').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()}`;
    const gbNameDisplay = `EN. ${(settings?.guru_besar || 'MOHD ZAHARI BIN TIBIN').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()}`;

    const html = `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(titleText)} - ${escapeHtml(periodLabel)}</title>
  <style>
    @page { size: A4 landscape; margin: 9mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; font-size: 9.5px; line-height: 1.28; }
    .header { display: flex; align-items: center; gap: 12px; border-bottom: 3px double #450a14; padding-bottom: 8px; margin-bottom: 8px; }
    .header img { width: 52px; height: 58px; object-fit: contain; }
    .header-text { flex: 1; }
    .school { font-size: 14px; font-weight: 900; color: #450a14; margin: 0; }
    .sub { font-size: 9.5px; color: #475569; margin: 2px 0 0; font-weight: 600; }
    .title-bar { background: #450a14; color: #fbbf24; padding: 5px 10px; font-size: 10.5px; font-weight: 900; text-transform: uppercase; display: flex; justify-content: space-between; margin-bottom: 7px; }
    .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; border: 1px solid #cbd5e1; padding: 6px 9px; background: #f8fafc; margin-bottom: 7px; }
    .meta-label { font-size: 7.5px; font-weight: 800; color: #64748b; text-transform: uppercase; }
    .meta-val { font-size: 9.5px; font-weight: 800; }
    .kpi-strip { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; margin-bottom: 7px; }
    .kpi-box { border: 1px solid #cbd5e1; padding: 4px 6px; text-align: center; }
    .kpi-num { font-size: 12px; font-weight: 900; }
    .kpi-lbl { font-size: 7.5px; font-weight: 700; color: #475569; text-transform: uppercase; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 3.8px 5px; text-align: left; vertical-align: middle; }
    th { background: #1e293b; color: #fff; font-size: 8px; font-weight: 800; text-transform: uppercase; text-align: center; }
    tr:nth-child(even) td { background: #f8fafc; }
    .signs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; margin-top: 18px; break-inside: avoid; page-break-inside: avoid; font-size: 9.2px; }
    .sig-col { display: flex; flex-direction: column; align-items: flex-start; }
    .sig-title { font-weight: 500; color: #475569; margin-bottom: 2px; }
    .sig-img-wrap { width: 100%; max-width: 195px; height: 56px; display: flex; align-items: flex-end; justify-content: flex-start; padding-left: 8px; margin-bottom: -5px; position: relative; z-index: 2; }
    .sig-wrap-pk { padding-left: 6px; margin-bottom: -6px; }
    .sig-wrap-gb { padding-left: 21px; margin-bottom: -7px; }
    .sig-img { width: auto; object-fit: contain; object-position: left bottom; }
    .sig-img-penyelaras { height: 53px; max-width: 126px; }
    .sig-img-pk { height: 51px; max-width: 132px; }
    .sig-img-gb { height: 53px; max-width: 122px; }
    .sig-line { width: 100%; max-width: 195px; border-top: 1.4px solid #0f172a; padding-top: 4px; font-weight: 800; text-transform: uppercase; font-size: 8.8px; color: #0f172a; }
    .sig-role { color: #334155; font-weight: 600; font-size: 8.3px; margin-top: 1px; }
    .sig-school { color: #64748b; font-size: 8px; margin-top: 1px; }
    .footer-note { font-size: 7.5px; color: #64748b; text-align: center; margin-top: 10px; }
  </style>
</head>
<body>
  <div class="header">
    ${logoDataUrl ? `<img src="${logoDataUrl}" alt="Logo" />` : ''}
    <div class="header-text">
      <p class="school">${escapeHtml(settings?.nama_sekolah || 'SEKOLAH KEBANGSAAN KEPAWA')}</p>
      <p class="sub">Kod Sekolah: ${escapeHtml(settings?.kod_sekolah || 'XBA6019')} • ${escapeHtml(settings?.daerah || '')} ${escapeHtml(settings?.negeri || 'SABAH')} • Sesi ${escapeHtml(settings?.tahun_sesi || '2027')}</p>
    </div>
    <div style="text-align:right;">
      <div style="font-size:8.5px;font-weight:800;color:#450a14;">SISTEM G-TEPAT 2027</div>
      <div style="font-size:7.5px;color:#64748b;">${escapeHtml(subtitleText)}</div>
    </div>
  </div>
  <div class="title-bar">
    <span>${escapeHtml(titleText)}</span>
    <span>${escapeHtml(scopeTitle)}</span>
  </div>
  <div class="meta-grid">
    <div><div class="meta-label">Tempoh Rekod</div><div class="meta-val">${escapeHtml(periodLabel)}</div></div>
    <div><div class="meta-label">Skop Kelas</div><div class="meta-val">${escapeHtml(scopeTitle)}</div></div>
    <div><div class="meta-label">Guru Kelas</div><div class="meta-val">${escapeHtml(guruKelasLabel)}</div></div>
    <div><div class="meta-label">Bil. Murid</div><div class="meta-val">${escapeHtml(bilMuridLabel)}</div></div>
  </div>
  <div class="kpi-strip">
    <div class="kpi-box"><div class="kpi-num">${stats.total}</div><div class="kpi-lbl">Jumlah Slot Jadual</div></div>
    <div class="kpi-box"><div class="kpi-num" style="color:#166534;">${stats.hadir} (${stats.percent}%)</div><div class="kpi-lbl">Guru Hadir (Imbas QR)</div></div>
    <div class="kpi-box"><div class="kpi-num" style="color:#92400e;">${stats.lewat}</div><div class="kpi-lbl">Hadir Lewat</div></div>
    <div class="kpi-box"><div class="kpi-num" style="color:#075985;">${stats.relief}</div><div class="kpi-lbl">Slot i-Relief</div></div>
    <div class="kpi-box"><div class="kpi-num" style="color:#9f1239;">${stats.belumImbas}</div><div class="kpi-lbl">Belum Imbas</div></div>
  </div>
  ${matrixHtml}
  <table>
    <thead>
      <tr>
        <th style="width:24px;">BIL</th>
        ${includeMatrix ? '<th style="width:58px;">HARI</th>' : ''}
        ${scopeClass === 'all' ? '<th style="width:62px;">KELAS</th>' : ''}
        <th style="width:68px;">SLOT / MASA</th>
        <th style="width:125px;">MATA PELAJARAN</th>
        <th style="width:140px;">GURU JADUAL</th>
        <th style="width:140px;">GURU HADIR (QR)</th>
        <th style="width:56px;">MASA</th>
        <th style="width:86px;">STATUS</th>
        <th>CATATAN</th>
      </tr>
    </thead>
    <tbody>${tableRowsHtml}</tbody>
  </table>
  <div class="signs">
    <div class="sig-col">
      <div class="sig-title">Disediakan oleh:</div>
      <div class="sig-img-wrap">${penyelarasSrc ? `<img src="${escapeHtml(penyelarasSrc)}" class="sig-img sig-img-penyelaras" alt="Tandatangan Penyelaras" />` : ''}</div>
      <div class="sig-line">(PN. NORADILAH BINTI RIBUT)</div>
      <div class="sig-role">Penyelaras G-TEPAT</div>
      <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
    </div>
    <div class="sig-col">
      <div class="sig-title">Disemak oleh:</div>
      <div class="sig-img-wrap sig-wrap-pk">${pkSrc ? `<img src="${escapeHtml(pkSrc)}" class="sig-img sig-img-pk" alt="Tandatangan PK Kurikulum" />` : ''}</div>
      <div class="sig-line">(${escapeHtml(pkNameDisplay)})</div>
      <div class="sig-role">PK Kurikulum</div>
      <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
    </div>
    <div class="sig-col">
      <div class="sig-title">Disahkan oleh:</div>
      <div class="sig-img-wrap sig-wrap-gb">${gbSrc ? `<img src="${escapeHtml(gbSrc)}" class="sig-img sig-img-gb" alt="Tandatangan Guru Besar" />` : ''}</div>
      <div class="sig-line">(${escapeHtml(gbNameDisplay)})</div>
      <div class="sig-role">Guru Besar</div>
      <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
    </div>
  </div>
  <div class="footer-note">Dijana automatik oleh Sistem G-TEPAT SK KEPAWA berdasarkan Jadual Waktu Induk &amp; Imbasan Kod QR Harian.</div>
</body>
</html>`;

    printHtmlDocument(html, {
      onError: () => onShowToast('Gagal membuka dialog cetakan. Sila muat turun PDF.', 'warning')
    });
  };

  // Reusable official A4 Landscape PDF generator (Daily or Weekly with multi-day breakdown)
  const generatePdf = async ({
    docTitle,
    periodLabel,
    scopeClass,
    rowsToExport,
    includeWeeklyMatrix,
    matrixWeekDays,
    fileNameBase
  }: {
    docTitle: string;
    periodLabel: string;
    scopeClass: string;
    rowsToExport: KawalanArchivedRow[];
    includeWeeklyMatrix: boolean;
    matrixWeekDays?: Array<{ hari: WeekdayName; tarikh: string }>;
    fileNameBase: string;
  }) => {
    if (rowsToExport.length === 0) {
      onShowToast('Tiada data jadual atau rekod untuk dimuat turun sebagai PDF.', 'warning');
      return;
    }

    setIsExportingPdf(true);
    try {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const logoDataUrl = await getSchoolLogoPngDataUrl();
      const stats = computeSummary(rowsToExport);

      const drawHeader = (subRight?: string) => {
        if (logoDataUrl) {
          doc.addImage(logoDataUrl, 'PNG', 12, 8, 15, 17);
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12.5);
        doc.setTextColor(69, 10, 20);
        doc.text(settings?.nama_sekolah || 'SEKOLAH KEBANGSAAN KEPAWA', 31, 13.5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text(
          `Kod Sekolah: ${settings?.kod_sekolah || 'XBA6019'}  •  Sesi ${settings?.tahun_sesi || '2027'}  •  Sistem G-TEPAT`,
          31,
          18.2
        );
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        const scopeTitle = scopeClass === 'all' ? 'SEMUA KELAS' : `KELAS ${scopeClass}`;
        doc.text(`${docTitle}  —  ${scopeTitle}  (${periodLabel})`, 31, 23.2);
        if (subRight) {
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text(subRight, pageW - 12, 13.5, { align: 'right' });
        }
      };

      drawHeader(`Dijana: ${formatSavedAtBM(new Date().toISOString())}`);

      // Summary bar
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.rect(12, 28, pageW - 24, 8.5, 'FD');
      doc.setFontSize(7.8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(
        `Jumlah Slot: ${stats.total}    |    Hadir (QR): ${stats.hadir} (${stats.percent}%)    |    Lewat: ${stats.lewat}    |    i-Relief: ${stats.relief}    |    Belum Imbas: ${stats.belumImbas}`,
        16,
        33.4
      );

      let nextStartY = 40;

      // Weekly Matrix Summary Table (for Weekly PDF)
      if (includeWeeklyMatrix && matrixWeekDays) {
        const classesInScope =
          scopeClass === 'all' ? sortedClasses.map((c) => c.nama) : [scopeClass];

        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(69, 10, 20);
        doc.text('RUMUSAN KEHADIRAN MINGGUAN MENGIKUT KELAS & HARI (ISNIN – JUMAAT)', 12, nextStartY);

        const mHead = [
          [
            'KELAS',
            ...matrixWeekDays.map((d) => `${d.hari.toUpperCase()}\n${formatShortDateBM(d.tarikh)}`),
            'JUMLAH MINGGU'
          ]
        ];
        const mBody = classesInScope.map((cName) => {
          const cells = matrixWeekDays.map(({ tarikh }) => {
            const s = computeSummary(
              rowsToExport.filter((r) => r.tarikh === tarikh && isSameClass(r.kelas, cName))
            );
            return `${s.hadir}/${s.total} (${s.percent}%)`;
          });
          const tot = computeSummary(rowsToExport.filter((r) => isSameClass(r.kelas, cName)));
          return [cName, ...cells, `${tot.hadir}/${tot.total} (${tot.percent}%)`];
        });

        autoTable(doc, {
          startY: nextStartY + 2.5,
          head: mHead,
          body: mBody,
          theme: 'grid',
          styles: {
            fontSize: 7.4,
            cellPadding: 2.3,
            halign: 'center',
            valign: 'middle',
            textColor: [15, 23, 42],
            lineColor: [203, 213, 225]
          },
          columnStyles: {
            0: { halign: 'left', fontStyle: 'bold' },
            6: { fontStyle: 'bold', fillColor: [241, 245, 249] }
          },
          headStyles: {
            fillColor: [69, 10, 20],
            textColor: [251, 191, 36],
            fontStyle: 'bold',
            fontSize: 7.2
          },
          margin: { left: 12, right: 12 }
        });

        nextStartY =
          ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 82) + 8;
      }

      // Detailed tables grouped by day when weekly, or single table when daily
      const groups: Array<{ heading?: string; rows: KawalanArchivedRow[] }> = includeWeeklyMatrix && matrixWeekDays
        ? matrixWeekDays
            .map((d) => ({
              heading: `${d.hari.toUpperCase()} — ${formatDisplayDateBM(d.tarikh)}`,
              rows: rowsToExport.filter((r) => r.tarikh === d.tarikh)
            }))
            .filter((g) => g.rows.length > 0)
        : [{ rows: rowsToExport }];

      groups.forEach((group, gIdx) => {
        if (group.heading) {
          if (nextStartY > 170) {
            doc.addPage();
            nextStartY = 16;
          }
          const gStats = computeSummary(group.rows);
          doc.setFontSize(8.2);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(69, 10, 20);
          doc.text(
            `${gIdx + 1}. ${group.heading}   (Hadir: ${gStats.hadir}/${gStats.total} · ${gStats.percent}%)`,
            12,
            nextStartY
          );
          nextStartY += 2.2;
        }

        const head =
          scopeClass === 'all'
            ? [['BIL', 'KELAS', 'SLOT & MASA', 'MATA PELAJARAN', 'GURU JADUAL', 'GURU HADIR (QR)', 'MASA', 'STATUS', 'CATATAN']]
            : [['BIL', 'SLOT & MASA', 'MATA PELAJARAN', 'GURU JADUAL', 'GURU HADIR (QR)', 'MASA', 'STATUS', 'CATATAN']];

        const body = group.rows.map((row, idx) => {
          const base = [
            String(idx + 1),
            `${row.slotId}\n${row.masaPlain}`,
            row.subjekNama,
            row.reliefTeacher ? `${row.guruJadual}\n(Ganti: ${row.reliefTeacher})` : row.guruJadual,
            row.guruHadirDisplay,
            row.masaImbas,
            getStatusMeta(row.status).short,
            row.catatan
          ];
          if (scopeClass === 'all') base.splice(1, 0, row.kelas);
          return base;
        });

        autoTable(doc, {
          startY: nextStartY,
          head,
          body,
          theme: 'grid',
          styles: {
            fontSize: 6.7,
            cellPadding: 1.9,
            valign: 'middle',
            textColor: [15, 23, 42],
            lineColor: [203, 213, 225]
          },
          headStyles: {
            fillColor: [30, 41, 59],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            halign: 'center',
            fontSize: 6.6
          },
          margin: { left: 12, right: 12 }
        });

        nextStartY =
          ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 140) + 7;
      });

      // Signature block (aligned 1:1 with FormalReportPrintModal & ReliefView so ink touches/overlaps the name line)
      const sigBaseY = nextStartY > 158 ? (doc.addPage(), 40) : nextStartY + 21;
      const [penyelarasImg, pkImg, gbImg] = await Promise.all([
        loadImageAsDataUrl(resolveSignatureSrc('penyelaras', sigConfig, false)),
        loadImageAsDataUrl(resolveSignatureSrc('pk_kurikulum', sigConfig, false)),
        loadImageAsDataUrl(resolveSignatureSrc('guru_besar', sigConfig, false))
      ]);
      const pkNameDisplayPdf = `PN. ${(settings?.pk_pentadbiran || 'NURTITAH BINTI MEMBUAI').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()}`;
      const gbNameDisplayPdf = `EN. ${(settings?.guru_besar || 'MOHD ZAHARI BIN TIBIN').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()}`;
      const sigLineW = 56;
      const startX = 14;
      const colGap = (pageW - 28 - sigLineW * 3) / 2;

      const sigColsPdf = [
        {
          x: startX,
          label: 'Disediakan oleh:',
          img: penyelarasImg,
          maxW: 30.5,
          maxH: 16.4,
          offsetX: 2.5,
          overlapY: 1.4,
          name: '(PN. NORADILAH BINTI RIBUT)',
          role: 'Penyelaras G-TEPAT'
        },
        {
          x: startX + sigLineW + colGap,
          label: 'Disemak oleh:',
          img: pkImg,
          maxW: 33.0,
          maxH: 15.1,
          offsetX: 1.5,
          overlapY: 1.6,
          name: `(${pkNameDisplayPdf})`,
          role: 'PK Kurikulum'
        },
        {
          x: startX + (sigLineW + colGap) * 2,
          label: 'Disahkan oleh:',
          img: gbImg,
          maxW: 24.5,
          maxH: 16.4,
          offsetX: 6.4,
          overlapY: 2.1,
          name: `(${gbNameDisplayPdf})`,
          role: 'Guru Besar'
        }
      ];

      for (const col of sigColsPdf) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text(col.label, col.x, sigBaseY - 18);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.4);
        doc.line(col.x, sigBaseY, col.x + sigLineW, sigBaseY);
        if (col.img) {
          try {
            const fitted = await fitImageInsideBox(col.img, col.maxW, col.maxH, col.maxW, col.maxH);
            doc.addImage(
              col.img,
              'PNG',
              col.x + col.offsetX,
              sigBaseY - fitted.h + col.overlapY,
              fitted.w,
              fitted.h
            );
          } catch {}
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        doc.text(col.name, col.x, sigBaseY + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.6);
        doc.setTextColor(51, 65, 85);
        doc.text(col.role, col.x, sigBaseY + 8.3);
        doc.setTextColor(100, 116, 139);
        doc.text('Sekolah Kebangsaan Kepawa', col.x, sigBaseY + 12);
      }

      doc.save(`${fileNameBase}.pdf`);
      onShowToast('Fail PDF Rekod Kawalan Kelas berjaya dimuat turun.', 'success');
    } catch (err) {
      console.error('PDF export error:', err);
      onShowToast('Gagal menjana PDF Rekod Kawalan Kelas.', 'error');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleCurrentCsv = () => {
    const scopeName = selectedClass === 'all' ? 'SEMUA_KELAS' : selectedClass.replace(/\s+/g, '_');
    const nameBase =
      viewMode === 'mingguan'
        ? `Rekod_Kawalan_Mingguan_${scopeName}_${weekStart}_hingga_${weekEnd}`
        : `Rekod_Kawalan_Kelas_${scopeName}_${selectedDate}`;
    exportRowsToCsv(filteredRows, nameBase);
  };

  const handleCurrentPdf = () => {
    const scopeName = selectedClass === 'all' ? 'SEMUA_KELAS' : selectedClass.replace(/\s+/g, '_');
    if (viewMode === 'mingguan') {
      generatePdf({
        docTitle: 'REKOD KAWALAN KELAS MINGGUAN',
        periodLabel: weekRangeLabel,
        scopeClass: selectedClass,
        rowsToExport: selectedWeekdayFilter === 'all' ? weeklyScopedRows : filteredRows,
        includeWeeklyMatrix: true,
        matrixWeekDays: weekDays,
        fileNameBase: `Rekod_Kawalan_Mingguan_${scopeName}_${weekStart}_hingga_${weekEnd}`
      });
    } else {
      generatePdf({
        docTitle: 'REKOD KAWALAN KELAS HARIAN',
        periodLabel: `${derivedDayLabel.toUpperCase()}, ${formatDisplayDateBM(selectedDate)}`,
        scopeClass: selectedClass,
        rowsToExport: filteredRows,
        includeWeeklyMatrix: false,
        fileNameBase: `Rekod_Kawalan_Kelas_${scopeName}_${selectedDate}`
      });
    }
  };

  const handleCurrentPrint = () => {
    if (viewMode === 'mingguan') {
      generateAndPrint({
        titleText: 'REKOD KAWALAN KELAS MINGGUAN (ISNIN – JUMAAT)',
        subtitleText: 'Arkib Mingguan Automatik QR & Jadual Induk',
        periodLabel: weekRangeLabel,
        scopeClass: selectedClass,
        rowsToPrint: selectedWeekdayFilter === 'all' ? weeklyScopedRows : filteredRows,
        includeMatrix: true,
        matrixWeekDays: weekDays
      });
    } else {
      generateAndPrint({
        titleText: 'REKOD KAWALAN KELAS HARIAN (AUTOMATIK QR)',
        subtitleText: 'Dijana automatik daripada Jadual Induk & QR',
        periodLabel: `${derivedDayLabel.toUpperCase()}, ${formatDisplayDateBM(selectedDate)}`,
        scopeClass: selectedClass,
        rowsToPrint: filteredRows,
        includeMatrix: false
      });
    }
  };

  const handleOpenCurrentPreview = () => {
    const scopeName = selectedClass === 'all' ? 'SEMUA_KELAS' : selectedClass.replace(/\s+/g, '_');
    if (viewMode === 'mingguan') {
      const targetRows = selectedWeekdayFilter === 'all' ? weeklyScopedRows : filteredRows;
      if (targetRows.length === 0) {
        onShowToast('Tiada rekod mingguan untuk dipratonton.', 'warning');
        return;
      }
      setPreviewPayload({
        docTitle: 'REKOD KAWALAN KELAS MINGGUAN (ISNIN – JUMAAT)',
        subtitleText: 'Pratonton rasmi sebelum muat turun PDF',
        periodLabel: weekRangeLabel,
        scopeClass: selectedClass,
        rows: targetRows,
        includeWeeklyMatrix: true,
        matrixWeekDays: weekDays,
        fileNameBase: `Rekod_Kawalan_Mingguan_${scopeName}_${weekStart}_hingga_${weekEnd}`
      });
    } else {
      if (filteredRows.length === 0) {
        onShowToast('Tiada rekod harian untuk dipratonton.', 'warning');
        return;
      }
      setPreviewPayload({
        docTitle: 'REKOD KAWALAN KELAS HARIAN (AUTOMATIK QR)',
        subtitleText: 'Pratonton rasmi sebelum muat turun PDF',
        periodLabel: `${derivedDayLabel.toUpperCase()}, ${formatDisplayDateBM(selectedDate)}`,
        scopeClass: selectedClass,
        rows: filteredRows,
        includeWeeklyMatrix: false,
        fileNameBase: `Rekod_Kawalan_Kelas_${scopeName}_${selectedDate}`
      });
    }
  };

  const handleViewArchive = (arch: KawalanWeeklyArchive) => {
    setSelectedDate(arch.weekStart);
    setSelectedClass(arch.classScope);
    setSelectedWeekdayFilter('all');
    setStatusFilter('all');
    setViewMode('mingguan');
    onShowToast(
      `Memaparkan rekod minggu ${formatShortDateBM(arch.weekStart)} – ${formatDisplayDateBM(arch.weekEnd)}.`,
      'info'
    );
  };

  const handleDeleteArchive = (id: string) => {
    const next = deleteWeeklyArchive(id);
    setArchives(next);
    setPendingDeleteArchiveId(null);
    onShowToast('Rekod arkib mingguan telah dipadam.', 'success');
  };

  const isCurrentWeekSavedManual = useMemo(() => {
    const id = buildArchiveId(weekStart, selectedClass);
    return archives.some((a) => a.id === id && a.saveType === 'manual');
  }, [archives, weekStart, selectedClass]);

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#35070f] via-[#28050b] to-[#1a0307] border border-amber-500/35 rounded-3xl p-4 sm:p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-500 text-[#240509] flex items-center justify-center shadow-lg shadow-amber-500/20 flex-shrink-0">
              <BookCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-xl font-black text-white tracking-tight">
                  Rekod Kawalan Kelas
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-black rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 uppercase tracking-wider">
                  Simpanan Mingguan
                </span>
              </div>
              <p className="text-xs text-amber-100/80 mt-1 max-w-2xl leading-relaxed">
                Sistem menghimpun dan menyimpan rekod <strong className="text-amber-300">seminggu (Isnin – Jumaat)</strong> secara automatik berdasarkan Jadual Waktu Induk &amp; imbasan QR kelas untuk semakan, simpanan arkib dan muat turun <strong className="text-amber-300">PDF rasmi</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="px-3 py-2 rounded-xl bg-[#1a0307] hover:bg-[#3a0a12] border border-amber-500/30 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Muat Semula</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSigManagerOpen(true)}
              className="px-3 py-2 rounded-xl bg-[#1a0307] hover:bg-[#3a0a12] border border-amber-500/30 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tandatangan</span>
            </button>
            {viewMode !== 'arkib' && (
              <>
                {viewMode === 'mingguan' && (
                  <button
                    type="button"
                    onClick={handleManualSaveWeek}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer border ${
                      isCurrentWeekSavedManual
                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/50 hover:bg-sky-500/30'
                        : 'bg-sky-600 text-white border-sky-400/50 hover:bg-sky-500'
                    }`}
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isCurrentWeekSavedManual ? 'Kemas Kini Simpanan' : 'Simpan Minggu'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCurrentCsv}
                  className="px-3 py-2 rounded-xl bg-[#1a0307] hover:bg-[#3a0a12] border border-amber-500/30 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenCurrentPreview}
                  className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Pratonton</span>
                </button>
                <button
                  type="button"
                  onClick={handleCurrentPdf}
                  disabled={isExportingPdf}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60 shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExportingPdf ? 'Menjana...' : viewMode === 'mingguan' ? 'PDF Mingguan' : 'PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCurrentPrint}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] text-xs font-black flex items-center gap-1.5 transition cursor-pointer shadow-md"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mode Switch Tabs */}
        <div className="mt-4 pt-4 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-2xl bg-[#1a0307] p-1 border border-amber-500/25">
            <button
              type="button"
              onClick={() => setViewMode('mingguan')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'mingguan'
                  ? 'bg-amber-400 text-[#240509] shadow'
                  : 'text-amber-100/80 hover:text-white'
              }`}
            >
              <CalendarRange className="w-3.5 h-3.5" />
              <span>Mingguan (5 Hari)</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('harian')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'harian'
                  ? 'bg-amber-400 text-[#240509] shadow'
                  : 'text-amber-100/80 hover:text-white'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Harian</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('arkib')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'arkib'
                  ? 'bg-amber-400 text-[#240509] shadow'
                  : 'text-amber-100/80 hover:text-white'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Arkib Tersimpan</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums ${
                  viewMode === 'arkib' ? 'bg-[#240509]/20 text-[#240509]' : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {archives.length}
              </span>
            </button>
          </div>

          {/* Date / Week Selector */}
          {viewMode !== 'arkib' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedDate(shiftDateStr(selectedDate, viewMode === 'mingguan' ? -7 : -1))
                }
                className="p-2 rounded-xl bg-[#1a0307] hover:bg-[#3a0a12] border border-amber-500/30 text-amber-200 transition cursor-pointer"
                aria-label="Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="relative flex items-center">
                <CalendarDays className="w-4 h-4 text-amber-400 absolute left-3 pointer-events-none" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                  className="pl-9 pr-3 py-2 rounded-xl bg-[#1a0307] border border-amber-500/40 text-white text-xs font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-400/60"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setSelectedDate(shiftDateStr(selectedDate, viewMode === 'mingguan' ? 7 : 1))
                }
                className="p-2 rounded-xl bg-[#1a0307] hover:bg-[#3a0a12] border border-amber-500/30 text-amber-200 transition cursor-pointer"
                aria-label="Seterusnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className="px-3 py-2 rounded-xl text-xs font-black bg-[#1a0307] text-amber-200 border border-amber-500/30 hover:bg-[#3a0a12] transition cursor-pointer"
              >
                {viewMode === 'mingguan' ? 'Minggu Ini' : 'Hari Ini'}
              </button>
              <span className="px-3 py-2 rounded-xl bg-[#1a0307]/80 border border-amber-500/20 text-xs font-black text-amber-300 uppercase tracking-wide tabular-nums">
                {viewMode === 'mingguan'
                  ? `Isnin – Jumaat: ${weekRangeLabel}`
                  : `${derivedDayLabel} • ${formatDisplayDateBM(selectedDate)}`}
              </span>
            </div>
          )}
        </div>

        {/* Class Tabs + Status Filter */}
        {viewMode !== 'arkib' && (
          <div className="mt-3 space-y-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedClass('all')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap border transition cursor-pointer ${
                  selectedClass === 'all'
                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-[#240509] border-amber-200 shadow-sm'
                    : 'bg-[#1a0307] text-amber-100/85 border-amber-500/25 hover:bg-[#3a0a12]'
                }`}
              >
                Semua Kelas
              </button>
              {sortedClasses.map((cls) => {
                const cRows =
                  viewMode === 'mingguan'
                    ? weeklyAllClassRows.filter((r) => isSameClass(r.kelas, cls.nama))
                    : dailyAllClassRowsMap[cls.nama] || [];
                const cHadir = cRows.filter((r) => isPresentStatus(r.status)).length;
                const isSelected = selectedClass === cls.nama;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => setSelectedClass(cls.nama)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition cursor-pointer flex items-center gap-2 ${
                      isSelected
                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-[#240509] border-amber-200 font-black shadow-sm'
                        : 'bg-[#1a0307] text-amber-100/85 border-amber-500/25 hover:bg-[#3a0a12]'
                    }`}
                  >
                    <span>{cls.nama}</span>
                    {cRows.length > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-black tabular-nums ${
                          isSelected
                            ? 'bg-[#240509]/20 text-[#240509]'
                            : cHadir > 0
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-white/10 text-amber-200/75'
                        }`}
                      >
                        {cHadir}/{cRows.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {viewMode === 'mingguan' ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedWeekdayFilter('all')}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      selectedWeekdayFilter === 'all'
                        ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50 font-black'
                        : 'bg-[#1a0307] text-amber-100/75 border-amber-500/25 hover:bg-[#3a0a12]'
                    }`}
                  >
                    Semua Hari (5)
                  </button>
                  {weekDays.map((d) => (
                    <button
                      key={d.tarikh}
                      type="button"
                      onClick={() => setSelectedWeekdayFilter(d.hari)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer tabular-nums ${
                        selectedWeekdayFilter === d.hari
                          ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50 font-black'
                          : 'bg-[#1a0307] text-amber-100/75 border-amber-500/25 hover:bg-[#3a0a12]'
                      }`}
                    >
                      {d.hari} ({formatShortDateBM(d.tarikh)})
                    </button>
                  ))}
                </div>
              ) : (
                <div />
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'hadir', label: 'Hadir' },
                    { id: 'lewat', label: 'Lewat' },
                    { id: 'relief', label: 'i-Relief' },
                    { id: 'belum', label: 'Belum Imbas' }
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatusFilter(opt.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      statusFilter === opt.id
                        ? 'bg-amber-400 text-[#240509] border-amber-200 font-black'
                        : 'bg-[#1a0307] text-amber-100/80 border-amber-500/25 hover:bg-[#3a0a12]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ARKIB TERSIMPAN VIEW */}
      {viewMode === 'arkib' ? (
        <div className="space-y-4">
          <div className="bg-[#240509] border border-amber-500/30 rounded-3xl overflow-hidden shadow-xl">
            <div className="px-4 sm:px-5 py-4 border-b border-amber-500/20 bg-[#1c0307] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-amber-300 uppercase tracking-wide flex items-center gap-2">
                  <Archive className="w-4 h-4" />
                  <span>Arkib Rekod Kawalan Kelas Mingguan</span>
                </h3>
                <p className="text-[11px] text-amber-100/70 mt-0.5">
                  Menyimpan sehingga <strong>16 minggu</strong> rekod Isnin–Jumaat (simpanan automatik &amp; manual) untuk muat turun PDF &amp; cetakan bila-bila masa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('mingguan')}
                className="px-3 py-1.5 rounded-xl bg-amber-400 text-[#240509] text-xs font-black cursor-pointer"
              >
                Kembali ke Mingguan
              </button>
            </div>

            {archives.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <Archive className="w-10 h-10 text-amber-400/50 mx-auto" />
                <p className="text-sm font-bold text-amber-200">
                  Belum ada arkib mingguan disimpan lagi.
                </p>
                <p className="text-xs text-amber-100/70 max-w-md mx-auto">
                  Buka tab <strong>Mingguan (5 Hari)</strong> dan klik <strong>Simpan Minggu</strong> untuk menyimpan rekod minggu tersebut. Sistem juga menyimpan secara automatik apabila terdapat imbasan QR dalam minggu berkenaan.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-amber-500/20">
                {archives.map((arch) => {
                  const scopeLabel =
                    arch.classScope === 'all' ? 'Semua Kelas' : `Kelas ${arch.classScope}`;
                  const archWeekDays = getSchoolWeekDates(arch.weekStart);
                  const isConfirming = pendingDeleteArchiveId === arch.id;

                  return (
                    <div
                      key={arch.id}
                      className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#2f070e] transition"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-black text-white tabular-nums">
                            {formatShortDateBM(arch.weekStart)} – {formatDisplayDateBM(arch.weekEnd)}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/35 text-[10px] font-black">
                            {scopeLabel}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                              arch.saveType === 'manual'
                                ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                                : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                            }`}
                          >
                            {arch.saveType === 'manual' ? 'DISIMPAN' : 'AUTO'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-amber-100/80">
                          <span>
                            Hadir QR:{' '}
                            <strong className="text-emerald-300">
                              {arch.summary.hadir}/{arch.summary.total} ({arch.summary.percent}%)
                            </strong>
                          </span>
                          <span>
                            Lewat: <strong className="text-amber-300">{arch.summary.lewat}</strong>
                          </span>
                          <span>
                            i-Relief: <strong className="text-sky-300">{arch.summary.relief}</strong>
                          </span>
                          <span className="text-amber-100/60">
                            Dikemas kini: {formatSavedAtBM(arch.savedAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleViewArchive(arch)}
                          className="px-3 py-1.5 rounded-xl bg-[#1a0307] hover:bg-[#3a0a12] border border-amber-500/30 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Papar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            exportRowsToCsv(
                              arch.rows,
                              `Arkib_Kawalan_${arch.classScope.replace(/\s+/g, '_')}_${arch.weekStart}_${arch.weekEnd}`
                            )
                          }
                          className="px-3 py-1.5 rounded-xl bg-[#1a0307] hover:bg-[#3a0a12] border border-amber-500/30 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewPayload({
                              docTitle: 'ARKIB REKOD KAWALAN KELAS MINGGUAN',
                              subtitleText: `Disimpan: ${formatSavedAtBM(arch.savedAt)}`,
                              periodLabel: `${formatShortDateBM(arch.weekStart)} – ${formatDisplayDateBM(arch.weekEnd)}`,
                              scopeClass: arch.classScope,
                              rows: arch.rows,
                              includeWeeklyMatrix: true,
                              matrixWeekDays: archWeekDays,
                              fileNameBase: `Arkib_Kawalan_${arch.classScope.replace(/\s+/g, '_')}_${arch.weekStart}_${arch.weekEnd}`
                            })
                          }
                          className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Pratonton</span>
                        </button>
                        <button
                          type="button"
                          disabled={isExportingPdf}
                          onClick={() =>
                            generatePdf({
                              docTitle: 'ARKIB REKOD KAWALAN KELAS MINGGUAN',
                              periodLabel: `${formatShortDateBM(arch.weekStart)} – ${formatDisplayDateBM(arch.weekEnd)}`,
                              scopeClass: arch.classScope,
                              rowsToExport: arch.rows,
                              includeWeeklyMatrix: true,
                              matrixWeekDays: archWeekDays,
                              fileNameBase: `Arkib_Kawalan_${arch.classScope.replace(/\s+/g, '_')}_${arch.weekStart}_${arch.weekEnd}`
                            })
                          }
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            generateAndPrint({
                              titleText: 'ARKIB REKOD KAWALAN KELAS MINGGUAN',
                              subtitleText: `Disimpan: ${formatSavedAtBM(arch.savedAt)}`,
                              periodLabel: `${formatShortDateBM(arch.weekStart)} – ${formatDisplayDateBM(arch.weekEnd)}`,
                              scopeClass: arch.classScope,
                              rowsToPrint: arch.rows,
                              includeMatrix: true,
                              matrixWeekDays: archWeekDays
                            })
                          }
                          className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#240509] text-xs font-black flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Cetak</span>
                        </button>
                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteArchive(arch.id)}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black cursor-pointer"
                            >
                              Ya, Padam
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteArchiveId(null)}
                              className="px-2.5 py-1.5 rounded-xl bg-[#1a0307] text-amber-200 border border-amber-500/30 text-[11px] font-bold cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteArchiveId(arch.id)}
                            className="p-1.5 rounded-xl bg-[#1a0307] hover:bg-rose-950 border border-rose-500/30 text-rose-300 cursor-pointer"
                            title="Padam arkib"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : viewMode === 'harian' && isWeekend ? (
        <div className="bg-[#2b060c] border border-amber-500/35 rounded-3xl p-8 text-center space-y-3">
          <CalendarDays className="w-10 h-10 text-amber-300 mx-auto" />
          <h3 className="text-base font-black text-amber-200">
            Cuti Hujung Minggu ({derivedDayLabel})
          </h3>
          <p className="text-xs text-amber-100/75 max-w-md mx-auto">
            Jadual Waktu Induk Kelas hanya beroperasi pada hari persekolahan Isnin hingga Jumaat.
          </p>
          <div className="flex justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setViewMode('mingguan')}
              className="px-4 py-2 rounded-xl bg-amber-400 text-[#240509] text-xs font-black cursor-pointer"
            >
              Buka Paparan Mingguan
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#28050b] border border-amber-500/25 rounded-2xl p-4">
              <div className="text-[11px] font-bold text-amber-200/75 uppercase tracking-wide">
                {viewMode === 'mingguan' ? 'Jumlah Slot (Minggu)' : 'Jumlah Slot Jadual'}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-black text-white tabular-nums">
                  {summaryStats.total}
                </span>
                <span className="text-[11px] text-amber-300/80 font-semibold">
                  {selectedClass === 'all' ? `${sortedClasses.length} kelas` : selectedClass}
                </span>
              </div>
            </div>

            <div className="bg-[#28050b] border border-emerald-500/30 rounded-2xl p-4">
              <div className="text-[11px] font-bold text-emerald-300/85 uppercase tracking-wide">
                Hadir (Imbasan QR)
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-black text-emerald-300 tabular-nums">
                  {summaryStats.hadir}
                </span>
                <span className="text-xs font-black text-emerald-400 tabular-nums">
                  {summaryStats.percent}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-emerald-950 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-500"
                  style={{ width: `${summaryStats.percent}%` }}
                />
              </div>
            </div>

            <div className="bg-[#28050b] border border-amber-500/30 rounded-2xl p-4">
              <div className="text-[11px] font-bold text-amber-300/85 uppercase tracking-wide">
                Lewat / i-Relief
              </div>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="text-2xl font-black text-amber-300 tabular-nums">
                  {summaryStats.lewat}
                </span>
                <span className="text-[11px] text-sky-300 font-bold tabular-nums">
                  • {summaryStats.relief} i-Relief
                </span>
              </div>
            </div>

            <div className="bg-[#28050b] border border-rose-500/30 rounded-2xl p-4">
              <div className="text-[11px] font-bold text-rose-300/85 uppercase tracking-wide">
                Belum Imbas
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-black text-rose-300 tabular-nums">
                  {summaryStats.belumImbas}
                </span>
                {summaryStats.belumMula > 0 && (
                  <span className="text-[11px] text-slate-300 font-semibold tabular-nums">
                    ({summaryStats.belumMula} belum mula)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Weekly Matrix (Class x Isnin–Jumaat) */}
          {viewMode === 'mingguan' && (
            <div className="bg-[#240509] border border-amber-500/30 rounded-3xl overflow-hidden shadow-xl">
              <div className="px-4 sm:px-5 py-3 border-b border-amber-500/20 bg-[#1c0307] flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-black text-amber-300 uppercase tracking-wide">
                  Matriks Rumusan Mingguan (Isnin – Jumaat)
                </span>
                <span className="text-[11px] text-amber-100/70">
                  Klik mana-mana sel hari untuk tapis butiran hari &amp; kelas
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#180206] text-[10px] font-black uppercase tracking-wider text-amber-300/90 border-b border-amber-500/25">
                      <th className="py-2.5 px-3 min-w-[140px]">Kelas</th>
                      {weekDays.map((d) => (
                        <th key={d.tarikh} className="py-2.5 px-2 text-center min-w-[96px]">
                          <div>{d.hari}</div>
                          <div className="text-[9.5px] font-semibold text-amber-200/70 tabular-nums">
                            {formatShortDateBM(d.tarikh)}
                          </div>
                        </th>
                      ))}
                      <th className="py-2.5 px-3 text-center min-w-[105px]">Jumlah Minggu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-500/15 text-xs tabular-nums">
                    {weeklyMatrix
                      .filter((m) => selectedClass === 'all' || isSameClass(m.kelas, selectedClass))
                      .map((row) => (
                        <tr key={row.kelas} className="hover:bg-[#31070e] transition">
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() => setSelectedClass(row.kelas)}
                              className="font-black text-amber-300 hover:underline cursor-pointer text-left"
                            >
                              {row.kelas}
                            </button>
                            <div className="text-[10px] text-amber-100/60 truncate max-w-[170px]">
                              {row.guruKelas}
                            </div>
                          </td>
                          {row.cells.map((cell) => {
                            const isActiveCell =
                              selectedWeekdayFilter === cell.hari &&
                              isSameClass(selectedClass, row.kelas);
                            return (
                              <td key={cell.tarikh} className="py-2 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedClass(row.kelas);
                                    setSelectedWeekdayFilter(cell.hari);
                                  }}
                                  className={`w-full py-1.5 px-2 rounded-xl border transition cursor-pointer ${
                                    isActiveCell
                                      ? 'bg-amber-400 text-[#240509] border-amber-200 font-black'
                                      : cell.hadir > 0
                                        ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35 hover:bg-emerald-500/25'
                                        : 'bg-[#1a0307] text-amber-100/65 border-amber-500/15 hover:bg-[#3a0a12]'
                                  }`}
                                >
                                  <div className="text-[11px] font-black">
                                    {cell.hadir}/{cell.total}
                                  </div>
                                  <div className="text-[9.5px] opacity-85">{cell.percent}%</div>
                                </button>
                              </td>
                            );
                          })}
                          <td className="py-2.5 px-3 text-center bg-[#1c0307]/60">
                            <div className="font-black text-white">
                              {row.totals.hadir}/{row.totals.total}
                            </div>
                            <div
                              className={`text-[10px] font-black ${
                                row.totals.percent >= 80
                                  ? 'text-emerald-300'
                                  : row.totals.percent > 0
                                    ? 'text-amber-300'
                                    : 'text-amber-100/50'
                              }`}
                            >
                              {row.totals.percent}%
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Single-Class Header Card */}
          {selectedClass !== 'all' && selectedClassMeta && (
            <div className="bg-[#28050b] border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedClass('all')}
                  className="p-2 rounded-xl bg-[#1a0307] hover:bg-[#3a0a12] border border-amber-500/30 text-amber-200 transition cursor-pointer"
                  title="Kembali ke Semua Kelas"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 p-1 flex-shrink-0 hidden sm:flex items-center justify-center">
                  <SchoolLogo className="w-full h-full object-contain" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-black text-amber-300">
                      Borang Kawalan Kelas {selectedClassMeta.nama}
                    </h3>
                    {isYear1Class(selectedClassMeta.nama) && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-400/35 font-bold">
                        Anjakan Tahun 1 (S6–S10: 10:05–12:35)
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-amber-100/80 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                    <span>
                      Guru Kelas: <strong className="text-white">{selectedClassMeta.guru_kelas || '-'}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3 text-amber-400" />
                      {selectedClassMeta.bil_murid || 0} Murid
                    </span>
                  </div>
                </div>
              </div>

              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('scan-qr')}
                  className="px-3.5 py-2 rounded-xl bg-[#1a0307] hover:bg-[#3a0a12] border border-amber-500/35 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer self-start sm:self-center"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Buka Pengimbas QR</span>
                </button>
              )}
            </div>
          )}

          {/* Main Detailed Table */}
          <div className="bg-[#240509] border border-amber-500/30 rounded-3xl overflow-hidden shadow-xl">
            <div className="px-4 sm:px-5 py-3.5 border-b border-amber-500/20 bg-[#1c0307] flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-black text-amber-300 uppercase tracking-wide">
                {viewMode === 'mingguan'
                  ? `Butiran Rekod Mingguan (${selectedWeekdayFilter === 'all' ? 'Isnin – Jumaat' : selectedWeekdayFilter})`
                  : `Jadual & Rekod Kehadiran QR — ${selectedClass === 'all' ? 'Semua Kelas' : selectedClass} (${derivedDayLabel})`}
              </span>
              <span className="text-[11px] font-bold text-amber-100/70 tabular-nums">
                Memaparkan {filteredRows.length} daripada {activeRows.length} slot
              </span>
            </div>

            {filteredRows.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <AlertCircle className="w-8 h-8 text-amber-400/70 mx-auto" />
                <p className="text-sm font-bold text-amber-200">
                  Tiada slot sepadan dengan penapis yang dipilih.
                </p>
                {statusFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-400 text-[#240509] text-xs font-black cursor-pointer"
                  >
                    Tunjuk Semua Slot
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#180206] text-[10px] font-black uppercase tracking-wider text-amber-300/90 border-b border-amber-500/25">
                        <th className="py-3 px-3 text-center w-10">Bil</th>
                        {viewMode === 'mingguan' && <th className="py-3 px-3 w-24">Hari</th>}
                        {selectedClass === 'all' && <th className="py-3 px-3 w-24">Kelas</th>}
                        <th className="py-3 px-3 w-28">Slot / Masa</th>
                        <th className="py-3 px-3">Mata Pelajaran</th>
                        <th className="py-3 px-3">Guru Jadual Induk</th>
                        <th className="py-3 px-3">Guru Hadir (Imbas QR)</th>
                        <th className="py-3 px-3 text-center w-24">Masa Imbas</th>
                        <th className="py-3 px-3 text-center w-40">Status</th>
                        <th className="py-3 px-3">Catatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-500/15 text-xs">
                      {filteredRows.map((row, idx) => {
                        const meta = getStatusMeta(row.status);
                        const StatusIcon = meta.icon;
                        return (
                          <tr
                            key={row.key}
                            className={`transition ${
                              isPresentStatus(row.status)
                                ? 'bg-emerald-950/15 hover:bg-emerald-950/25'
                                : row.status === 'RELIEF_BELUM_IMBAS'
                                  ? 'bg-orange-950/15 hover:bg-orange-950/25'
                                  : 'hover:bg-[#32070f]'
                            }`}
                          >
                            <td className="py-2.5 px-3 text-center font-bold text-amber-200/70 tabular-nums">
                              {idx + 1}
                            </td>
                            {viewMode === 'mingguan' && (
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <div className="font-bold text-white">{row.hari}</div>
                                <div className="text-[10px] text-amber-200/65 tabular-nums">
                                  {formatShortDateBM(row.tarikh)}
                                </div>
                              </td>
                            )}
                            {selectedClass === 'all' && (
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedClass(row.kelas)}
                                  className="font-black text-amber-300 hover:underline cursor-pointer"
                                >
                                  {row.kelas}
                                </button>
                              </td>
                            )}
                            <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                              <div className="font-black text-white">{row.slotId}</div>
                              <div className="text-[10.5px] text-amber-200/75">{row.masaPlain}</div>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-white">{row.subjekNama}</div>
                              {row.subjekRaw && row.subjekRaw !== row.subjekNama && (
                                <div className="text-[10px] text-amber-200/60">
                                  Kod: {row.subjekRaw}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-amber-100/90">
                                {row.guruJadual}
                              </div>
                              {row.reliefTeacher && (
                                <div className="text-[10.5px] font-bold text-orange-300 mt-0.5">
                                  i-Relief: {row.reliefTeacher}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <div
                                className={`font-bold ${
                                  isPresentStatus(row.status) ? 'text-emerald-300' : 'text-amber-100/45'
                                }`}
                              >
                                {row.guruHadirDisplay}
                              </div>
                              {row.linkedFromSlot && (
                                <div className="text-[10px] text-teal-300/90 mt-0.5">
                                  Sesi berganda dari {row.linkedFromSlot}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono text-[11px] font-bold text-amber-200 tabular-nums">
                              {row.masaImbas}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10px] font-black whitespace-nowrap ${meta.cls}`}
                              >
                                <StatusIcon className="w-3 h-3 flex-shrink-0" />
                                <span>{meta.label}</span>
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-[11px] text-amber-100/75 max-w-[240px]">
                              {row.catatan}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-amber-500/20">
                  {filteredRows.map((row) => {
                    const meta = getStatusMeta(row.status);
                    const StatusIcon = meta.icon;
                    return (
                      <div key={row.key} className="p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {viewMode === 'mingguan' && (
                                <span className="px-1.5 py-0.5 rounded bg-white/10 text-amber-200 text-[10px] font-bold">
                                  {row.hari} {formatShortDateBM(row.tarikh)}
                                </span>
                              )}
                              {selectedClass === 'all' && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-black">
                                  {row.kelas}
                                </span>
                              )}
                              <span className="text-xs font-black text-white tabular-nums">
                                {row.slotId} ({row.masaPlain})
                              </span>
                            </div>
                            <div className="text-xs font-bold text-amber-200 mt-0.5">
                              {row.subjekNama}
                            </div>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[9.5px] font-black whitespace-nowrap ${meta.cls}`}
                          >
                            <StatusIcon className="w-3 h-3 flex-shrink-0" />
                            <span>{meta.short}</span>
                          </span>
                        </div>
                        <div className="text-[11px] space-y-0.5 text-amber-100/80">
                          <div>
                            Jadual: <strong className="text-white">{row.guruJadual}</strong>
                          </div>
                          {row.reliefTeacher && (
                            <div className="text-orange-300 font-bold">
                              Ganti i-Relief: {row.reliefTeacher}
                            </div>
                          )}
                          <div>
                            Hadir QR:{' '}
                            <strong
                              className={
                                isPresentStatus(row.status) ? 'text-emerald-300' : 'text-amber-100/50'
                              }
                            >
                              {row.guruHadirDisplay}
                            </strong>
                            {row.masaImbas !== '-' && (
                              <span className="ml-1.5 font-mono text-amber-300 tabular-nums">
                                ({row.masaImbas})
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] text-amber-100/65">{row.catatan}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <div className="bg-[#1e0408] border border-amber-500/20 rounded-2xl p-3.5 flex items-start gap-2.5 text-[11px] text-amber-100/80 leading-relaxed">
            <Info className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-amber-300">Simpanan Automatik Seminggu:</strong> Semua imbasan QR harian disimpan terus dalam pangkalan data awan (Firestore). Selain itu, setiap minggu (Isnin–Jumaat) yang mempunyai rekod kehadiran akan <strong className="text-amber-300">disimpan secara automatik</strong> ke dalam tab <strong>Arkib Tersimpan</strong> (sehingga 16 minggu) supaya anda boleh memuat turun <strong>PDF Mingguan</strong> atau mencetak semula bila-bila masa.
            </div>
          </div>
        </>
      )}

      {/* Preview Modal Before PDF Download */}
      {previewPayload && (() => {
        const pStats = computeSummary(previewPayload.rows);
        const pScopeTitle =
          previewPayload.scopeClass === 'all'
            ? 'SEMUA KELAS'
            : `KELAS ${previewPayload.scopeClass}`;
        const pClsMeta = sortedClasses.find((c) => isSameClass(c.nama, previewPayload.scopeClass));
        const pGuruKelas = pClsMeta?.guru_kelas || 'Semua Guru Kelas';
        const pBilMurid =
          previewPayload.scopeClass === 'all'
            ? `${sortedClasses.reduce((s, c) => s + (c.bil_murid || 0), 0)} Murid`
            : `${pClsMeta?.bil_murid || 0} Murid`;
        const pGroups =
          previewPayload.includeWeeklyMatrix && previewPayload.matrixWeekDays
            ? previewPayload.matrixWeekDays
                .map((d) => ({
                  heading: `${d.hari.toUpperCase()} — ${formatDisplayDateBM(d.tarikh)}`,
                  rows: previewPayload.rows.filter((r) => r.tarikh === d.tarikh)
                }))
                .filter((g) => g.rows.length > 0)
            : [{ heading: undefined, rows: previewPayload.rows }];
        const pPenyelarasSrc = resolveSignatureSrc('penyelaras', sigConfig, false);
        const pPkSrc = resolveSignatureSrc('pk_kurikulum', sigConfig, false);
        const pGbSrc = resolveSignatureSrc('guru_besar', sigConfig, false);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm">
            <div className="w-full max-w-6xl max-h-[94vh] flex flex-col bg-[#1a0307] border border-amber-500/40 rounded-3xl shadow-2xl overflow-hidden">
              {/* Modal Top Action Bar */}
              <div className="px-4 sm:px-6 py-3.5 bg-[#28050b] border-b border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center flex-shrink-0">
                    <Eye className="w-4 h-4 text-amber-300" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-white truncate">
                      Pratonton Rasmi Sebelum Muat Turun PDF
                    </h3>
                    <p className="text-[11px] text-amber-200/80 truncate">
                      {pScopeTitle} • {previewPayload.periodLabel}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSigManagerOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-[#1a0307] hover:bg-[#3a0a12] border border-amber-500/35 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Urus Tandatangan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportRowsToCsv(previewPayload.rows, previewPayload.fileNameBase)}
                    className="px-3 py-1.5 rounded-xl bg-[#1a0307] hover:bg-[#3a0a12] border border-amber-500/35 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                  <button
                    type="button"
                    disabled={isExportingPdf}
                    onClick={() =>
                      generatePdf({
                        docTitle: previewPayload.docTitle,
                        periodLabel: previewPayload.periodLabel,
                        scopeClass: previewPayload.scopeClass,
                        rowsToExport: previewPayload.rows,
                        includeWeeklyMatrix: previewPayload.includeWeeklyMatrix,
                        matrixWeekDays: previewPayload.matrixWeekDays,
                        fileNameBase: previewPayload.fileNameBase
                      })
                    }
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isExportingPdf ? 'Menjana PDF...' : 'Muat Turun PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      generateAndPrint({
                        titleText: previewPayload.docTitle,
                        subtitleText: previewPayload.subtitleText,
                        periodLabel: previewPayload.periodLabel,
                        scopeClass: previewPayload.scopeClass,
                        rowsToPrint: previewPayload.rows,
                        includeMatrix: previewPayload.includeWeeklyMatrix,
                        matrixWeekDays: previewPayload.matrixWeekDays
                      })
                    }
                    className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#240509] text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewPayload(null)}
                    className="p-1.5 rounded-xl bg-[#1a0307] hover:bg-rose-950 border border-amber-500/30 text-amber-200 hover:text-white cursor-pointer"
                    aria-label="Tutup pratonton"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable White A4 Paper Sheet Preview */}
              <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-slate-900/90">
                <div className="mx-auto bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-300 p-4 sm:p-7 max-w-[1060px] space-y-4">
                  {/* School Header */}
                  <div className="flex items-center gap-3.5 border-b-4 border-double border-[#450a14] pb-3">
                    <div className="w-12 h-14 sm:w-14 sm:h-16 flex-shrink-0">
                      <SchoolLogo className="w-full h-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm sm:text-lg font-black text-[#450a14] leading-tight">
                        {settings?.nama_sekolah || 'SEKOLAH KEBANGSAAN KEPAWA'}
                      </h4>
                      <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                        Kod Sekolah: {settings?.kod_sekolah || 'XBA6019'} • {settings?.daerah || ''}{' '}
                        {settings?.negeri || 'SABAH'} • Sesi {settings?.tahun_sesi || '2027'}
                      </p>
                    </div>
                    <div className="text-right hidden sm:block">
                      <div className="text-[10px] font-black text-[#450a14]">
                        SISTEM G-TEPAT 2027
                      </div>
                      <div className="text-[9.5px] text-slate-500">
                        {previewPayload.subtitleText}
                      </div>
                    </div>
                  </div>

                  {/* Title Banner */}
                  <div className="bg-[#450a14] text-amber-400 px-3 py-2 rounded flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-black uppercase tracking-wide">
                    <span>{previewPayload.docTitle}</span>
                    <span>{pScopeTitle}</span>
                  </div>

                  {/* Meta Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border border-slate-300 bg-slate-50 rounded p-2.5 text-[11px]">
                    <div>
                      <div className="text-[9px] font-extrabold text-slate-500 uppercase">Tempoh</div>
                      <div className="font-bold text-slate-900">{previewPayload.periodLabel}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-extrabold text-slate-500 uppercase">Skop Kelas</div>
                      <div className="font-bold text-slate-900">{pScopeTitle}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-extrabold text-slate-500 uppercase">Guru Kelas</div>
                      <div className="font-bold text-slate-900 truncate">{pGuruKelas}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-extrabold text-slate-500 uppercase">Bil. Murid</div>
                      <div className="font-bold text-slate-900">{pBilMurid}</div>
                    </div>
                  </div>

                  {/* KPI Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center tabular-nums">
                    <div className="border border-slate-300 rounded p-2">
                      <div className="text-sm sm:text-base font-black text-slate-900">{pStats.total}</div>
                      <div className="text-[9px] font-bold text-slate-500 uppercase">Jumlah Slot</div>
                    </div>
                    <div className="border border-emerald-200 bg-emerald-50 rounded p-2">
                      <div className="text-sm sm:text-base font-black text-emerald-700">
                        {pStats.hadir} ({pStats.percent}%)
                      </div>
                      <div className="text-[9px] font-bold text-emerald-700 uppercase">Hadir (QR)</div>
                    </div>
                    <div className="border border-amber-200 bg-amber-50 rounded p-2">
                      <div className="text-sm sm:text-base font-black text-amber-700">{pStats.lewat}</div>
                      <div className="text-[9px] font-bold text-amber-700 uppercase">Lewat</div>
                    </div>
                    <div className="border border-sky-200 bg-sky-50 rounded p-2">
                      <div className="text-sm sm:text-base font-black text-sky-700">{pStats.relief}</div>
                      <div className="text-[9px] font-bold text-sky-700 uppercase">i-Relief</div>
                    </div>
                    <div className="border border-rose-200 bg-rose-50 rounded p-2 col-span-2 sm:col-span-1">
                      <div className="text-sm sm:text-base font-black text-rose-700">{pStats.belumImbas}</div>
                      <div className="text-[9px] font-bold text-rose-700 uppercase">Belum Imbas</div>
                    </div>
                  </div>

                  {/* Weekly Matrix Table in Preview */}
                  {previewPayload.includeWeeklyMatrix && previewPayload.matrixWeekDays && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-black text-[#450a14] uppercase">
                        1.0 Rumusan Kehadiran Mingguan Mengikut Kelas &amp; Hari (Isnin – Jumaat)
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-[10px] tabular-nums">
                          <thead>
                            <tr className="bg-[#450a14] text-amber-300">
                              <th className="border border-slate-300 px-2 py-1.5 text-left">KELAS</th>
                              {previewPayload.matrixWeekDays.map((d) => (
                                <th key={d.tarikh} className="border border-slate-300 px-2 py-1.5 text-center">
                                  <div>{d.hari.toUpperCase()}</div>
                                  <div className="font-normal text-[9px] text-amber-100">
                                    {formatShortDateBM(d.tarikh)}
                                  </div>
                                </th>
                              ))}
                              <th className="border border-slate-300 px-2 py-1.5 text-center">JUMLAH MINGGU</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(previewPayload.scopeClass === 'all'
                              ? sortedClasses.map((c) => c.nama)
                              : [previewPayload.scopeClass]
                            ).map((cName) => {
                              const tot = computeSummary(
                                previewPayload.rows.filter((r) => isSameClass(r.kelas, cName))
                              );
                              return (
                                <tr key={cName} className="odd:bg-white even:bg-slate-50">
                                  <td className="border border-slate-300 px-2 py-1.5 font-black text-slate-900">
                                    {cName}
                                  </td>
                                  {previewPayload.matrixWeekDays!.map((d) => {
                                    const s = computeSummary(
                                      previewPayload.rows.filter(
                                        (r) => r.tarikh === d.tarikh && isSameClass(r.kelas, cName)
                                      )
                                    );
                                    return (
                                      <td key={d.tarikh} className="border border-slate-300 px-2 py-1.5 text-center font-bold">
                                        <div>{s.hadir}/{s.total}</div>
                                        <div
                                          className={`text-[9px] ${
                                            s.percent >= 80
                                              ? 'text-emerald-700'
                                              : s.percent > 0
                                                ? 'text-amber-700'
                                                : 'text-slate-400'
                                          }`}
                                        >
                                          {s.percent}%
                                        </div>
                                      </td>
                                    );
                                  })}
                                  <td className="border border-slate-300 px-2 py-1.5 text-center font-black bg-slate-100">
                                    {tot.hadir}/{tot.total} ({tot.percent}%)
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Detailed Slot Tables */}
                  <div className="space-y-4">
                    {pGroups.map((group, gIdx) => {
                      const gStats = computeSummary(group.rows);
                      return (
                        <div key={group.heading || 'daily'} className="space-y-1.5">
                          {group.heading && (
                            <div className="text-[11px] font-black text-[#450a14] uppercase">
                              2.{gIdx + 1} {group.heading}{' '}
                              <span className="font-bold text-slate-600 normal-case">
                                (Hadir: {gStats.hadir}/{gStats.total} · {gStats.percent}%)
                              </span>
                            </div>
                          )}
                          <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-[10px]">
                              <thead>
                                <tr className="bg-slate-800 text-white uppercase text-[9px]">
                                  <th className="border border-slate-300 px-1.5 py-1.5 text-center w-8">Bil</th>
                                  {previewPayload.scopeClass === 'all' && (
                                    <th className="border border-slate-300 px-2 py-1.5 text-left w-20">Kelas</th>
                                  )}
                                  <th className="border border-slate-300 px-2 py-1.5 text-center w-20">Slot / Masa</th>
                                  <th className="border border-slate-300 px-2 py-1.5 text-left">Mata Pelajaran</th>
                                  <th className="border border-slate-300 px-2 py-1.5 text-left">Guru Jadual</th>
                                  <th className="border border-slate-300 px-2 py-1.5 text-left">Guru Hadir (QR)</th>
                                  <th className="border border-slate-300 px-1.5 py-1.5 text-center w-16">Masa</th>
                                  <th className="border border-slate-300 px-2 py-1.5 text-center w-28">Status</th>
                                  <th className="border border-slate-300 px-2 py-1.5 text-left">Catatan</th>
                                </tr>
                              </thead>
                              <tbody>
                                {group.rows.map((row, idx) => {
                                  const meta = getStatusMeta(row.status);
                                  return (
                                    <tr key={row.key} className="odd:bg-white even:bg-slate-50">
                                      <td className="border border-slate-300 px-1.5 py-1 text-center font-bold tabular-nums">
                                        {idx + 1}
                                      </td>
                                      {previewPayload.scopeClass === 'all' && (
                                        <td className="border border-slate-300 px-2 py-1 font-bold whitespace-nowrap">
                                          {row.kelas}
                                        </td>
                                      )}
                                      <td className="border border-slate-300 px-2 py-1 text-center whitespace-nowrap tabular-nums">
                                        <div className="font-bold">{row.slotId}</div>
                                        <div className="text-[9px] text-slate-500">{row.masaPlain}</div>
                                      </td>
                                      <td className="border border-slate-300 px-2 py-1 font-semibold">
                                        {row.subjekNama}
                                      </td>
                                      <td className="border border-slate-300 px-2 py-1">
                                        <div>{row.guruJadual}</div>
                                        {row.reliefTeacher && (
                                          <div className="text-[9px] font-bold text-orange-700">
                                            Ganti: {row.reliefTeacher}
                                          </div>
                                        )}
                                      </td>
                                      <td
                                        className={`border border-slate-300 px-2 py-1 ${
                                          isPresentStatus(row.status) ? 'font-bold text-slate-900' : 'text-slate-400'
                                        }`}
                                      >
                                        {row.guruHadirDisplay}
                                      </td>
                                      <td className="border border-slate-300 px-1.5 py-1 text-center font-mono text-[9.5px] tabular-nums">
                                        {row.masaImbas}
                                      </td>
                                      <td className="border border-slate-300 px-2 py-1 text-center">
                                        <span
                                          className="inline-block px-1.5 py-0.5 rounded text-[8.5px] font-extrabold whitespace-nowrap border"
                                          style={{
                                            backgroundColor: meta.printBg,
                                            color: meta.printColor,
                                            borderColor: `${meta.printColor}33`
                                          }}
                                        >
                                          {meta.short}
                                        </span>
                                      </td>
                                      <td className="border border-slate-300 px-2 py-1 text-[9.5px] text-slate-600">
                                        {row.catatan}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Triple Official Signature Preview (aligned 1:1 with FormalReportPrintModal so signatures touch/overlap the line & name) */}
                  <div className="mt-6 pt-4 font-sans text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-slate-900">
                      {/* 1. Penyelaras (Disediakan oleh) */}
                      <div className="flex flex-col items-start">
                        <p className="font-medium text-xs text-slate-600 mb-0.5">Disediakan oleh:</p>
                        <div className="w-full max-w-[215px] h-[62px] flex items-end justify-start pl-3 -mb-[6px] relative z-10">
                          {pPenyelarasSrc && (
                            <img
                              src={pPenyelarasSrc}
                              alt="Tandatangan Penyelaras"
                              className="h-[58px] w-auto max-w-[138px] object-contain object-left-bottom"
                            />
                          )}
                        </div>
                        <div className="w-full max-w-[215px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                          <p className="font-extrabold uppercase text-[11px] text-slate-900">(PN. NORADILAH BINTI RIBUT)</p>
                          <p className="text-[11px] text-slate-700 font-medium">Penyelaras G-TEPAT</p>
                          <p className="text-[11px] text-slate-500">Sekolah Kebangsaan Kepawa</p>
                        </div>
                      </div>

                      {/* 2. Disemak oleh (PK Kurikulum) */}
                      <div className="flex flex-col items-start">
                        <p className="font-medium text-xs text-slate-600 mb-0.5">Disemak oleh:</p>
                        <div className="w-full max-w-[215px] h-[62px] flex items-end justify-start pl-2 -mb-[7px] relative z-10">
                          {pPkSrc && (
                            <img
                              src={pPkSrc}
                              alt="Tandatangan PK Kurikulum"
                              className="h-[56px] w-auto max-w-[144px] object-contain object-left-bottom"
                            />
                          )}
                        </div>
                        <div className="w-full max-w-[215px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                          <p className="font-extrabold uppercase text-[11px] text-slate-900">
                            (PN. {(settings?.pk_pentadbiran || 'NURTITAH BINTI MEMBUAI').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()})
                          </p>
                          <p className="text-[11px] text-slate-700 font-medium">PK Kurikulum</p>
                          <p className="text-[11px] text-slate-500">Sekolah Kebangsaan Kepawa</p>
                        </div>
                      </div>

                      {/* 3. Disahkan oleh (Guru Besar) */}
                      <div className="flex flex-col items-start">
                        <p className="font-medium text-xs text-slate-600 mb-0.5">Disahkan oleh:</p>
                        <div className="w-full max-w-[215px] h-[62px] flex items-end justify-start pl-[26px] -mb-[8px] relative z-10">
                          {pGbSrc && (
                            <img
                              src={pGbSrc}
                              alt="Tandatangan Guru Besar"
                              className="h-[58px] w-auto max-w-[132px] object-contain object-left-bottom"
                            />
                          )}
                        </div>
                        <div className="w-full max-w-[215px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                          <p className="font-extrabold uppercase text-[11px] text-slate-900">
                            (EN. {(settings?.guru_besar || 'MOHD ZAHARI BIN TIBIN').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()})
                          </p>
                          <p className="text-[11px] text-slate-700 font-medium">Guru Besar</p>
                          <p className="text-[11px] text-slate-500">Sekolah Kebangsaan Kepawa</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="text-center text-[9px] text-slate-500 pt-1">
                    Pratonton rasmi Sistem G-TEPAT {settings?.nama_sekolah || 'SK KEPAWA'}. Klik{' '}
                    <strong>Muat Turun PDF</strong> di bahagian atas untuk menyimpan fail PDF A4 Landskap.
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <SignatureManagerModal
        isOpen={isSigManagerOpen}
        onClose={() => setIsSigManagerOpen(false)}
        settings={settings}
        onShowToast={onShowToast}
        onSaved={(cfg) => setSigConfig(cfg)}
      />
    </div>
  );
};
