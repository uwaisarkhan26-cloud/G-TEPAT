import { User, ClassItem, SubjectItem, TimeSlot, TimetableSlot, AttendanceRecord, SystemSettings, Student } from '../types';

export const TIMETABLE_SCHEMA_VERSION = 'SKK_2027_INDUK_V3';
export const ADMIN_SECURITY_PASSCODE = 'XBA6019';
export const ACCEPTED_SECURITY_PASSCODES = ['XBA6019', 'SKK2027', '2027', 'GTEPAT2027', 'ADMIN2027', 'KEPAWA2027', 'SKK2026', '2026'];
export const DEFAULT_TEMPORARY_PASSWORD = 'XBA6019';

// SENARAI MURID SK KEPAWA SESI 2027
export const INITIAL_STUDENTS: Student[] = [
  // TAHUN 5 - 5 KUNING
  {
    id: 'std_th5_01',
    nama: 'MOHAMAD AIMAN BIN ERWAN',
    kelas: '5 KUNING',
    darjah: 5,
    no_sb: '150412-12-6123',
    jantina: 'LELAKI',
    status: 'aktif',
    catatan: 'Murid Rasmi Tahun 5 Sesi 2027'
  },
  {
    id: 'std_th5_02',
    nama: 'NUR AMIRAH BINTI ZAINAL',
    kelas: '5 KUNING',
    darjah: 5,
    no_sb: '150608-12-5884',
    jantina: 'PEREMPUAN',
    status: 'aktif'
  },
  {
    id: 'std_th5_03',
    nama: 'MUHAMMAD DANISH BIN RAHMAN',
    kelas: '5 KUNING',
    darjah: 5,
    no_sb: '150914-12-5101',
    jantina: 'LELAKI',
    status: 'aktif'
  },

  // TAHUN 4 - 4 HIJAU
  {
    id: 'std_th4_01',
    nama: 'MOHAMAD RIMAN BIN ERWAN',
    kelas: '4 HIJAU',
    darjah: 4,
    no_sb: '160825-12-7019',
    jantina: 'LELAKI',
    status: 'aktif',
    catatan: 'Murid Rasmi Tahun 4 Sesi 2027'
  },
  {
    id: 'std_th4_02',
    nama: 'DAYANG NURSYAFIQAH BINTI AZMAN',
    kelas: '4 HIJAU',
    darjah: 4,
    no_sb: '160312-12-6320',
    jantina: 'PEREMPUAN',
    status: 'aktif'
  },
  {
    id: 'std_th4_03',
    nama: 'AQIL HAKIMI BIN JALAL',
    kelas: '4 HIJAU',
    darjah: 4,
    no_sb: '161102-12-5531',
    jantina: 'LELAKI',
    status: 'aktif'
  },

  // TAHUN 1 - 1 JINGGA
  {
    id: 'std_th1_01',
    nama: 'MUHAMMAD ARYAN BIN ROSLAN',
    kelas: '1 JINGGA',
    darjah: 1,
    no_sb: '190214-12-6111',
    jantina: 'LELAKI',
    status: 'aktif'
  },
  {
    id: 'std_th1_02',
    nama: 'NUR DAMIA BATRISYIA BINTI KHAIRUL',
    kelas: '1 JINGGA',
    darjah: 1,
    no_sb: '190520-12-5222',
    jantina: 'PEREMPUAN',
    status: 'aktif'
  },

  // TAHUN 2 - 2 BIRU
  {
    id: 'std_th2_01',
    nama: 'ALIF RAYYAN BIN SHAMSUL',
    kelas: '2 BIRU',
    darjah: 2,
    no_sb: '180315-12-5333',
    jantina: 'LELAKI',
    status: 'aktif'
  },
  {
    id: 'std_th2_02',
    nama: 'SITI AISYAH BINTI HAMID',
    kelas: '2 BIRU',
    darjah: 2,
    no_sb: '180722-12-6444',
    jantina: 'PEREMPUAN',
    status: 'aktif'
  },

  // TAHUN 3 - 3 UNGU
  {
    id: 'std_th3_01',
    nama: 'FARISH ZAFRI BIN MOHD YUSOF',
    kelas: '3 UNGU',
    darjah: 3,
    no_sb: '170119-12-5777',
    jantina: 'LELAKI',
    status: 'aktif'
  },
  {
    id: 'std_th3_02',
    nama: 'NOR FATIHAH BINTI ISMAIL',
    kelas: '3 UNGU',
    darjah: 3,
    no_sb: '170930-12-6888',
    jantina: 'PEREMPUAN',
    status: 'aktif'
  },

  // TAHUN 6 - 6 MERAH
  {
    id: 'std_th6_01',
    nama: 'ADAM HARITH BIN FAIZAL',
    kelas: '6 MERAH',
    darjah: 6,
    no_sb: '140105-12-5999',
    jantina: 'LELAKI',
    status: 'aktif'
  },
  {
    id: 'std_th6_02',
    nama: 'QISTINA BALQIS BINTI SHAHRUL',
    kelas: '6 MERAH',
    darjah: 6,
    no_sb: '140818-12-6000',
    jantina: 'PEREMPUAN',
    status: 'aktif'
  }
];

export const INITIAL_SLOTS: TimeSlot[] = [
  { id: 'S1', code: '07:00-07:30', display: '07.00 - 07.30 AM', isRecess: false },
  { id: 'S2', code: '07:30-08:00', display: '07.30 - 08.00 AM', isRecess: false },
  { id: 'S3', code: '08:00-08:30', display: '08.00 - 08.30 AM', isRecess: false },
  { id: 'S4', code: '08:30-09:00', display: '08.30 - 09.00 AM', isRecess: false },
  { id: 'S5', code: '09:00-09:30', display: '09.00 - 09.30 AM', isRecess: false },
  { id: 'RECESS', code: '09:30-09:50', display: '09.30 - 09.50 AM (REHAT)', isRecess: true },
  { id: 'S6', code: '09:50-10:20', display: '09.50 - 10.20 AM', isRecess: false },
  { id: 'S7', code: '10:20-10:50', display: '10.20 - 10.50 AM', isRecess: false },
  { id: 'S8', code: '10:50-11:20', display: '10.50 - 11.20 AM', isRecess: false },
  { id: 'S9', code: '11:20-11:50', display: '11.20 - 11.50 AM', isRecess: false },
  { id: 'S10', code: '11:50-12:20', display: '11.50 - 12.20 PM', isRecess: false },
  { id: 'S11', code: '12:20-12:50', display: '12.20 - 12.50 PM', isRecess: false }
];

export const INITIAL_DAYS: Array<'Isnin' | 'Selasa' | 'Rabu' | 'Khamis' | 'Jumaat'> = [
  'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'
];

// SENARAI GURU & AKP SK KEPAWA BEAUFORT SESI 2027
export const INITIAL_USERS: User[] = [
  { id: 'usr_dl_001', username: 'g-77263791', email: 'g-77263791@moe-dl.edu.my', nama: 'MOHD ZAHARI BIN TIBIN', no_staf: 'DELIMA-G77263791', role: 'admin', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_002', username: 'g-66232911', email: 'g-66232911@moe-dl.edu.my', nama: 'NURTITAH BINTI MEMBUAI', no_staf: 'DELIMA-G66232911', role: 'pentadbir', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_003', username: 'g-06232904', email: 'g-06232904@moe-dl.edu.my', nama: 'SITI FAIRUZ BINTI ABD RAHMAN', no_staf: 'DELIMA-G06232904', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_004', username: 'g-81232906', email: 'g-81232906@moe-dl.edu.my', nama: 'KHAYSAR BIN MOHD NOOR', no_staf: 'DELIMA-G81232906', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_006', username: 'g-78232902', email: 'g-78232902@moe-dl.edu.my', nama: 'ASNAH BINTI MD DANIL', no_staf: 'DELIMA-G78232902', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_007', username: 'g-30232903', email: 'g-30232903@moe-dl.edu.my', nama: 'DAYANG SABARIAH @ MILAH BINTI JOAS', no_staf: 'DELIMA-G30232903', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_008', username: 'g-86233208', email: 'g-86233208@moe-dl.edu.my', nama: 'SITI HABIBAH BINTI TAIP', no_staf: 'DELIMA-G86233208', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_009', username: 'g-20510582', email: 'g-20510582@moe-dl.edu.my', nama: 'MIMI NUR SHAHERA BINTI HAMINUS', no_staf: 'DELIMA-G20510582', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_010', username: 'g-40232910', email: 'g-40232910@moe-dl.edu.my', nama: 'NORMAWATI BINTI ISMAIL', no_staf: 'DELIMA-G40232910', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_011', username: 'g-94575251', email: 'g-94575251@moe-dl.edu.my', nama: 'NORLIANA E BINTI MUSNIN', no_staf: 'DELIMA-G94575251', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_012', username: 'g-38232909', email: 'g-38232909@moe-dl.edu.my', nama: 'NORADILAH BINTI RIBUT', no_staf: 'DELIMA-G38232909', role: 'penyelaras', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_013', username: 'g-66232912', email: 'g-66232912@moe-dl.edu.my', nama: 'ROHIDAH @ NORIDAH BINTI MASLIN', no_staf: 'DELIMA-G66232912', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_014', username: 'g-46233078', email: 'g-46233078@moe-dl.edu.my', nama: 'SARIPAH BINTI OMAR', no_staf: 'DELIMA-G46233078', role: 'guru', status: 'aktif', password_hash: 'XBA6019' }
];

// SENARAI KELAS SK KEPAWA SESI 2027
export const INITIAL_CLASSES: ClassItem[] = [
  { 
    id: 'cls_01', 
    nama: '1 JINGGA', 
    darjah: 1, 
    guru_kelas: 'NORADILAH BINTI RIBUT', 
    pembantu_guru_kelas: 'KHAYSAR BIN MOHD NOOR',
    bil_murid: 28, 
    qr_code: 'SKK-2027-1JINGGA' 
  },
  { 
    id: 'cls_02', 
    nama: '2 BIRU', 
    darjah: 2, 
    guru_kelas: 'ASNAH BINTI MD DANIL', 
    pembantu_guru_kelas: 'NURTITAH BINTI MEMBUAI',
    bil_murid: 26, 
    qr_code: 'SKK-2027-2BIRU' 
  },
  { 
    id: 'cls_03', 
    nama: '3 UNGU', 
    darjah: 3, 
    guru_kelas: 'NORMAWATI BINTI ISMAIL', 
    pembantu_guru_kelas: 'SITI HABIBAH BINTI TAIP',
    bil_murid: 27, 
    qr_code: 'SKK-2027-3UNGU' 
  },
  { 
    id: 'cls_04', 
    nama: '4 HIJAU', 
    darjah: 4, 
    guru_kelas: 'ROHIDAH @ NORIDAH BINTI MASLIN', 
    pembantu_guru_kelas: 'MIMI NUR SHAHERA BINTI HAMINUS',
    bil_murid: 29, 
    qr_code: 'SKK-2027-4HIJAU' 
  },
  { 
    id: 'cls_05', 
    nama: '5 KUNING', 
    darjah: 5, 
    guru_kelas: 'DAYANG SABARIAH @ MILAH BINTI JOAS', 
    pembantu_guru_kelas: 'SARIPAH BINTI OMAR',
    bil_murid: 25, 
    qr_code: 'SKK-2027-5KUNING' 
  },
  { 
    id: 'cls_06', 
    nama: '6 MERAH', 
    darjah: 6, 
    guru_kelas: 'NORLIANA E BINTI MUSNIN', 
    pembantu_guru_kelas: 'SITI FAIRUZ BINTI ABD RAHMAN',
    bil_murid: 30, 
    qr_code: 'SKK-2027-6MERAH' 
  }
];

// SENARAI MATA PELAJARAN (SOP SESI 2027)
export const INITIAL_SUBJECTS: SubjectItem[] = [
  { id: 'subj_01', kod: 'BM', nama: 'Bahasa Melayu', jam_seminggu: 10 },
  { id: 'subj_02', kod: 'BI', nama: 'Bahasa Inggeris', jam_seminggu: 8 },
  { id: 'subj_03', kod: 'MT', nama: 'Matematik', jam_seminggu: 6 },
  { id: 'subj_04', kod: 'SN', nama: 'Sains', jam_seminggu: 4 },
  { id: 'subj_05', kod: 'PAI', nama: 'Pendidikan Islam', jam_seminggu: 5 },
  { id: 'subj_06', kod: 'BA', nama: 'Bahasa Arab', jam_seminggu: 3 },
  { id: 'subj_07', kod: 'SEJ', nama: 'Sejarah', jam_seminggu: 2 },
  { id: 'subj_08', kod: 'RBT', nama: 'Reka Bentuk dan Teknologi', jam_seminggu: 2 },
  { id: 'subj_09', kod: 'PJ', nama: 'Pendidikan Jasmani', jam_seminggu: 2 },
  { id: 'subj_10', kod: 'PK', nama: 'Pendidikan Kesihatan', jam_seminggu: 1 },
  { id: 'subj_11', kod: 'PSV', nama: 'Pendidikan Seni Visual', jam_seminggu: 2 },
  { id: 'subj_12', kod: 'MZ', nama: 'Pendidikan Muzik', jam_seminggu: 1 },
  { id: 'subj_13', kod: 'TSM', nama: 'Tasmik / Al-Quran', jam_seminggu: 1 },
  { id: 'subj_14', kod: 'NILAM', nama: 'Program NILAM / PSS', jam_seminggu: 1 },
  { id: 'subj_15', kod: 'PERHIMPUNAN', nama: 'Perhimpunan Rasmi', jam_seminggu: 1 },
  { id: 'subj_16', kod: 'KOKO', nama: 'Kokurikulum / Unit Beruniform', jam_seminggu: 2 },
  { id: 'subj_17', kod: 'PEMULIHAN', nama: 'Pemulihan Khas', jam_seminggu: 2 }
];

export interface MasterScheduleItem {
  id: string;
  hari: 'Isnin' | 'Selasa' | 'Rabu' | 'Khamis' | 'Jumaat';
  masa: string;
  kelas: string;
  subjek: string;
  subjekKod: string;
  guru: string;
  slotIds: string[];
  isCoreItem?: boolean;
}

// JADUAL WAKTU INDUK LENGKAP SK KEPAWA SESI 2027 (MENGIKUT DOKUMEN RASMI & ARAHAN KHAS)
export const OFFICIAL_MASTER_SCHEDULE: MasterScheduleItem[] = [
  // --- ISNIN ---
  { id: 'm_isnin_1j_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '1 JINGGA', subjek: 'Perhimpunan Rasmi', subjekKod: 'PERHIMPUNAN', guru: 'MOHD ZAHARI BIN TIBIN', slotIds: ['S1'] }, // Slot Guru Besar Tahap 1
  { id: 'm_isnin_2b_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '2 BIRU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S1'] },
  { id: 'm_isnin_3u_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S1'] },
  { id: 'm_isnin_4h_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '4 HIJAU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S1'] },
  { id: 'm_isnin_5k_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '5 KUNING', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S1'] },
  { id: 'm_isnin_6m_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '6 MERAH', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S1'] },

  { id: 'm_isnin_1j_02', hari: 'Isnin', masa: '07:30-08:30', kelas: '1 JINGGA', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S2', 'S3'] },
  { id: 'm_isnin_2b_02', hari: 'Isnin', masa: '07:30-08:30', kelas: '2 BIRU', subjek: 'Matematik', subjekKod: 'MT', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S2', 'S3'] },
  { id: 'm_isnin_3u_02', hari: 'Isnin', masa: '07:30-08:30', kelas: '3 UNGU', subjek: 'Matematik', subjekKod: 'MT', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S2', 'S3'] },
  { id: 'm_isnin_4h_02', hari: 'Isnin', masa: '07:30-08:30', kelas: '4 HIJAU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S2', 'S3'] },
  { id: 'm_isnin_5k_02', hari: 'Isnin', masa: '07:30-08:30', kelas: '5 KUNING', subjek: 'Sains', subjekKod: 'SN', guru: 'SARIPAH BINTI OMAR', slotIds: ['S2', 'S3'] },
  { id: 'm_isnin_6m_02', hari: 'Isnin', masa: '07:30-08:30', kelas: '6 MERAH', subjek: 'Matematik', subjekKod: 'MT', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S2', 'S3'] },

  { id: 'm_isnin_1j_03', hari: 'Isnin', masa: '08:30-09:30', kelas: '1 JINGGA', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S4', 'S5'] },
  { id: 'm_isnin_2b_03', hari: 'Isnin', masa: '08:30-09:30', kelas: '2 BIRU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S4', 'S5'] },
  { id: 'm_isnin_3u_03', hari: 'Isnin', masa: '08:30-09:30', kelas: '3 UNGU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S4', 'S5'] },
  { id: 'm_isnin_4h_03', hari: 'Isnin', masa: '08:30-09:30', kelas: '4 HIJAU', subjek: 'Matematik', subjekKod: 'MT', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S4', 'S5'] },
  { id: 'm_isnin_5k_03', hari: 'Isnin', masa: '08:30-09:30', kelas: '5 KUNING', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S4', 'S5'] },
  { id: 'm_isnin_6m_03', hari: 'Isnin', masa: '08:30-09:30', kelas: '6 MERAH', subjek: 'Kepimpinan & Pementoran', subjekKod: 'BM', guru: 'MOHD ZAHARI BIN TIBIN', slotIds: ['S4', 'S5'] }, // Slot Guru Besar Tahap 2

  { id: 'm_isnin_1j_04', hari: 'Isnin', masa: '09:50-10:50', kelas: '1 JINGGA', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S6', 'S7'] },
  { id: 'm_isnin_2b_04', hari: 'Isnin', masa: '09:50-10:50', kelas: '2 BIRU', subjek: 'Pendidikan Islam', subjekKod: 'PAI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S6', 'S7'] },
  { id: 'm_isnin_3u_04', hari: 'Isnin', masa: '09:50-10:50', kelas: '3 UNGU', subjek: 'Pendidikan Islam', subjekKod: 'PAI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S6', 'S7'] },
  { id: 'm_isnin_4h_04', hari: 'Isnin', masa: '09:50-10:50', kelas: '4 HIJAU', subjek: 'Sains', subjekKod: 'SN', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S6', 'S7'] },
  { id: 'm_isnin_5k_04', hari: 'Isnin', masa: '09:50-10:50', kelas: '5 KUNING', subjek: 'Matematik', subjekKod: 'MT', guru: 'SARIPAH BINTI OMAR', slotIds: ['S6', 'S7'] },
  { id: 'm_isnin_6m_04', hari: 'Isnin', masa: '09:50-10:50', kelas: '6 MERAH', subjek: 'Sains', subjekKod: 'SN', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S6', 'S7'] },

  { id: 'm_isnin_1j_05', hari: 'Isnin', masa: '10:50-11:50', kelas: '1 JINGGA', subjek: 'Sains', subjekKod: 'SN', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S8', 'S9'] },
  { id: 'm_isnin_2b_05', hari: 'Isnin', masa: '10:50-11:50', kelas: '2 BIRU', subjek: 'Sains', subjekKod: 'SN', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S8', 'S9'] },
  { id: 'm_isnin_3u_05', hari: 'Isnin', masa: '10:50-11:50', kelas: '3 UNGU', subjek: 'Sains', subjekKod: 'SN', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S8', 'S9'] },
  { id: 'm_isnin_4h_05', hari: 'Isnin', masa: '10:50-11:50', kelas: '4 HIJAU', subjek: 'Pendidikan Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S8', 'S9'] },
  { id: 'm_isnin_5k_05', hari: 'Isnin', masa: '10:50-11:50', kelas: '5 KUNING', subjek: 'Pendidikan Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S8', 'S9'] },
  { id: 'm_isnin_6m_05', hari: 'Isnin', masa: '10:50-11:50', kelas: '6 MERAH', subjek: 'Pendidikan Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S8', 'S9'] },

  { id: 'm_isnin_1j_06', hari: 'Isnin', masa: '11:50-12:50', kelas: '1 JINGGA', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S10', 'S11'] },
  { id: 'm_isnin_2b_06', hari: 'Isnin', masa: '11:50-12:50', kelas: '2 BIRU', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S10', 'S11'] },
  { id: 'm_isnin_3u_06', hari: 'Isnin', masa: '11:50-12:50', kelas: '3 UNGU', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S10', 'S11'] },
  { id: 'm_isnin_4h_06', hari: 'Isnin', masa: '11:50-12:50', kelas: '4 HIJAU', subjek: 'Sejarah', subjekKod: 'SEJ', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S10', 'S11'] },
  { id: 'm_isnin_5k_06', hari: 'Isnin', masa: '11:50-12:50', kelas: '5 KUNING', subjek: 'Sejarah', subjekKod: 'SEJ', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S10', 'S11'] },
  { id: 'm_isnin_6m_06', hari: 'Isnin', masa: '11:50-12:50', kelas: '6 MERAH', subjek: 'Sejarah', subjekKod: 'SEJ', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S10', 'S11'] },

  // --- SELASA ---
  { id: 'm_selasa_1j_01', hari: 'Selasa', masa: '07:00-08:00', kelas: '1 JINGGA', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S1', 'S2'] },
  { id: 'm_selasa_2b_01', hari: 'Selasa', masa: '07:00-08:00', kelas: '2 BIRU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S1', 'S2'] },
  { id: 'm_selasa_3u_01', hari: 'Selasa', masa: '07:00-08:00', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S1', 'S2'] },
  { id: 'm_selasa_4h_01', hari: 'Selasa', masa: '07:00-08:00', kelas: '4 HIJAU', subjek: 'Matematik', subjekKod: 'MT', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S1', 'S2'] },
  { id: 'm_selasa_5k_01', hari: 'Selasa', masa: '07:00-08:00', kelas: '5 KUNING', subjek: 'Matematik', subjekKod: 'MT', guru: 'SARIPAH BINTI OMAR', slotIds: ['S1', 'S2'] },
  { id: 'm_selasa_6m_01', hari: 'Selasa', masa: '07:00-08:00', kelas: '6 MERAH', subjek: 'Matematik', subjekKod: 'MT', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S1', 'S2'] },

  { id: 'm_selasa_1j_02', hari: 'Selasa', masa: '08:00-09:00', kelas: '1 JINGGA', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S3', 'S4'] },
  { id: 'm_selasa_2b_02', hari: 'Selasa', masa: '08:00-09:00', kelas: '2 BIRU', subjek: 'Matematik', subjekKod: 'MT', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S3', 'S4'] },
  { id: 'm_selasa_3u_02', hari: 'Selasa', masa: '08:00-09:00', kelas: '3 UNGU', subjek: 'Matematik', subjekKod: 'MT', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S3', 'S4'] },
  { id: 'm_selasa_4h_02', hari: 'Selasa', masa: '08:00-09:00', kelas: '4 HIJAU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S3', 'S4'] },
  { id: 'm_selasa_5k_02', hari: 'Selasa', masa: '08:00-09:00', kelas: '5 KUNING', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S3', 'S4'] },
  { id: 'm_selasa_6m_02', hari: 'Selasa', masa: '08:00-09:00', kelas: '6 MERAH', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S3', 'S4'] },

  { id: 'm_selasa_1j_03', hari: 'Selasa', masa: '09:00-09:30', kelas: '1 JINGGA', subjek: 'Pendidikan Islam', subjekKod: 'PAI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S5'] },
  { id: 'm_selasa_2b_03', hari: 'Selasa', masa: '09:00-09:30', kelas: '2 BIRU', subjek: 'Pendidikan Islam', subjekKod: 'PAI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S5'] },
  { id: 'm_selasa_3u_03', hari: 'Selasa', masa: '09:00-09:30', kelas: '3 UNGU', subjek: 'Pendidikan Islam', subjekKod: 'PAI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S5'] },
  { id: 'm_selasa_4h_03', hari: 'Selasa', masa: '09:00-09:30', kelas: '4 HIJAU', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S5'] },
  { id: 'm_selasa_5k_03', hari: 'Selasa', masa: '09:00-09:30', kelas: '5 KUNING', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S5'] },
  { id: 'm_selasa_6m_03', hari: 'Selasa', masa: '09:00-09:30', kelas: '6 MERAH', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S5'] },

  { id: 'm_selasa_1j_04', hari: 'Selasa', masa: '09:50-10:50', kelas: '1 JINGGA', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S6', 'S7'] },
  { id: 'm_selasa_2b_04', hari: 'Selasa', masa: '09:50-10:50', kelas: '2 BIRU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S6', 'S7'] },
  { id: 'm_selasa_3u_04', hari: 'Selasa', masa: '09:50-10:50', kelas: '3 UNGU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S6', 'S7'] },
  { id: 'm_selasa_4h_04', hari: 'Selasa', masa: '09:50-10:50', kelas: '4 HIJAU', subjek: 'Sains', subjekKod: 'SN', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S6', 'S7'] },
  { id: 'm_selasa_5k_04', hari: 'Selasa', masa: '09:50-10:50', kelas: '5 KUNING', subjek: 'Sains', subjekKod: 'SN', guru: 'SARIPAH BINTI OMAR', slotIds: ['S6', 'S7'] },
  { id: 'm_selasa_6m_04', hari: 'Selasa', masa: '09:50-10:50', kelas: '6 MERAH', subjek: 'Sains', subjekKod: 'SN', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S6', 'S7'] },

  { id: 'm_selasa_1j_05', hari: 'Selasa', masa: '10:50-11:50', kelas: '1 JINGGA', subjek: 'Sains', subjekKod: 'SN', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S8', 'S9'] },
  { id: 'm_selasa_2b_05', hari: 'Selasa', masa: '10:50-11:50', kelas: '2 BIRU', subjek: 'Sains', subjekKod: 'SN', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S8', 'S9'] },
  { id: 'm_selasa_3u_05', hari: 'Selasa', masa: '10:50-11:50', kelas: '3 UNGU', subjek: 'Sains', subjekKod: 'SN', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S8', 'S9'] },
  { id: 'm_selasa_4h_05', hari: 'Selasa', masa: '10:50-11:50', kelas: '4 HIJAU', subjek: 'Reka Bentuk dan Teknologi', subjekKod: 'RBT', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S8', 'S9'] },
  { id: 'm_selasa_5k_05', hari: 'Selasa', masa: '10:50-11:50', kelas: '5 KUNING', subjek: 'Reka Bentuk dan Teknologi', subjekKod: 'RBT', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S8', 'S9'] },
  { id: 'm_selasa_6m_05', hari: 'Selasa', masa: '10:50-11:50', kelas: '6 MERAH', subjek: 'Reka Bentuk dan Teknologi', subjekKod: 'RBT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S8', 'S9'] },

  { id: 'm_selasa_1j_06', hari: 'Selasa', masa: '11:50-12:50', kelas: '1 JINGGA', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S10', 'S11'] },
  { id: 'm_selasa_2b_06', hari: 'Selasa', masa: '11:50-12:50', kelas: '2 BIRU', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S10', 'S11'] },
  { id: 'm_selasa_3u_06', hari: 'Selasa', masa: '11:50-12:50', kelas: '3 UNGU', subjek: 'Pendidikan Kesihatan', subjekKod: 'PK', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S10', 'S11'] },
  { id: 'm_selasa_4h_06', hari: 'Selasa', masa: '11:50-12:50', kelas: '4 HIJAU', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S10', 'S11'] },
  { id: 'm_selasa_5k_06', hari: 'Selasa', masa: '11:50-12:50', kelas: '5 KUNING', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'SARIPAH BINTI OMAR', slotIds: ['S10', 'S11'] },
  { id: 'm_selasa_6m_06', hari: 'Selasa', masa: '11:50-12:50', kelas: '6 MERAH', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S10', 'S11'] },

  // --- RABU ---
  { id: 'm_rabu_1j_01', hari: 'Rabu', masa: '07:00-08:00', kelas: '1 JINGGA', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S1', 'S2'] },
  { id: 'm_rabu_2b_01', hari: 'Rabu', masa: '07:00-08:00', kelas: '2 BIRU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S1', 'S2'] },
  { id: 'm_rabu_3u_01', hari: 'Rabu', masa: '07:00-08:00', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S1', 'S2'] },
  { id: 'm_rabu_4h_01', hari: 'Rabu', masa: '07:00-08:00', kelas: '4 HIJAU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S1', 'S2'] },
  { id: 'm_rabu_5k_01', hari: 'Rabu', masa: '07:00-08:00', kelas: '5 KUNING', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S1', 'S2'] },
  { id: 'm_rabu_6m_01', hari: 'Rabu', masa: '07:00-08:00', kelas: '6 MERAH', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S1', 'S2'] },

  { id: 'm_rabu_1j_02', hari: 'Rabu', masa: '08:00-09:00', kelas: '1 JINGGA', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S3', 'S4'] },
  { id: 'm_rabu_2b_02', hari: 'Rabu', masa: '08:00-09:00', kelas: '2 BIRU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S3', 'S4'] },
  { id: 'm_rabu_3u_02', hari: 'Rabu', masa: '08:00-09:00', kelas: '3 UNGU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S3', 'S4'] },
  { id: 'm_rabu_4h_02', hari: 'Rabu', masa: '08:00-09:00', kelas: '4 HIJAU', subjek: 'Matematik', subjekKod: 'MT', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S3', 'S4'] },
  { id: 'm_rabu_5k_02', hari: 'Rabu', masa: '08:00-09:00', kelas: '5 KUNING', subjek: 'Matematik', subjekKod: 'MT', guru: 'SARIPAH BINTI OMAR', slotIds: ['S3', 'S4'] },
  { id: 'm_rabu_6m_02', hari: 'Rabu', masa: '08:00-09:00', kelas: '6 MERAH', subjek: 'Matematik', subjekKod: 'MT', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S3', 'S4'] },

  { id: 'm_rabu_1j_03', hari: 'Rabu', masa: '09:00-09:30', kelas: '1 JINGGA', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S5'] },
  { id: 'm_rabu_2b_03', hari: 'Rabu', masa: '09:00-09:30', kelas: '2 BIRU', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S5'] },
  { id: 'm_rabu_3u_03', hari: 'Rabu', masa: '09:00-09:30', kelas: '3 UNGU', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S5'] },
  { id: 'm_rabu_4h_03', hari: 'Rabu', masa: '09:00-09:30', kelas: '4 HIJAU', subjek: 'Pendidikan Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S5'] },
  { id: 'm_rabu_5k_03', hari: 'Rabu', masa: '09:00-09:30', kelas: '5 KUNING', subjek: 'Pendidikan Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S5'] },
  { id: 'm_rabu_6m_03', hari: 'Rabu', masa: '09:00-09:30', kelas: '6 MERAH', subjek: 'Pendidikan Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S5'] },

  { id: 'm_rabu_1j_04', hari: 'Rabu', masa: '09:50-10:50', kelas: '1 JINGGA', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S6', 'S7'] },
  { id: 'm_rabu_2b_04', hari: 'Rabu', masa: '09:50-10:50', kelas: '2 BIRU', subjek: 'Matematik', subjekKod: 'MT', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S6', 'S7'] },
  { id: 'm_rabu_3u_04', hari: 'Rabu', masa: '09:50-10:50', kelas: '3 UNGU', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S6', 'S7'] },
  { id: 'm_rabu_4h_04', hari: 'Rabu', masa: '09:50-10:50', kelas: '4 HIJAU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S6', 'S7'] },
  { id: 'm_rabu_5k_04', hari: 'Rabu', masa: '09:50-10:50', kelas: '5 KUNING', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S6', 'S7'] },
  { id: 'm_rabu_6m_04', hari: 'Rabu', masa: '09:50-10:50', kelas: '6 MERAH', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S6', 'S7'] },

  { id: 'm_rabu_1j_05', hari: 'Rabu', masa: '10:50-11:50', kelas: '1 JINGGA', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S8', 'S9'] },
  { id: 'm_rabu_2b_05', hari: 'Rabu', masa: '10:50-11:50', kelas: '2 BIRU', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S8', 'S9'] },
  { id: 'm_rabu_3u_05', hari: 'Rabu', masa: '10:50-11:50', kelas: '3 UNGU', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S8', 'S9'] },
  { id: 'm_rabu_4h_05', hari: 'Rabu', masa: '10:50-11:50', kelas: '4 HIJAU', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S8', 'S9'] },
  { id: 'm_rabu_5k_05', hari: 'Rabu', masa: '10:50-11:50', kelas: '5 KUNING', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'SARIPAH BINTI OMAR', slotIds: ['S8', 'S9'] },
  { id: 'm_rabu_6m_05', hari: 'Rabu', masa: '10:50-11:50', kelas: '6 MERAH', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S8', 'S9'] },

  { id: 'm_rabu_1j_06', hari: 'Rabu', masa: '11:50-12:50', kelas: '1 JINGGA', subjek: 'Pendidikan Muzik', subjekKod: 'MZ', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S10', 'S11'] },
  { id: 'm_rabu_2b_06', hari: 'Rabu', masa: '11:50-12:50', kelas: '2 BIRU', subjek: 'Pendidikan Muzik', subjekKod: 'MZ', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S10', 'S11'] },
  { id: 'm_rabu_3u_06', hari: 'Rabu', masa: '11:50-12:50', kelas: '3 UNGU', subjek: 'Pendidikan Muzik', subjekKod: 'MZ', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S10', 'S11'] },
  { id: 'm_rabu_4h_06', hari: 'Rabu', masa: '11:50-12:50', kelas: '4 HIJAU', subjek: 'Pendidikan Muzik', subjekKod: 'MZ', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S10', 'S11'] },
  { id: 'm_rabu_5k_06', hari: 'Rabu', masa: '11:50-12:50', kelas: '5 KUNING', subjek: 'Pendidikan Muzik', subjekKod: 'MZ', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S10', 'S11'] },
  { id: 'm_rabu_6m_06', hari: 'Rabu', masa: '11:50-12:50', kelas: '6 MERAH', subjek: 'Pendidikan Muzik', subjekKod: 'MZ', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S10', 'S11'] },

  // --- KHAMIS ---
  { id: 'm_khamis_1j_01', hari: 'Khamis', masa: '07:00-08:00', kelas: '1 JINGGA', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S1', 'S2'] },
  { id: 'm_khamis_2b_01', hari: 'Khamis', masa: '07:00-08:00', kelas: '2 BIRU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S1', 'S2'] },
  { id: 'm_khamis_3u_01', hari: 'Khamis', masa: '07:00-08:00', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S1', 'S2'] },
  { id: 'm_khamis_4h_01', hari: 'Khamis', masa: '07:00-08:00', kelas: '4 HIJAU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S1', 'S2'] },
  { id: 'm_khamis_5k_01', hari: 'Khamis', masa: '07:00-08:00', kelas: '5 KUNING', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S1', 'S2'] },
  { id: 'm_khamis_6m_01', hari: 'Khamis', masa: '07:00-08:00', kelas: '6 MERAH', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S1', 'S2'] },

  { id: 'm_khamis_1j_02', hari: 'Khamis', masa: '08:00-09:00', kelas: '1 JINGGA', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S3', 'S4'] },
  { id: 'm_khamis_2b_02', hari: 'Khamis', masa: '08:00-09:00', kelas: '2 BIRU', subjek: 'Matematik', subjekKod: 'MT', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S3', 'S4'] },
  { id: 'm_khamis_3u_02', hari: 'Khamis', masa: '08:00-09:00', kelas: '3 UNGU', subjek: 'Matematik', subjekKod: 'MT', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S3', 'S4'] },
  { id: 'm_khamis_4h_02', hari: 'Khamis', masa: '08:00-09:00', kelas: '4 HIJAU', subjek: 'Matematik', subjekKod: 'MT', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S3', 'S4'] },
  { id: 'm_khamis_5k_02', hari: 'Khamis', masa: '08:00-09:00', kelas: '5 KUNING', subjek: 'Matematik', subjekKod: 'MT', guru: 'SARIPAH BINTI OMAR', slotIds: ['S3', 'S4'] },
  { id: 'm_khamis_6m_02', hari: 'Khamis', masa: '08:00-09:00', kelas: '6 MERAH', subjek: 'Matematik', subjekKod: 'MT', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S3', 'S4'] },

  { id: 'm_khamis_1j_03', hari: 'Khamis', masa: '09:00-09:30', kelas: '1 JINGGA', subjek: 'Program NILAM', subjekKod: 'NILAM', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S5'] },
  { id: 'm_khamis_2b_03', hari: 'Khamis', masa: '09:00-09:30', kelas: '2 BIRU', subjek: 'Program NILAM', subjekKod: 'NILAM', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S5'] },
  { id: 'm_khamis_3u_03', hari: 'Khamis', masa: '09:00-09:30', kelas: '3 UNGU', subjek: 'Program NILAM', subjekKod: 'NILAM', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S5'] },
  { id: 'm_khamis_4h_03', hari: 'Khamis', masa: '09:00-09:30', kelas: '4 HIJAU', subjek: 'Program NILAM', subjekKod: 'NILAM', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S5'] },
  { id: 'm_khamis_5k_03', hari: 'Khamis', masa: '09:00-09:30', kelas: '5 KUNING', subjek: 'Program NILAM', subjekKod: 'NILAM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S5'] },
  { id: 'm_khamis_6m_03', hari: 'Khamis', masa: '09:00-09:30', kelas: '6 MERAH', subjek: 'Program NILAM', subjekKod: 'NILAM', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S5'] },

  { id: 'm_khamis_1j_04', hari: 'Khamis', masa: '09:50-10:50', kelas: '1 JINGGA', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S6', 'S7'] },
  { id: 'm_khamis_2b_04', hari: 'Khamis', masa: '09:50-10:50', kelas: '2 BIRU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S6', 'S7'] },
  { id: 'm_khamis_3u_04', hari: 'Khamis', masa: '09:50-10:50', kelas: '3 UNGU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S6', 'S7'] },
  { id: 'm_khamis_4h_04', hari: 'Khamis', masa: '09:50-10:50', kelas: '4 HIJAU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S6', 'S7'] },
  { id: 'm_khamis_5k_04', hari: 'Khamis', masa: '09:50-10:50', kelas: '5 KUNING', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S6', 'S7'] },
  { id: 'm_khamis_6m_04', hari: 'Khamis', masa: '09:50-10:50', kelas: '6 MERAH', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S6', 'S7'] },

  { id: 'm_khamis_1j_05', hari: 'Khamis', masa: '10:50-11:50', kelas: '1 JINGGA', subjek: 'Sains', subjekKod: 'SN', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S8', 'S9'] },
  { id: 'm_khamis_2b_05', hari: 'Khamis', masa: '10:50-11:50', kelas: '2 BIRU', subjek: 'Sains', subjekKod: 'SN', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S8', 'S9'] },
  { id: 'm_khamis_3u_05', hari: 'Khamis', masa: '10:50-11:50', kelas: '3 UNGU', subjek: 'Sains', subjekKod: 'SN', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S8', 'S9'] },
  { id: 'm_khamis_4h_05', hari: 'Khamis', masa: '10:50-11:50', kelas: '4 HIJAU', subjek: 'Sains', subjekKod: 'SN', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S8', 'S9'] },
  { id: 'm_khamis_5k_05', hari: 'Khamis', masa: '10:50-11:50', kelas: '5 KUNING', subjek: 'Sains', subjekKod: 'SN', guru: 'SARIPAH BINTI OMAR', slotIds: ['S8', 'S9'] },
  { id: 'm_khamis_6m_05', hari: 'Khamis', masa: '10:50-11:50', kelas: '6 MERAH', subjek: 'Sains', subjekKod: 'SN', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S8', 'S9'] },

  { id: 'm_khamis_1j_06', hari: 'Khamis', masa: '11:50-12:50', kelas: '1 JINGGA', subjek: 'Pemulihan Khas', subjekKod: 'PEMULIHAN', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S10', 'S11'] },
  { id: 'm_khamis_2b_06', hari: 'Khamis', masa: '11:50-12:50', kelas: '2 BIRU', subjek: 'Pemulihan Khas', subjekKod: 'PEMULIHAN', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S10', 'S11'] },
  { id: 'm_khamis_3u_06', hari: 'Khamis', masa: '11:50-12:50', kelas: '3 UNGU', subjek: 'Pemulihan Khas', subjekKod: 'PEMULIHAN', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S10', 'S11'] },
  { id: 'm_khamis_4h_06', hari: 'Khamis', masa: '11:50-12:50', kelas: '4 HIJAU', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S10', 'S11'] },
  { id: 'm_khamis_5k_06', hari: 'Khamis', masa: '11:50-12:50', kelas: '5 KUNING', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S10', 'S11'] },
  { id: 'm_khamis_6m_06', hari: 'Khamis', masa: '11:50-12:50', kelas: '6 MERAH', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S10', 'S11'] },

  // --- JUMAAT ---
  { id: 'm_jumaat_1j_01', hari: 'Jumaat', masa: '07:00-08:00', kelas: '1 JINGGA', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S1', 'S2'] },
  { id: 'm_jumaat_2b_01', hari: 'Jumaat', masa: '07:00-08:00', kelas: '2 BIRU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S1', 'S2'] },
  { id: 'm_jumaat_3u_01', hari: 'Jumaat', masa: '07:00-08:00', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S1', 'S2'] },
  { id: 'm_jumaat_4h_01', hari: 'Jumaat', masa: '07:00-08:00', kelas: '4 HIJAU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S1', 'S2'] },
  { id: 'm_jumaat_5k_01', hari: 'Jumaat', masa: '07:00-08:00', kelas: '5 KUNING', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S1', 'S2'] },
  { id: 'm_jumaat_6m_01', hari: 'Jumaat', masa: '07:00-08:00', kelas: '6 MERAH', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S1', 'S2'] },

  { id: 'm_jumaat_1j_02', hari: 'Jumaat', masa: '08:00-09:00', kelas: '1 JINGGA', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S3', 'S4'] },
  { id: 'm_jumaat_2b_02', hari: 'Jumaat', masa: '08:00-09:00', kelas: '2 BIRU', subjek: 'Matematik', subjekKod: 'MT', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S3', 'S4'] },
  { id: 'm_jumaat_3u_02', hari: 'Jumaat', masa: '08:00-09:00', kelas: '3 UNGU', subjek: 'Matematik', subjekKod: 'MT', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S3', 'S4'] },
  { id: 'm_jumaat_4h_02', hari: 'Jumaat', masa: '08:00-09:00', kelas: '4 HIJAU', subjek: 'Matematik', subjekKod: 'MT', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S3', 'S4'] },
  { id: 'm_jumaat_5k_02', hari: 'Jumaat', masa: '08:00-09:00', kelas: '5 KUNING', subjek: 'Matematik', subjekKod: 'MT', guru: 'SARIPAH BINTI OMAR', slotIds: ['S3', 'S4'] },
  { id: 'm_jumaat_6m_02', hari: 'Jumaat', masa: '08:00-09:00', kelas: '6 MERAH', subjek: 'Matematik', subjekKod: 'MT', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S3', 'S4'] },

  { id: 'm_jumaat_1j_03', hari: 'Jumaat', masa: '09:00-09:30', kelas: '1 JINGGA', subjek: 'Tasmik Al-Quran', subjekKod: 'TSM', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S5'] },
  { id: 'm_jumaat_2b_03', hari: 'Jumaat', masa: '09:00-09:30', kelas: '2 BIRU', subjek: 'Tasmik Al-Quran', subjekKod: 'TSM', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S5'] },
  { id: 'm_jumaat_3u_03', hari: 'Jumaat', masa: '09:00-09:30', kelas: '3 UNGU', subjek: 'Tasmik Al-Quran', subjekKod: 'TSM', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S5'] },
  { id: 'm_jumaat_4h_03', hari: 'Jumaat', masa: '09:00-09:30', kelas: '4 HIJAU', subjek: 'Tasmik Al-Quran', subjekKod: 'TSM', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S5'] },
  { id: 'm_jumaat_5k_03', hari: 'Jumaat', masa: '09:00-09:30', kelas: '5 KUNING', subjek: 'Tasmik Al-Quran', subjekKod: 'TSM', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S5'] },
  { id: 'm_jumaat_6m_03', hari: 'Jumaat', masa: '09:00-09:30', kelas: '6 MERAH', subjek: 'Tasmik Al-Quran', subjekKod: 'TSM', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S5'] },

  { id: 'm_jumaat_1j_04', hari: 'Jumaat', masa: '09:50-10:50', kelas: '1 JINGGA', subjek: 'Kokurikulum', subjekKod: 'KOKO', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S6', 'S7'] },
  { id: 'm_jumaat_2b_04', hari: 'Jumaat', masa: '09:50-10:50', kelas: '2 BIRU', subjek: 'Kokurikulum', subjekKod: 'KOKO', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S6', 'S7'] },
  { id: 'm_jumaat_3u_04', hari: 'Jumaat', masa: '09:50-10:50', kelas: '3 UNGU', subjek: 'Kokurikulum', subjekKod: 'KOKO', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S6', 'S7'] },
  { id: 'm_jumaat_4h_04', hari: 'Jumaat', masa: '09:50-10:50', kelas: '4 HIJAU', subjek: 'Kokurikulum', subjekKod: 'KOKO', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S6', 'S7'] },
  { id: 'm_jumaat_5k_04', hari: 'Jumaat', masa: '09:50-10:50', kelas: '5 KUNING', subjek: 'Kokurikulum', subjekKod: 'KOKO', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S6', 'S7'] },
  { id: 'm_jumaat_6m_04', hari: 'Jumaat', masa: '09:50-10:50', kelas: '6 MERAH', subjek: 'Kokurikulum', subjekKod: 'KOKO', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S6', 'S7'] },

  { id: 'm_jumaat_1j_05', hari: 'Jumaat', masa: '10:50-11:50', kelas: '1 JINGGA', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S8', 'S9'] },
  { id: 'm_jumaat_2b_05', hari: 'Jumaat', masa: '10:50-11:50', kelas: '2 BIRU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S8', 'S9'] },
  { id: 'm_jumaat_3u_05', hari: 'Jumaat', masa: '10:50-11:50', kelas: '3 UNGU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S8', 'S9'] },
  { id: 'm_jumaat_4h_05', hari: 'Jumaat', masa: '10:50-11:50', kelas: '4 HIJAU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S8', 'S9'] },
  { id: 'm_jumaat_5k_05', hari: 'Jumaat', masa: '10:50-11:50', kelas: '5 KUNING', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SARIPAH BINTI OMAR', slotIds: ['S8', 'S9'] },
  { id: 'm_jumaat_6m_05', hari: 'Jumaat', masa: '10:50-11:50', kelas: '6 MERAH', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S8', 'S9'] },

  { id: 'm_jumaat_1j_06', hari: 'Jumaat', masa: '11:50-12:50', kelas: '1 JINGGA', subjek: 'Pendidikan Kesihatan', subjekKod: 'PK', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S10', 'S11'] },
  { id: 'm_jumaat_2b_06', hari: 'Jumaat', masa: '11:50-12:50', kelas: '2 BIRU', subjek: 'Pendidikan Kesihatan', subjekKod: 'PK', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S10', 'S11'] },
  { id: 'm_jumaat_3u_06', hari: 'Jumaat', masa: '11:50-12:50', kelas: '3 UNGU', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S10', 'S11'] },
  { id: 'm_jumaat_4h_06', hari: 'Jumaat', masa: '11:50-12:50', kelas: '4 HIJAU', subjek: 'Pendidikan Kesihatan', subjekKod: 'PK', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S10', 'S11'] },
  { id: 'm_jumaat_5k_06', hari: 'Jumaat', masa: '11:50-12:50', kelas: '5 KUNING', subjek: 'Pendidikan Kesihatan', subjekKod: 'PK', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S10', 'S11'] },
  { id: 'm_jumaat_6m_06', hari: 'Jumaat', masa: '11:50-12:50', kelas: '6 MERAH', subjek: 'Pendidikan Kesihatan', subjekKod: 'PK', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S10', 'S11'] }
];

// JANA REKOD SLOT JADUAL WAKTU INTERAKTIF LENGKAP
export const generateFullInitialTimetable = (): TimetableSlot[] => {
  const slotsList: TimetableSlot[] = [];

  OFFICIAL_MASTER_SCHEDULE.forEach((item) => {
    item.slotIds.forEach((slotId, index) => {
      const room = item.subjekKod === 'SN' ? 'Makmal Sains' :
                   item.subjekKod === 'PAI' || item.subjekKod === 'PI' || item.subjekKod === 'TSM' || item.subjekKod === 'TAS' ? 'Surau' :
                   item.subjekKod === 'RBT' ? 'Bengkel RBT' :
                   item.subjekKod === 'MZ' || item.subjekKod === 'MK' ? 'Bilik Muzik' :
                   item.subjekKod === 'NILAM' ? 'Pusat Sumber' :
                   item.subjekKod === 'PJ' || item.subjekKod === 'PK' || item.subjekKod === 'PJPK' || item.subjekKod === 'PJ/PK' ? 'Padang Sekolah' :
                   `Bilik Darjah ${item.kelas}`;
      
      slotsList.push({
        id: `tt_${item.id}_${slotId}_${index}`,
        hari: item.hari,
        slotId: slotId,
        masa: item.masa,
        kelas: item.kelas,
        subjek: item.subjekKod,
        guru: item.guru,
        bilik: room
      });
    });
  });

  return slotsList;
};

export const INITIAL_TIMETABLE: TimetableSlot[] = generateFullInitialTimetable();

export const getInitialAttendance = (): AttendanceRecord[] => {
  return [];
};

export const INITIAL_SETTINGS: SystemSettings = {
  nama_sekolah: 'SEKOLAH KEBANGSAAN KEPAWA',
  kod_sekolah: 'XBA6019',
  daerah: 'BEAUFORT',
  negeri: 'SABAH',
  tahun_sesi: '2027',
  toleransi_lewat_minit: 5,
  guru_besar: 'MOHD ZAHARI BIN TIBIN',
  pk_pentadbiran: 'NURTITAH BINTI MEMBUAI',
  sistem_aktif: true,
  status_operasional: 'AKTIF SEPENUHNYA (100% OPERASIONAL)',
  mod_akses: 'AKSES PENUH TERBUKA UNTUK SEMUA GURU'
};
