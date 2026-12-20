import { AttendanceRecord } from '../types';
import { getLocalDateString, sortAttendanceChronologically } from './attendanceTiming';

export interface ReportRowItem {
  id: string;
  tarikh: string;
  masa: string;
  slotId: string;
  guru: string;
  kelas: string;
  subjek: string;
  status: 'TEPAT MASA' | 'LEWAT' | 'AKTIVITI RASMI SEKOLAH';
  catatan: string;
  isOfficialActivity: boolean;
}

const parseLocalDate = (dateStr: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!match) return null;
  const [, y, m, d] = match;
  return new Date(Number(y), Number(m) - 1, Number(d));
};

const addDays = (base: Date, days: number): Date => {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
};

const getMondaysInRange = (start: Date, end: Date, maxDays = 120): string[] => {
  const results: string[] = [];
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  if (startDay > endDay) return results;

  const diffDays = Math.floor((endDay.getTime() - startDay.getTime()) / 86400000);
  const clampedStart = diffDays > maxDays ? addDays(endDay, -maxDays) : startDay;

  const cursor = new Date(clampedStart.getFullYear(), clampedStart.getMonth(), clampedStart.getDate());
  const dayOfWeek = cursor.getDay();
  const offsetToMonday = dayOfWeek === 0 ? 1 : dayOfWeek === 1 ? 0 : 8 - dayOfWeek;
  cursor.setDate(cursor.getDate() + offsetToMonday);

  while (cursor <= endDay) {
    results.push(getLocalDateString(cursor));
    cursor.setDate(cursor.getDate() + 7);
  }
  return results;
};

export const createMondayAssemblyRow = (dateStr: string): ReportRowItem => ({
  id: `official_perhimpunan_${dateStr}`,
  tarikh: dateStr,
  masa: '07:00-07:30',
  slotId: 'S1',
  guru: 'Semua Guru & Pentadbir',
  kelas: 'SEMUA KELAS',
  subjek: 'Perhimpunan Rasmi',
  status: 'AKTIVITI RASMI SEKOLAH',
  catatan: 'Aktiviti Rasmi Sekolah (Tapak Perhimpunan) • Dikecualikan daripada kiraan KPI guru',
  isOfficialActivity: true
});

/**
 * Builds combined report rows including automatic Monday 07:00–07:30
 * "Perhimpunan Rasmi" rows marked as AKTIVITI RASMI SEKOLAH.
 * KPI calculations must always remain on the real attendance records only.
 */
export const buildReportRowsWithOfficialAssembly = (
  filteredRecords: AttendanceRecord[],
  period: 'today' | 'week' | 'month' | 'all',
  direction: 'asc' | 'desc' = 'asc',
  options?: { includeOfficial?: boolean; referenceDate?: Date }
): { rows: ReportRowItem[]; officialAssemblyCount: number } => {
  const includeOfficial = options?.includeOfficial !== false;
  const now = options?.referenceDate || new Date();
  const todayStr = getLocalDateString(now);

  const realRows: ReportRowItem[] = sortAttendanceChronologically(filteredRecords, direction).map((r) => ({
    id: r.id,
    tarikh: r.tarikh,
    masa: r.masa,
    slotId: r.slotId,
    guru: r.guru,
    kelas: r.kelas,
    subjek: r.subjek,
    status: r.status,
    catatan: r.catatan || '',
    isOfficialActivity: false
  }));

  if (!includeOfficial) {
    return { rows: realRows, officialAssemblyCount: 0 };
  }

  const mondaySet = new Set<string>();

  if (period === 'today') {
    if (now.getDay() === 1) mondaySet.add(todayStr);
  } else if (period === 'week') {
    getMondaysInRange(addDays(now, -6), now).forEach((d) => mondaySet.add(d));
  } else if (period === 'month') {
    getMondaysInRange(addDays(now, -29), now).forEach((d) => mondaySet.add(d));
  } else {
    // 'all': include Mondays in the span of recorded dates, plus any Monday present in records,
    // plus today if today is Monday.
    const validDates = filteredRecords
      .map((r) => parseLocalDate(r.tarikh))
      .filter((d): d is Date => d !== null)
      .sort((a, b) => a.getTime() - b.getTime());

    validDates.forEach((d) => {
      if (d.getDay() === 1) {
        mondaySet.add(getLocalDateString(d));
      }
    });

    if (validDates.length > 0) {
      const earliest = validDates[0];
      const latest = validDates[validDates.length - 1];
      const spanEnd = latest > now ? latest : now;
      getMondaysInRange(earliest, spanEnd, 120).forEach((d) => mondaySet.add(d));
    }

    if (now.getDay() === 1) {
      mondaySet.add(todayStr);
    }
  }

  // Skip Mondays that already have an explicit Perhimpunan record in Slot S1
  const existingAssemblyDates = new Set(
    filteredRecords
      .filter(
        (r) =>
          (r.slotId || '').toUpperCase() === 'S1' &&
          (r.subjek || '').toUpperCase().includes('PERHIMPUNAN')
      )
      .map((r) => r.tarikh)
  );

  const officialRows: ReportRowItem[] = Array.from(mondaySet)
    .filter((d) => !existingAssemblyDates.has(d))
    .map((d) => createMondayAssemblyRow(d));

  if (officialRows.length === 0) {
    return { rows: realRows, officialAssemblyCount: 0 };
  }

  const combined = [...realRows, ...officialRows].sort((a, b) => {
    const dateCompare = a.tarikh.localeCompare(b.tarikh);
    if (dateCompare !== 0) {
      return direction === 'asc' ? dateCompare : -dateCompare;
    }
    const timeCompare = (a.masa || '').localeCompare(b.masa || '');
    if (timeCompare !== 0) {
      return direction === 'asc' ? timeCompare : -timeCompare;
    }
    if (a.isOfficialActivity !== b.isOfficialActivity) {
      return a.isOfficialActivity ? -1 : 1;
    }
    return (a.kelas || '').localeCompare(b.kelas || '');
  });

  return { rows: combined, officialAssemblyCount: officialRows.length };
};
