import React, { useEffect, useMemo, useState } from 'react';
import { Trophy, Printer, CheckCircle2, Clock, ArrowRight, QrCode, Users, Eye, Download, Copy, Check, Edit3, Save, X, Plus, Trash2, RotateCcw } from 'lucide-react';
import QRCode from 'qrcode';
import { SchoolLogo } from './SchoolLogo';
import { QrCodeRenderer } from './QrCodeRenderer';
import { AttendanceRecord, ClassItem, User } from '../types';
import { escapeHtml, printHtmlDocument } from '../utils/printHelper';
import { StorageService, SukanClassSchedule, SukanSlotItem } from '../services/storageService';
import { INITIAL_USERS, SUKAN_RABU_QR_CONFIG, isSukanRabuTarget } from '../data/initialData';
import { getLocalDateString } from '../utils/attendanceTiming';
import { resolveSignatureSrc } from '../utils/signatureStorage';

interface SukanViewProps {
  classes?: ClassItem[];
  users?: User[];
  records?: AttendanceRecord[];
  onOpenQrModal?: (className: string, qrPayload: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

interface ClassScheduleData {
  kelas: string;
  darjah: number;
  guruKelas: string;
  slots: Array<{
    slotNum: string;
    masa: string;
    subjek: string;
    guru: string;
    selari?: string;
    isKokum?: boolean;
    isRehat?: boolean;
  }>;
}

export const SukanView: React.FC<SukanViewProps> = ({
  classes = [],
  users = [],
  records = [],
  onOpenQrModal,
  onShowToast
}) => {
  const [selectedDarjah, setSelectedDarjah] = useState<number>(1);
  const [isCopiedQr, setIsCopiedQr] = useState(false);
  const [scheduleOverrides, setScheduleOverrides] = useState<Record<string, SukanClassSchedule>>(
    () => StorageService.getSukanScheduleOverrides() || {}
  );
  const [isEditing, setIsEditing] = useState(false);
  const [draftSchedule, setDraftSchedule] = useState<SukanClassSchedule | null>(null);

  useEffect(() => {
    const syncOverrides = () => {
      setScheduleOverrides(StorageService.getSukanScheduleOverrides() || {});
    };
    window.addEventListener('gtepat-sukan-updated', syncOverrides);
    window.addEventListener('storage', syncOverrides);
    return () => {
      window.removeEventListener('gtepat-sukan-updated', syncOverrides);
      window.removeEventListener('storage', syncOverrides);
    };
  }, []);

  const activeDutyUsers = useMemo(() => {
    return users && users.length > 0 ? users : INITIAL_USERS;
  }, [users]);

  const sukanQrPayload = useMemo(() => {
    let origin = window.location.origin;
    if (origin.includes('aistudio.google.com') || origin.includes('localhost')) {
      origin = 'https://g-tepat.netlify.app';
    }
    return `${origin}/?scan=${encodeURIComponent(SUKAN_RABU_QR_CONFIG.scanParam)}`;
  }, []);

  const todayStr = getLocalDateString();
  const sukanTodayScans = useMemo(() => {
    return records.filter(
      (r) => r.tarikh === todayStr && (isSukanRabuTarget(r.kelas) || r.subjek.toUpperCase().includes('KOKURIKULUM'))
    );
  }, [records, todayStr]);

  const getGuruKelas = (darjah: number, fallback: string) =>
    classes.find(c => c.darjah === darjah)?.guru_kelas || fallback;

  const handleDownloadSukanQr = async () => {
    try {
      const dataUrl = await QRCode.toDataURL(sukanQrPayload, {
        width: 1200,
        margin: 3,
        color: { dark: '#064e3b', light: '#ffffff' },
        errorCorrectionLevel: 'H'
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'POSTER_QR_SUKAN_PERMAINAN_RABU_SK_KEPAWA_2027.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onShowToast('Gambar PNG HD Kod QR Sukan & Permainan berjaya dimuat turun!', 'success');
    } catch {
      onShowToast('Gagal memuat turun gambar QR.', 'error');
    }
  };

  const sukanData: Record<number, ClassScheduleData> = {
    1: {
      kelas: '1 JINGGA',
      darjah: 1,
      guruKelas: getGuruKelas(1, 'NORADILAH BINTI RIBUT'),
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3 (W1)', masa: '08.00 - 08.30 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 4 (W2)', masa: '08.30 - 09.00 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 5 (W3)', masa: '09.00 - 09.30 pagi', subjek: 'Tasmik (TSM)', guru: 'NORADILAH BINTI RIBUT (NBR)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6 (W4)', masa: '09.50 - 10.20 pagi', subjek: 'Tasmik (TSM)', guru: 'NORADILAH BINTI RIBUT (NBR)' },
        { slotNum: 'Slot 7 (W5)', masa: '10.20 - 10.50 pagi', subjek: 'Matematik (MT)', guru: 'NOORLIANA ERDENAA BINTI MUSNIN (NEM)' },
        { slotNum: 'Slot 8 (W6)', masa: '10.50 - 11.20 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN (RNM)' },
        { slotNum: 'Slot 9 (W7)', masa: '11.20 - 11.50 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN (RNM)' },
        { slotNum: 'Slot 10 (W8)', masa: '11.50 - 12.20 tengah hari', subjek: 'Bahasa Melayu (BM)', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN (RNM)' },
        { slotNum: 'Slot 11 (W9)', masa: '12.20 - 12.50 tengah hari', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'NORADILAH BINTI RIBUT (NBR)' }
      ]
    },
    2: {
      kelas: '2 BIRU',
      darjah: 2,
      guruKelas: getGuruKelas(2, 'ASNAH BINTI MD DANIL'),
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3 (W1)', masa: '08.00 - 08.30 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'NURTITAH BINTI MEMBUAI (NTM)', selari: '+BM-PEM (SARIPAH BINTI OMAR)' },
        { slotNum: 'Slot 4 (W2)', masa: '08.30 - 09.00 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'NURTITAH BINTI MEMBUAI (NTM)', selari: '+BM-PEM (SARIPAH BINTI OMAR)' },
        { slotNum: 'Slot 5 (W3)', masa: '09.00 - 09.30 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'NURTITAH BINTI MEMBUAI (NTM)', selari: '+BM-PEM (SARIPAH BINTI OMAR)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6 (W4)', masa: '09.50 - 10.20 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 7 (W5)', masa: '10.20 - 10.50 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 8 (W6)', masa: '10.50 - 11.20 pagi', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'NORADILAH BINTI RIBUT (NBR)' },
        { slotNum: 'Slot 9 (W7)', masa: '11.20 - 11.50 pagi', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'NORADILAH BINTI RIBUT (NBR)' },
        { slotNum: 'Slot 10 (W8)', masa: '11.50 - 12.20 tengah hari', subjek: 'Pendidikan Seni Visual (PSV)', guru: 'NORMAWATI BINTI ISMAIL (NWI)' },
        { slotNum: 'Slot 11 (W9)', masa: '12.20 - 12.50 tengah hari', subjek: 'Matematik (MT)', guru: 'NOORLIANA ERDENAA BINTI MUSNIN (NEM)', selari: '+MT-PEM (SARIPAH BINTI OMAR)' },
        { slotNum: 'Slot 12 (W10)', masa: '12.50 - 01.20 petang', subjek: 'Matematik (MT)', guru: 'NOORLIANA ERDENAA BINTI MUSNIN (NEM)', selari: '+MT-PEM (SARIPAH BINTI OMAR)' }
      ]
    },
    3: {
      kelas: '3 UNGU',
      darjah: 3,
      guruKelas: getGuruKelas(3, 'NORMAWATI BINTI ISMAIL'),
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3 (W1)', masa: '08.00 - 08.30 pagi', subjek: 'Pendidikan Jasmani (PJ)', guru: 'MOHD ZAHARI BIN TIBIN (MZT)' },
        { slotNum: 'Slot 4 (W2)', masa: '08.30 - 09.00 pagi', subjek: 'Pendidikan Jasmani (PJ)', guru: 'MOHD ZAHARI BIN TIBIN (MZT)' },
        { slotNum: 'Slot 5 (W3)', masa: '09.00 - 09.30 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN (RNM)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6 (W4)', masa: '09.50 - 10.20 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN (RNM)' },
        { slotNum: 'Slot 7 (W5)', masa: '10.20 - 10.50 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN (RNM)' },
        { slotNum: 'Slot 8 (W6)', masa: '10.50 - 11.20 pagi', subjek: 'Matematik (MT)', guru: 'NURTITAH BINTI MEMBUAI (NTM)' },
        { slotNum: 'Slot 9 (W7)', masa: '11.20 - 11.50 pagi', subjek: 'Matematik (MT)', guru: 'NURTITAH BINTI MEMBUAI (NTM)' },
        { slotNum: 'Slot 10 (W8)', masa: '11.50 - 12.20 tengah hari', subjek: 'Sains (SN)', guru: 'MIMI NUR SHAHERA BINTI HAMINUS (MNH)' },
        { slotNum: 'Slot 11 (W9)', masa: '12.20 - 12.50 tengah hari', subjek: 'Bahasa Inggeris (BI)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' },
        { slotNum: 'Slot 12 (W10)', masa: '12.50 - 01.20 petang', subjek: 'Bahasa Inggeris (BI)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' }
      ]
    },
    4: {
      kelas: '4 HIJAU',
      darjah: 4,
      guruKelas: getGuruKelas(4, 'ROHIDAH @ NORIDAH BINTI MASLIN'),
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3 (W1)', masa: '08.00 - 08.30 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)' },
        { slotNum: 'Slot 4 (W2)', masa: '08.30 - 09.00 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)' },
        { slotNum: 'Slot 5 (W3)', masa: '09.00 - 09.30 pagi', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'FAIRUZ @ SITI FAIRUZ BINTI ABD RAHMAN (SFR)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6 (W4)', masa: '09.50 - 10.20 pagi', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'FAIRUZ @ SITI FAIRUZ BINTI ABD RAHMAN (SFR)' },
        { slotNum: 'Slot 7 (W5)', masa: '10.20 - 10.50 pagi', subjek: 'Pendidikan Seni Visual (PSV)', guru: 'NORMAWATI BINTI ISMAIL (NWI)' },
        { slotNum: 'Slot 8 (W6)', masa: '10.50 - 11.20 pagi', subjek: 'Sejarah (SEJ)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' },
        { slotNum: 'Slot 9 (W7)', masa: '11.20 - 11.50 pagi', subjek: 'Sejarah (SEJ)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' },
        { slotNum: 'Slot 10 (W8)', masa: '11.50 - 12.20 tengah hari', subjek: 'Sains (SN)', guru: 'NOORLIANA ERDENAA BINTI MUSNIN (NEM)' },
        { slotNum: 'Slot 11 (W9)', masa: '12.20 - 12.50 tengah hari', subjek: 'Bahasa Inggeris (BI)', guru: 'KHAYSAR BIN MOHAMAD NOOR (KMN)' },
        { slotNum: 'Slot 12 (W10)', masa: '12.50 - 01.20 petang', subjek: 'Bahasa Inggeris (BI)', guru: 'KHAYSAR BIN MOHAMAD NOOR (KMN)' }
      ]
    },
    5: {
      kelas: '5 KUNING',
      darjah: 5,
      guruKelas: getGuruKelas(5, 'DAYANG SABARIAH @ MILAH BINTI JOAS'),
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3 (W1)', masa: '08.00 - 08.30 pagi', subjek: 'Bahasa Arab (BA)', guru: 'NORMAWATI BINTI ISMAIL (NWI)' },
        { slotNum: 'Slot 4 (W2)', masa: '08.30 - 09.00 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' },
        { slotNum: 'Slot 5 (W3)', masa: '09.00 - 09.30 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6 (W4)', masa: '09.50 - 10.20 pagi', subjek: 'Matematik (MT)', guru: 'MIMI NUR SHAHERA BINTI HAMINUS (MNH)' },
        { slotNum: 'Slot 7 (W5)', masa: '10.20 - 10.50 pagi', subjek: 'Matematik (MT)', guru: 'MIMI NUR SHAHERA BINTI HAMINUS (MNH)', selari: '+MT-BIM (SARIPAH BINTI OMAR)' },
        { slotNum: 'Slot 8 (W6)', masa: '10.50 - 11.20 pagi', subjek: 'Tasmik (TSM)', guru: 'FAIRUZ @ SITI FAIRUZ BINTI ABD RAHMAN (SFR)' },
        { slotNum: 'Slot 9 (W7)', masa: '11.20 - 11.50 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)', selari: '+BM-BIM (SARIPAH BINTI OMAR)' },
        { slotNum: 'Slot 10 (W8)', masa: '11.50 - 12.20 tengah hari', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)' },
        { slotNum: 'Slot 11 (W9)', masa: '12.20 - 12.50 tengah hari', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'FAIRUZ @ SITI FAIRUZ BINTI ABD RAHMAN (SFR)' },
        { slotNum: 'Slot 12 (W10)', masa: '12.50 - 01.20 petang', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'FAIRUZ @ SITI FAIRUZ BINTI ABD RAHMAN (SFR)' }
      ]
    },
    6: {
      kelas: '6 MERAH',
      darjah: 6,
      guruKelas: getGuruKelas(6, 'NORLIANA E BINTI MUSNIN'),
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3 (W1)', masa: '08.00 - 08.30 pagi', subjek: 'Pendidikan Seni Visual (PSV)', guru: 'MIMI NUR SHAHERA BINTI HAMINUS (MNH)' },
        { slotNum: 'Slot 4 (W2)', masa: '08.30 - 09.00 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'KHAYSAR BIN MOHAMAD NOOR (KMN)' },
        { slotNum: 'Slot 5 (W3)', masa: '09.00 - 09.30 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'KHAYSAR BIN MOHAMAD NOOR (KMN)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6 (W4)', masa: '09.50 - 10.20 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)' },
        { slotNum: 'Slot 7 (W5)', masa: '10.20 - 10.50 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)' },
        { slotNum: 'Slot 8 (W6)', masa: '10.50 - 11.20 pagi', subjek: 'Reka Bentuk & Teknologi (RBT)', guru: 'NOORLIANA ERDENAA BINTI MUSNIN (NEM)' },
        { slotNum: 'Slot 9 (W7)', masa: '11.20 - 11.50 pagi', subjek: 'Sains (SN)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 10 (W8)', masa: '11.50 - 12.20 tengah hari', subjek: 'Sains (SN)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 11 (W9)', masa: '12.20 - 12.50 tengah hari', subjek: 'Bahasa Arab (BA)', guru: 'NORMAWATI BINTI ISMAIL (NWI)' },
        { slotNum: 'Slot 12 (W10)', masa: '12.50 - 01.20 petang', subjek: 'Bahasa Arab (BA)', guru: 'NORMAWATI BINTI ISMAIL (NWI)' }
      ]
    }
  };

  const mergedSukanData: Record<number, ClassScheduleData> = {
    1: scheduleOverrides['1'] || sukanData[1],
    2: scheduleOverrides['2'] || sukanData[2],
    3: scheduleOverrides['3'] || sukanData[3],
    4: scheduleOverrides['4'] || sukanData[4],
    5: scheduleOverrides['5'] || sukanData[5],
    6: scheduleOverrides['6'] || sukanData[6]
  };

  const currentSchedule = mergedSukanData[selectedDarjah];
  const hasCustomOverride = Boolean(scheduleOverrides[String(selectedDarjah)]);

  const handleStartEdit = () => {
    setDraftSchedule({
      ...currentSchedule,
      slots: currentSchedule.slots.map(s => ({ ...s }))
    });
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraftSchedule(null);
    setIsEditing(false);
  };

  const handleDraftSlotChange = (idx: number, field: keyof SukanSlotItem, value: string | boolean) => {
    setDraftSchedule(prev => {
      if (!prev) return prev;
      const nextSlots = prev.slots.map((slot, i) => (i === idx ? { ...slot, [field]: value } : slot));
      return { ...prev, slots: nextSlots };
    });
  };

  const handleAddDraftSlot = () => {
    setDraftSchedule(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        slots: [
          ...prev.slots,
          { slotNum: `Slot ${prev.slots.length + 1}`, masa: '01.20 - 01.50 petang', subjek: '', guru: '', selari: '' }
        ]
      };
    });
  };

  const handleRemoveDraftSlot = (idx: number) => {
    setDraftSchedule(prev => {
      if (!prev) return prev;
      if (prev.slots.length <= 1) return prev;
      return { ...prev, slots: prev.slots.filter((_, i) => i !== idx) };
    });
  };

  const handleSaveEdit = () => {
    if (!draftSchedule) return;
    const cleanedSlots = draftSchedule.slots.map(s => ({
      ...s,
      slotNum: s.slotNum.trim() || 'Slot',
      masa: s.masa.trim() || '-',
      subjek: s.subjek.trim() || '-',
      guru: s.guru.trim() || '-',
      selari: s.selari?.trim() || undefined
    }));
    const updatedClass: SukanClassSchedule = {
      ...draftSchedule,
      guruKelas: draftSchedule.guruKelas.trim() || currentSchedule.guruKelas,
      slots: cleanedSlots
    };
    const nextOverrides = { ...scheduleOverrides, [String(selectedDarjah)]: updatedClass };
    setScheduleOverrides(nextOverrides);
    StorageService.saveSukanScheduleOverrides(nextOverrides, true);
    setIsEditing(false);
    setDraftSchedule(null);
    onShowToast(`Jadual Rabu ${updatedClass.kelas} berjaya disimpan & disegerak!`, 'success');
  };

  const handleResetClassSchedule = () => {
    const nextOverrides = { ...scheduleOverrides };
    delete nextOverrides[String(selectedDarjah)];
    setScheduleOverrides(nextOverrides);
    StorageService.saveSukanScheduleOverrides(nextOverrides, true);
    setIsEditing(false);
    setDraftSchedule(null);
    onShowToast(`Jadual Rabu Tahun ${selectedDarjah} dipulihkan kepada lalai.`, 'info');
  };

  const buildScheduleHtml = (schedulesToPrint: ClassScheduleData[]) => {
    const customLogo = StorageService.getCustomLogo();
    const sigPenyelarasSrc = resolveSignatureSrc('penyelaras', undefined, true);
    const sigPkSrc = resolveSignatureSrc('pk_kurikulum', undefined, true);
    const sigGbSrc = resolveSignatureSrc('guru_besar', undefined, true);
    const pages = schedulesToPrint.map((sched, idx) => {
      const pdpEndLabel = sched.darjah === 1 ? '12.50 petang' : '01.20 petang';
      const rows = sched.slots.map(slot => `
        <tr class="${slot.isKokum ? 'kokum-row' : slot.isRehat ? 'rehat-row' : ''}">
          <td style="font-weight:800;white-space:nowrap;">${escapeHtml(slot.slotNum)}</td>
          <td style="white-space:nowrap;">${escapeHtml(slot.masa)}</td>
          <td style="font-weight:700;">${escapeHtml(slot.subjek)}</td>
          <td>${escapeHtml(slot.guru)}</td>
          <td>${escapeHtml(slot.selari || '—')}</td>
        </tr>
      `).join('');

      return `
        <div class="page ${idx < schedulesToPrint.length - 1 ? 'page-break' : ''}">
          <div class="header">
            ${customLogo ? `<img src="${customLogo}" class="logo" alt="Logo" />` : `<div class="logo-badge">SKK</div>`}
            <div>
              <div class="kpm">KEMENTERIAN PENDIDIKAN MALAYSIA · SIRI 1/2027</div>
              <h1>SEKOLAH KEBANGSAAN KEPAWA, BEAUFORT (XBA6019)</h1>
              <div class="sub">JADUAL WAKTU SUKAN &amp; PERMAINAN / KOKURIKULUM HARI RABU · TAHUN ${sched.darjah} (${escapeHtml(sched.kelas)})</div>
            </div>
            <div class="meta-right">
              <div><strong>Kokurikulum:</strong> 07.00 – 08.00 pagi</div>
              <div><strong>PdP Rabu:</strong> 08.00 pagi – ${pdpEndLabel}</div>
              <div><strong>Guru Kelas:</strong> ${escapeHtml(sched.guruKelas)}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width:14%;">Slot Anjakan</th>
                <th style="width:16%;">Masa</th>
                <th style="width:27%;">Mata Pelajaran</th>
                <th style="width:23%;">Guru Mata Pelajaran</th>
                <th style="width:20%;">Selari / Pemulihan / Lokasi</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>

          <div class="duty-strip">
            <strong>GURU BERTANGGUNGJAWAB &amp; BERTUGAS (07.00 – 08.00 PAGI):</strong>
            ${activeDutyUsers.map((u, i) => `${i + 1}. ${escapeHtml(u.nama)}`).join(' &bull; ')}
          </div>

          <div class="signs">
            <div class="sig-col">
              <div class="sig-label">Disediakan oleh:</div>
              <div class="sig-img-wrap">${sigPenyelarasSrc ? `<img src="${sigPenyelarasSrc}" class="sig-img sig-img-penyelaras" alt="Tandatangan Penyelaras" />` : ''}</div>
              <div class="sig-line">
                <div>(PN. NORADILAH BINTI RIBUT)</div>
                <div class="sig-role">Penyelaras G-TEPAT</div>
                <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
              </div>
            </div>
            <div class="sig-col">
              <div class="sig-label">Disemak oleh:</div>
              <div class="sig-img-wrap sig-wrap-pk">${sigPkSrc ? `<img src="${sigPkSrc}" class="sig-img sig-img-pk" alt="Tandatangan PK Kurikulum" />` : ''}</div>
              <div class="sig-line">
                <div>(PN. NURTITAH BINTI MEMBUAI)</div>
                <div class="sig-role">PK Kurikulum</div>
                <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
              </div>
            </div>
            <div class="sig-col">
              <div class="sig-label">Disahkan oleh:</div>
              <div class="sig-img-wrap sig-wrap-gb">${sigGbSrc ? `<img src="${sigGbSrc}" class="sig-img sig-img-gb" alt="Tandatangan Guru Besar" />` : ''}</div>
              <div class="sig-line">
                <div>(EN. MOHD ZAHARI BIN TIBIN)</div>
                <div class="sig-role">Guru Besar</div>
                <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    return `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8" />
  <title>Jadual Sukan &amp; Kokurikulum Rabu SK Kepawa 2027</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; font-size: 10.5px; }
    .page-break { page-break-after: always; }
    .header { display: flex; align-items: center; gap: 12px; border-bottom: 3px solid #6e0c1f; padding-bottom: 8px; margin-bottom: 10px; }
    .logo { width: 46px; height: 46px; object-fit: contain; }
    .logo-badge { width: 44px; height: 44px; border-radius: 10px; background: #4f0917; color: #fbbf24; display: flex; align-items: center; justify-content: center; font-weight: 900; }
    .kpm { font-size: 9px; font-weight: 800; color: #6e0c1f; }
    .header h1 { margin: 2px 0; font-size: 14px; font-weight: 900; }
    .sub { font-size: 11px; font-weight: 800; color: #1e293b; }
    .meta-right { margin-left: auto; text-align: right; font-size: 10px; line-height: 1.45; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #94a3b8; padding: 5px 7px; text-align: left; }
    th { background: #0f172a; color: #fff; font-size: 9.5px; text-transform: uppercase; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .kokum-row td { background: #fef3c7; font-weight: 700; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .rehat-row td { background: #fffbeb; font-weight: 800; color: #92400e; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .duty-strip { margin-top: 8px; padding: 6px 8px; border: 1px solid #065f46; background: #ecfdf5; border-radius: 6px; font-size: 9px; line-height: 1.45; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .signs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; margin-top: 14px; font-size: 9px; break-inside: avoid; }
    .sig-col { display: flex; flex-direction: column; align-items: flex-start; }
    .sig-label { color: #475569; margin-bottom: 2px; font-weight: 500; }
    .sig-img-wrap { width: 100%; max-width: 190px; height: 56px; display: flex; align-items: flex-end; justify-content: flex-start; padding-left: 8px; margin-bottom: -5px; position: relative; z-index: 2; }
    .sig-wrap-pk { padding-left: 6px; margin-bottom: -6px; }
    .sig-wrap-gb { padding-left: 21px; margin-bottom: -7px; }
    .sig-img { width: auto; object-fit: contain; object-position: left bottom; }
    .sig-img-penyelaras { height: 53px; max-width: 126px; }
    .sig-img-pk { height: 51px; max-width: 132px; }
    .sig-img-gb { height: 53px; max-width: 122px; }
    .sig-line { width: 100%; max-width: 190px; border-top: 1.4px solid #0f172a; padding-top: 4px; font-weight: 800; font-size: 8.6px; }
    .sig-role { color: #334155; font-weight: 600; font-size: 8.1px; margin-top: 1px; }
    .sig-school { color: #64748b; font-weight: 500; font-size: 7.8px; margin-top: 1px; }
  </style>
</head>
<body>${pages}</body>
</html>`;
  };

  const handlePrint = () => {
    printHtmlDocument(buildScheduleHtml([currentSchedule]), {
      onError: () => onShowToast('Pelayar menyekat dialog cetak terus.', 'warning')
    });
    onShowToast(`Membuka cetakan Jadual Rabu (${currentSchedule.kelas})...`, 'success');
  };

  const handlePrintAll = () => {
    const allSchedules = [1, 2, 3, 4, 5, 6].map(d => mergedSukanData[d]);
    printHtmlDocument(buildScheduleHtml(allSchedules), {
      onError: () => onShowToast('Pelayar menyekat dialog cetak terus.', 'warning')
    });
    onShowToast('Membuka cetakan Jadual Sukan & Kokum Rabu (Tahun 1 – 6)...', 'success');
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#240509] via-[#3a0a12] to-[#4d0d18] rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-amber-500/30 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400/40 p-2 flex items-center justify-center shadow-lg">
              <SchoolLogo className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-3 py-0.5 rounded-full bg-amber-400 text-[#240509] text-[10px] font-black tracking-wider uppercase shadow">
                  SESI 2027 • HARI RABU
                </span>
                <span className="px-3 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-black tracking-wider uppercase flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  KOKUM 7.00 - 8.00 AM
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-amber-300 tracking-tight">
                JADUAL SUKAN & PERMAINAN & KOKURIKULUM RABU
              </h1>
              <p className="text-xs text-amber-100/80 mt-1 font-medium">
                Sekolah Kebangsaan Kepawa, Beaufort • Penyelaras: Pn. Noradilah Binti Ribut
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 text-[#240509] font-black text-xs shadow-lg hover:from-amber-300 hover:to-amber-400 transition cursor-pointer active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Kelas Ini</span>
            </button>
            <button
              type="button"
              onClick={handlePrintAll}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#1b0307] hover:bg-[#32070f] text-amber-200 border border-amber-400/40 font-black text-xs shadow-lg transition cursor-pointer active:scale-95"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Cetak Semua (Thn 1–6)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Darjah Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-[#2a060d] p-2 rounded-2xl border border-amber-500/25">
        {[
          { darjah: 1, label: 'Tahun 1 (1 Jingga)' },
          { darjah: 2, label: 'Tahun 2 (2 Biru)' },
          { darjah: 3, label: 'Tahun 3 (3 Ungu)' },
          { darjah: 4, label: 'Tahun 4 (4 Hijau)' },
          { darjah: 5, label: 'Tahun 5 (5 Kuning)' },
          { darjah: 6, label: 'Tahun 6 (6 Merah)' },
        ].map(item => (
          <button
            key={item.darjah}
            onClick={() => {
              if (isEditing) {
                setIsEditing(false);
                setDraftSchedule(null);
              }
              setSelectedDarjah(item.darjah);
            }}
            className={`flex-1 min-w-[140px] px-4 py-3 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-2 ${
              selectedDarjah === item.darjah
                ? 'bg-amber-400 text-[#240509] shadow-md border border-amber-200'
                : 'text-amber-200/80 hover:bg-[#3d0b13] hover:text-white'
            }`}
          >
            <Trophy className={`w-4 h-4 ${selectedDarjah === item.darjah ? 'text-[#240509]' : 'text-amber-400'}`} />
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Schedule Table Card */}
      <div className="bg-[#240509] rounded-3xl border border-amber-500/30 overflow-hidden shadow-2xl">
        <div className="p-5 border-b border-amber-500/20 bg-[#2d070e] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-amber-400 font-bold uppercase tracking-wider">Jadual Induk Sukan & PdP Rabu</span>
              <span className="text-[10px] bg-amber-400/20 text-amber-300 px-2 py-0.5 rounded-full font-black border border-amber-400/30">
                {currentSchedule.kelas}
              </span>
            </div>
            <h2 className="text-lg font-black text-white mt-0.5">
              Perjumpaan Kokurikulum (7.00 - 8.00 Pagi) & Terus PdP Hari Rabu
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 text-xs text-amber-200/90 bg-[#1b0307] px-3.5 py-2 rounded-xl border border-amber-500/20">
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Guru Kelas: </span>
              {isEditing && draftSchedule ? (
                <input
                  type="text"
                  value={draftSchedule.guruKelas}
                  onChange={(e) => setDraftSchedule({ ...draftSchedule, guruKelas: e.target.value })}
                  className="bg-[#2d070e] border border-amber-400/50 rounded-lg px-2 py-0.5 text-white font-bold text-xs w-52 focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
              ) : (
                <strong className="text-white">{currentSchedule.guruKelas}</strong>
              )}
            </div>

            {!isEditing ? (
              <>
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#240509] text-xs font-black cursor-pointer transition active:scale-95"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Sunting Jadual</span>
                </button>
                {hasCustomOverride && (
                  <button
                    type="button"
                    onClick={handleResetClassSchedule}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-200 border border-rose-500/40 text-xs font-bold cursor-pointer transition"
                    title="Pulihkan jadual kelas ini kepada tetapan asal"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Lalai</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleAddDraftSlot}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/40 text-xs font-bold cursor-pointer transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Slot</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#052e22] text-xs font-black cursor-pointer transition active:scale-95"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan</span>
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-100 border border-white/15 text-xs font-bold cursor-pointer transition"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Batal</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Kokum Special Highlight Box */}
        <div className="m-4 p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#3a0a12] to-amber-500/10 border border-amber-400/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-[#240509] flex items-center justify-center font-black text-lg shadow-md">
              07
            </div>
            <div>
              <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest">Aktiviti Kokurikulum Wajib • PdP Mula 8.00 Pagi</span>
              <h3 className="text-sm sm:text-base font-black text-white">Slot 1 &amp; 2 (7.00 - 8.00 Pagi): Unit Kokurikulum (Sukan &amp; Permainan / Badan Beruniform)</h3>
              <p className="text-xs text-amber-100/80 mt-0.5">Tapak Perhimpunan / Padang • Dikendalikan oleh Semua Guru (Imbasan QR PdP W1 bermula jam 8.00 pagi hingga {currentSchedule.darjah === 1 ? '12.50 petang' : '1.20 petang'})</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            PdP Disambung 08:00 PG – {currentSchedule.darjah === 1 ? '12:50 PTG' : '01:20 PTG'}
          </span>
        </div>

        {/* Dedicated QR Code & All 13 Duty Teachers Panel for Sukan & Permainan Wednesday 7.00 - 8.00 AM */}
        <div className="mx-4 mb-4 p-5 rounded-2xl bg-gradient-to-br from-[#052e22] via-[#064e3b] to-[#1b0307] border border-emerald-400/40 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-4 flex flex-col items-center justify-center bg-white rounded-2xl p-4 text-center border-2 border-amber-400 shadow-lg">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-900 text-amber-200 text-[10px] font-black uppercase tracking-wider mb-2 flex items-center gap-1">
              <QrCode className="w-3 h-3" /> KOD QR SUKAN RABU
            </span>
            <QrCodeRenderer
              value={sukanQrPayload}
              size={168}
              fgColor="#064e3b"
              className="mx-auto bg-white p-1 rounded-xl"
            />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(sukanQrPayload);
                setIsCopiedQr(true);
                onShowToast('Pautan Kod QR Sukan & Permainan disalin!', 'success');
                setTimeout(() => setIsCopiedQr(false), 2000);
              }}
              className="mt-2.5 text-[10px] font-mono font-bold text-slate-800 bg-emerald-50 hover:bg-emerald-100 py-1 px-2.5 rounded-lg border border-emerald-300 flex items-center justify-center gap-1 max-w-[220px] truncate cursor-pointer"
            >
              {isCopiedQr ? <Check className="w-3 h-3 text-emerald-700 shrink-0" /> : <Copy className="w-3 h-3 text-emerald-700 shrink-0" />}
              <span className="truncate">{isCopiedQr ? 'Tersalin!' : sukanQrPayload}</span>
            </button>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 w-full">
              {onOpenQrModal && (
                <button
                  type="button"
                  onClick={() => onOpenQrModal(SUKAN_RABU_QR_CONFIG.nama, sukanQrPayload)}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-amber-300" />
                  <span>Poster Penuh</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleDownloadSukanQr}
                className="flex-1 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#240509] text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PNG HD</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-black text-amber-300 uppercase tracking-widest flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-300" />
                  <span>GURU BERTANGGUNGJAWAB &amp; BERTUGAS (RABU 07.00 – 08.00 PAGI)</span>
                </div>
                <h4 className="text-base font-black text-white mt-0.5">
                  Semua Guru SK Kepawa ({activeDutyUsers.length}/{activeDutyUsers.length} Guru Bertugas)
                </h4>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 text-[11px] font-black">
                Imbasan Sukan Hari Ini: {sukanTodayScans.length} / {activeDutyUsers.length} Guru
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {activeDutyUsers.map((u, idx) => {
                const hasScanned = sukanTodayScans.some(
                  (r) => r.guru.trim().toLowerCase() === u.nama.trim().toLowerCase()
                );
                const roleLabel =
                  u.role === 'admin'
                    ? 'Guru Besar'
                    : u.role === 'pentadbir'
                      ? 'PK Kurikulum'
                      : u.role === 'penyelaras'
                        ? 'Penyelaras'
                        : 'Guru Bertugas';

                return (
                  <div
                    key={u.id}
                    className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                      hasScanned
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-white'
                        : 'bg-black/30 border-emerald-400/25 text-emerald-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">
                        {idx + 1}. {u.nama}
                      </div>
                      <div className="text-[10px] text-amber-200/85 font-semibold">
                        {roleLabel} • 07.00–08.00 PG
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase shrink-0 ${
                        hasScanned
                          ? 'bg-emerald-400 text-[#052e22]'
                          : 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                      }`}
                    >
                      {hasScanned ? 'Hadir' : 'Bertugas'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Table view */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#1b0307] border-b border-amber-500/30 text-amber-300 text-[11px] font-black uppercase tracking-wider">
                <th className="p-4">Slot Masa</th>
                <th className="p-4">Masa PdP</th>
                <th className="p-4">Mata Pelajaran</th>
                <th className="p-4">Guru Mata Pelajaran</th>
                <th className="p-4">Selari / Pemulihan / Catatan</th>
                {isEditing && <th className="p-4 text-center">Tindakan</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-500/15 text-xs text-amber-100">
              {(isEditing && draftSchedule ? draftSchedule.slots : currentSchedule.slots).map((slot, index) => (
                <tr 
                  key={index}
                  className={`transition hover:bg-amber-500/5 ${
                    slot.isKokum ? 'bg-amber-500/10 font-bold' :
                    slot.isRehat ? 'bg-amber-900/30 text-amber-300 font-bold' : ''
                  }`}
                >
                  {isEditing ? (
                    <>
                      <td className="p-2.5 align-top">
                        <input
                          type="text"
                          value={slot.slotNum}
                          onChange={(e) => handleDraftSlotChange(index, 'slotNum', e.target.value)}
                          className="w-28 bg-[#1b0307] border border-amber-500/30 rounded-lg px-2 py-1.5 text-amber-200 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                        />
                        <div className="mt-1.5 flex items-center gap-2 text-[10px] text-amber-200/80">
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(slot.isKokum)}
                              onChange={(e) => handleDraftSlotChange(index, 'isKokum', e.target.checked)}
                              className="accent-amber-400"
                            />
                            Kokum
                          </label>
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(slot.isRehat)}
                              onChange={(e) => handleDraftSlotChange(index, 'isRehat', e.target.checked)}
                              className="accent-amber-400"
                            />
                            Rehat
                          </label>
                        </div>
                      </td>
                      <td className="p-2.5 align-top">
                        <input
                          type="text"
                          value={slot.masa}
                          onChange={(e) => handleDraftSlotChange(index, 'masa', e.target.value)}
                          className="w-40 bg-[#1b0307] border border-amber-500/30 rounded-lg px-2 py-1.5 text-white text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                        />
                      </td>
                      <td className="p-2.5 align-top">
                        <input
                          type="text"
                          value={slot.subjek}
                          onChange={(e) => handleDraftSlotChange(index, 'subjek', e.target.value)}
                          className="w-full min-w-[180px] bg-[#1b0307] border border-amber-500/30 rounded-lg px-2 py-1.5 text-white font-semibold text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                        />
                      </td>
                      <td className="p-2.5 align-top">
                        <input
                          type="text"
                          value={slot.guru}
                          onChange={(e) => handleDraftSlotChange(index, 'guru', e.target.value)}
                          className="w-full min-w-[180px] bg-[#1b0307] border border-amber-500/30 rounded-lg px-2 py-1.5 text-amber-100 text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                        />
                      </td>
                      <td className="p-2.5 align-top">
                        <input
                          type="text"
                          value={slot.selari || ''}
                          placeholder="Tiada"
                          onChange={(e) => handleDraftSlotChange(index, 'selari', e.target.value)}
                          className="w-full min-w-[140px] bg-[#1b0307] border border-amber-500/30 rounded-lg px-2 py-1.5 text-amber-200 text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                        />
                      </td>
                      <td className="p-2.5 align-top text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveDraftSlot(index)}
                          className="p-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-500/30 cursor-pointer transition"
                          title="Padam slot ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="p-4 font-black whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-lg ${slot.isKokum ? 'bg-amber-400 text-[#240509]' : slot.isRehat ? 'bg-amber-600/40 text-amber-200' : 'bg-[#1b0307] text-amber-300 border border-amber-500/30'}`}>
                          {slot.slotNum}
                        </span>
                      </td>
                      <td className="p-4 whitespace-nowrap font-medium text-amber-200/90">
                        {slot.masa}
                      </td>
                      <td className="p-4">
                        <span className={`font-bold ${slot.isKokum ? 'text-amber-300 text-sm' : slot.isRehat ? 'text-amber-400 uppercase tracking-widest' : 'text-white'}`}>
                          {slot.subjek}
                        </span>
                      </td>
                      <td className="p-4 font-medium text-amber-100/90">
                        {slot.guru}
                      </td>
                      <td className="p-4">
                        {slot.selari ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/10 text-amber-300 border border-amber-400/30 text-[11px] font-bold">
                            <ArrowRight className="w-3 h-3 text-amber-400" />
                            {slot.selari}
                          </span>
                        ) : (
                          <span className="text-amber-400/40">—</span>
                        )}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer Signatures Info */}
        <div className="p-5 border-t border-amber-500/20 bg-[#1b0307] flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-amber-200/80 font-medium">
          <div>
            <strong className="text-white">Disediakan oleh:</strong> Noradilah Binti Ribut (Penyelaras)
          </div>
          <div>
            <strong className="text-white">Disemak oleh:</strong> Nurtitah Binti Membuai (PK Kurikulum)
          </div>
          <div>
            <strong className="text-white">Disahkan oleh:</strong> Mohd Zahari Bin Tibin (Guru Besar)
          </div>
        </div>
      </div>
    </div>
  );
};
