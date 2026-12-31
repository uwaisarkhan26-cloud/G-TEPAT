import { AttendanceRecord } from '../types';
import { INITIAL_SLOTS } from '../data/initialData';

export const EARLY_SCAN_WINDOW_MINUTES = 5;
export const DEFAULT_LATE_TOLERANCE_MINUTES = 5;

export const YEAR1_SHIFTED_SLOTS = [
  { id: 'S6', code: '10:05-10:35', display: '10.05 - 10.35 AM' },
  { id: 'S7', code: '10:35-11:05', display: '10.35 - 11.05 AM' },
  { id: 'S8', code: '11:05-11:35', display: '11.05 - 11.35 AM' },
  { id: 'S9', code: '11:35-12:05', display: '11.35 - 12.05 PM' },
  { id: 'S10', code: '12:05-12:35', display: '12.05 - 12.35 PM' }
] as const;

export const isYear1Class = (className?: string | null): boolean => {
  if (!className) return false;
  const upper = className.trim().toUpperCase();
  return upper === '1 JINGGA' || upper.startsWith('1 ') || upper === 'TAHUN 1';
};

export const isYear2Class = (className?: string | null): boolean => {
  if (!className) return false;
  const upper = className.trim().toUpperCase();
  return upper === '2 BIRU' || upper.startsWith('2 ') || upper === 'TAHUN 2';
};

export const isSukanRabuClass = (className?: string | null): boolean => {
  if (!className) return true; // Default overview when no specific class is chosen yet
  return !isYear1Class(className) && !isYear2Class(className);
};

export const getLocalDateString = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getLocalTimeString = (date: Date = new Date()): string => {
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  const secs = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${mins}:${secs}`;
};

export interface ParsedSlotWindow {
  id: string;
  code: string;
  display: string;
  startMinutes: number;
  endMinutes: number;
  earlyStartMinutes: number;
  lateCutoffMinutes: number;
  windowDisplay: string;
  startTimeDisplay: string;
  endTimeDisplay: string;
}

export type TimingZone = 'EARLY_ON_TIME' | 'ON_TIME' | 'LATE' | 'PRE_SESSION' | 'AFTER_HOURS';

export interface ScanTimingEvaluation {
  isSchoolDay: boolean;
  isWednesday: boolean;
  isKokumWindow: boolean;
  isOutsideSchoolHours: boolean;
  isRecessTime: boolean;
  isYear1Shifted: boolean;
  currentMinutes: number;
  activeSlot: ParsedSlotWindow;
  status: 'TEPAT MASA' | 'LEWAT';
  zone: TimingZone;
  minutesDiffFromStart: number;
  windowDisplay: string;
  reasonNote: string;
}

const formatMinutesToHHMM = (totalMinutes: number): string => {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const parseTimeToMinutes = (hhmm: string): number => {
  const [hStr, mStr] = hhmm.trim().split(':');
  return Number(hStr) * 60 + Number(mStr);
};

export const getSlotWindows = (
  lateToleranceMinutes: number = DEFAULT_LATE_TOLERANCE_MINUTES,
  earlyWindowMinutes: number = EARLY_SCAN_WINDOW_MINUTES,
  className?: string | null
): ParsedSlotWindow[] => {
  const safeLate = Math.max(1, Math.min(30, Number(lateToleranceMinutes) || DEFAULT_LATE_TOLERANCE_MINUTES));
  const safeEarly = Math.max(1, Math.min(15, Number(earlyWindowMinutes) || EARLY_SCAN_WINDOW_MINUTES));
  const useYear1Shift = isYear1Class(className);

  const sourceSlots = useYear1Shift
    ? [
        ...INITIAL_SLOTS.filter((s) => !s.isRecess && ['S1', 'S2', 'S3', 'S4', 'S5'].includes(s.id)),
        ...YEAR1_SHIFTED_SLOTS
      ]
    : INITIAL_SLOTS.filter((s) => !s.isRecess);

  return sourceSlots.map((slot) => {
    const [startStr, endStr] = slot.code.split('-');
    const startMinutes = parseTimeToMinutes(startStr);
    const endMinutes = parseTimeToMinutes(endStr);
    const earlyStartMinutes = startMinutes - safeEarly;
    const lateCutoffMinutes = startMinutes + safeLate;

    return {
      id: slot.id,
      code: slot.code,
      display: slot.display,
      startMinutes,
      endMinutes,
      earlyStartMinutes,
      lateCutoffMinutes,
      windowDisplay: `${formatMinutesToHHMM(earlyStartMinutes)} – ${formatMinutesToHHMM(lateCutoffMinutes)}`,
      startTimeDisplay: formatMinutesToHHMM(startMinutes),
      endTimeDisplay: formatMinutesToHHMM(endMinutes)
    };
  });
};

export const evaluateScanTiming = (
  now: Date = new Date(),
  lateToleranceMinutes: number = DEFAULT_LATE_TOLERANCE_MINUTES,
  earlyWindowMinutes: number = EARLY_SCAN_WINDOW_MINUTES,
  className?: string | null
): ScanTimingEvaluation => {
  const useYear1Shift = isYear1Class(className);
  const participatesInSukanRabu = isSukanRabuClass(className);
  const allWindows = getSlotWindows(lateToleranceMinutes, earlyWindowMinutes, className);
  const dayOfWeek = now.getDay(); // 0 Sun, 1 Mon ... 3 Wed ... 5 Fri, 6 Sat
  const isSchoolDay = dayOfWeek >= 1 && dayOfWeek <= 5;
  const isWednesday = dayOfWeek === 3;
  // On Wednesday, only Tahun 3-6 extend to S12 (13:20); Tahun 1 ends by S10 (12:35), Tahun 2 by S10 (12:20)
  const windows =
    useYear1Shift
      ? allWindows
      : isWednesday && participatesInSukanRabu
        ? allWindows
        : allWindows.filter((w) => w.id !== 'S12');
  const slotOne = windows[0];
  const s3Slot = windows.find((w) => w.id === 'S3') || slotOne;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // Outside school days or after last slot ends (12:35 T1, 12:50 Mon-Fri T2-6, 13:20 Wed T3-6)
  const lastSlot = windows[windows.length - 1];
  if (!isSchoolDay || currentMinutes > lastSlot.endMinutes) {
    const defaultStartSlot = isWednesday && participatesInSukanRabu ? s3Slot : slotOne;
    const scanTimeLabel = formatMinutesToHHMM(currentMinutes);
    const diffMinutes = currentMinutes - defaultStartSlot.startMinutes;
    return {
      isSchoolDay,
      isWednesday,
      isKokumWindow: false,
      isOutsideSchoolHours: true,
      isRecessTime: false,
      isYear1Shifted: useYear1Shift,
      currentMinutes,
      activeSlot: defaultStartSlot,
      status: 'LEWAT',
      zone: 'AFTER_HOURS',
      minutesDiffFromStart: diffMinutes,
      windowDisplay: defaultStartSlot.windowDisplay,
      reasonNote: !isSchoolDay
        ? `Di luar hari persekolahan (Imbasan ${scanTimeLabel} • Hari sekolah: Isnin–Jumaat)`
        : `Lewat — Di luar waktu sesi sekolah (Imbasan ${scanTimeLabel}, sesi berakhir ${lastSlot.endTimeDisplay})`
    };
  }

  // Weekday before 06:55 AM (early arrival before Slot 1 early window)
  if (currentMinutes < slotOne.earlyStartMinutes) {
    const isWedKokumClass = isWednesday && participatesInSukanRabu;
    return {
      isSchoolDay: true,
      isWednesday,
      isKokumWindow: isWedKokumClass,
      isOutsideSchoolHours: false,
      isRecessTime: false,
      isYear1Shifted: useYear1Shift,
      currentMinutes,
      activeSlot: slotOne,
      status: 'TEPAT MASA',
      zone: 'PRE_SESSION',
      minutesDiffFromStart: currentMinutes - slotOne.startMinutes,
      windowDisplay: isWedKokumClass ? s3Slot.windowDisplay : slotOne.windowDisplay,
      reasonNote: isWedKokumClass
        ? `Hadir Awal Rabu Sebelum ${formatMinutesToHHMM(slotOne.earlyStartMinutes)} (Kokum 07:00 • PdP mula 08:00)`
        : `Hadir Awal Sebelum ${formatMinutesToHHMM(slotOne.earlyStartMinutes)} (Sesi ${slotOne.startTimeDisplay})`
    };
  }

  // Wednesday Kokurikulum / Sukan & Permainan hour (06:55 - 07:55) — Tahun 3-6 ONLY (Tahun 1 & 2 follow normal PdP S1/S2)
  if (isWednesday && participatesInSukanRabu && currentMinutes >= slotOne.earlyStartMinutes && currentMinutes < s3Slot.earlyStartMinutes) {
    const kokumSlot = currentMinutes >= 7 * 60 + 30 ? (windows.find((w) => w.id === 'S2') || slotOne) : slotOne;
    return {
      isSchoolDay: true,
      isWednesday: true,
      isKokumWindow: true,
      isOutsideSchoolHours: false,
      isRecessTime: false,
      isYear1Shifted: false,
      currentMinutes,
      activeSlot: kokumSlot,
      status: 'TEPAT MASA',
      zone: 'ON_TIME',
      minutesDiffFromStart: currentMinutes - slotOne.startMinutes,
      windowDisplay: '07:00 – 08:00',
      reasonNote: `Tepat Masa (Sesi Kokurikulum / Sukan & Permainan Rabu 07:00–08:00 · Tahun 3–6 • PdP W1 bermula 08:00)`
    };
  }

  // Recess gap between S5 end (09:30) and S6 early window (09:45 standard / 10:00 Tahun 1)
  const s5 = windows.find((w) => w.id === 'S5');
  const s6 = windows.find((w) => w.id === 'S6');
  if (s5 && s6 && currentMinutes >= s5.endMinutes && currentMinutes < s6.earlyStartMinutes) {
    return {
      isSchoolDay: true,
      isWednesday,
      isKokumWindow: false,
      isOutsideSchoolHours: false,
      isRecessTime: true,
      isYear1Shifted: useYear1Shift,
      currentMinutes,
      activeSlot: s6,
      status: 'TEPAT MASA',
      zone: 'EARLY_ON_TIME',
      minutesDiffFromStart: currentMinutes - s6.startMinutes,
      windowDisplay: s6.windowDisplay,
      reasonNote: useYear1Shift
        ? `Pembentukan Karakter / Rehat Tahun 1 (09:30–10:05) • Persediaan Slot ${s6.id} (${s6.startTimeDisplay})`
        : `Waktu Rehat / Persediaan Slot ${s6.id} (${s6.startTimeDisplay})`
    };
  }

  // Find matching active slot within [earlyStartMinutes, nextSlot.earlyStartMinutes)
  let matchedSlot = lastSlot;
  for (let i = 0; i < windows.length; i++) {
    const curr = windows[i];
    const next = windows[i + 1];
    const upperBound = curr.id === 'S5' ? curr.endMinutes : next ? next.earlyStartMinutes : curr.endMinutes + 1;
    if (currentMinutes >= curr.earlyStartMinutes && currentMinutes < upperBound) {
      matchedSlot = curr;
      break;
    }
  }

  const diff = currentMinutes - matchedSlot.startMinutes;

  if (currentMinutes <= matchedSlot.lateCutoffMinutes) {
    const isEarly = diff < 0;
    const shiftSuffix = useYear1Shift && ['S6', 'S7', 'S8', 'S9', 'S10'].includes(matchedSlot.id) ? ' · Jadual Anjakan Thn 1' : '';
    return {
      isSchoolDay: true,
      isWednesday,
      isKokumWindow: false,
      isOutsideSchoolHours: false,
      isRecessTime: false,
      isYear1Shifted: useYear1Shift,
      currentMinutes,
      activeSlot: matchedSlot,
      status: 'TEPAT MASA',
      zone: isEarly ? 'EARLY_ON_TIME' : 'ON_TIME',
      minutesDiffFromStart: diff,
      windowDisplay: matchedSlot.windowDisplay,
      reasonNote: isEarly
        ? `Tepat Masa (${Math.abs(diff)} minit sebelum ${matchedSlot.startTimeDisplay} • Zon ${matchedSlot.windowDisplay}${shiftSuffix})`
        : diff === 0
          ? `Tepat Masa (Tepat jam ${matchedSlot.startTimeDisplay} • Zon ${matchedSlot.windowDisplay}${shiftSuffix})`
          : `Tepat Masa (+${diff} minit dari ${matchedSlot.startTimeDisplay} • Zon ${matchedSlot.windowDisplay}${shiftSuffix})`
    };
  }

  const shiftSuffix = useYear1Shift && ['S6', 'S7', 'S8', 'S9', 'S10'].includes(matchedSlot.id) ? ' · Jadual Anjakan Thn 1' : '';
  return {
    isSchoolDay: true,
    isWednesday,
    isKokumWindow: false,
    isOutsideSchoolHours: false,
    isRecessTime: false,
    isYear1Shifted: useYear1Shift,
    currentMinutes,
    activeSlot: matchedSlot,
    status: 'LEWAT',
    zone: 'LATE',
    minutesDiffFromStart: diff,
    windowDisplay: matchedSlot.windowDisplay,
    reasonNote: `Lewat ${diff} minit dari ${matchedSlot.startTimeDisplay} (Had tepat masa: ${formatMinutesToHHMM(matchedSlot.lateCutoffMinutes)}${shiftSuffix})`
  };
};

export const formatSlotBadgeLabel = (slotId: string, className?: string | null): string => {
  if (isYear1Class(className)) {
    const shifted = YEAR1_SHIFTED_SLOTS.find((s) => s.id === slotId);
    if (shifted) return `${shifted.id} (${shifted.code})`;
  }
  const slot = INITIAL_SLOTS.find((s) => s.id === slotId);
  if (!slot) return slotId || 'S1';
  return `${slot.id} (${slot.code})`;
};

export const sortAttendanceChronologically = (
  records: AttendanceRecord[],
  direction: 'asc' | 'desc' = 'asc'
): AttendanceRecord[] => {
  return [...records].sort((a, b) => {
    const dateCompare = a.tarikh.localeCompare(b.tarikh);
    if (dateCompare !== 0) {
      return direction === 'asc' ? dateCompare : -dateCompare;
    }
    const timeCompare = (a.masa || '').localeCompare(b.masa || '');
    if (timeCompare !== 0) {
      return direction === 'asc' ? timeCompare : -timeCompare;
    }
    return (a.kelas || '').localeCompare(b.kelas || '');
  });
};
