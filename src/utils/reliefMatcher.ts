import { ClassItem, TimetableSlot, User } from '../types';
import { INITIAL_SLOTS } from '../data/initialData';
import { ReliefPersistedState, stripTeacherTitle } from '../services/storageService';
import { isYear1Class, YEAR1_SHIFTED_SLOTS } from './attendanceTiming';

export interface ReliefAssignmentEntry {
  teacher: string;
  isRepeated: boolean;
}

export interface WeeklyReliefPlan {
  assignmentsByDayKey: Record<string, ReliefAssignmentEntry>;
  gbTahap1Count: number;
  gbTahap2Count: number;
  totalWeeklySessions: number;
}

export interface ActiveReliefScanMatch {
  originalTeacher: string;
  assignedTeacher: string;
  reason: string;
  isMatchedRelief: boolean;
  isAnyReliefSlot: boolean;
}

const WEEKDAYS: Array<'Isnin' | 'Selasa' | 'Rabu' | 'Khamis' | 'Jumaat'> = [
  'Isnin',
  'Selasa',
  'Rabu',
  'Khamis',
  'Jumaat'
];

const SLOT_META_MAP = new Map<string, { index: number; code: string }>();
INITIAL_SLOTS.forEach((s, idx) => {
  SLOT_META_MAP.set(s.id, { index: idx, code: s.code });
});

export const getReliefSlotKey = (slot: Pick<TimetableSlot, 'kelas' | 'slotId' | 'masa'>): string =>
  `${slot.kelas}_${slot.slotId || slot.masa}`;

export const getReliefSlotSortOrder = (slot: Pick<TimetableSlot, 'slotId'>): number => {
  const meta = SLOT_META_MAP.get(slot.slotId);
  if (meta) return meta.index;
  return 999;
};

export const getReliefSlotDisplayMasaPlain = (slot: Pick<TimetableSlot, 'kelas' | 'slotId' | 'masa'>): string => {
  if (isYear1Class(slot.kelas)) {
    const shifted = YEAR1_SHIFTED_SLOTS.find((s) => s.id === slot.slotId);
    if (shifted) return shifted.code;
  }
  const meta = SLOT_META_MAP.get(slot.slotId);
  if (meta) return meta.code;
  return slot.masa || slot.slotId;
};

export const getReliefSlotDisplayMasa = (slot: Pick<TimetableSlot, 'kelas' | 'slotId' | 'masa'>): string => {
  const plain = getReliefSlotDisplayMasaPlain(slot);
  return slot.slotId ? `${slot.slotId} (${plain})` : plain;
};

export const isGuruBesar = (user: User): boolean => {
  const upperName = (user.nama || '').toUpperCase();
  return user.role === 'admin' || upperName.includes('MOHD ZAHARI') || upperName.includes('ZAHARI BIN TIBIN');
};

const getClassTahap = (kelasName: string, classes: ClassItem[]): 1 | 2 => {
  const normalized = (kelasName || '').trim().toUpperCase();
  const matchedClass = classes.find((c) => (c.nama || '').trim().toUpperCase() === normalized);
  if (matchedClass && typeof matchedClass.darjah === 'number') {
    return matchedClass.darjah >= 4 ? 2 : 1;
  }
  if (normalized.startsWith('4') || normalized.startsWith('5') || normalized.startsWith('6')) {
    return 2;
  }
  return 1;
};

export const isSameTeacherName = (a?: string | null, b?: string | null): boolean => {
  const normA = stripTeacherTitle(a || '').trim().toUpperCase();
  const normB = stripTeacherTitle(b || '').trim().toUpperCase();
  if (!normA || !normB) return false;
  return normA === normB || normA.includes(normB) || normB.includes(normA);
};

// 100% AUTOMATIC BALANCED i-RELIEF ASSIGNMENT (PILIHAN A: 1 SLOT 30 MINIT = 1 GURU GANTI BERLAINAN)
// - Shared single source of truth for both ReliefView and QR scan auto-detection
// - GURU BESAR (MOHD ZAHARI BIN TIBIN): HANYA 1 SLOT TAHAP 1 (THN 1-3) + 1 SLOT TAHAP 2 (THN 4-6) = 2 SLOT SEMINGGU
export const buildWeeklyReliefPlan = (
  timetable: TimetableSlot[],
  users: User[],
  classes: ClassItem[],
  absentTeachers: Record<string, boolean>
): WeeklyReliefPlan => {
  const assignmentsByDayKey: Record<string, ReliefAssignmentEntry> = {};
  const gbTeacherNames = new Set(users.filter(isGuruBesar).map((u) => u.nama));
  const availableTeachers = users.filter((u) => !absentTeachers[u.nama]).map((u) => u.nama);
  const regularTeachers = availableTeachers.filter((t) => !gbTeacherNames.has(t));

  const uniqueSessionTracker = new Set<string>();
  timetable.forEach((s) => {
    uniqueSessionTracker.add(`${s.hari}_${getReliefSlotKey(s)}`);
  });
  const totalWeeklySessions = uniqueSessionTracker.size;

  if (availableTeachers.length === 0) {
    return {
      assignmentsByDayKey,
      gbTahap1Count: 0,
      gbTahap2Count: 0,
      totalWeeklySessions
    };
  }

  const reliefWorkloadCount: Record<string, number> = {};
  availableTeachers.forEach((t) => {
    reliefWorkloadCount[t] = 0;
  });

  let gbTahap1Count = 0;
  let gbTahap2Count = 0;

  const isEligibleByGbCap = (tName: string, tahap: 1 | 2) => {
    if (!gbTeacherNames.has(tName)) return true;
    return tahap === 1 ? gbTahap1Count < 1 : gbTahap2Count < 1;
  };

  WEEKDAYS.forEach((hari) => {
    const slotsForHari = timetable.filter((t) => t.hari === hari);
    if (slotsForHari.length === 0) return;

    const slotMap = new Map<string, TimetableSlot>();
    slotsForHari.forEach((slot) => {
      const key = getReliefSlotKey(slot);
      if (!slotMap.has(key)) {
        slotMap.set(key, slot);
      }
    });

    const orderedSlots = Array.from(slotMap.entries()).sort(([, a], [, b]) => {
      const orderDiff = getReliefSlotSortOrder(a) - getReliefSlotSortOrder(b);
      if (orderDiff !== 0) return orderDiff;
      return (a.kelas || '').localeCompare(b.kelas || '');
    });

    const dailyReliefCount: Record<string, number> = {};
    const lastAssignedSlotIndex: Record<string, number[]> = {};
    const assignedBySlotId: Record<string, Set<string>> = {};
    const assignedByClassToday: Record<string, Set<string>> = {};
    const assignedByClassSubjectToday: Record<string, Set<string>> = {};

    const sortCandidates = (pool: string[], currentOrder: number) =>
      [...pool].sort((a, b) => {
        const dayDiff = (dailyReliefCount[a] || 0) - (dailyReliefCount[b] || 0);
        if (dayDiff !== 0) return dayDiff;

        const aAdj = (lastAssignedSlotIndex[a] || []).some((idx) => Math.abs(idx - currentOrder) === 1) ? 1 : 0;
        const bAdj = (lastAssignedSlotIndex[b] || []).some((idx) => Math.abs(idx - currentOrder) === 1) ? 1 : 0;
        if (aAdj !== bAdj) return aAdj - bAdj;

        const weekDiff = (reliefWorkloadCount[a] || 0) - (reliefWorkloadCount[b] || 0);
        if (weekDiff !== 0) return weekDiff;

        return a.localeCompare(b);
      });

    orderedSlots.forEach(([uniqueKey, slot]) => {
      const isTeacherAbsent = Boolean(slot.guru && absentTeachers[slot.guru]);
      const isTeacherEmpty = !slot.guru || slot.guru.trim() === '';
      if (!isTeacherAbsent && !isTeacherEmpty) return;

      const tahap = getClassTahap(slot.kelas, classes);
      const currentOrder = getReliefSlotSortOrder(slot);
      const classKey = (slot.kelas || '').trim().toUpperCase();
      const classSubjectKey = `${classKey}|${(slot.subjek || '').trim().toUpperCase()}`;

      const busyTeachersThisSlot = new Set<string>();
      slotsForHari.forEach((other) => {
        if (
          other.kelas !== slot.kelas &&
          other.guru &&
          ((slot.slotId && other.slotId === slot.slotId) || (!slot.slotId && other.masa === slot.masa))
        ) {
          busyTeachersThisSlot.add(other.guru);
        }
      });

      const assignedThisPeriod = assignedBySlotId[slot.slotId];
      if (assignedThisPeriod) {
        assignedThisPeriod.forEach((t) => busyTeachersThisSlot.add(t));
      }

      const freeTeachers = availableTeachers.filter(
        (tName) => !busyTeachersThisSlot.has(tName) && isEligibleByGbCap(tName, tahap)
      );

      const usedInClass = assignedByClassToday[classKey] || new Set<string>();
      const usedInClassSubject = assignedByClassSubjectToday[classSubjectKey] || new Set<string>();

      let chosenTeacher = '';
      let isRepeated = false;

      if (freeTeachers.length > 0) {
        const tier1 = freeTeachers.filter(
          (t) => !usedInClass.has(t) && !usedInClassSubject.has(t) && (dailyReliefCount[t] || 0) === 0
        );
        const tier2 = freeTeachers.filter((t) => !usedInClass.has(t) && !usedInClassSubject.has(t));
        const tier3 = freeTeachers.filter((t) => !usedInClassSubject.has(t));

        if (tier1.length > 0) {
          chosenTeacher = sortCandidates(tier1, currentOrder)[0];
        } else if (tier2.length > 0) {
          chosenTeacher = sortCandidates(tier2, currentOrder)[0];
        } else if (tier3.length > 0) {
          chosenTeacher = sortCandidates(tier3, currentOrder)[0];
        } else {
          chosenTeacher = sortCandidates(freeTeachers, currentOrder)[0];
          isRepeated = true;
        }
      } else {
        const fallbackPool = regularTeachers.length > 0 ? regularTeachers : availableTeachers;
        const notYetClassSubj = fallbackPool.filter((t) => !usedInClassSubject.has(t));
        chosenTeacher = sortCandidates(notYetClassSubj.length > 0 ? notYetClassSubj : fallbackPool, currentOrder)[0];
        isRepeated = true;
      }

      if (chosenTeacher) {
        assignmentsByDayKey[`${hari}_${uniqueKey}`] = { teacher: chosenTeacher, isRepeated };
        dailyReliefCount[chosenTeacher] = (dailyReliefCount[chosenTeacher] || 0) + 1;
        reliefWorkloadCount[chosenTeacher] = (reliefWorkloadCount[chosenTeacher] || 0) + 1;
        if (!lastAssignedSlotIndex[chosenTeacher]) lastAssignedSlotIndex[chosenTeacher] = [];
        lastAssignedSlotIndex[chosenTeacher].push(currentOrder);
        if (slot.slotId) {
          if (!assignedBySlotId[slot.slotId]) assignedBySlotId[slot.slotId] = new Set<string>();
          assignedBySlotId[slot.slotId].add(chosenTeacher);
        }
        if (!assignedByClassToday[classKey]) assignedByClassToday[classKey] = new Set<string>();
        assignedByClassToday[classKey].add(chosenTeacher);
        if (!assignedByClassSubjectToday[classSubjectKey]) {
          assignedByClassSubjectToday[classSubjectKey] = new Set<string>();
        }
        assignedByClassSubjectToday[classSubjectKey].add(chosenTeacher);

        if (gbTeacherNames.has(chosenTeacher)) {
          if (tahap === 1) gbTahap1Count += 1;
          else gbTahap2Count += 1;
        }
      }
    });
  });

  return {
    assignmentsByDayKey,
    gbTahap1Count,
    gbTahap2Count,
    totalWeeklySessions
  };
};

export const findActiveReliefForScan = ({
  hari,
  kelas,
  slotId,
  scannedTeacherName,
  matchingSlot,
  timetable,
  users,
  classes,
  reliefState
}: {
  hari: 'Isnin' | 'Selasa' | 'Rabu' | 'Khamis' | 'Jumaat';
  kelas: string;
  slotId: string;
  scannedTeacherName: string;
  matchingSlot?: TimetableSlot | null;
  timetable: TimetableSlot[];
  users: User[];
  classes: ClassItem[];
  reliefState: ReliefPersistedState;
}): ActiveReliefScanMatch | null => {
  const absentTeachers = reliefState?.absentTeachers || {};
  const hasAnyAbsent = Object.values(absentTeachers).some(Boolean);
  const originalTeacher = (matchingSlot?.guru || '').trim();
  const isOriginalAbsent = Boolean(originalTeacher && absentTeachers[originalTeacher]);
  const isOriginalEmpty = Boolean(matchingSlot && !originalTeacher);

  if (!hasAnyAbsent && !isOriginalEmpty) return null;
  if (!isOriginalAbsent && !isOriginalEmpty) return null;

  const plan = buildWeeklyReliefPlan(timetable, users, classes, absentTeachers);
  const resolvedClass = matchingSlot?.kelas || kelas;
  const resolvedSlotId = matchingSlot?.slotId || slotId;
  const uniqueKey = `${resolvedClass}_${resolvedSlotId || matchingSlot?.masa || ''}`;
  const fullKey = `${hari}_${uniqueKey}`;
  const entry = plan.assignmentsByDayKey[fullKey];
  if (!entry) return null;

  const reasonSelected =
    reliefState?.slotReasons?.[fullKey] ||
    reliefState?.slotReasons?.[`${hari}_${resolvedClass}_${matchingSlot?.masa || resolvedSlotId}`] ||
    (isOriginalEmpty ? 'Slot Kosong / Perhimpunan' : 'Guru Tidak Hadir');
  const reason =
    reasonSelected === 'Lain-lain'
      ? (reliefState?.customReasons?.[fullKey] || '').trim() || 'Lain-lain'
      : reasonSelected;

  const isMatchedRelief = isSameTeacherName(entry.teacher, scannedTeacherName);
  return {
    originalTeacher: originalTeacher || 'Tiada Guru Asal',
    assignedTeacher: entry.teacher,
    reason,
    isMatchedRelief,
    isAnyReliefSlot: true
  };
};
