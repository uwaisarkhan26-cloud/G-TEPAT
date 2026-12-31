import { User, ClassItem, SubjectItem, TimeSlot, TimetableSlot, AttendanceRecord, SystemSettings, Student } from '../types';

export const TIMETABLE_SCHEMA_VERSION = 'SKK_2027_INDUK_SIRI_1_V7';
export const STUDENTS_SCHEMA_VERSION = 'SKK_2027_STUDENTS_PDF_V1';
export const ADMIN_SECURITY_PASSCODE = '#2027';
export const ACCEPTED_SECURITY_PASSCODES = ['#2027', 'SKK2027', '2027', 'GTEPAT2027', 'ADMIN2027', 'KEPAWA2027'];
export const DEFAULT_TEMPORARY_PASSWORD = 'XBA6019';

// SENARAI NAMA MURID SK KEPAWA SESI PERSEKOLAHAN 2027 (Sumber: PDF Rasmi)
export const INITIAL_STUDENTS: Student[] = [
  // TAHUN 1 - 1 JINGGA (3 murid)
  { id: 'std_th1_01', nama: 'AIDEN ZIQRI BIN ZAIDY', kelas: '1 JINGGA', darjah: 1, no_sb: '200502121299', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th1_02', nama: 'NUR KAIYISAH BINTI MOHD SHAHRIL ANAS', kelas: '1 JINGGA', darjah: 1, no_sb: '201118120050', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th1_03', nama: 'NURWAHIDAH BINTI AWANG BASIR', kelas: '1 JINGGA', darjah: 1, no_sb: '200704120550', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },

  // TAHUN 2 - 2 BIRU (11 murid)
  { id: 'std_th2_01', nama: 'ABDUL FIRDHAN BIN ABDUL KALID', kelas: '2 BIRU', darjah: 2, no_sb: '190112120331', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th2_02', nama: 'MOHAMAD RADIF BIN MOHD RAFFIE', kelas: '2 BIRU', darjah: 2, no_sb: '191113120477', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th2_03', nama: 'MOHAMAD SYAHEZWAN BIN MAT SANI', kelas: '2 BIRU', darjah: 2, no_sb: '190403120817', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th2_04', nama: 'MOHAMMAD NAZRULNIZAN BIN SAFAR', kelas: '2 BIRU', darjah: 2, no_sb: '190726121195', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th2_05', nama: 'MUHAMMAD NAIM MIKHAIL BIN MOHD AYYUB', kelas: '2 BIRU', darjah: 2, no_sb: '190623120747', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th2_06', nama: 'MUHAMMAD QASH AIRIL ERRYZAM BIN ROSLIM', kelas: '2 BIRU', darjah: 2, no_sb: '190829121411', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th2_07', nama: 'NUR ALFERA QAISARA BINTI AZRIZAN', kelas: '2 BIRU', darjah: 2, no_sb: '191019120796', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th2_08', nama: 'NUR MAISARAH BINTI MOHD YASSIN', kelas: '2 BIRU', darjah: 2, no_sb: '191107120606', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th2_09', nama: 'NUR MIA ALLESYA BINTI ABDULLAH', kelas: '2 BIRU', darjah: 2, no_sb: '190703120982', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th2_10', nama: 'RAYYAN SYAHMI BIN BAKIR', kelas: '2 BIRU', darjah: 2, no_sb: '190520120891', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th2_11', nama: 'YUSUFF UWAIS EL QORNY BIN KHAYSAR', kelas: '2 BIRU', darjah: 2, no_sb: '191224120023', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },

  // TAHUN 3 - 3 UNGU (6 murid)
  { id: 'std_th3_01', nama: 'MOHAMAD AIDIL KHAIRUDIN BIN MOHD FADZLEY', kelas: '3 UNGU', darjah: 3, no_sb: '180627120841', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th3_02', nama: 'MOHAMMAD AIDIL FAZWAN BIN ALMANZO', kelas: '3 UNGU', darjah: 3, no_sb: '180204150109', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th3_03', nama: 'AFIF DANIAL BIN SUZAIMAN', kelas: '3 UNGU', darjah: 3, no_sb: '181126120477', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th3_04', nama: 'MOHAMMAD AZIE FIRDAUS BIN RASMON', kelas: '3 UNGU', darjah: 3, no_sb: '180421120555', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th3_05', nama: 'MUHAMMAD IQBAL BIN JUWAT', kelas: '3 UNGU', darjah: 3, no_sb: '180108120495', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th3_06', nama: 'MOHAMMAD ZAQUAN ASHRAF BIN YASMIN', kelas: '3 UNGU', darjah: 3, no_sb: '180207120589', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },

  // TAHUN 4 - 4 HIJAU (11 murid)
  { id: 'std_th4_01', nama: 'ALIF ASYRAAF MUZAFFAR BIN ASNIH', kelas: '4 HIJAU', darjah: 4, no_sb: '170303120299', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th4_02', nama: 'MUHAMMAD DANNYISH BIN DANIEL JOHN', kelas: '4 HIJAU', darjah: 4, no_sb: '161209121012', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th4_03', nama: 'NUR IZZATUL HIKMAH BT. ABDULLAH', kelas: '4 HIJAU', darjah: 4, no_sb: '170516121834', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th4_04', nama: 'NOR RARA AZZAHRA BINTI MISSHAZZA DATUL NAHZUAN', kelas: '4 HIJAU', darjah: 4, no_sb: '171014120588', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th4_05', nama: 'AFSAR KHAN BIN ASAL KHAN', kelas: '4 HIJAU', darjah: 4, no_sb: '171218120555', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th4_06', nama: 'NUR AIN ADIRA BINTI ROSLIM', kelas: '4 HIJAU', darjah: 4, no_sb: '170228120546', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th4_07', nama: 'MOHAMAD SAIDIN BIN MOHD SAMAWANG', kelas: '4 HIJAU', darjah: 4, no_sb: '171223120875', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th4_08', nama: 'NORAZLYANA NATASCHA BT. ALBERT', kelas: '4 HIJAU', darjah: 4, no_sb: '170125121116', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th4_09', nama: 'MOHAMMAD AFEEF NAIM BIN SAPDIH', kelas: '4 HIJAU', darjah: 4, no_sb: '', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th4_10', nama: 'MUHAMAD AZIET DENIEL BIN AJIT', kelas: '4 HIJAU', darjah: 4, no_sb: '170819121321', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th4_11', nama: 'DAYANGKU ADREENA BALQIS BT HAMID', kelas: '4 HIJAU', darjah: 4, no_sb: '171117120142', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },

  // TAHUN 5 - 5 KUNING (8 murid)
  { id: 'std_th5_01', nama: 'ADAM HAFIZI BIN SUZAIMAN', kelas: '5 KUNING', darjah: 5, no_sb: '160914120053', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th5_02', nama: 'AIRA ZAHIRA BINTI ZAIDY', kelas: '5 KUNING', darjah: 5, no_sb: '161209121012', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th5_03', nama: 'AIYU SYAIIN ARYANIE BINTI MAT MODIN', kelas: '5 KUNING', darjah: 5, no_sb: '160111120770', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th5_04', nama: 'FAIZ LUTHFY EL ARKHAN BIN KHAYSAR', kelas: '5 KUNING', darjah: 5, no_sb: '160208120291', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th5_05', nama: 'MOHAMAD RADIE BIN ABDULLAH', kelas: '5 KUNING', darjah: 5, no_sb: '160928120943', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th5_06', nama: 'MUHAMMAD QAYYUM BIN MASMUD', kelas: '5 KUNING', darjah: 5, no_sb: '160511121473', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th5_07', nama: 'NURUL SYUHADAH BINTI HASNI', kelas: '5 KUNING', darjah: 5, no_sb: '160915121306', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th5_08', nama: 'MOHAMMAD RIMAN BIN ERWAN', kelas: '5 KUNING', darjah: 5, no_sb: '161001120117', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },

  // TAHUN 6 - 6 MERAH (7 murid)
  { id: 'std_th6_01', nama: 'MOHAMAD SYAHRIZAN BINTI MAT SANI', kelas: '6 MERAH', darjah: 6, no_sb: '15011012075', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th6_02', nama: 'MUHAMMAD FADLEY DAUS BIN FAUZI MERZUKEE', kelas: '6 MERAH', darjah: 6, no_sb: '151212121575', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th6_03', nama: 'NUR NAZIHAH BINTI DAHLAN', kelas: '6 MERAH', darjah: 6, no_sb: '151020121052', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th6_04', nama: 'NURDAMIA ERYNA SHAHIRAH BINTI BAKIR', kelas: '6 MERAH', darjah: 6, no_sb: '150309121796', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th6_05', nama: 'NURMOHAMAD RUZAIMIE BIN JAMADIN', kelas: '6 MERAH', darjah: 6, no_sb: '151129120803', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th6_06', nama: 'DAYANGKU ADRIANA BATRISYA', kelas: '6 MERAH', darjah: 6, no_sb: '150114120080', jantina: 'PEREMPUAN', status: 'aktif', catatan: 'Sesi Persekolahan 2027' },
  { id: 'std_th6_07', nama: 'MOHAMMAD AIMAN BIN ERWAN', kelas: '6 MERAH', darjah: 6, no_sb: '150903120067', jantina: 'LELAKI', status: 'aktif', catatan: 'Sesi Persekolahan 2027' }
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
  { id: 'S11', code: '12:20-12:50', display: '12.20 - 12.50 PM', isRecess: false },
  { id: 'S12', code: '12:50-13:20', display: '12.50 - 01.20 PM', isRecess: false }
];

export const INITIAL_DAYS: Array<'Isnin' | 'Selasa' | 'Rabu' | 'Khamis' | 'Jumaat'> = [
  'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'
];

// SENARAI GURU & AKP SK KEPAWA BEAUFORT SESI 2027
export const INITIAL_USERS: User[] = [
  { id: 'usr_dl_001', username: 'g-77263791', email: 'g-77263791@moe-dl.edu.my', nama: 'MOHD ZAHARI BIN TIBIN', no_staf: 'DELIMA-G77263791', role: 'admin', status: 'aktif', password_hash: '#2027' },
  { id: 'usr_dl_002', username: 'g-66232911', email: 'g-66232911@moe-dl.edu.my', nama: 'NURTITAH BINTI MEMBUAI', no_staf: 'DELIMA-G66232911', role: 'pentadbir', status: 'aktif', password_hash: '#2027' },
  { id: 'usr_dl_003', username: 'g-06232904', email: 'g-06232904@moe-dl.edu.my', nama: 'SITI FAIRUZ BINTI ABD RAHMAN', no_staf: 'DELIMA-G06232904', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_004', username: 'g-81232906', email: 'g-81232906@moe-dl.edu.my', nama: 'KHAYSAR BIN MOHD NOOR', no_staf: 'DELIMA-G81232906', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_006', username: 'g-78232902', email: 'g-78232902@moe-dl.edu.my', nama: 'ASNAH BINTI MD DANIL', no_staf: 'DELIMA-G78232902', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_007', username: 'g-30232903', email: 'g-30232903@moe-dl.edu.my', nama: 'DAYANG SABARIAH @ MILAH BINTI JOAS', no_staf: 'DELIMA-G30232903', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_008', username: 'g-86233208', email: 'g-86233208@moe-dl.edu.my', nama: 'SITI HABIBAH BINTI TAIP', no_staf: 'DELIMA-G86233208', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_009', username: 'g-20510582', email: 'g-20510582@moe-dl.edu.my', nama: 'MIMI NUR SHAHERA BINTI HAMINUS', no_staf: 'DELIMA-G20510582', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_010', username: 'g-40232910', email: 'g-40232910@moe-dl.edu.my', nama: 'NORMAWATI BINTI ISMAIL', no_staf: 'DELIMA-G40232910', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_011', username: 'g-94575251', email: 'g-94575251@moe-dl.edu.my', nama: 'NORLIANA E BINTI MUSNIN', no_staf: 'DELIMA-G94575251', role: 'guru', status: 'aktif', password_hash: 'XBA6019' },
  { id: 'usr_dl_012', username: 'g-38232909', email: 'g-38232909@moe-dl.edu.my', nama: 'NORADILAH BINTI RIBUT', no_staf: 'DELIMA-G38232909', role: 'penyelaras', status: 'aktif', password_hash: '#2027' },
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

// SENARAI MATA PELAJARAN (JADUAL INDUK SIRI 1/2027)
export const INITIAL_SUBJECTS: SubjectItem[] = [
  { id: 'subj_01', kod: 'BM', nama: 'Bahasa Melayu', jam_seminggu: 10 },
  { id: 'subj_02', kod: 'BI', nama: 'Bahasa Inggeris', jam_seminggu: 8 },
  { id: 'subj_03', kod: 'MT', nama: 'Matematik', jam_seminggu: 6 },
  { id: 'subj_04', kod: 'SN', nama: 'Sains', jam_seminggu: 4 },
  { id: 'subj_05', kod: 'PAI', nama: 'Pendidikan Agama Islam', jam_seminggu: 5 },
  { id: 'subj_06', kod: 'BA', nama: 'Bahasa Arab', jam_seminggu: 3 },
  { id: 'subj_07', kod: 'SEJ', nama: 'Sejarah', jam_seminggu: 2 },
  { id: 'subj_08', kod: 'RBT', nama: 'Reka Bentuk dan Teknologi', jam_seminggu: 2 },
  { id: 'subj_09', kod: 'PJ', nama: 'Pendidikan Jasmani', jam_seminggu: 2 },
  { id: 'subj_10', kod: 'PK', nama: 'Pendidikan Kesihatan', jam_seminggu: 1 },
  { id: 'subj_11', kod: 'PJPK', nama: 'Pendidikan Jasmani & Kesihatan', jam_seminggu: 2 },
  { id: 'subj_12', kod: 'PSV', nama: 'Pendidikan Seni Visual', jam_seminggu: 2 },
  { id: 'subj_13', kod: 'MZ', nama: 'Pendidikan Muzik', jam_seminggu: 1 },
  { id: 'subj_14', kod: 'TSM', nama: 'Tasmik / Al-Quran', jam_seminggu: 2 },
  { id: 'subj_15', kod: 'AM', nama: 'Alam & Manusia', jam_seminggu: 2 },
  { id: 'subj_16', kod: 'PERHIMPUNAN', nama: 'Perhimpunan Rasmi', jam_seminggu: 1 },
  { id: 'subj_17', kod: 'PEMULIHAN', nama: 'Pemulihan Khas & Bimbingan', jam_seminggu: 2 },
  { id: 'subj_18', kod: 'KOKO', nama: 'Unit Kokurikulum (Sukan & Permainan)', jam_seminggu: 1 }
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

// JADUAL WAKTU INDUK LENGKAP SK KEPAWA SIRI 1/2027 (Sumber: Jadual Induk Siri 1/2027 & Jadual Sukan Tahun 3–6)
export const OFFICIAL_MASTER_SCHEDULE: MasterScheduleItem[] = [
  // =========================================================
  // HARI ISNIN (T1: Balik 12.05 · T2-3: 11.50 · T4-6: 12.50)
  // =========================================================
  // Slot 1 (07:00-07:30)
  { id: 's1_isnin_1j_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '1 JINGGA', subjek: 'Perhimpunan Rasmi', subjekKod: 'PERHIMPUNAN', guru: 'Semua Guru', slotIds: ['S1'] },
  { id: 's1_isnin_2b_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '2 BIRU', subjek: 'Perhimpunan Rasmi', subjekKod: 'PERHIMPUNAN', guru: 'Semua Guru', slotIds: ['S1'] },
  { id: 's1_isnin_3u_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '3 UNGU', subjek: 'Perhimpunan Rasmi', subjekKod: 'PERHIMPUNAN', guru: 'Semua Guru', slotIds: ['S1'] },
  { id: 's1_isnin_4h_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '4 HIJAU', subjek: 'Perhimpunan Rasmi', subjekKod: 'PERHIMPUNAN', guru: 'Semua Guru', slotIds: ['S1'] },
  { id: 's1_isnin_5k_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '5 KUNING', subjek: 'Perhimpunan Rasmi', subjekKod: 'PERHIMPUNAN', guru: 'Semua Guru', slotIds: ['S1'] },
  { id: 's1_isnin_6m_01', hari: 'Isnin', masa: '07:00-07:30', kelas: '6 MERAH', subjek: 'Perhimpunan Rasmi', subjekKod: 'PERHIMPUNAN', guru: 'Semua Guru', slotIds: ['S1'] },

  // 1 JINGGA - Isnin (Pembentukan Karakter 9.30-9.45 · Rehat 9.45-10.05 · Balik 12.05)
  { id: 's1_isnin_1j_02', hari: 'Isnin', masa: '07:30-08:00', kelas: '1 JINGGA', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S2'] },
  { id: 's1_isnin_1j_03', hari: 'Isnin', masa: '08:00-08:30', kelas: '1 JINGGA', subjek: 'Alam & Manusia (+AM: RNM)', subjekKod: 'AM', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S3'] },
  { id: 's1_isnin_1j_04', hari: 'Isnin', masa: '08:30-09:30', kelas: '1 JINGGA', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S4', 'S5'] },
  { id: 's1_isnin_1j_05', hari: 'Isnin', masa: '10:05-11:05', kelas: '1 JINGGA', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S6', 'S7'] },
  { id: 's1_isnin_1j_06', hari: 'Isnin', masa: '11:05-12:05', kelas: '1 JINGGA', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S8', 'S9'] },

  // 2 BIRU - Isnin (7.00 - 11.50)
  { id: 's1_isnin_2b_02', hari: 'Isnin', masa: '07:30-08:30', kelas: '2 BIRU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S2', 'S3'] },
  { id: 's1_isnin_2b_03', hari: 'Isnin', masa: '08:30-09:30', kelas: '2 BIRU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S4', 'S5'] },
  { id: 's1_isnin_2b_04', hari: 'Isnin', masa: '09:50-10:50', kelas: '2 BIRU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S6', 'S7'] },
  { id: 's1_isnin_2b_05', hari: 'Isnin', masa: '10:50-11:50', kelas: '2 BIRU', subjek: 'Sains', subjekKod: 'SN', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S8', 'S9'] },

  // 3 UNGU - Isnin (7.00 - 11.50)
  { id: 's1_isnin_3u_02', hari: 'Isnin', masa: '07:30-08:30', kelas: '3 UNGU', subjek: 'Tasmik / Al-Quran', subjekKod: 'TSM', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S2', 'S3'] },
  { id: 's1_isnin_3u_03', hari: 'Isnin', masa: '08:30-09:30', kelas: '3 UNGU', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S4', 'S5'] },
  { id: 's1_isnin_3u_04', hari: 'Isnin', masa: '09:50-10:50', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S6', 'S7'] },
  { id: 's1_isnin_3u_05', hari: 'Isnin', masa: '10:50-11:20', kelas: '3 UNGU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S8'] },
  { id: 's1_isnin_3u_06', hari: 'Isnin', masa: '11:20-11:50', kelas: '3 UNGU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S9'] },

  // 4 HIJAU - Isnin (7.00 - 12.50)
  { id: 's1_isnin_4h_02', hari: 'Isnin', masa: '07:30-08:30', kelas: '4 HIJAU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S2', 'S3'] },
  { id: 's1_isnin_4h_03', hari: 'Isnin', masa: '08:30-09:30', kelas: '4 HIJAU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S4', 'S5'] },
  { id: 's1_isnin_4h_04', hari: 'Isnin', masa: '09:50-10:50', kelas: '4 HIJAU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S6', 'S7'] },
  { id: 's1_isnin_4h_05', hari: 'Isnin', masa: '10:50-11:50', kelas: '4 HIJAU', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S8', 'S9'] },
  { id: 's1_isnin_4h_06', hari: 'Isnin', masa: '11:50-12:50', kelas: '4 HIJAU', subjek: 'Sains', subjekKod: 'SN', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S10', 'S11'] },

  // 5 KUNING - Isnin (7.00 - 12.50)
  { id: 's1_isnin_5k_02', hari: 'Isnin', masa: '07:30-08:30', kelas: '5 KUNING', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S2', 'S3'] },
  { id: 's1_isnin_5k_03', hari: 'Isnin', masa: '08:30-09:30', kelas: '5 KUNING', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S4', 'S5'] },
  { id: 's1_isnin_5k_04', hari: 'Isnin', masa: '09:50-10:20', kelas: '5 KUNING', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S6'] },
  { id: 's1_isnin_5k_05', hari: 'Isnin', masa: '10:20-11:20', kelas: '5 KUNING', subjek: 'Sains', subjekKod: 'SN', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S7', 'S8'] },
  { id: 's1_isnin_5k_06', hari: 'Isnin', masa: '11:20-12:20', kelas: '5 KUNING', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S9', 'S10'] },
  { id: 's1_isnin_5k_07', hari: 'Isnin', masa: '12:20-12:50', kelas: '5 KUNING', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S11'] },

  // 6 MERAH - Isnin (7.00 - 12.50)
  { id: 's1_isnin_6m_02', hari: 'Isnin', masa: '07:30-08:30', kelas: '6 MERAH', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S2', 'S3'] },
  { id: 's1_isnin_6m_03', hari: 'Isnin', masa: '08:30-09:00', kelas: '6 MERAH', subjek: 'Reka Bentuk dan Teknologi', subjekKod: 'RBT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S4'] },
  { id: 's1_isnin_6m_04', hari: 'Isnin', masa: '09:00-09:30', kelas: '6 MERAH', subjek: 'Sains', subjekKod: 'SN', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S5'] },
  { id: 's1_isnin_6m_05', hari: 'Isnin', masa: '09:50-10:20', kelas: '6 MERAH', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S6'] },
  { id: 's1_isnin_6m_06', hari: 'Isnin', masa: '10:20-11:20', kelas: '6 MERAH', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S7', 'S8'] },
  { id: 's1_isnin_6m_07', hari: 'Isnin', masa: '11:20-12:20', kelas: '6 MERAH', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S9', 'S10'] },
  { id: 's1_isnin_6m_08', hari: 'Isnin', masa: '12:20-12:50', kelas: '6 MERAH', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S11'] },

  // =========================================================
  // HARI SELASA (T1: Balik 12.05 · T2-6: Balik 12.20)
  // =========================================================
  // 1 JINGGA - Selasa (Pembentukan Karakter 9.30-9.45 · Rehat 9.45-10.05 · Balik 12.05)
  { id: 's1_selasa_1j_01', hari: 'Selasa', masa: '07:00-07:30', kelas: '1 JINGGA', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S1'] },
  { id: 's1_selasa_1j_02', hari: 'Selasa', masa: '07:30-08:30', kelas: '1 JINGGA', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S2', 'S3'] },
  { id: 's1_selasa_1j_03', hari: 'Selasa', masa: '08:30-09:30', kelas: '1 JINGGA', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S4', 'S5'] },
  { id: 's1_selasa_1j_04', hari: 'Selasa', masa: '10:05-11:05', kelas: '1 JINGGA', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S6', 'S7'] },
  { id: 's1_selasa_1j_05', hari: 'Selasa', masa: '11:05-12:05', kelas: '1 JINGGA', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S8', 'S9'] },

  // 2 BIRU - Selasa (7.00 - 12.20)
  { id: 's1_selasa_2b_01', hari: 'Selasa', masa: '07:00-07:30', kelas: '2 BIRU', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'MOHD ZAHARI BIN TIBIN', slotIds: ['S1'] },
  { id: 's1_selasa_2b_02', hari: 'Selasa', masa: '07:30-08:30', kelas: '2 BIRU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S2', 'S3'] },
  { id: 's1_selasa_2b_03', hari: 'Selasa', masa: '08:30-09:30', kelas: '2 BIRU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S4', 'S5'] },
  { id: 's1_selasa_2b_04', hari: 'Selasa', masa: '09:50-10:20', kelas: '2 BIRU', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S6'] },
  { id: 's1_selasa_2b_05', hari: 'Selasa', masa: '10:20-11:20', kelas: '2 BIRU', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S7', 'S8'] },
  { id: 's1_selasa_2b_06', hari: 'Selasa', masa: '11:20-12:20', kelas: '2 BIRU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S9', 'S10'] },

  // 3 UNGU - Selasa (7.00 - 12.20)
  { id: 's1_selasa_3u_01', hari: 'Selasa', masa: '07:00-08:00', kelas: '3 UNGU', subjek: 'Sains', subjekKod: 'SN', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S1', 'S2'] },
  { id: 's1_selasa_3u_02', hari: 'Selasa', masa: '08:00-09:00', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S3', 'S4'] },
  { id: 's1_selasa_3u_03', hari: 'Selasa', masa: '09:00-09:30', kelas: '3 UNGU', subjek: 'Pendidikan Muzik', subjekKod: 'MZ', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S5'] },
  { id: 's1_selasa_3u_04', hari: 'Selasa', masa: '09:50-10:50', kelas: '3 UNGU', subjek: 'Matematik', subjekKod: 'MT', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S6', 'S7'] },
  { id: 's1_selasa_3u_05', hari: 'Selasa', masa: '10:50-11:50', kelas: '3 UNGU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S8', 'S9'] },
  { id: 's1_selasa_3u_06', hari: 'Selasa', masa: '11:50-12:20', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S10'] },

  // 4 HIJAU - Selasa (7.00 - 12.20)
  { id: 's1_selasa_4h_01', hari: 'Selasa', masa: '07:00-07:30', kelas: '4 HIJAU', subjek: 'Reka Bentuk dan Teknologi', subjekKod: 'RBT', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S1'] },
  { id: 's1_selasa_4h_02', hari: 'Selasa', masa: '07:30-08:30', kelas: '4 HIJAU', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S2', 'S3'] },
  { id: 's1_selasa_4h_03', hari: 'Selasa', masa: '08:30-09:30', kelas: '4 HIJAU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S4', 'S5'] },
  { id: 's1_selasa_4h_04', hari: 'Selasa', masa: '09:50-10:50', kelas: '4 HIJAU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S6', 'S7'] },
  { id: 's1_selasa_4h_05', hari: 'Selasa', masa: '10:50-11:50', kelas: '4 HIJAU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S8', 'S9'] },
  { id: 's1_selasa_4h_06', hari: 'Selasa', masa: '11:50-12:20', kelas: '4 HIJAU', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S10'] },

  // 5 KUNING - Selasa (7.00 - 12.20)
  { id: 's1_selasa_5k_01', hari: 'Selasa', masa: '07:00-08:00', kelas: '5 KUNING', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S1', 'S2'] },
  { id: 's1_selasa_5k_02', hari: 'Selasa', masa: '08:00-09:00', kelas: '5 KUNING', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'MOHD ZAHARI BIN TIBIN', slotIds: ['S3', 'S4'] },
  { id: 's1_selasa_5k_03', hari: 'Selasa', masa: '09:00-09:30', kelas: '5 KUNING', subjek: 'Sejarah', subjekKod: 'SEJ', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S5'] },
  { id: 's1_selasa_5k_04', hari: 'Selasa', masa: '09:50-10:50', kelas: '5 KUNING', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S6', 'S7'] },
  { id: 's1_selasa_5k_05', hari: 'Selasa', masa: '10:50-11:20', kelas: '5 KUNING', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S8'] },
  { id: 's1_selasa_5k_06', hari: 'Selasa', masa: '11:20-12:20', kelas: '5 KUNING', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S9', 'S10'] },

  // 6 MERAH - Selasa (7.00 - 12.20)
  { id: 's1_selasa_6m_01', hari: 'Selasa', masa: '07:00-07:30', kelas: '6 MERAH', subjek: 'Sains', subjekKod: 'SN', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S1'] },
  { id: 's1_selasa_6m_02', hari: 'Selasa', masa: '07:30-08:30', kelas: '6 MERAH', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S2', 'S3'] },
  { id: 's1_selasa_6m_03', hari: 'Selasa', masa: '08:30-09:30', kelas: '6 MERAH', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S4', 'S5'] },
  { id: 's1_selasa_6m_04', hari: 'Selasa', masa: '09:50-10:50', kelas: '6 MERAH', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S6', 'S7'] },
  { id: 's1_selasa_6m_05', hari: 'Selasa', masa: '10:50-11:20', kelas: '6 MERAH', subjek: 'Pendidikan Muzik', subjekKod: 'MZ', guru: 'MOHD ZAHARI BIN TIBIN', slotIds: ['S8'] },
  { id: 's1_selasa_6m_06', hari: 'Selasa', masa: '11:20-12:20', kelas: '6 MERAH', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S9', 'S10'] },

  // =========================================================
  // HARI RABU
  // T1 & T2: Jadual Induk Biasa (Tiada Sukan Rabu)
  // T3 – T6: Kokum 7.00-8.00 + Anjakan PdP W1-W10 (8.00-13.20)
  // =========================================================
  // 1 JINGGA - Rabu (Induk Biasa · Balik 12.05)
  { id: 's1_rabu_1j_01', hari: 'Rabu', masa: '07:00-08:00', kelas: '1 JINGGA', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S1', 'S2'] },
  { id: 's1_rabu_1j_02', hari: 'Rabu', masa: '08:00-09:00', kelas: '1 JINGGA', subjek: 'Tasmik / Al-Quran', subjekKod: 'TSM', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S3', 'S4'] },
  { id: 's1_rabu_1j_03', hari: 'Rabu', masa: '09:00-09:30', kelas: '1 JINGGA', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S5'] },
  { id: 's1_rabu_1j_04', hari: 'Rabu', masa: '10:05-11:05', kelas: '1 JINGGA', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S6', 'S7'] },
  { id: 's1_rabu_1j_05', hari: 'Rabu', masa: '11:05-11:35', kelas: '1 JINGGA', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S8'] },
  { id: 's1_rabu_1j_06', hari: 'Rabu', masa: '11:35-12:05', kelas: '1 JINGGA', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S9'] },

  // 2 BIRU - Rabu (Induk Biasa · Balik 12.20)
  { id: 's1_rabu_2b_01', hari: 'Rabu', masa: '07:00-07:30', kelas: '2 BIRU', subjek: 'Pendidikan Muzik', subjekKod: 'MZ', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S1'] },
  { id: 's1_rabu_2b_02', hari: 'Rabu', masa: '07:30-08:30', kelas: '2 BIRU', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S2', 'S3'] },
  { id: 's1_rabu_2b_03', hari: 'Rabu', masa: '08:30-09:30', kelas: '2 BIRU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S4', 'S5'] },
  { id: 's1_rabu_2b_04', hari: 'Rabu', masa: '09:50-10:20', kelas: '2 BIRU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S6'] },
  { id: 's1_rabu_2b_05', hari: 'Rabu', masa: '10:20-11:20', kelas: '2 BIRU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S7', 'S8'] },
  { id: 's1_rabu_2b_06', hari: 'Rabu', masa: '11:20-12:20', kelas: '2 BIRU', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S9', 'S10'] },

  // Unit Kokurikulum (Sukan & Permainan) — HANYA TAHUN 3, 4, 5 & 6 (07:00-08:00)
  { id: 's1_rabu_3u_00', hari: 'Rabu', masa: '07:00-08:00', kelas: '3 UNGU', subjek: 'Unit Kokurikulum (Sukan & Permainan)', subjekKod: 'KOKO', guru: 'Semua Guru', slotIds: ['S1', 'S2'] },
  { id: 's1_rabu_4h_00', hari: 'Rabu', masa: '07:00-08:00', kelas: '4 HIJAU', subjek: 'Unit Kokurikulum (Sukan & Permainan)', subjekKod: 'KOKO', guru: 'Semua Guru', slotIds: ['S1', 'S2'] },
  { id: 's1_rabu_5k_00', hari: 'Rabu', masa: '07:00-08:00', kelas: '5 KUNING', subjek: 'Unit Kokurikulum (Sukan & Permainan)', subjekKod: 'KOKO', guru: 'Semua Guru', slotIds: ['S1', 'S2'] },
  { id: 's1_rabu_6m_00', hari: 'Rabu', masa: '07:00-08:00', kelas: '6 MERAH', subjek: 'Unit Kokurikulum (Sukan & Permainan)', subjekKod: 'KOKO', guru: 'Semua Guru', slotIds: ['S1', 'S2'] },

  // 3 UNGU - Rabu (Sukan & Permainan · PdP 08:00 - 13:20)
  { id: 's1_rabu_3u_01', hari: 'Rabu', masa: '08:00-08:30', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S3'] },
  { id: 's1_rabu_3u_02', hari: 'Rabu', masa: '08:30-09:00', kelas: '3 UNGU', subjek: 'Pendidikan Kesihatan', subjekKod: 'PK', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S4'] },
  { id: 's1_rabu_3u_03', hari: 'Rabu', masa: '09:00-09:30', kelas: '3 UNGU', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S5'] },
  { id: 's1_rabu_3u_04', hari: 'Rabu', masa: '09:50-10:20', kelas: '3 UNGU', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S6'] },
  { id: 's1_rabu_3u_05', hari: 'Rabu', masa: '10:20-10:50', kelas: '3 UNGU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S7'] },
  { id: 's1_rabu_3u_06', hari: 'Rabu', masa: '10:50-11:20', kelas: '3 UNGU', subjek: 'Sains', subjekKod: 'SN', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S8'] },
  { id: 's1_rabu_3u_07', hari: 'Rabu', masa: '11:20-12:20', kelas: '3 UNGU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S9', 'S10'] },
  { id: 's1_rabu_3u_08', hari: 'Rabu', masa: '12:20-13:20', kelas: '3 UNGU', subjek: 'Matematik', subjekKod: 'MT', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S11', 'S12'] },

  // 4 HIJAU - Rabu (Sukan & Permainan · PdP 08:00 - 13:20)
  { id: 's1_rabu_4h_01', hari: 'Rabu', masa: '08:00-09:00', kelas: '4 HIJAU', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'MOHD ZAHARI BIN TIBIN', slotIds: ['S3', 'S4'] },
  { id: 's1_rabu_4h_02', hari: 'Rabu', masa: '09:00-09:30', kelas: '4 HIJAU', subjek: 'Reka Bentuk dan Teknologi', subjekKod: 'RBT', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S5'] },
  { id: 's1_rabu_4h_03', hari: 'Rabu', masa: '09:50-10:50', kelas: '4 HIJAU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S6', 'S7'] },
  { id: 's1_rabu_4h_04', hari: 'Rabu', masa: '10:50-11:20', kelas: '4 HIJAU', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S8'] },
  { id: 's1_rabu_4h_05', hari: 'Rabu', masa: '11:20-12:20', kelas: '4 HIJAU', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S9', 'S10'] },
  { id: 's1_rabu_4h_06', hari: 'Rabu', masa: '12:20-13:20', kelas: '4 HIJAU', subjek: 'Sains', subjekKod: 'SN', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S11', 'S12'] },

  // 5 KUNING - Rabu (Sukan & Permainan · PdP 08:00 - 13:20)
  { id: 's1_rabu_5k_01', hari: 'Rabu', masa: '08:00-08:30', kelas: '5 KUNING', subjek: 'Sejarah', subjekKod: 'SEJ', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S3'] },
  { id: 's1_rabu_5k_02', hari: 'Rabu', masa: '08:30-09:30', kelas: '5 KUNING', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S4', 'S5'] },
  { id: 's1_rabu_5k_03', hari: 'Rabu', masa: '09:50-10:50', kelas: '5 KUNING', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S6', 'S7'] },
  { id: 's1_rabu_5k_04', hari: 'Rabu', masa: '10:50-11:20', kelas: '5 KUNING', subjek: 'Reka Bentuk dan Teknologi', subjekKod: 'RBT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S8'] },
  { id: 's1_rabu_5k_05', hari: 'Rabu', masa: '11:20-12:20', kelas: '5 KUNING', subjek: 'Sains', subjekKod: 'SN', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S9', 'S10'] },
  { id: 's1_rabu_5k_06', hari: 'Rabu', masa: '12:20-13:20', kelas: '5 KUNING', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S11', 'S12'] },

  // 6 MERAH - Rabu (Sukan & Permainan · PdP 08:00 - 13:20)
  { id: 's1_rabu_6m_01', hari: 'Rabu', masa: '08:00-08:30', kelas: '6 MERAH', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S3'] },
  { id: 's1_rabu_6m_02', hari: 'Rabu', masa: '08:30-09:30', kelas: '6 MERAH', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S4', 'S5'] },
  { id: 's1_rabu_6m_03', hari: 'Rabu', masa: '09:50-10:50', kelas: '6 MERAH', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S6', 'S7'] },
  { id: 's1_rabu_6m_04', hari: 'Rabu', masa: '10:50-11:50', kelas: '6 MERAH', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S8', 'S9'] },
  { id: 's1_rabu_6m_05', hari: 'Rabu', masa: '11:50-12:20', kelas: '6 MERAH', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S10'] },
  { id: 's1_rabu_6m_06', hari: 'Rabu', masa: '12:20-13:20', kelas: '6 MERAH', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S11', 'S12'] },

  // =========================================================
  // HARI KHAMIS (T1: 12.35 · T2-3: 12.20 · T4-6: 12.50)
  // =========================================================
  // 1 JINGGA - Khamis (Pembentukan Karakter 9.30-9.45 · Rehat 9.45-10.05 · Balik 12.35)
  { id: 's1_khamis_1j_01', hari: 'Khamis', masa: '07:00-08:00', kelas: '1 JINGGA', subjek: 'Alam & Manusia (+AM: RNM)', subjekKod: 'AM', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S1', 'S2'] },
  { id: 's1_khamis_1j_02', hari: 'Khamis', masa: '08:00-09:00', kelas: '1 JINGGA', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S3', 'S4'] },
  { id: 's1_khamis_1j_03', hari: 'Khamis', masa: '09:00-09:30', kelas: '1 JINGGA', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S5'] },
  { id: 's1_khamis_1j_04', hari: 'Khamis', masa: '10:05-11:05', kelas: '1 JINGGA', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S6', 'S7'] },
  { id: 's1_khamis_1j_05', hari: 'Khamis', masa: '11:05-12:05', kelas: '1 JINGGA', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S8', 'S9'] },
  { id: 's1_khamis_1j_06', hari: 'Khamis', masa: '12:05-12:35', kelas: '1 JINGGA', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S10'] },

  // 2 BIRU - Khamis (7.00 - 12.20)
  { id: 's1_khamis_2b_01', hari: 'Khamis', masa: '07:00-08:00', kelas: '2 BIRU', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S1', 'S2'] },
  { id: 's1_khamis_2b_02', hari: 'Khamis', masa: '08:00-08:30', kelas: '2 BIRU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S3'] },
  { id: 's1_khamis_2b_03', hari: 'Khamis', masa: '08:30-09:30', kelas: '2 BIRU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S4', 'S5'] },
  { id: 's1_khamis_2b_04', hari: 'Khamis', masa: '09:50-10:20', kelas: '2 BIRU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S6'] },
  { id: 's1_khamis_2b_05', hari: 'Khamis', masa: '10:20-10:50', kelas: '2 BIRU', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S7'] },
  { id: 's1_khamis_2b_06', hari: 'Khamis', masa: '10:50-11:50', kelas: '2 BIRU', subjek: 'Tasmik / Al-Quran', subjekKod: 'TSM', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S8', 'S9'] },
  { id: 's1_khamis_2b_07', hari: 'Khamis', masa: '11:50-12:20', kelas: '2 BIRU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S10'] },

  // 3 UNGU - Khamis (7.00 - 12.20)
  { id: 's1_khamis_3u_01', hari: 'Khamis', masa: '07:00-08:00', kelas: '3 UNGU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S1', 'S2'] },
  { id: 's1_khamis_3u_02', hari: 'Khamis', masa: '08:00-09:00', kelas: '3 UNGU', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'MOHD ZAHARI BIN TIBIN', slotIds: ['S3', 'S4'] },
  { id: 's1_khamis_3u_03', hari: 'Khamis', masa: '09:00-09:30', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S5'] },
  { id: 's1_khamis_3u_04', hari: 'Khamis', masa: '09:50-10:50', kelas: '3 UNGU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S6', 'S7'] },
  { id: 's1_khamis_3u_05', hari: 'Khamis', masa: '10:50-11:20', kelas: '3 UNGU', subjek: 'Matematik', subjekKod: 'MT', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S8'] },
  { id: 's1_khamis_3u_06', hari: 'Khamis', masa: '11:20-12:20', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S9', 'S10'] },

  // 4 HIJAU - Khamis (7.00 - 12.50)
  { id: 's1_khamis_4h_01', hari: 'Khamis', masa: '07:00-07:30', kelas: '4 HIJAU', subjek: 'Pendidikan Kesihatan', subjekKod: 'PK', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S1'] },
  { id: 's1_khamis_4h_02', hari: 'Khamis', masa: '07:30-08:00', kelas: '4 HIJAU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S2'] },
  { id: 's1_khamis_4h_03', hari: 'Khamis', masa: '08:00-08:30', kelas: '4 HIJAU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S3'] },
  { id: 's1_khamis_4h_04', hari: 'Khamis', masa: '08:30-09:30', kelas: '4 HIJAU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S4', 'S5'] },
  { id: 's1_khamis_4h_05', hari: 'Khamis', masa: '09:50-10:50', kelas: '4 HIJAU', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S6', 'S7'] },
  { id: 's1_khamis_4h_06', hari: 'Khamis', masa: '10:50-11:20', kelas: '4 HIJAU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S8'] },
  { id: 's1_khamis_4h_07', hari: 'Khamis', masa: '11:20-11:50', kelas: '4 HIJAU', subjek: 'Pendidikan Muzik', subjekKod: 'MZ', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S9'] },
  { id: 's1_khamis_4h_08', hari: 'Khamis', masa: '11:50-12:50', kelas: '4 HIJAU', subjek: 'Sejarah', subjekKod: 'SEJ', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S10', 'S11'] },

  // 5 KUNING - Khamis (7.00 - 12.50)
  { id: 's1_khamis_5k_01', hari: 'Khamis', masa: '07:00-07:30', kelas: '5 KUNING', subjek: 'Pendidikan Muzik', subjekKod: 'MZ', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S1'] },
  { id: 's1_khamis_5k_02', hari: 'Khamis', masa: '07:30-08:00', kelas: '5 KUNING', subjek: 'Pendidikan Kesihatan', subjekKod: 'PK', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S2'] },
  { id: 's1_khamis_5k_03', hari: 'Khamis', masa: '08:00-08:30', kelas: '5 KUNING', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S3'] },
  { id: 's1_khamis_5k_04', hari: 'Khamis', masa: '08:30-09:30', kelas: '5 KUNING', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S4', 'S5'] },
  { id: 's1_khamis_5k_05', hari: 'Khamis', masa: '09:50-10:50', kelas: '5 KUNING', subjek: 'Tasmik / Al-Quran', subjekKod: 'TSM', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S6', 'S7'] },
  { id: 's1_khamis_5k_06', hari: 'Khamis', masa: '10:50-11:50', kelas: '5 KUNING', subjek: 'Pendidikan Seni Visual', subjekKod: 'PSV', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S8', 'S9'] },
  { id: 's1_khamis_5k_07', hari: 'Khamis', masa: '11:50-12:20', kelas: '5 KUNING', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S10'] },
  { id: 's1_khamis_5k_08', hari: 'Khamis', masa: '12:20-12:50', kelas: '5 KUNING', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S11'] },

  // 6 MERAH - Khamis (7.00 - 12.50)
  { id: 's1_khamis_6m_01', hari: 'Khamis', masa: '07:00-08:00', kelas: '6 MERAH', subjek: 'Sejarah', subjekKod: 'SEJ', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S1', 'S2'] },
  { id: 's1_khamis_6m_02', hari: 'Khamis', masa: '08:00-09:00', kelas: '6 MERAH', subjek: 'Tasmik / Al-Quran', subjekKod: 'TSM', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S3', 'S4'] },
  { id: 's1_khamis_6m_03', hari: 'Khamis', masa: '09:00-09:30', kelas: '6 MERAH', subjek: 'Reka Bentuk dan Teknologi', subjekKod: 'RBT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S5'] },
  { id: 's1_khamis_6m_04', hari: 'Khamis', masa: '09:50-10:20', kelas: '6 MERAH', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S6'] },
  { id: 's1_khamis_6m_05', hari: 'Khamis', masa: '10:20-11:20', kelas: '6 MERAH', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S7', 'S8'] },
  { id: 's1_khamis_6m_06', hari: 'Khamis', masa: '11:20-11:50', kelas: '6 MERAH', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S9'] },
  { id: 's1_khamis_6m_07', hari: 'Khamis', masa: '11:50-12:50', kelas: '6 MERAH', subjek: 'Sains', subjekKod: 'SN', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S10', 'S11'] },

  // =========================================================
  // HARI JUMAAT (T1: 11.35 · T2-6: 11.20)
  // =========================================================
  // 1 JINGGA - Jumaat (Pembentukan Karakter 9.30-9.45 · Rehat 9.45-10.05 · Balik 11.35)
  { id: 's1_jumaat_1j_01', hari: 'Jumaat', masa: '07:00-08:00', kelas: '1 JINGGA', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S1', 'S2'] },
  { id: 's1_jumaat_1j_02', hari: 'Jumaat', masa: '08:00-09:00', kelas: '1 JINGGA', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S3', 'S4'] },
  { id: 's1_jumaat_1j_03', hari: 'Jumaat', masa: '09:00-09:30', kelas: '1 JINGGA', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S5'] },
  { id: 's1_jumaat_1j_04', hari: 'Jumaat', masa: '10:05-10:35', kelas: '1 JINGGA', subjek: 'Alam & Manusia (+AM: RNM)', subjekKod: 'AM', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S6'] },
  { id: 's1_jumaat_1j_05', hari: 'Jumaat', masa: '10:35-11:35', kelas: '1 JINGGA', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S7', 'S8'] },

  // 2 BIRU - Jumaat (7.00 - 11.20)
  { id: 's1_jumaat_2b_01', hari: 'Jumaat', masa: '07:00-07:30', kelas: '2 BIRU', subjek: 'Pendidikan Jasmani', subjekKod: 'PJ', guru: 'MOHD ZAHARI BIN TIBIN', slotIds: ['S1'] },
  { id: 's1_jumaat_2b_02', hari: 'Jumaat', masa: '07:30-08:00', kelas: '2 BIRU', subjek: 'Pendidikan Kesihatan', subjekKod: 'PK', guru: 'MOHD ZAHARI BIN TIBIN', slotIds: ['S2'] },
  { id: 's1_jumaat_2b_03', hari: 'Jumaat', masa: '08:00-09:00', kelas: '2 BIRU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S3', 'S4'] },
  { id: 's1_jumaat_2b_04', hari: 'Jumaat', masa: '09:00-09:30', kelas: '2 BIRU', subjek: 'Sains', subjekKod: 'SN', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S5'] },
  { id: 's1_jumaat_2b_05', hari: 'Jumaat', masa: '09:50-10:50', kelas: '2 BIRU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'ASNAH BINTI MD DANIL', slotIds: ['S6', 'S7'] },
  { id: 's1_jumaat_2b_06', hari: 'Jumaat', masa: '10:50-11:20', kelas: '2 BIRU', subjek: 'Matematik', subjekKod: 'MT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S8'] },

  // 3 UNGU - Jumaat (7.00 - 11.20)
  { id: 's1_jumaat_3u_01', hari: 'Jumaat', masa: '07:00-08:00', kelas: '3 UNGU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S1', 'S2'] },
  { id: 's1_jumaat_3u_02', hari: 'Jumaat', masa: '08:00-09:00', kelas: '3 UNGU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'ROHIDAH @ NORIDAH BINTI MASLIN', slotIds: ['S3', 'S4'] },
  { id: 's1_jumaat_3u_03', hari: 'Jumaat', masa: '09:00-09:30', kelas: '3 UNGU', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S5'] },
  { id: 's1_jumaat_3u_04', hari: 'Jumaat', masa: '09:50-10:20', kelas: '3 UNGU', subjek: 'Matematik', subjekKod: 'MT', guru: 'NURTITAH BINTI MEMBUAI', slotIds: ['S6'] },
  { id: 's1_jumaat_3u_05', hari: 'Jumaat', masa: '10:20-11:20', kelas: '3 UNGU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'NORADILAH BINTI RIBUT', slotIds: ['S7', 'S8'] },

  // 4 HIJAU - Jumaat (7.00 - 11.20)
  { id: 's1_jumaat_4h_01', hari: 'Jumaat', masa: '07:00-08:00', kelas: '4 HIJAU', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S1', 'S2'] },
  { id: 's1_jumaat_4h_02', hari: 'Jumaat', masa: '08:00-08:30', kelas: '4 HIJAU', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S3'] },
  { id: 's1_jumaat_4h_03', hari: 'Jumaat', masa: '08:30-09:30', kelas: '4 HIJAU', subjek: 'Tasmik / Al-Quran', subjekKod: 'TSM', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S4', 'S5'] },
  { id: 's1_jumaat_4h_04', hari: 'Jumaat', masa: '09:50-10:50', kelas: '4 HIJAU', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S6', 'S7'] },
  { id: 's1_jumaat_4h_05', hari: 'Jumaat', masa: '10:50-11:20', kelas: '4 HIJAU', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S8'] },

  // 5 KUNING - Jumaat (7.00 - 11.20)
  { id: 's1_jumaat_5k_01', hari: 'Jumaat', masa: '07:00-08:00', kelas: '5 KUNING', subjek: 'Bahasa Arab', subjekKod: 'BA', guru: 'NORMAWATI BINTI ISMAIL', slotIds: ['S1', 'S2'] },
  { id: 's1_jumaat_5k_02', hari: 'Jumaat', masa: '08:00-08:30', kelas: '5 KUNING', subjek: 'Reka Bentuk dan Teknologi', subjekKod: 'RBT', guru: 'NORLIANA E BINTI MUSNIN', slotIds: ['S3'] },
  { id: 's1_jumaat_5k_03', hari: 'Jumaat', masa: '08:30-09:30', kelas: '5 KUNING', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S4', 'S5'] },
  { id: 's1_jumaat_5k_04', hari: 'Jumaat', masa: '09:50-10:20', kelas: '5 KUNING', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S6'] },
  { id: 's1_jumaat_5k_05', hari: 'Jumaat', masa: '10:20-11:20', kelas: '5 KUNING', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S7', 'S8'] },

  // 6 MERAH - Jumaat (7.00 - 11.20)
  { id: 's1_jumaat_6m_01', hari: 'Jumaat', masa: '07:00-08:00', kelas: '6 MERAH', subjek: 'Matematik', subjekKod: 'MT', guru: 'MIMI NUR SHAHERA BINTI HAMINUS', slotIds: ['S1', 'S2'] },
  { id: 's1_jumaat_6m_02', hari: 'Jumaat', masa: '08:00-09:00', kelas: '6 MERAH', subjek: 'Bahasa Inggeris', subjekKod: 'BI', guru: 'KHAYSAR BIN MOHD NOOR', slotIds: ['S3', 'S4'] },
  { id: 's1_jumaat_6m_03', hari: 'Jumaat', masa: '09:00-09:30', kelas: '6 MERAH', subjek: 'Pendidikan Kesihatan', subjekKod: 'PK', guru: 'SITI HABIBAH BINTI TAIP', slotIds: ['S5'] },
  { id: 's1_jumaat_6m_04', hari: 'Jumaat', masa: '09:50-10:20', kelas: '6 MERAH', subjek: 'Pendidikan Agama Islam', subjekKod: 'PAI', guru: 'SITI FAIRUZ BINTI ABD RAHMAN', slotIds: ['S6'] },
  { id: 's1_jumaat_6m_05', hari: 'Jumaat', masa: '10:20-11:20', kelas: '6 MERAH', subjek: 'Bahasa Melayu', subjekKod: 'BM', guru: 'DAYANG SABARIAH @ MILAH BINTI JOAS', slotIds: ['S7', 'S8'] }
];

// JANA REKOD SLOT JADUAL WAKTU INTERAKTIF LENGKAP
export const generateFullInitialTimetable = (): TimetableSlot[] => {
  const slotsList: TimetableSlot[] = [];

  OFFICIAL_MASTER_SCHEDULE.forEach((item) => {
    item.slotIds.forEach((slotId, index) => {
      const room = item.subjekKod === 'PERHIMPUNAN' ? 'Tapak Perhimpunan' :
                   item.subjekKod === 'KOKO' ? 'Tapak Perhimpunan / Padang' :
                   item.subjekKod === 'SN' ? 'Makmal Sains' :
                   item.subjekKod === 'PAI' || item.subjekKod === 'PI' || item.subjekKod === 'TSM' || item.subjekKod === 'TAS' ? 'Surau' :
                   item.subjekKod === 'RBT' ? 'Bengkel RBT' :
                   item.subjekKod === 'MZ' || item.subjekKod === 'MK' ? 'Bilik Muzik' :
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

export const SUKAN_RABU_QR_CONFIG = {
  id: 'qr_sukan_rabu',
  nama: 'SUKAN & PERMAINAN (RABU)',
  tajuk: 'UNIT KOKURIKULUM · SUKAN & PERMAINAN',
  hari: 'Rabu' as const,
  masaDisplay: '07:00 – 08:00 Pagi (Slot 1 & 2)',
  masaCode: '07:00-08:00',
  lokasi: 'Tapak Perhimpunan / Padang',
  subjek: 'Unit Kokurikulum (Sukan & Permainan)',
  subjekKod: 'KOKO',
  slotId: 'S1',
  qrCode: 'SKK-2027-SUKAN-RABU',
  scanParam: 'SUKAN-RABU',
  tanggungjawabLabel: 'Tahun 3 – 6 (3 UNGU, 4 HIJAU, 5 KUNING, 6 MERAH) · Semua Guru Bertugas'
};

export const isSukanRabuTarget = (raw?: string | null): boolean => {
  if (!raw) return false;
  const upper = raw.trim().toUpperCase();
  const compact = upper.replace(/[\s\-_&]+/g, '');
  return (
    upper === SUKAN_RABU_QR_CONFIG.nama ||
    upper === SUKAN_RABU_QR_CONFIG.qrCode ||
    upper === SUKAN_RABU_QR_CONFIG.scanParam ||
    compact.includes('SUKANRABU') ||
    compact.includes('SUKANPERMAINAN') ||
    compact === 'SUKAN' ||
    compact === 'KOKO' ||
    compact === 'KOKURIKULUM'
  );
};

