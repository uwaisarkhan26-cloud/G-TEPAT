import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Users,
  UserX,
  Calendar,
  Printer,
  Download,
  CheckCircle2,
  X,
  FileText,
  PenTool
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { User, TimetableSlot, ClassItem, SystemSettings } from '../types';
import { INITIAL_SLOTS } from '../data/initialData';
import { SchoolLogo } from './SchoolLogo';
import { StorageService } from '../services/storageService';
import { SignatureManagerModal } from './SignatureManagerModal';
import {
  SignaturesConfigMap,
  SIGNATURES_UPDATED_EVENT,
  getSignaturesConfig,
  resolveSignatureSrc
} from '../utils/signatureStorage';

const SLOT_META_MAP = new Map<string, { index: number; code: string }>();
INITIAL_SLOTS.forEach((s, idx) => {
  SLOT_META_MAP.set(s.id, { index: idx, code: s.code });
});

const getSlotKey = (slot: TimetableSlot): string =>
  `${slot.kelas}_${slot.slotId || slot.masa}`;

const getSlotSortOrder = (slot: TimetableSlot): number => {
  const meta = SLOT_META_MAP.get(slot.slotId);
  if (meta) return meta.index;
  return 999;
};

const getSlotDisplayMasa = (slot: TimetableSlot): string => {
  const meta = SLOT_META_MAP.get(slot.slotId);
  if (meta) return `${slot.slotId} (${meta.code})`;
  return slot.masa || slot.slotId;
};

const getSlotDisplayMasaPlain = (slot: TimetableSlot): string => {
  const meta = SLOT_META_MAP.get(slot.slotId);
  if (meta) return meta.code;
  return slot.masa || slot.slotId;
};

interface ReliefAssignmentEntry {
  teacher: string;
  isRepeated: boolean;
}

interface ReliefViewProps {
  timetable: TimetableSlot[];
  users: User[];
  classes: ClassItem[];
  settings?: SystemSettings;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

const isGuruBesar = (user: User): boolean => {
  const upperName = (user.nama || '').toUpperCase();
  return user.role === 'admin' || upperName.includes('MOHD ZAHARI') || upperName.includes('ZAHARI BIN TIBIN');
};

const WEEKDAYS: Array<'Isnin' | 'Selasa' | 'Rabu' | 'Khamis' | 'Jumaat'> = [
  'Isnin',
  'Selasa',
  'Rabu',
  'Khamis',
  'Jumaat'
];

const RELIEF_REASON_OPTIONS = [
  'Cuti Rehat Khas',
  'Kursus / Taklimat / Seminar',
  'Cuti Sakit (MC)',
  'Mesyuarat Rasmi',
  'Tugas Rasmi Luar (PPD / JPN / KPM)',
  'Mengiringi Murid (Sukan / Kokum)',
  'Cuti Bersalin / Paterniti',
  'Cuti Tanpa Rekod / Kecemasan',
  'Urusan Keluarga / Peribadi',
  'Guru Tidak Hadir',
  'Slot Perhimpunan',
  'Lain-lain'
] as const;

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const ReliefView: React.FC<ReliefViewProps> = ({
  timetable,
  users,
  classes,
  settings,
  onShowToast
}) => {
  const initialReliefState = useMemo(() => StorageService.getReliefState(), []);
  const [selectedDay, setSelectedDay] = useState<'Isnin' | 'Selasa' | 'Rabu' | 'Khamis' | 'Jumaat'>('Isnin');
  const [absentTeachers, setAbsentTeachers] = useState<Record<string, boolean>>(initialReliefState.absentTeachers);
  const [slotReasons, setSlotReasons] = useState<Record<string, string>>(initialReliefState.slotReasons);
  const [customReasons, setCustomReasons] = useState<Record<string, string>>(initialReliefState.customReasons);
  const skipNextReliefSyncRef = useRef<boolean>(true);
  const reliefSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);
  const [isSigManagerOpen, setIsSigManagerOpen] = useState<boolean>(false);
  const [sigConfig, setSigConfig] = useState<SignaturesConfigMap>(() => getSignaturesConfig());
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [cachedLogoDataUrl, setCachedLogoDataUrl] = useState<string | null>(null);
  const [generatedPdf, setGeneratedPdf] = useState<{ url: string; filename: string } | null>(null);
  const resolvedSettings = settings || StorageService.getSettings();

  useEffect(() => {
    if (skipNextReliefSyncRef.current) {
      skipNextReliefSyncRef.current = false;
      return;
    }
    const nextState = { absentTeachers, slotReasons, customReasons };
    StorageService.saveReliefState(nextState, false);
    if (reliefSyncTimerRef.current) clearTimeout(reliefSyncTimerRef.current);
    reliefSyncTimerRef.current = setTimeout(() => {
      StorageService.saveReliefState(nextState, true);
    }, 900);
    return () => {
      if (reliefSyncTimerRef.current) clearTimeout(reliefSyncTimerRef.current);
    };
  }, [absentTeachers, slotReasons, customReasons]);

  useEffect(() => {
    const syncReliefFromCloud = () => {
      const latest = StorageService.getReliefState();
      skipNextReliefSyncRef.current = true;
      setAbsentTeachers(latest.absentTeachers);
      setSlotReasons(latest.slotReasons);
      setCustomReasons(latest.customReasons);
    };
    window.addEventListener('gtepat-relief-updated', syncReliefFromCloud);
    return () => window.removeEventListener('gtepat-relief-updated', syncReliefFromCloud);
  }, []);

  useEffect(() => {
    const syncSignatures = () => setSigConfig(getSignaturesConfig());
    window.addEventListener(SIGNATURES_UPDATED_EVENT, syncSignatures);
    window.addEventListener('storage', syncSignatures);
    return () => {
      window.removeEventListener(SIGNATURES_UPDATED_EVENT, syncSignatures);
      window.removeEventListener('storage', syncSignatures);
    };
  }, []);

  const getClassTahap = (kelasName: string): 1 | 2 => {
    const normalized = (kelasName || '').trim().toUpperCase();
    const matchedClass = classes.find(c => (c.nama || '').trim().toUpperCase() === normalized);
    if (matchedClass && typeof matchedClass.darjah === 'number') {
      return matchedClass.darjah >= 4 ? 2 : 1;
    }
    if (normalized.startsWith('4') || normalized.startsWith('5') || normalized.startsWith('6')) {
      return 2;
    }
    return 1;
  };

  const daySlots = useMemo(() => {
    return timetable.filter(t => t.hari === selectedDay);
  }, [timetable, selectedDay]);

  const rawSlotsNeedingRelief = useMemo(() => {
    return daySlots.filter(slot => {
      const isTeacherAbsent = Boolean(slot.guru && absentTeachers[slot.guru]);
      const isTeacherEmpty = !slot.guru || slot.guru.trim() === '';
      return isTeacherAbsent || isTeacherEmpty;
    });
  }, [daySlots, absentTeachers]);

  // Split all sessions into individual 30-minute slots (Pilihan A: 1 slot = 1 guru ganti berlainan)
  const slotsNeedingRelief = useMemo(() => {
    const map = new Map<string, TimetableSlot>();
    rawSlotsNeedingRelief.forEach(slot => {
      const key = getSlotKey(slot);
      if (!map.has(key)) {
        map.set(key, slot);
      }
    });
    return Array.from(map.values()).sort((a, b) => {
      const orderDiff = getSlotSortOrder(a) - getSlotSortOrder(b);
      if (orderDiff !== 0) return orderDiff;
      return (a.kelas || '').localeCompare(b.kelas || '');
    });
  }, [rawSlotsNeedingRelief]);

  const toggleTeacherAbsent = (teacherName: string) => {
    setAbsentTeachers(prev => ({
      ...prev,
      [teacherName]: !prev[teacherName]
    }));
  };

  const getSlotReasonKey = (slot: TimetableSlot): string =>
    `${selectedDay}_${getSlotKey(slot)}`;

  const getLegacySlotReasonKey = (slot: TimetableSlot): string =>
    `${selectedDay}_${slot.kelas}_${slot.masa || slot.slotId}`;

  const getSelectedReasonOption = (slot: TimetableSlot): string => {
    const key = getSlotReasonKey(slot);
    if (slotReasons[key]) return slotReasons[key];
    const legacyKey = getLegacySlotReasonKey(slot);
    if (slotReasons[legacyKey]) return slotReasons[legacyKey];
    const isPerhimpunan =
      !slot.guru || slot.guru.trim() === '' || slot.subjek.toLowerCase().includes('perhimpunan');
    return isPerhimpunan ? 'Slot Perhimpunan' : 'Guru Tidak Hadir';
  };

  const getEffectiveReasonText = (slot: TimetableSlot): string => {
    const selected = getSelectedReasonOption(slot);
    if (selected === 'Lain-lain') {
      const custom =
        (customReasons[getSlotReasonKey(slot)] || customReasons[getLegacySlotReasonKey(slot)] || '').trim();
      return custom || 'Lain-lain';
    }
    return selected;
  };

  const handleReasonChange = (slot: TimetableSlot, newReason: string) => {
    const key = getSlotReasonKey(slot);
    setSlotReasons(prev => ({
      ...prev,
      [key]: newReason
    }));
  };

  const handleCustomReasonChange = (slot: TimetableSlot, value: string) => {
    const key = getSlotReasonKey(slot);
    setCustomReasons(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // 100% AUTOMATIC BALANCED i-RELIEF ASSIGNMENT (PILIHAN A: 1 SLOT 30 MINIT = 1 GURU GANTI BERLAINAN)
  // - Elak guru ganti yang sama bagi slot berasingan dalam kelas & subjek yang sama (cth. Tasmik 2 slot → 2 guru berbeza)
  // - Utamakan guru bebas paling kurang tugas hari tersebut dahulu, elak berturutan jika ada pilihan lain, kemudian beban mingguan
  // - GURU BESAR (MOHD ZAHARI BIN TIBIN): HANYA 1 SLOT TAHAP 1 (THN 1-3) + 1 SLOT TAHAP 2 (THN 4-6) = 2 SLOT SEMINGGU
  const weeklyReliefPlan = useMemo(() => {
    const assignmentsByDayKey: Record<string, ReliefAssignmentEntry> = {};
    const gbTeacherNames = new Set(users.filter(isGuruBesar).map(u => u.nama));
    const availableTeachers = users
      .filter(u => !absentTeachers[u.nama])
      .map(u => u.nama);
    const regularTeachers = availableTeachers.filter(t => !gbTeacherNames.has(t));

    // Count total unique 30-minute slots across Isnin-Jumaat
    const uniqueSessionTracker = new Set<string>();
    timetable.forEach(s => {
      uniqueSessionTracker.add(`${s.hari}_${getSlotKey(s)}`);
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
    availableTeachers.forEach(t => {
      reliefWorkloadCount[t] = 0;
    });

    let gbTahap1Count = 0;
    let gbTahap2Count = 0;

    const isEligibleByGbCap = (tName: string, tahap: 1 | 2) => {
      if (!gbTeacherNames.has(tName)) return true;
      return tahap === 1 ? gbTahap1Count < 1 : gbTahap2Count < 1;
    };

    WEEKDAYS.forEach(hari => {
      const slotsForHari = timetable.filter(t => t.hari === hari);
      if (slotsForHari.length === 0) return;

      // Expand into unique 30-minute slots sorted chronologically
      const slotMap = new Map<string, TimetableSlot>();
      slotsForHari.forEach(slot => {
        const key = getSlotKey(slot);
        if (!slotMap.has(key)) {
          slotMap.set(key, slot);
        }
      });

      const orderedSlots = Array.from(slotMap.entries()).sort(([, a], [, b]) => {
        const orderDiff = getSlotSortOrder(a) - getSlotSortOrder(b);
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

          // Prefer teachers NOT assigned immediately adjacent slot (e.g., avoid S8 then S9 if tied)
          const aAdj = (lastAssignedSlotIndex[a] || []).some(idx => Math.abs(idx - currentOrder) === 1) ? 1 : 0;
          const bAdj = (lastAssignedSlotIndex[b] || []).some(idx => Math.abs(idx - currentOrder) === 1) ? 1 : 0;
          if (aAdj !== bAdj) return aAdj - bAdj;

          const weekDiff = (reliefWorkloadCount[a] || 0) - (reliefWorkloadCount[b] || 0);
          if (weekDiff !== 0) return weekDiff;

          return a.localeCompare(b);
        });

      orderedSlots.forEach(([uniqueKey, slot]) => {
        const isTeacherAbsent = Boolean(slot.guru && absentTeachers[slot.guru]);
        const isTeacherEmpty = !slot.guru || slot.guru.trim() === '';
        if (!isTeacherAbsent && !isTeacherEmpty) return;

        const tahap = getClassTahap(slot.kelas);
        const currentOrder = getSlotSortOrder(slot);
        const classKey = (slot.kelas || '').trim().toUpperCase();
        const classSubjectKey = `${classKey}|${(slot.subjek || '').trim().toUpperCase()}`;

        const busyTeachersThisSlot = new Set<string>();
        // Teachers scheduled in another class during this exact 30-min slot
        slotsForHari.forEach(other => {
          if (
            other.kelas !== slot.kelas &&
            other.guru &&
            ((slot.slotId && other.slotId === slot.slotId) || (!slot.slotId && other.masa === slot.masa))
          ) {
            busyTeachersThisSlot.add(other.guru);
          }
        });

        // Teachers already assigned another i-Relief slot at this exact 30-min slot
        const assignedThisPeriod = assignedBySlotId[slot.slotId];
        if (assignedThisPeriod) {
          assignedThisPeriod.forEach(t => busyTeachersThisSlot.add(t));
        }

        const freeTeachers = availableTeachers.filter(
          tName => !busyTeachersThisSlot.has(tName) && isEligibleByGbCap(tName, tahap)
        );

        const usedInClass = assignedByClassToday[classKey] || new Set<string>();
        const usedInClassSubject = assignedByClassSubjectToday[classSubjectKey] || new Set<string>();

        let chosenTeacher = '';
        let isRepeated = false;

        if (freeTeachers.length > 0) {
          // Tier 1: Never used in this class/subject today AND 0 relief slots today
          const tier1 = freeTeachers.filter(
            t => !usedInClass.has(t) && !usedInClassSubject.has(t) && (dailyReliefCount[t] || 0) === 0
          );
          // Tier 2: Never used in this class/subject today
          const tier2 = freeTeachers.filter(t => !usedInClass.has(t) && !usedInClassSubject.has(t));
          // Tier 3: Never used in this exact class+subject today (guarantees Tasmik Slot 1 != Slot 2)
          const tier3 = freeTeachers.filter(t => !usedInClassSubject.has(t));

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
          // Ultimate fallback: all teachers are teaching or absent during this 30-min slot
          const fallbackPool = regularTeachers.length > 0 ? regularTeachers : availableTeachers;
          const notYetClassSubj = fallbackPool.filter(t => !usedInClassSubject.has(t));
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
  }, [timetable, users, classes, absentTeachers]);

  const reliefAssignments = useMemo(() => {
    const dayAssignments: Record<string, ReliefAssignmentEntry> = {};
    const prefix = `${selectedDay}_`;
    Object.keys(weeklyReliefPlan.assignmentsByDayKey).forEach(fullKey => {
      if (fullKey.startsWith(prefix)) {
        dayAssignments[fullKey.slice(prefix.length)] = weeklyReliefPlan.assignmentsByDayKey[fullKey];
      }
    });
    return dayAssignments;
  }, [weeklyReliefPlan, selectedDay]);

  const gbWeeklyTotal = weeklyReliefPlan.gbTahap1Count + weeklyReliefPlan.gbTahap2Count;

  const handlePrintRelief = () => {
    setIsPrintModalOpen(true);
    onShowToast('Pratonton Cetak & Muat Turun PDF dibuka.', 'info');
  };

  const getLogoDataUrl = async (): Promise<string | null> => {
    try {
      const logoEl = document.getElementById('relief-print-logo');
      if (!logoEl) return null;

      if (logoEl.tagName.toLowerCase() === 'img') {
        const imgEl = logoEl as HTMLImageElement;
        if (!imgEl.complete || imgEl.naturalWidth === 0) return null;
        const canvas = document.createElement('canvas');
        canvas.width = 160;
        canvas.height = 185;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/png');
      }

      const svgClone = logoEl.cloneNode(true) as SVGElement;
      svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      svgClone.setAttribute('width', '200');
      svgClone.setAttribute('height', '232');
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgClone);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      return await new Promise((resolve) => {
        let settled = false;
        const finish = (val: string | null) => {
          if (settled) return;
          settled = true;
          URL.revokeObjectURL(url);
          resolve(val);
        };
        const timer = setTimeout(() => finish(null), 700);
        const img = new Image();
        img.onload = () => {
          clearTimeout(timer);
          try {
            const canvas = document.createElement('canvas');
            canvas.width = 200;
            canvas.height = 232;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, 200, 232);
              finish(canvas.toDataURL('image/png'));
            } else {
              finish(null);
            }
          } catch {
            finish(null);
          }
        };
        img.onerror = () => {
          clearTimeout(timer);
          finish(null);
        };
        img.src = url;
      });
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (!isPrintModalOpen) {
      setGeneratedPdf(prev => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return null;
      });
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      getLogoDataUrl().then(dataUrl => {
        if (!cancelled && dataUrl) {
          setCachedLogoDataUrl(dataUrl);
        }
      });
    }, 60);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isPrintModalOpen]);

  const buildPrintableHtml = (): string => {
    const todayFormatted = new Date().toLocaleDateString('ms-MY', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const logoNode = document.getElementById('relief-print-logo');
    const logoMarkup = logoNode ? logoNode.outerHTML : '';

    const rowsHtml =
      slotsNeedingRelief.length === 0
        ? `<tr><td colspan="7" style="text-align:center;padding:24px;color:#475569;font-style:italic;">Tiada slot I-RELIEF diperlukan pada hari ${selectedDay}.</td></tr>`
        : slotsNeedingRelief
            .map((slot, idx) => {
              const uniqueKey = getSlotKey(slot);
              const entry = reliefAssignments[uniqueKey];
              const reliefTeacher = entry?.teacher || '(Automatik)';
              const repeatTag = entry?.isRepeated
                ? ` <span style="display:inline-block;margin-left:4px;padding:1px 5px;border-radius:4px;background:#fef3c7;color:#92400e;border:1px solid #f59e0b;font-size:8.5px;font-weight:800;">Ulangan</span>`
                : '';
              const reasonText = getEffectiveReasonText(slot);
              return `
                <tr>
                  <td style="text-align:center;font-weight:700;">${idx + 1}</td>
                  <td style="font-family:monospace;font-weight:700;white-space:nowrap;">${escapeHtml(getSlotDisplayMasa(slot))}</td>
                  <td style="font-weight:800;">${escapeHtml(slot.kelas)}</td>
                  <td>${escapeHtml(slot.subjek)}</td>
                  <td>${escapeHtml(slot.guru || '(Slot Perhimpunan)')}</td>
                  <td>${escapeHtml(reasonText)}</td>
                  <td style="font-weight:800;color:#6e0c1f;">${escapeHtml(reliefTeacher)}${repeatTag}</td>
                </tr>
              `;
            })
            .join('');

  const sigPenyelarasPrintSrc = resolveSignatureSrc('penyelaras', sigConfig, true);
  const sigPkPrintSrc = resolveSignatureSrc('pk_kurikulum', sigConfig, true);
  const sigGbPrintSrc = resolveSignatureSrc('guru_besar', sigConfig, true);

  return `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8" />
  <title>Jadual I-RELIEF - ${selectedDay} - SK Kepawa 2027</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    body { font-family: Arial, Helvetica, sans-serif; margin: 0; color: #0f172a; background: #ffffff; }
    .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #6e0c1f; padding-bottom: 12px; margin-bottom: 14px; gap: 14px; }
    .header-left { display: flex; align-items: center; gap: 12px; }
    .logo-wrap { width: 56px; height: 64px; flex-shrink: 0; }
    .logo-wrap svg, .logo-wrap img { width: 100%; height: 100%; object-fit: contain; }
    .header h1 { margin: 0; font-size: 16px; color: #4f0917; text-transform: uppercase; }
    .header p { margin: 3px 0 0; font-size: 11px; color: #334155; }
    .header-right { text-align: right; font-size: 11px; flex-shrink: 0; }
    .meta { display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 14px; background: #fffbeb; padding: 9px 12px; border: 1px solid #f59e0b; border-radius: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #94a3b8; padding: 7px 8px; text-align: left; }
    th { background: #4f0917; color: #fef08a; text-transform: uppercase; font-size: 10px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    tr:nth-child(even) td { background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .note { margin-top: 12px; font-size: 10.5px; color: #334155; background: #fffbeb; border: 1px solid #fcd34d; padding: 8px 10px; border-radius: 6px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; margin-top: 26px; font-size: 9.5px; break-inside: avoid; }
    .sig-box { display: flex; flex-direction: column; align-items: flex-start; padding-top: 4px; }
    .sig-role-title { color: #475569; font-weight: 500; margin-bottom: 2px; }
    .sig-img-wrap { width: 100%; max-width: 190px; height: 56px; display: flex; align-items: flex-end; justify-content: flex-start; padding-left: 8px; margin-bottom: -5px; position: relative; z-index: 2; }
    .sig-wrap-pk { padding-left: 6px; margin-bottom: -6px; }
    .sig-wrap-gb { padding-left: 21px; margin-bottom: -7px; }
    .sig-img { width: auto; object-fit: contain; object-position: left bottom; }
    .sig-img-penyelaras { height: 53px; max-width: 126px; }
    .sig-img-pk { height: 51px; max-width: 132px; }
    .sig-img-gb { height: 53px; max-width: 122px; }
    .sig-line { width: 100%; max-width: 190px; border-top: 1.4px solid #0f172a; padding-top: 4px; line-height: 1.38; font-size: 8.8px; }
    .sig-role { color: #334155; font-weight: 600; font-size: 8.3px; }
    .sig-school { color: #64748b; font-size: 8px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-left">
      <div class="logo-wrap">${logoMarkup}</div>
      <div>
        <h1>SEKOLAH KEBANGSAAN KEPAWA, BEAUFORT</h1>
        <p>Kod Sekolah: XBA6019 &bull; Peti Surat 367, 89808 Beaufort, Sabah</p>
        <p style="font-weight:800;color:#6e0c1f;margin-top:4px;">JADUAL RASMI I-RELIEF AUTOMATIK &mdash; G-TEPAT 2027</p>
      </div>
    </div>
    <div class="header-right">
      <div style="font-weight:800;color:#4f0917;">HARI: ${selectedDay.toUpperCase()}</div>
      <div>Tarikh: ${todayFormatted}</div>
    </div>
  </div>
  <div class="meta">
    <div><strong>Hari Persekolahan:</strong> ${selectedDay}</div>
    <div><strong>Tarikh Cetakan:</strong> ${todayFormatted}</div>
    <div><strong>Jumlah Slot I-RELIEF:</strong> ${slotsNeedingRelief.length}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="text-align:center;">Bil</th>
        <th>Masa / Slot</th>
        <th>Kelas</th>
        <th>Subjek</th>
        <th>Guru Asal</th>
        <th>Sebab Kosong</th>
        <th>Guru I-RELIEF</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="note"><strong>Catatan Rasmi:</strong> Guru Besar (<strong>MOHD ZAHARI BIN TIBIN</strong>) dihadkan kepada <strong>1 slot Tahap 1</strong> (Tahun 1&ndash;3) dan <strong>1 slot Tahap 2</strong> (Tahun 4&ndash;6) &mdash; jumlah <strong>2 slot sahaja daripada ${weeklyReliefPlan.totalWeeklySessions || 183} slot</strong>.</div>
  <div class="signatures">
    <div class="sig-box">
      <div class="sig-role-title">Disediakan oleh:</div>
      <div class="sig-img-wrap">${sigPenyelarasPrintSrc ? `<img src="${sigPenyelarasPrintSrc}" class="sig-img sig-img-penyelaras" alt="Tandatangan Penyelaras" />` : ''}</div>
      <div class="sig-line">
        <strong>(PN. NORADILAH BINTI RIBUT)</strong><br/>
        <span class="sig-role">Penyelaras G-TEPAT</span><br/>
        <span class="sig-school">Sekolah Kebangsaan Kepawa</span>
      </div>
    </div>
    <div class="sig-box">
      <div class="sig-role-title">Disemak oleh:</div>
      <div class="sig-img-wrap sig-wrap-pk">${sigPkPrintSrc ? `<img src="${sigPkPrintSrc}" class="sig-img sig-img-pk" alt="Tandatangan PK Kurikulum" />` : ''}</div>
      <div class="sig-line">
        <strong>(PN. NURTITAH BINTI MEMBUAI)</strong><br/>
        <span class="sig-role">PK Kurikulum</span><br/>
        <span class="sig-school">Sekolah Kebangsaan Kepawa</span>
      </div>
    </div>
    <div class="sig-box">
      <div class="sig-role-title">Disahkan oleh:</div>
      <div class="sig-img-wrap sig-wrap-gb">${sigGbPrintSrc ? `<img src="${sigGbPrintSrc}" class="sig-img sig-img-gb" alt="Tandatangan Guru Besar" />` : ''}</div>
      <div class="sig-line">
        <strong>(EN. MOHD ZAHARI BIN TIBIN)</strong><br/>
        <span class="sig-role">Guru Besar</span><br/>
        <span class="sig-school">Sekolah Kebangsaan Kepawa</span>
      </div>
    </div>
  </div>
</body>
</html>`;
  };

  const handleExecutePrint = () => {
    try {
      const htmlDoc = buildPrintableHtml();
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);

      const frameDoc = iframe.contentWindow?.document || iframe.contentDocument;
      if (frameDoc && iframe.contentWindow) {
        frameDoc.open();
        frameDoc.write(htmlDoc);
        frameDoc.close();
        setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
            onShowToast('Dialog cetakan dokumen rasmi dibuka.', 'success');
          } catch {
            window.print();
          } finally {
            setTimeout(() => {
              if (document.body.contains(iframe)) {
                document.body.removeChild(iframe);
              }
            }, 1500);
          }
        }, 200);
      } else {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
        window.print();
      }
    } catch {
      try {
        window.print();
      } catch {
        onShowToast('Pelayar menyekat dialog cetak terus. Sila klik "Muat Turun PDF" untuk menyimpan dokumen.', 'warning');
      }
    }
  };

  const loadSignatureDataUrl = async (url: string | null): Promise<string | null> => {
    if (!url) return null;
    if (url.startsWith('data:')) return url;
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const blob = await res.blob();
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    } catch {
      return null;
    }
  };

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const todayFormatted = new Date().toLocaleDateString('ms-MY', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });

      let logoDataUrl = cachedLogoDataUrl;
      if (!logoDataUrl) {
        const logoEl = document.getElementById('relief-print-logo');
        if (logoEl && logoEl.tagName.toLowerCase() === 'img') {
          const imgEl = logoEl as HTMLImageElement;
          if (imgEl.complete && imgEl.naturalWidth > 0) {
            const canvas = document.createElement('canvas');
            canvas.width = 160;
            canvas.height = 185;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
              logoDataUrl = canvas.toDataURL('image/png');
            }
          }
        }
      }

      if (logoDataUrl) {
        doc.addImage(logoDataUrl, 'PNG', 14, 12, 16, 18.5);
      }

      const textStartX = logoDataUrl ? 34 : 14;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(79, 9, 23);
      doc.text('SEKOLAH KEBANGSAAN KEPAWA, BEAUFORT', textStartX, 17);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text('Kod Sekolah: XBA6019  |  Peti Surat 367, 89808 Beaufort, Sabah', textStartX, 22);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(143, 16, 40);
      doc.text('JADUAL RASMI I-RELIEF AUTOMATIK - G-TEPAT 2027', textStartX, 28);

      // Right side metadata
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(79, 9, 23);
      doc.text(`HARI: ${selectedDay.toUpperCase()}`, pageWidth - 14, 17, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`Tarikh: ${todayFormatted}`, pageWidth - 14, 22, { align: 'right' });
      doc.text(`Jumlah Slot: ${slotsNeedingRelief.length}`, pageWidth - 14, 27, { align: 'right' });

      // Maroon divider line
      doc.setDrawColor(110, 12, 31);
      doc.setLineWidth(0.8);
      doc.line(14, 33, pageWidth - 14, 33);

      const tableBody =
        slotsNeedingRelief.length === 0
          ? [['-', '-', '-', 'Tiada slot I-RELIEF diperlukan pada hari ini.', '-', '-', '-']]
          : slotsNeedingRelief.map((slot, idx) => {
              const uniqueKey = getSlotKey(slot);
              const entry = reliefAssignments[uniqueKey];
              const assignedRelief = entry
                ? `${entry.teacher}${entry.isRepeated ? ' (Ulangan)' : ''}`
                : '(Automatik)';
              return [
                String(idx + 1),
                getSlotDisplayMasa(slot),
                slot.kelas,
                slot.subjek,
                slot.guru || '(Slot Perhimpunan)',
                getEffectiveReasonText(slot),
                assignedRelief
              ];
            });

      autoTable(doc, {
        startY: 38,
        head: [['Bil', 'Masa / Slot', 'Kelas', 'Subjek', 'Guru Asal', 'Sebab Kosong', 'Guru I-RELIEF']],
        body: tableBody,
        theme: 'grid',
        margin: { left: 14, right: 14 },
        styles: {
          fontSize: 8.2,
          cellPadding: 2.6,
          textColor: [15, 23, 42],
          lineColor: [148, 163, 184],
          lineWidth: 0.2
        },
        headStyles: {
          fillColor: [79, 9, 23],
          textColor: [254, 240, 138],
          fontStyle: 'bold',
          fontSize: 8
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        columnStyles: {
          0: { halign: 'center', cellWidth: 9, fontStyle: 'bold' },
          1: { cellWidth: 23, fontStyle: 'bold' },
          2: { cellWidth: 20, fontStyle: 'bold' },
          3: { cellWidth: 26 },
          4: { cellWidth: 36 },
          5: { cellWidth: 27 },
          6: { cellWidth: 41, fontStyle: 'bold', textColor: [79, 9, 23] }
        }
      });

      const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 120;

      // Official Note Box
      const noteY = finalY + 6;
      doc.setFillColor(255, 251, 235);
      doc.setDrawColor(245, 158, 11);
      doc.setLineWidth(0.3);
      doc.roundedRect(14, noteY, pageWidth - 28, 10, 1.5, 1.5, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(79, 9, 23);
      doc.text(
        `Catatan Rasmi: Guru Besar (MOHD ZAHARI BIN TIBIN) dihadkan kepada 1 slot Tahap 1 & 1 slot Tahap 2 (2/${weeklyReliefPlan.totalWeeklySessions || 183} slot sahaja).`,
        17,
        noteY + 6.2
      );

      // Signatures (3 Columns: Penyelaras, PK Kurikulum, Guru Besar)
      const sigY = noteY > 225 ? (doc.addPage(), 40) : noteY + 34;
      const [sigPenyelaras, sigPk, sigGb] = await Promise.all([
        loadSignatureDataUrl(resolveSignatureSrc('penyelaras', sigConfig, false)),
        loadSignatureDataUrl(resolveSignatureSrc('pk_kurikulum', sigConfig, false)),
        loadSignatureDataUrl(resolveSignatureSrc('guru_besar', sigConfig, false))
      ]);

      const sigCols = [
        { x: 14, label: 'Disediakan oleh:', img: sigPenyelaras, w: 30.5, h: 16.4, offsetX: 2.5, overlapY: 1.4, name: '(PN. NORADILAH BINTI RIBUT)', role: 'Penyelaras G-TEPAT' },
        { x: 79, label: 'Disemak oleh:', img: sigPk, w: 33.0, h: 15.1, offsetX: 1.5, overlapY: 1.6, name: '(PN. NURTITAH BINTI MEMBUAI)', role: 'PK Kurikulum' },
        { x: 144, label: 'Disahkan oleh:', img: sigGb, w: 24.5, h: 16.4, offsetX: 6.4, overlapY: 2.1, name: '(EN. MOHD ZAHARI BIN TIBIN)', role: 'Guru Besar' }
      ];

      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.4);

      sigCols.forEach((col) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text(col.label, col.x, sigY - 18);
        doc.line(col.x, sigY, col.x + 52, sigY);
        if (col.img) {
          try {
            doc.addImage(col.img, 'PNG', col.x + col.offsetX, sigY - col.h + col.overlapY, col.w, col.h);
          } catch {}
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(15, 23, 42);
        doc.text(col.name, col.x, sigY + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(51, 65, 85);
        doc.text(col.role, col.x, sigY + 8.5);
        doc.setTextColor(100, 116, 139);
        doc.text('Sekolah Kebangsaan Kepawa', col.x, sigY + 12.5);
      });

      const filename = `JADUAL_I-RELIEF_${selectedDay.toUpperCase()}_SK_KEPAWA_2027.pdf`;
      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);

      setGeneratedPdf(prev => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { url: blobUrl, filename };
      });

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      link.rel = 'noopener';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      onShowToast(`Fail PDF Jadual I-RELIEF (${selectedDay}) berjaya dijana & dimuat turun!`, 'success');
    } catch (err) {
      console.error('PDF generation failed:', err);
      onShowToast('Gagal menjana PDF secara automatik. Sila gunakan butang Cetak Sekarang.', 'error');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadTxt = () => {
    let content = `========================================\n`;
    content += `JADUAL I-RELIEF AUTOMATIK - SK KEPAWA 2027\n`;
    content += `Hari: ${selectedDay}\n`;
    content += `Tarikh Cetakan: ${new Date().toLocaleDateString('ms-MY')}\n`;
    content += `Had Slot Guru Besar: MOHD ZAHARI BIN TIBIN (1 Slot Tahap 1 + 1 Slot Tahap 2 = 2/${weeklyReliefPlan.totalWeeklySessions || 183} Slot Sahaja)\n`;
    content += `========================================\n\n`;

    if (slotsNeedingRelief.length === 0) {
      content += `Tiada slot I-RELIEF diperlukan pada hari ini.\n`;
    } else {
      slotsNeedingRelief.forEach((slot, idx) => {
        const uniqueKey = getSlotKey(slot);
        const entry = reliefAssignments[uniqueKey];
        const reliefTeacher = entry
          ? `${entry.teacher}${entry.isRepeated ? ' (Ulangan)' : ''}`
          : '(Automatik)';
        content += `${idx + 1}. Masa: ${getSlotDisplayMasa(slot)}\n`;
        content += `   Kelas: ${slot.kelas}\n`;
        content += `   Subjek: ${slot.subjek}\n`;
        content += `   Guru Asal: ${slot.guru || 'Slot Perhimpunan'}\n`;
        content += `   Sebab: ${getEffectiveReasonText(slot)}\n`;
        content += `   GURU I-RELIEF (AUTOMATIK): ${reliefTeacher}\n`;
        content += `----------------------------------------\n`;
      });
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `JADUAL_I-RELIEF_AUTOMATIK_${selectedDay.toUpperCase()}_SK_KEPAWA_2027.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast('Jadual I-RELIEF automatik berjaya dimuat turun!', 'success');
  };

  const formattedDate = new Date().toLocaleDateString('ms-MY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const previewPenyelarasSig = resolveSignatureSrc('penyelaras', sigConfig, false);
  const previewPkSig = resolveSignatureSrc('pk_kurikulum', sigConfig, false);
  const previewGbSig = resolveSignatureSrc('guru_besar', sigConfig, false);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header Banner */}
      <div className="no-print bg-gradient-to-br from-[#430b15] via-[#34070f] to-[#200409] p-6 rounded-3xl text-white shadow-[0_0_24px_rgba(245,158,11,0.14)] border border-amber-400/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-[#1a0307] border border-amber-500/45 text-[11px] font-black tracking-wide uppercase text-amber-300">
              MODUL PENTADBIRAN RASMI
            </span>
            <span className="text-xs text-amber-100/80 font-semibold">SK Kepawa Beaufort 2027 &bull; Kod XBA6019</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-2 text-white">
            Panel I-RELIEF Automatik &amp; Seimbang
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="px-4 py-2.5 bg-[#3a0a12] hover:bg-[#4e0e18] text-amber-300 border border-amber-500/50 font-black text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95"
            title="Muat turun fail teks jadual I-RELIEF untuk rekod dan tangkap layar"
          >
            <Download className="w-4 h-4 text-amber-400" />
            <span>Muat Turun (TXT)</span>
          </button>

          <button
            type="button"
            onClick={handlePrintRelief}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] border border-amber-200 font-black text-xs rounded-xl shadow-lg shadow-amber-500/25 transition flex items-center gap-2 cursor-pointer active:scale-95"
            title="Buka paparan cetak formal & simpan PDF jadual I-RELIEF"
          >
            <Printer className="w-4 h-4 text-[#240509]" />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {/* Day Selector */}
      <div className="no-print bg-[#240509] p-4 rounded-3xl border border-amber-500/35 shadow-md flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-amber-400" />
          <span className="text-xs font-black uppercase text-amber-200 tracking-wider">Pilih Hari Persekolahan:</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'] as const).map(day => (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                selectedDay === day
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-[#240509] shadow-md shadow-amber-500/25 border border-amber-200'
                  : 'bg-[#360810] text-amber-100/80 hover:bg-[#4c0c17] hover:text-amber-300 border border-amber-500/25'
              }`}
            >
              {day}
            </button>
          ))}
        </div>
      </div>

      {/* Teacher Absence Status Grid */}
      <div className="no-print bg-[#240509] p-5 rounded-3xl border border-amber-500/35 shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
              <UserX className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-tight">
                Status Kehadiran Guru ({selectedDay})
              </h3>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 bg-amber-500/15 text-amber-300 font-bold text-xs rounded-full border border-amber-400/40">
              {Object.values(absentTeachers).filter(Boolean).length} Guru Tidak Hadir
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 pt-1">
          {users.map(u => {
            const isAbsent = Boolean(absentTeachers[u.nama]);
            const isGB = isGuruBesar(u);

            return (
              <div
                key={u.id}
                onClick={() => toggleTeacherAbsent(u.nama)}
                title={
                  isGB
                    ? `Guru Besar (MOHD ZAHARI BIN TIBIN) dihadkan kepada 1 slot Tahap 1 (Tahun 1-3) dan 1 slot Tahap 2 (Tahun 4-6), iaitu 2 slot sahaja daripada ${weeklyReliefPlan.totalWeeklySessions || 183} slot. Klik untuk menukar status kehadiran.`
                    : 'Klik untuk menukar status kehadiran guru'
                }
                className={`p-3 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                  isAbsent
                    ? 'bg-rose-950/90 border-rose-400/70 text-rose-100 shadow-sm'
                    : isGB
                    ? 'bg-[#360810] hover:bg-[#490c17] border-amber-400/60 text-amber-100'
                    : 'bg-[#1a0307] hover:bg-[#2d060d] border-amber-500/25 text-white'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      isAbsent ? 'bg-rose-400 animate-pulse' : isGB ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{u.nama}</div>
                    {isGB && (
                      <div className="text-[9px] font-black text-amber-300 uppercase tracking-wide">
                        GB &bull; 1 T1 &amp; 1 T2 ({gbWeeklyTotal}/2 drpd {weeklyReliefPlan.totalWeeklySessions || 183})
                      </div>
                    )}
                  </div>
                </div>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-md shrink-0 ${
                    isAbsent
                      ? 'bg-rose-600 text-white'
                      : isGB
                      ? 'bg-amber-400 text-[#240509]'
                      : 'bg-[#3a0a12] text-amber-200 border border-amber-500/30'
                  }`}
                >
                  {isAbsent ? 'TIDAK HADIR' : isGB ? `GB (${gbWeeklyTotal}/2)` : 'HADIR'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Slots Needing Relief Table (Deduplicated cleanly) */}
      <div
        className={`bg-[#240509] rounded-3xl border border-amber-400/50 shadow-[0_0_24px_rgba(245,158,11,0.1)] overflow-hidden ${
          isPrintModalOpen ? 'no-print' : 'print-area'
        }`}
      >
        <div className="p-5 border-b border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#32070f]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-[#240509] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-amber-300 uppercase tracking-tight">
                Jadual I-RELIEF Automatik ({selectedDay})
              </h3>
              <p className="text-[11px] text-amber-100/80">
                {slotsNeedingRelief.length} slot (30 minit) telah ditetapkan guru I-RELIEF berlainan secara automatik &amp; seimbang
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 bg-emerald-700/80 text-white border border-emerald-400/50 text-xs font-black rounded-full flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
              <span>I-RELIEF Aktif (100%)</span>
            </span>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="px-3 py-1.5 bg-[#3a0a12] hover:bg-[#4e0e18] text-amber-300 border border-amber-500/45 font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Muat Turun</span>
            </button>
            <button
              type="button"
              onClick={handlePrintRelief}
              className="px-3 py-1.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] font-black text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / PDF</span>
            </button>
          </div>
        </div>

        {slotsNeedingRelief.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-[#380811] border border-amber-500/40 text-amber-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-sm font-black text-white uppercase">Tiada Kelas Memerlukan I-RELIEF</h4>
            <p className="text-xs text-amber-100/75 max-w-md mx-auto">
              Semua guru hadir mengajar. Tandakan mana-mana guru sebagai &ldquo;TIDAK HADIR&rdquo; di atas jika perlu menjana jadual I-RELIEF automatik.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#1a0307] text-amber-300 font-black uppercase text-[10px] tracking-wider border-b border-amber-500/30">
                  <th className="p-3.5 pl-5">Masa / Slot</th>
                  <th className="p-3.5">Kelas</th>
                  <th className="p-3.5">Subjek</th>
                  <th className="p-3.5">Guru Asal</th>
                  <th className="p-3.5">Sebab Kosong</th>
                  <th className="p-3.5 pr-5">Guru I-RELIEF (Automatik Seimbang)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-500/20 font-medium">
                {slotsNeedingRelief.map(slot => {
                  const uniqueKey = getSlotKey(slot);
                  const reasonKey = getSlotReasonKey(slot);
                  const selectedReason = getSelectedReasonOption(slot);
                  const entry = reliefAssignments[uniqueKey];
                  const assignedRelief = entry?.teacher || 'Tiada Guru I-RELIEF Tersedia';
                  const isRepeated = Boolean(entry?.isRepeated);

                  return (
                    <tr key={uniqueKey} className="hover:bg-[#32070f] transition text-white">
                      <td className="p-3.5 pl-5 font-mono font-bold text-amber-300 whitespace-nowrap">
                        <div>{getSlotDisplayMasaPlain(slot)}</div>
                        {slot.slotId && (
                          <div className="text-[10px] font-sans font-bold text-amber-100/70">Slot {slot.slotId}</div>
                        )}
                      </td>
                      <td className="p-3.5 font-black text-white">{slot.kelas}</td>
                      <td className="p-3.5 font-semibold text-amber-200">{slot.subjek}</td>
                      <td className="p-3.5 text-amber-100/80">{slot.guru || '(Slot Perhimpunan)'}</td>
                      <td className="p-3.5 min-w-[195px]">
                        <div className="space-y-1.5">
                          <select
                            aria-label={`Pilih sebab kosong bagi ${slot.kelas} ${getSlotDisplayMasa(slot)}`}
                            value={selectedReason}
                            onChange={(e) => handleReasonChange(slot, e.target.value)}
                            className={`no-print w-full rounded-lg border px-2.5 py-1.5 text-[11px] font-bold focus:outline-none focus:ring-2 focus:ring-amber-400/70 cursor-pointer transition ${
                              selectedReason === 'Slot Perhimpunan'
                                ? 'bg-amber-950/90 text-amber-200 border-amber-400/50'
                                : selectedReason === 'Cuti Rehat Khas'
                                  ? 'bg-sky-950/90 text-sky-200 border-sky-400/50'
                                  : selectedReason === 'Kursus / Taklimat / Seminar'
                                    ? 'bg-indigo-950/90 text-indigo-200 border-indigo-400/50'
                                    : selectedReason === 'Cuti Sakit (MC)'
                                      ? 'bg-orange-950/90 text-orange-200 border-orange-400/50'
                                      : 'bg-rose-950/90 text-rose-100 border-rose-400/45'
                            }`}
                          >
                            {RELIEF_REASON_OPTIONS.map((opt) => (
                              <option key={opt} value={opt} className="bg-[#1a0307] text-white">
                                {opt}
                              </option>
                            ))}
                          </select>
                          {selectedReason === 'Lain-lain' && (
                            <input
                              type="text"
                              value={customReasons[reasonKey] || customReasons[getLegacySlotReasonKey(slot)] || ''}
                              onChange={(e) => handleCustomReasonChange(slot, e.target.value)}
                              placeholder="Nyatakan sebab..."
                              className="no-print w-full rounded-lg border border-amber-400/45 bg-[#1a0307] px-2.5 py-1 text-[11px] font-semibold text-white placeholder:text-amber-100/40 focus:outline-none focus:ring-2 focus:ring-amber-400/70"
                            />
                          )}
                          <span className="hidden print:inline font-bold text-slate-900">
                            {getEffectiveReasonText(slot)}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5 pr-5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-amber-400/20 to-amber-500/15 text-amber-300 font-black rounded-xl border border-amber-400/50 shadow-xs">
                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                            <span>{assignedRelief}</span>
                          </div>
                          {isRepeated && (
                            <span
                              title="Semua guru lain yang berkelapangan sedang mengajar atau tidak hadir pada slot ini."
                              className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-200 border border-rose-400/50 text-[10px] font-black uppercase tracking-wide"
                            >
                              Ulangan
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Pratonton Cetak & Simpan PDF Rasmi I-RELIEF */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex justify-center p-2 sm:p-4 md:p-6 animate-fade-in print:p-0 print:bg-white">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full flex flex-col border border-amber-400/60 overflow-hidden my-auto print:border-none print:shadow-none print:rounded-none print:my-0">
            {/* Modal Control Bar */}
            <div className="no-print bg-[#2b060c] text-white p-4 px-5 flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400 text-[#240509] flex items-center justify-center font-black">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-amber-300">
                    Pratonton Cetak &amp; Simpan PDF I-RELIEF
                  </h3>
                  <p className="text-[11px] text-amber-100/80">
                    Klik &ldquo;Muat Turun PDF&rdquo; untuk simpan terus sebagai fail PDF atau &ldquo;Cetak Sekarang&rdquo; untuk mencetak.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsSigManagerOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition"
                  title="Urus mod tandatangan rasmi, lukis, muat naik atau kosong"
                >
                  <PenTool className="w-3.5 h-3.5 text-amber-300" />
                  <span>Urus Tandatangan</span>
                </button>
                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={handleDownloadPdf}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white border border-emerald-300/70 text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-950/30 cursor-pointer active:scale-95 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>{isGeneratingPdf ? 'Menjana PDF...' : generatedPdf ? 'Muat Turun Semula PDF' : 'Muat Turun PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExecutePrint}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer active:scale-95 transition"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Sekarang</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                  aria-label="Tutup Pratonton Cetak"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {generatedPdf && (
              <div className="no-print bg-emerald-50 border-b border-emerald-200 px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Fail PDF siap dijana: <span className="font-mono font-black">{generatedPdf.filename}</span></span>
                </div>
                <a
                  href={generatedPdf.url}
                  download={generatedPdf.filename}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] inline-flex items-center gap-1.5 shadow-xs transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Simpan Fail PDF</span>
                </a>
              </div>
            )}

            {/* Printable A4 Sheet */}
            <div id="relief-formal-print-sheet" className="print-area p-6 sm:p-8 bg-white text-slate-900 space-y-5">
              {/* School Letterhead */}
              <div className="flex items-center justify-between border-b-4 border-[#6e0c1f] pb-4 gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-16 shrink-0">
                    <SchoolLogo id="relief-print-logo" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black uppercase text-[#4f0917] tracking-tight">
                      SEKOLAH KEBANGSAAN KEPAWA, BEAUFORT
                    </h2>
                    <p className="text-xs text-slate-600 font-semibold">
                      Kod Sekolah: XBA6019 &bull; Peti Surat 367, 89808 Beaufort, Sabah
                    </p>
                    <p className="text-xs font-black text-[#8f1028] uppercase mt-1">
                      JADUAL RASMI I-RELIEF AUTOMATIK &mdash; G-TEPAT 2027
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs shrink-0">
                  <div className="font-black text-[#4f0917] uppercase">HARI: {selectedDay}</div>
                  <div className="text-slate-600 font-semibold">Tarikh: {formattedDate}</div>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-400 text-xs">
                  <thead>
                    <tr className="bg-[#4f0917] text-amber-200 uppercase text-[10px] font-black">
                      <th className="border border-slate-400 p-2.5 text-center">Bil</th>
                      <th className="border border-slate-400 p-2.5">Masa / Slot</th>
                      <th className="border border-slate-400 p-2.5">Kelas</th>
                      <th className="border border-slate-400 p-2.5">Subjek</th>
                      <th className="border border-slate-400 p-2.5">Guru Asal</th>
                      <th className="border border-slate-400 p-2.5">Sebab Kosong</th>
                      <th className="border border-slate-400 p-2.5">Guru I-RELIEF</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slotsNeedingRelief.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="border border-slate-400 p-6 text-center text-slate-500 italic">
                          Tiada slot I-RELIEF diperlukan pada hari {selectedDay}.
                        </td>
                      </tr>
                    ) : (
                      slotsNeedingRelief.map((slot, idx) => {
                        const uniqueKey = getSlotKey(slot);
                        const entry = reliefAssignments[uniqueKey];
                        const assignedRelief = entry?.teacher || '(Automatik)';

                        return (
                          <tr key={uniqueKey} className="even:bg-slate-50">
                            <td className="border border-slate-400 p-2.5 text-center font-bold">{idx + 1}</td>
                            <td className="border border-slate-400 p-2.5 font-mono font-bold whitespace-nowrap">
                              {getSlotDisplayMasa(slot)}
                            </td>
                            <td className="border border-slate-400 p-2.5 font-black">{slot.kelas}</td>
                            <td className="border border-slate-400 p-2.5 font-semibold">{slot.subjek}</td>
                            <td className="border border-slate-400 p-2.5">{slot.guru || '(Slot Perhimpunan)'}</td>
                            <td className="border border-slate-400 p-2.5 font-medium">
                              {getEffectiveReasonText(slot)}
                            </td>
                            <td className="border border-slate-400 p-2.5 font-black text-[#4f0917]">
                              <span>{assignedRelief}</span>
                              {entry?.isRepeated && (
                                <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-400 text-[9px] font-extrabold uppercase">
                                  Ulangan
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="text-[11px] bg-amber-50 border border-amber-300 rounded-xl p-3 text-slate-700">
                <strong>Catatan Rasmi:</strong> Guru Besar (<strong>MOHD ZAHARI BIN TIBIN</strong>) dihadkan kepada <strong>1 slot Tahap 1</strong> (Tahun 1&ndash;3) dan <strong>1 slot Tahap 2</strong> (Tahun 4&ndash;6) &mdash; jumlah <strong>2 slot sahaja daripada {weeklyReliefPlan.totalWeeklySessions || 183} slot</strong>.
              </div>

              {/* Signature Footer (Aligned & Balanced Proportions) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-6 text-xs text-slate-800">
                <div className="flex flex-col items-start">
                  <div className="font-medium text-xs text-slate-600 mb-0.5">Disediakan oleh:</div>
                  <div className="w-full max-w-[215px] h-[62px] flex items-end justify-start pl-3 -mb-[6px] relative z-10">
                    {previewPenyelarasSig && (
                      <img
                        src={previewPenyelarasSig}
                        alt="Tandatangan Penyelaras"
                        className="h-[58px] w-auto max-w-[138px] object-contain object-left-bottom"
                      />
                    )}
                  </div>
                  <div className="w-full max-w-[215px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                    <div className="font-extrabold uppercase text-[11px] text-slate-900">(PN. NORADILAH BINTI RIBUT)</div>
                    <div className="text-slate-700 font-medium text-[11px]">Penyelaras G-TEPAT</div>
                    <div className="text-slate-500 text-[11px]">Sekolah Kebangsaan Kepawa</div>
                  </div>
                </div>
                <div className="flex flex-col items-start">
                  <div className="font-medium text-xs text-slate-600 mb-0.5">Disemak oleh:</div>
                  <div className="w-full max-w-[215px] h-[62px] flex items-end justify-start pl-2 -mb-[7px] relative z-10">
                    {previewPkSig && (
                      <img
                        src={previewPkSig}
                        alt="Tandatangan PK Kurikulum"
                        className="h-[56px] w-auto max-w-[144px] object-contain object-left-bottom"
                      />
                    )}
                  </div>
                  <div className="w-full max-w-[215px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                    <div className="font-extrabold uppercase text-[11px] text-slate-900">(PN. NURTITAH BINTI MEMBUAI)</div>
                    <div className="text-slate-700 font-medium text-[11px]">PK Kurikulum</div>
                    <div className="text-slate-500 text-[11px]">Sekolah Kebangsaan Kepawa</div>
                  </div>
                </div>
                <div className="flex flex-col items-start">
                  <div className="font-medium text-xs text-slate-600 mb-0.5">Disahkan oleh:</div>
                  <div className="w-full max-w-[215px] h-[62px] flex items-end justify-start pl-[26px] -mb-[8px] relative z-10">
                    {previewGbSig && (
                      <img
                        src={previewGbSig}
                        alt="Tandatangan Guru Besar"
                        className="h-[58px] w-auto max-w-[132px] object-contain object-left-bottom"
                      />
                    )}
                  </div>
                  <div className="w-full max-w-[215px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                    <div className="font-extrabold uppercase text-[11px] text-slate-900">(EN. MOHD ZAHARI BIN TIBIN)</div>
                    <div className="text-slate-700 font-medium text-[11px]">Guru Besar</div>
                    <div className="text-slate-500 text-[11px]">Sekolah Kebangsaan Kepawa</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <SignatureManagerModal
        isOpen={isSigManagerOpen}
        onClose={() => setIsSigManagerOpen(false)}
        settings={resolvedSettings}
        onShowToast={onShowToast}
        onSaved={(updated) => setSigConfig(updated)}
      />
    </div>
  );
};
