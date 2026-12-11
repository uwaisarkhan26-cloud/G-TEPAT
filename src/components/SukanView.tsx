import React, { useState } from 'react';
import { Trophy, Calendar, Users, Printer, CheckCircle2, Award, Clock, ArrowRight } from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';

interface SukanViewProps {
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

export const SukanView: React.FC<SukanViewProps> = ({ onShowToast }) => {
  const [selectedDarjah, setSelectedDarjah] = useState<number>(1);

  const sukanData: Record<number, ClassScheduleData> = {
    1: {
      kelas: '1 JINGGA',
      darjah: 1,
      guruKelas: 'NORADILAH BINTI RIBUT',
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3', masa: '08.00 - 08.30 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN (RNM)' },
        { slotNum: 'Slot 4', masa: '08.30 - 09.00 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN (RNM)' },
        { slotNum: 'Slot 5', masa: '09.00 - 09.30 pagi', subjek: 'Matematik (MT)', guru: 'NOORLIANA ERDENAA BINTI MUSNIN (NEM)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6', masa: '09.50 - 10.20 pagi', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'NORADILAH BINTI RIBUT (NBR)' },
        { slotNum: 'Slot 7', masa: '10.20 - 10.50 pagi', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'NORADILAH BINTI RIBUT (NBR)' },
        { slotNum: 'Slot 8', masa: '10.50 - 11.20 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 9', masa: '11.20 - 11.50 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 10', masa: '11.50 - 12.20 tengah hari', subjek: 'Bahasa Inggeris (BI)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 11', masa: '12.20 - 12.50 tengah hari', subjek: 'Bahasa Inggeris (BI)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 12', masa: '12.50 - 01.20 petang', subjek: 'Alam & Manusia (AM)', guru: 'NOORLIANA ERDENAA BINTI MUSNIN (NEM)', selari: '+AM (ROHIDAH @ NORIDAH BINTI MASLIN)' }
      ]
    },
    2: {
      kelas: '2 BIRU',
      darjah: 2,
      guruKelas: 'NURTITAH BINTI MEMBUAI',
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3', masa: '08.00 - 08.30 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'NURTITAH BINTI MEMBUAI (NTM)', selari: '+BM-PEM (SARIPAH BINTI OMAR)' },
        { slotNum: 'Slot 4', masa: '08.30 - 09.00 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 5', masa: '09.00 - 09.30 pagi', subjek: 'Pendidikan Jasmani & Kesihatan (PJPK)', guru: 'MOHD ZAHARI BIN TIBIN (MZT)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6', masa: '09.50 - 10.20 pagi', subjek: 'Pendidikan Jasmani & Kesihatan (PJPK)', guru: 'MOHD ZAHARI BIN TIBIN (MZT)' },
        { slotNum: 'Slot 7', masa: '10.20 - 10.50 pagi', subjek: 'Matematik (MT)', guru: 'NOORLIANA ERDENAA BINTI MUSNIN (NEM)', selari: '+MT-PEM (SARIPAH BINTI OMAR)' },
        { slotNum: 'Slot 8', masa: '10.50 - 11.20 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'NURTITAH BINTI MEMBUAI (NTM)' },
        { slotNum: 'Slot 9', masa: '11.20 - 11.50 pagi', subjek: 'Pendidikan Muzik (MZ)', guru: 'NORMAWATI BINTI ISMAIL (NWI)' },
        { slotNum: 'Slot 10', masa: '11.50 - 12.20 tengah hari', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'NORADILAH BINTI RIBUT (NBR)' },
        { slotNum: 'Slot 11', masa: '12.20 - 12.50 tengah hari', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'NORADILAH BINTI RIBUT (NBR)' },
        { slotNum: 'Slot 12', masa: '12.50 - 01.20 petang', subjek: 'Bahasa Melayu (BM)', guru: 'NURTITAH BINTI MEMBUAI (NTM)', selari: '+BM-PEM (SARIPAH BINTI OMAR)' }
      ]
    },
    3: {
      kelas: '3 UNGU',
      darjah: 3,
      guruKelas: 'NORMAWATI BINTI ISMAIL',
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3', masa: '08.00 - 08.30 pagi', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'NORADILAH BINTI RIBUT (NBR)' },
        { slotNum: 'Slot 4', masa: '08.30 - 09.00 pagi', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'NORADILAH BINTI RIBUT (NBR)' },
        { slotNum: 'Slot 5', masa: '09.00 - 09.30 pagi', subjek: 'Bahasa Arab (BA)', guru: 'NORMAWATI BINTI ISMAIL (NWI)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6', masa: '09.50 - 10.20 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' },
        { slotNum: 'Slot 7', masa: '10.20 - 10.50 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' },
        { slotNum: 'Slot 8', masa: '10.50 - 11.20 pagi', subjek: 'Sains (SN)', guru: 'MIMI NUR SHAHERA BINTI HAMINUS (MNH)' },
        { slotNum: 'Slot 9', masa: '11.20 - 11.50 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN (RNM)' },
        { slotNum: 'Slot 10', masa: '11.50 - 12.20 tengah hari', subjek: 'Bahasa Melayu (BM)', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN (RNM)' },
        { slotNum: 'Slot 11', masa: '12.20 - 12.50 tengah hari', subjek: 'Pendidikan Seni Visual (PSV)', guru: 'NORMAWATI BINTI ISMAIL (NWI)' },
        { slotNum: 'Slot 12', masa: '12.50 - 01.20 petang', subjek: 'Pendidikan Seni Visual (PSV)', guru: 'NORMAWATI BINTI ISMAIL (NWI)' }
      ]
    },
    4: {
      kelas: '4 HIJAU',
      darjah: 4,
      guruKelas: 'ROHIDAH @ NORIDAH BINTI MASLIN',
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3', masa: '08.00 - 08.30 pagi', subjek: 'Sains (SN)', guru: 'NOORLIANA ERDENAA BINTI MUSNIN (NEM)' },
        { slotNum: 'Slot 4', masa: '08.30 - 09.00 pagi', subjek: 'Sains (SN)', guru: 'NOORLIANA ERDENAA BINTI MUSNIN (NEM)' },
        { slotNum: 'Slot 5', masa: '09.00 - 09.30 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6', masa: '09.50 - 10.20 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)' },
        { slotNum: 'Slot 7', masa: '10.20 - 10.50 pagi', subjek: 'Pendidikan Kesihatan (PK)', guru: 'NURTITAH BINTI MEMBUAI (NTM)' },
        { slotNum: 'Slot 8', masa: '10.50 - 11.20 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'KHAYSAR BIN MOHAMAD NOOR (KMN)' },
        { slotNum: 'Slot 9', masa: '11.20 - 11.50 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'KHAYSAR BIN MOHAMAD NOOR (KMN)' },
        { slotNum: 'Slot 10', masa: '11.50 - 12.20 tengah hari', subjek: 'Matematik (MT)', guru: 'MIMI NUR SHAHERA BINTI HAMINUS (MNH)' },
        { slotNum: 'Slot 11', masa: '12.20 - 12.50 tengah hari', subjek: 'Matematik (MT)', guru: 'MIMI NUR SHAHERA BINTI HAMINUS (MNH)', selari: '+MT-BIM (SARIPAH BINTI OMAR)' },
        { slotNum: 'Slot 12', masa: '12.50 - 01.20 petang', subjek: 'Bahasa Inggeris (BI)', guru: 'KHAYSAR BIN MOHAMAD NOOR (KMN)' }
      ]
    },
    5: {
      kelas: '5 KUNING',
      darjah: 5,
      guruKelas: 'MIMI NUR SHAHERA BINTI HAMINUS',
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3', masa: '08.00 - 08.30 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' },
        { slotNum: 'Slot 4', masa: '08.30 - 09.00 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' },
        { slotNum: 'Slot 5', masa: '09.00 - 09.30 pagi', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'FAIRUZ @ SITI FAIRUZ BINTI ABD RAHMAN (SFR)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6', masa: '09.50 - 10.20 pagi', subjek: 'Sains (SN)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 7', masa: '10.20 - 10.50 pagi', subjek: 'Sains (SN)', guru: 'ASNAH BINTI MD DANIL (AMD)' },
        { slotNum: 'Slot 8', masa: '10.50 - 11.20 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)', selari: '+BM-BIM (SARIPAH BINTI OMAR)' },
        { slotNum: 'Slot 9', masa: '11.20 - 11.50 pagi', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)', selari: '+BM-BIM (SARIPAH BINTI OMAR)' },
        { slotNum: 'Slot 10', masa: '11.50 - 12.20 tengah hari', subjek: 'Sejarah (SEJ)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' },
        { slotNum: 'Slot 11', masa: '12.20 - 12.50 tengah hari', subjek: 'Sejarah (SEJ)', guru: 'SITI HABIBAH BINTI TAIP (SHT)' },
        { slotNum: 'Slot 12', masa: '12.50 - 01.20 petang', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'FAIRUZ @ SITI FAIRUZ BINTI ABD RAHMAN (SFR)' }
      ]
    },
    6: {
      kelas: '6 MERAH',
      darjah: 6,
      guruKelas: 'DAYANG SABARIAH @ MILAH BINTI JOAS',
      slots: [
        { slotNum: 'Slot 1 & 2', masa: '07.00 - 08.00 pagi', subjek: 'Unit Kokurikulum (Sukan & Permainan / Badan Beruniform)', guru: 'Semua Guru', selari: 'Tapak Perhimpunan / Padang', isKokum: true },
        { slotNum: 'Slot 3', masa: '08.00 - 08.30 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'KHAYSAR BIN MOHAMAD NOOR (KMN)' },
        { slotNum: 'Slot 4', masa: '08.30 - 09.00 pagi', subjek: 'Bahasa Inggeris (BI)', guru: 'KHAYSAR BIN MOHAMAD NOOR (KMN)' },
        { slotNum: 'Slot 5', masa: '09.00 - 09.30 pagi', subjek: 'Matematik (MT)', guru: 'MIMI NUR SHAHERA BINTI HAMINUS (MNH)' },
        { slotNum: 'REHAT', masa: '09.30 - 09.50 pagi', subjek: 'WAKTU REHAT', guru: '-', isRehat: true },
        { slotNum: 'Slot 6', masa: '09.50 - 10.20 pagi', subjek: 'Matematik (MT)', guru: 'MIMI NUR SHAHERA BINTI HAMINUS (MNH)' },
        { slotNum: 'Slot 7', masa: '10.20 - 10.50 pagi', subjek: 'Bahasa Arab (BA)', guru: 'NORMAWATI BINTI ISMAIL (NWI)' },
        { slotNum: 'Slot 8', masa: '10.50 - 11.20 pagi', subjek: 'Pendidikan Muzik (MZ)', guru: 'MOHD ZAHARI BIN TIBIN (MZT)' },
        { slotNum: 'Slot 9', masa: '11.20 - 11.50 pagi', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'FAIRUZ @ SITI FAIRUZ BINTI ABD RAHMAN (SFR)' },
        { slotNum: 'Slot 10', masa: '11.50 - 12.20 tengah hari', subjek: 'Pendidikan Agama Islam (PAI)', guru: 'FAIRUZ @ SITI FAIRUZ BINTI ABD RAHMAN (SFR)' },
        { slotNum: 'Slot 11', masa: '12.20 - 12.50 tengah hari', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)' },
        { slotNum: 'Slot 12', masa: '12.50 - 01.20 petang', subjek: 'Bahasa Melayu (BM)', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS (DSJ)' }
      ]
    }
  };

  const currentSchedule = sukanData[selectedDarjah];

  const handlePrint = () => {
    window.print();
    onShowToast('Mencetak Jadual Sukan & Kokurikulum Rabu...', 'success');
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

          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={handlePrint}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 text-[#240509] font-black text-xs shadow-lg hover:from-amber-300 hover:to-amber-400 transition cursor-pointer active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Jadual Rabu</span>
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
            onClick={() => setSelectedDarjah(item.darjah)}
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
          <div className="flex items-center gap-2 text-xs text-amber-200/90 bg-[#1b0307] px-3.5 py-2 rounded-xl border border-amber-500/20">
            <Clock className="w-4 h-4 text-amber-400" />
            <span>Guru Kelas: <strong className="text-white">{currentSchedule.guruKelas}</strong></span>
          </div>
        </div>

        {/* Kokum Special Highlight Box */}
        <div className="m-4 p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#3a0a12] to-amber-500/10 border border-amber-400/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-[#240509] flex items-center justify-center font-black text-lg shadow-md">
              07
            </div>
            <div>
              <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest">Aktiviti Kokurikulum Wajib</span>
              <h3 className="text-sm sm:text-base font-black text-white">Slot 1 & 2 (7.00 - 8.00 Pagi): Sukan & Permainan / Badan Beruniform</h3>
              <p className="text-xs text-amber-100/80 mt-0.5">Tempat Perhimpunan / Padang Sekolah • Dikendalikan oleh Semua Guru Mata Pelajaran</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Kehadiran Rasmi Catat di i-Relief
          </span>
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
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-500/15 text-xs text-amber-100">
              {currentSchedule.slots.map((slot, index) => (
                <tr 
                  key={index}
                  className={`transition hover:bg-amber-500/5 ${
                    slot.isKokum ? 'bg-amber-500/10 font-bold' :
                    slot.isRehat ? 'bg-amber-900/30 text-amber-300 font-bold' : ''
                  }`}
                >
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer Signatures Info */}
        <div className="p-5 border-t border-amber-500/20 bg-[#1b0307] flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-amber-200/80 font-medium">
          <div>
            <strong className="text-white">Disediakan oleh:</strong> Pn. Noradilah Binti Ribut (Penyelaras Jadual Waktu)
          </div>
          <div>
            <strong className="text-white">Disemak oleh:</strong> Pn. Nurtitah Binti Membuai (PK Kurikulum)
          </div>
          <div>
            <strong className="text-white">Disahkan oleh:</strong> En. Mohd Zahari Bin Tibin (Guru Besar SK Kepawa)
          </div>
        </div>
      </div>
    </div>
  );
};
