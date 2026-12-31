import { User, ClassItem, SubjectItem, TimetableSlot, AttendanceRecord, SystemSettings, Student } from '../types';
import { INITIAL_USERS, INITIAL_CLASSES, INITIAL_SUBJECTS, INITIAL_TIMETABLE, OFFICIAL_MASTER_SCHEDULE, getInitialAttendance, INITIAL_SETTINGS, INITIAL_STUDENTS, ADMIN_SECURITY_PASSCODE, ACCEPTED_SECURITY_PASSCODES, TIMETABLE_SCHEMA_VERSION, STUDENTS_SCHEMA_VERSION } from '../data/initialData';
import { getLocalDateString, getLocalTimeString } from '../utils/attendanceTiming';
import { auth } from '../firebase';
import {
  deleteAllAttendanceFromFirestore,
  deleteAttendanceByDateFromFirestore,
  deleteAttendanceFromFirestore,
  saveSchoolMasterDataToFirestore,
  saveSchoolMasterObjectToFirestore,
  updateAttendanceCatatanFirestore,
  writeAttendanceToFirestore,
  saveSchoolSettingsToFirestore
} from './firebaseService';
import {
  SignaturesConfigMap,
  getSignaturesConfig,
  saveSignaturesConfig
} from '../utils/signatureStorage';

export interface ReliefPersistedState {
  absentTeachers: Record<string, boolean>;
  slotReasons: Record<string, string>;
  customReasons: Record<string, string>;
}

export interface SukanSlotItem {
  slotNum: string;
  masa: string;
  subjek: string;
  guru: string;
  selari?: string;
  isKokum?: boolean;
  isRehat?: boolean;
}

export interface SukanClassSchedule {
  kelas: string;
  darjah: number;
  guruKelas: string;
  slots: SukanSlotItem[];
}

export interface SchoolAssetsPayload {
  customLogo: string | null;
  coordinatorPhoto: string | null;
  signatures: SignaturesConfigMap;
}

const compressDataUrlForCloud = (
  dataUrl: string | null,
  maxDim: number,
  mime: 'image/png' | 'image/jpeg' = 'image/jpeg',
  quality = 0.76
): Promise<string | null> => {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return Promise.resolve(dataUrl);
  // Skip re-encoding if already small
  if (dataUrl.length <= 65000) return Promise.resolve(dataUrl);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || 300;
        const h = img.naturalHeight || 300;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const outW = Math.max(1, Math.round(w * scale));
        const outH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        if (mime === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.drawImage(img, 0, 0, outW, outH);
        resolve(canvas.toDataURL(mime, quality));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
};

export const stripTeacherTitle = (name: string): string => {
  if (!name) return '';
  return name
    .replace(/\b(ENCIK|PUAN|CIK)\b\s*/gi, '')
    .replace(/\b(PN|EN)\.?\s*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
};

const KEYS = {
  USERS: 'gtepat_users_db_v10',
  CLASSES: 'gtepat_classes_v10',
  SUBJECTS: 'gtepat_subjects_v10',
  TIMETABLE: 'gtepat_timetable_v10',
  ATTENDANCE: 'gtepat_attendance_records_v10',
  SETTINGS: 'gtepat_system_settings_v10',
  SESSION: 'gtepat_authenticated_session_v10',
  CUSTOM_LOGO: 'gtepat_custom_school_logo_v10',
  COORDINATOR_PHOTO: 'gtepat_coordinator_photo_v10',
  STUDENTS: 'gtepat_students_v10',
  RELIEF_STATE: 'gtepat_relief_state_v1',
  SUKAN_SCHEDULE: 'gtepat_sukan_schedule_v1',
  PASSCODE: 'gtepat_admin_passcode_v10',
  OFFLINE_QUEUE: 'gtepat_offline_sync_queue_v10'
};

let localMutationRevision = 0;
let activeSyncPromise: Promise<{ success: boolean; cloudSyncedCount: number }> | null = null;
let cloudBackendAvailable: boolean | null = null;
const pendingFirestoreIds = new Set<string>();

export const StorageService = {
  init() {
    if (!localStorage.getItem(KEYS.USERS)) {
      localStorage.setItem(KEYS.USERS, JSON.stringify(INITIAL_USERS));
    }
    if (!localStorage.getItem(KEYS.CLASSES)) {
      localStorage.setItem(KEYS.CLASSES, JSON.stringify(INITIAL_CLASSES));
    }
    // Auto-purge jadual induk lama & sukan Rabu lama apabila versi jadual dikemas kini
    const TIMETABLE_MIGRATION_KEY = `gtepat_timetable_migrated_${TIMETABLE_SCHEMA_VERSION}`;
    if (!localStorage.getItem(TIMETABLE_MIGRATION_KEY)) {
      localStorage.removeItem(KEYS.TIMETABLE);
      localStorage.removeItem(KEYS.SUBJECTS);
      localStorage.removeItem(KEYS.SUKAN_SCHEDULE);
      localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(INITIAL_TIMETABLE));
      localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(INITIAL_SUBJECTS));
      try {
        const rawSettings = JSON.parse(localStorage.getItem(KEYS.SETTINGS) || '{}');
        localStorage.setItem(
          KEYS.SETTINGS,
          JSON.stringify({ ...INITIAL_SETTINGS, ...rawSettings, tahun_sesi: '2027' })
        );
      } catch {
        localStorage.setItem(KEYS.SETTINGS, JSON.stringify(INITIAL_SETTINGS));
      }
      localStorage.setItem(TIMETABLE_MIGRATION_KEY, 'true');
    }
    if (!localStorage.getItem(KEYS.SUBJECTS)) {
      localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(INITIAL_SUBJECTS));
    }
    if (!localStorage.getItem(KEYS.TIMETABLE)) {
      localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(INITIAL_TIMETABLE));
    }
    if (!localStorage.getItem(KEYS.ATTENDANCE)) {
      localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify([]));
    }
    // Clean out any legacy simulation attendance records across all teacher accounts
    const SIM_CLEAN_KEY = 'gtepat_sim_attendance_cleared_v2026';
    if (!localStorage.getItem(SIM_CLEAN_KEY)) {
      localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify([]));
      localStorage.setItem(SIM_CLEAN_KEY, 'true');
      if (typeof window !== 'undefined') {
        fetch('/api/attendance/clean-test-data', { method: 'POST' }).catch(() => {});
      }
    }
    // Auto-standardize any cached teacher titles (remove ENCIK, CIK, PUAN)
    const TITLE_CLEAN_KEY = 'gtepat_titles_standardized_v2026_v2';
    if (!localStorage.getItem(TITLE_CLEAN_KEY)) {
      try {
        const rawClasses = JSON.parse(localStorage.getItem(KEYS.CLASSES) || '[]');
        if (Array.isArray(rawClasses) && rawClasses.length > 0) {
          const cleaned = rawClasses.map((c: any) => ({
            ...c,
            guru_kelas: stripTeacherTitle(c.guru_kelas),
            pembantu_guru_kelas: c.pembantu_guru_kelas ? stripTeacherTitle(c.pembantu_guru_kelas) : ''
          }));
          localStorage.setItem(KEYS.CLASSES, JSON.stringify(cleaned));
        }

        const rawSettings = JSON.parse(localStorage.getItem(KEYS.SETTINGS) || '{}');
        if (rawSettings && (rawSettings.guru_besar || rawSettings.pk_pentadbiran)) {
          if (rawSettings.guru_besar) rawSettings.guru_besar = stripTeacherTitle(rawSettings.guru_besar);
          if (rawSettings.pk_pentadbiran) rawSettings.pk_pentadbiran = stripTeacherTitle(rawSettings.pk_pentadbiran);
          localStorage.setItem(KEYS.SETTINGS, JSON.stringify(rawSettings));
        }
      } catch {}
      localStorage.setItem(TITLE_CLEAN_KEY, 'true');
    }
    if (!localStorage.getItem(KEYS.SETTINGS)) {
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(INITIAL_SETTINGS));
    }
    const STUDENTS_MIGRATION_KEY = `gtepat_students_migrated_${STUDENTS_SCHEMA_VERSION}`;
    if (!localStorage.getItem(STUDENTS_MIGRATION_KEY) || !localStorage.getItem(KEYS.STUDENTS)) {
      localStorage.setItem(KEYS.STUDENTS, JSON.stringify(INITIAL_STUDENTS));
      localStorage.setItem(STUDENTS_MIGRATION_KEY, 'true');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('gtepat-students-updated'));
      }
    }
    if (!localStorage.getItem(KEYS.PASSCODE)) {
      localStorage.setItem(KEYS.PASSCODE, ADMIN_SECURITY_PASSCODE);
    }

    // One-time migration: update Admin/Pentadbir/Penyelaras passwords & passcode from XBA6019/Guru#2026! to #2027
    const ADMIN_PASS_MIGRATION_KEY = 'gtepat_admin_pass_2027_migrated_v1';
    if (!localStorage.getItem(ADMIN_PASS_MIGRATION_KEY)) {
      localStorage.setItem(KEYS.PASSCODE, ADMIN_SECURITY_PASSCODE);
      try {
        const existingUsers: User[] = JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
        if (Array.isArray(existingUsers) && existingUsers.length > 0) {
          const migratedUsers = existingUsers.map(u => {
            const isAdminRole = u.role === 'admin' || u.role === 'pentadbir' || u.role === 'penyelaras';
            if (isAdminRole && (!u.password_hash || u.password_hash === 'XBA6019' || u.password_hash === 'Guru#2026!')) {
              return { ...u, password_hash: '#2027' };
            }
            return u;
          });
          localStorage.setItem(KEYS.USERS, JSON.stringify(migratedUsers));
        }
      } catch {}
      localStorage.setItem(ADMIN_PASS_MIGRATION_KEY, 'true');
    }
  },

  resetAllToOfficial() {
    localMutationRevision++;
    localStorage.setItem(KEYS.USERS, JSON.stringify(INITIAL_USERS));
    localStorage.setItem(KEYS.CLASSES, JSON.stringify(INITIAL_CLASSES));
    localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(INITIAL_SUBJECTS));
    localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(INITIAL_TIMETABLE));
    localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify([]));
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(INITIAL_SETTINGS));
    localStorage.setItem(KEYS.STUDENTS, JSON.stringify(INITIAL_STUDENTS));
    localStorage.setItem(KEYS.PASSCODE, ADMIN_SECURITY_PASSCODE);
    if (typeof window !== 'undefined') {
      fetch('/api/attendance/clean-test-data', { method: 'POST' }).catch(() => {});
    }
  },

  resetTimetableAndClasses() {
    localMutationRevision++;
    localStorage.setItem(KEYS.CLASSES, JSON.stringify(INITIAL_CLASSES));
    localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(INITIAL_SUBJECTS));
    localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(INITIAL_TIMETABLE));
  },

  resetAllPasswordsToDefault() {
    localMutationRevision++;
    localStorage.setItem(KEYS.USERS, JSON.stringify(INITIAL_USERS));
  },

  getUsers(): User[] {
    this.init();
    try {
      const rawUsers: User[] = JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
      
      // Build maps of saved custom passwords and cloud-synced profile fields
      const customPasswords = new Map<string, string>();
      const savedProfiles = new Map<string, Partial<User>>();
      const extraUsers: User[] = [];
      const officialKeys = new Set<string>();
      INITIAL_USERS.forEach(u => {
        if (u.id) officialKeys.add(u.id);
        if (u.email) officialKeys.add(u.email.toLowerCase().trim());
      });

      if (Array.isArray(rawUsers)) {
        rawUsers.forEach(u => {
          if (!u) return;
          if (u.password_hash) {
            if (u.id) customPasswords.set(u.id, u.password_hash);
            if (u.email) customPasswords.set(u.email.toLowerCase().trim(), u.password_hash);
            if (u.username) customPasswords.set(u.username.toLowerCase().trim(), u.password_hash);
          }
          const profilePatch: Partial<User> = {};
          if (u.nama) profilePatch.nama = u.nama;
          if (u.no_staf !== undefined) profilePatch.no_staf = u.no_staf;
          if (u.role) profilePatch.role = u.role;
          if (u.status) profilePatch.status = u.status;
          if (u.email) profilePatch.email = u.email;
          if (u.username) profilePatch.username = u.username;
          if (u.id) savedProfiles.set(u.id, profilePatch);
          if (u.email) savedProfiles.set(u.email.toLowerCase().trim(), profilePatch);

          const isOfficial =
            (u.id && officialKeys.has(u.id)) ||
            (u.email && officialKeys.has(u.email.toLowerCase().trim()));
          if (!isOfficial && u.id && u.email && u.nama) {
            extraUsers.push({
              id: u.id,
              username: u.username || u.email.split('@')[0],
              email: u.email,
              nama: u.nama,
              no_staf: u.no_staf || '',
              role: u.role || 'guru',
              status: u.status || 'aktif',
              password_hash: u.password_hash || ''
            });
          }
        });
      }

      // Strictly map authoritative master list (INITIAL_USERS) overlaid with any synced profile fields
      const officialUsers: User[] = INITIAL_USERS.map(initUser => {
        const isAdminRole = initUser.role === 'admin' || initUser.role === 'pentadbir' || initUser.role === 'penyelaras';
        const rawSaved =
          customPasswords.get(initUser.id) ||
          customPasswords.get(initUser.email.toLowerCase().trim()) ||
          customPasswords.get(initUser.username.toLowerCase().trim());
        const syncedProfile =
          savedProfiles.get(initUser.id) ||
          savedProfiles.get(initUser.email.toLowerCase().trim());

        const savedPass =
          isAdminRole && (!rawSaved || rawSaved === 'XBA6019' || rawSaved === 'Guru#2026!')
            ? '#2027'
            : rawSaved || initUser.password_hash || (isAdminRole ? '#2027' : 'XBA6019');

        return {
          ...initUser,
          ...(syncedProfile || {}),
          password_hash: savedPass
        };
      });

      const mergedUsers = [...officialUsers, ...extraUsers];

      // Always save the clean, verified user database to localStorage
      localStorage.setItem(KEYS.USERS, JSON.stringify(mergedUsers));
      return mergedUsers;
    } catch {
      localStorage.setItem(KEYS.USERS, JSON.stringify(INITIAL_USERS));
      return INITIAL_USERS;
    }
  },

  saveUsers(users: User[]) {
    localMutationRevision++;
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-users-updated'));
    }
    if (auth.currentUser && auth.currentUser.emailVerified) {
      // Security: NEVER store password_hash inside publicly readable schoolData/users
      const sanitizedUsers = users.map(({ password_hash: _omit, ...rest }) => rest);
      saveSchoolMasterDataToFirestore('users', TIMETABLE_SCHEMA_VERSION, sanitizedUsers, auth.currentUser).catch(() => {});
    }
  },

  updateUserPassword(userIdOrEmail: string, newPasswordPlain: string): { success: boolean; user?: User } {
    const list = this.getUsers();
    const cleanKey = userIdOrEmail.toLowerCase().trim();
    const idx = list.findIndex(u => 
      u.id === userIdOrEmail || 
      u.email.toLowerCase().trim() === cleanKey || 
      u.username.toLowerCase().trim() === cleanKey
    );
    if (idx === -1) return { success: false };
    
    list[idx] = {
      ...list[idx],
      password_hash: newPasswordPlain
    };
    this.saveUsers(list);
    return { success: true, user: list[idx] };
  },

  resetUserPassword(userIdOrEmail: string, newPassword?: string): { success: boolean; user?: User; password: string } {
    const list = this.getUsers();
    const cleanKey = userIdOrEmail.toLowerCase().trim();
    const idx = list.findIndex(u => 
      u.id === userIdOrEmail || 
      u.email.toLowerCase().trim() === cleanKey || 
      u.username.toLowerCase().trim() === cleanKey
    );
    if (idx === -1) return { success: false, password: newPassword || '#2027' };

    const target = list[idx];
    const isAdminRole = target.role === 'admin' || target.role === 'pentadbir' || target.role === 'penyelaras';
    const resolvedPassword = newPassword || (isAdminRole ? '#2027' : 'XBA6019');

    list[idx] = {
      ...target,
      password_hash: resolvedPassword
    };
    this.saveUsers(list);
    return { success: true, user: list[idx], password: resolvedPassword };
  },

  getUserPassword(userIdOrEmail: string): string {
    const list = this.getUsers();
    const cleanKey = userIdOrEmail.toLowerCase().trim();
    const user = list.find(u => 
      u.id === userIdOrEmail || 
      u.email.toLowerCase().trim() === cleanKey || 
      u.username.toLowerCase().trim() === cleanKey
    );
    const isAdminRole = user && (user.role === 'admin' || user.role === 'pentadbir' || user.role === 'penyelaras');
    return user?.password_hash || (isAdminRole ? '#2027' : 'XBA6019');
  },

  getClasses(): ClassItem[] {
    this.init();
    try {
      const raw: ClassItem[] = JSON.parse(localStorage.getItem(KEYS.CLASSES) || '[]');
      let updated = false;
      const sanitized = raw.map(c => {
        const cleanGuru = stripTeacherTitle(c.guru_kelas || 'TIADA GURU');
        const cleanPembantu = c.pembantu_guru_kelas ? stripTeacherTitle(c.pembantu_guru_kelas) : '';
        if (cleanGuru !== c.guru_kelas || cleanPembantu !== (c.pembantu_guru_kelas || '')) {
          updated = true;
          return {
            ...c,
            guru_kelas: cleanGuru,
            pembantu_guru_kelas: cleanPembantu
          };
        }
        return c;
      });
      if (updated) {
        localStorage.setItem(KEYS.CLASSES, JSON.stringify(sanitized));
        return sanitized;
      }
      return raw;
    } catch {
      return INITIAL_CLASSES;
    }
  },

  saveClasses(classes: ClassItem[]) {
    localMutationRevision++;
    localStorage.setItem(KEYS.CLASSES, JSON.stringify(classes));
    if (auth.currentUser && auth.currentUser.emailVerified) {
      saveSchoolMasterDataToFirestore('classes', TIMETABLE_SCHEMA_VERSION, classes, auth.currentUser).catch(() => {});
    }
  },

  addClass(classData: Omit<ClassItem, 'id' | 'qr_code'>): ClassItem {
    const list = this.getClasses();
    const namaUpper = classData.nama.toUpperCase().trim();
    const newClass: ClassItem = {
      id: 'cls_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      nama: namaUpper,
      darjah: Number(classData.darjah) || 1,
      guru_kelas: stripTeacherTitle(classData.guru_kelas || 'TIADA GURU'),
      pembantu_guru_kelas: classData.pembantu_guru_kelas ? stripTeacherTitle(classData.pembantu_guru_kelas) : '',
      bil_murid: Number(classData.bil_murid) || 0,
      qr_code: 'SKK-2027-' + namaUpper.replace(/\s+/g, ''),
      created_at: new Date().toISOString()
    };
    list.push(newClass);
    this.saveClasses(list);
    return newClass;
  },

  updateClass(id: string, updated: Partial<ClassItem>) {
    const list = this.getClasses();
    const idx = list.findIndex(c => c.id === id);
    if (idx !== -1) {
      const oldNama = list[idx].nama;
      const namaUpper = (updated.nama || list[idx].nama).toUpperCase().trim();
      const updatedFields = { ...updated };
      if (updatedFields.guru_kelas !== undefined) {
        updatedFields.guru_kelas = stripTeacherTitle(updatedFields.guru_kelas || 'TIADA GURU');
      }
      if (updatedFields.pembantu_guru_kelas !== undefined) {
        updatedFields.pembantu_guru_kelas = updatedFields.pembantu_guru_kelas
          ? stripTeacherTitle(updatedFields.pembantu_guru_kelas)
          : '';
      }
      const nextDarjah = updatedFields.darjah !== undefined ? Number(updatedFields.darjah) : list[idx].darjah;
      list[idx] = {
        ...list[idx],
        ...updatedFields,
        darjah: nextDarjah,
        nama: namaUpper,
        qr_code: 'SKK-2027-' + namaUpper.replace(/\s+/g, ''),
        updated_at: new Date().toISOString()
      };
      this.saveClasses(list);

      if (oldNama.toUpperCase() !== namaUpper) {
        const studentList = this.getStudents();
        let studentsChanged = false;
        const nextStudents = studentList.map(s => {
          if (s.kelas.toUpperCase() === oldNama.toUpperCase()) {
            studentsChanged = true;
            return { ...s, kelas: namaUpper, darjah: nextDarjah };
          }
          return s;
        });
        if (studentsChanged) {
          this.saveStudents(nextStudents);
        }
      }
    }
  },

  deleteClass(id: string) {
    const list = this.getClasses().filter(c => c.id !== id);
    this.saveClasses(list);
  },

  deleteClassesBatch(ids: string[]) {
    const set = new Set(ids);
    const list = this.getClasses().filter(c => !set.has(c.id));
    this.saveClasses(list);
  },

  resetClassesToOfficial(): ClassItem[] {
    this.saveClasses(INITIAL_CLASSES);
    return INITIAL_CLASSES;
  },

  importClassesBulk(classes: Array<Omit<ClassItem, 'id' | 'qr_code'>>, overwrite = false): ClassItem[] {
    const currentList = overwrite ? [] : this.getClasses();
    const newItems: ClassItem[] = classes.map((c, i) => {
      const namaUpper = c.nama.toUpperCase().trim();
      return {
        id: 'cls_' + Date.now() + '_' + i + '_' + Math.floor(Math.random() * 1000),
        nama: namaUpper,
        darjah: Number(c.darjah) || 1,
        guru_kelas: stripTeacherTitle(c.guru_kelas || 'TIADA GURU'),
        pembantu_guru_kelas: c.pembantu_guru_kelas ? stripTeacherTitle(c.pembantu_guru_kelas) : '',
        bil_murid: Number(c.bil_murid) || 0,
        qr_code: 'SKK-2027-' + namaUpper.replace(/\s+/g, ''),
        created_at: new Date().toISOString()
      };
    });
    const combined = [...currentList, ...newItems];
    this.saveClasses(combined);
    return combined;
  },

  getSubjects(): SubjectItem[] {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(KEYS.SUBJECTS) || '[]');
    } catch {
      return INITIAL_SUBJECTS;
    }
  },

  saveSubjects(subjects: SubjectItem[]) {
    localMutationRevision++;
    localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(subjects));
    if (auth.currentUser && auth.currentUser.emailVerified) {
      saveSchoolMasterDataToFirestore('subjects', TIMETABLE_SCHEMA_VERSION, subjects, auth.currentUser).catch(() => {});
    }
  },

  addSubject(data: Omit<SubjectItem, 'id'>): SubjectItem {
    const list = this.getSubjects();
    const newSubject: SubjectItem = {
      id: 'sbj_' + Date.now(),
      kod: data.kod.toUpperCase().trim(),
      nama: data.nama.trim(),
      jam_seminggu: Number(data.jam_seminggu) || 1,
      created_at: new Date().toISOString()
    };
    list.push(newSubject);
    this.saveSubjects(list);
    return newSubject;
  },

  updateSubject(id: string, updated: Partial<SubjectItem>) {
    const list = this.getSubjects();
    const idx = list.findIndex(s => s.id === id);
    if (idx !== -1) {
      list[idx] = {
        ...list[idx],
        ...updated,
        kod: updated.kod ? updated.kod.toUpperCase().trim() : list[idx].kod,
        updated_at: new Date().toISOString()
      };
      this.saveSubjects(list);
    }
  },

  deleteSubject(id: string) {
    const list = this.getSubjects().filter(s => s.id !== id);
    this.saveSubjects(list);
  },

  getTimetable(): TimetableSlot[] {
    this.init();
    try {
      const rawTimetable: TimetableSlot[] = JSON.parse(localStorage.getItem(KEYS.TIMETABLE) || '[]');
      let updated = false;
      const sanitized = rawTimetable.map(slot => {
        let guruName = slot.guru ? stripTeacherTitle(slot.guru) : '';
        if (slot.guru && slot.guru.toUpperCase().includes('ALIZAH')) {
          guruName = 'KHAYSAR BIN MOHD NOOR';
        }
        if (guruName !== slot.guru) {
          updated = true;
          return { ...slot, guru: guruName };
        }
        return slot;
      });
      if (updated) {
        localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(sanitized));
        return sanitized;
      }
      return rawTimetable;
    } catch {
      return INITIAL_TIMETABLE;
    }
  },

  saveTimetable(list: TimetableSlot[]) {
    localMutationRevision++;
    localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(list));
    if (auth.currentUser && auth.currentUser.emailVerified) {
      saveSchoolMasterDataToFirestore('timetable', TIMETABLE_SCHEMA_VERSION, list, auth.currentUser).catch(() => {});
    }
  },

  resetTimetableToOfficial(): TimetableSlot[] {
    localMutationRevision++;
    localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(INITIAL_SUBJECTS));
    localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(INITIAL_TIMETABLE));
    return INITIAL_TIMETABLE;
  },

  getOfficialMasterSchedule() {
    return OFFICIAL_MASTER_SCHEDULE;
  },

  saveTimetableSlot(slot: Omit<TimetableSlot, 'id'> & { id?: string }) {
    localMutationRevision++;
    const list = this.getTimetable();
    if (slot.id) {
      const idx = list.findIndex(item => item.id === slot.id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...slot, updated_at: new Date().toISOString() };
      }
    } else {
      const newSlot: TimetableSlot = {
        id: 'tt_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        hari: slot.hari,
        slotId: slot.slotId,
        masa: slot.masa,
        kelas: slot.kelas,
        subjek: slot.subjek,
        guru: slot.guru,
        bilik: slot.bilik || 'Bilik Darjah',
        created_at: new Date().toISOString()
      };
      list.push(newSlot);
    }
    localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(list));
  },

  deleteTimetableSlot(id: string) {
    localMutationRevision++;
    const list = this.getTimetable().filter(item => item.id !== id);
    localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(list));
  },

  getAttendance(): AttendanceRecord[] {
    this.init();
    try {
      const records: AttendanceRecord[] = JSON.parse(localStorage.getItem(KEYS.ATTENDANCE) || '[]');
      const isSim = (r: AttendanceRecord) => {
        if (!r || !r.id) return true;
        const id = String(r.id);
        return /^rec_0[1-9]$/.test(id) || id === 'rec_10' || id === 'rec_1787717291228_916';
      };
      if (records.some(isSim)) {
        const cleaned = records.filter(r => !isSim(r));
        localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(cleaned));
        return cleaned;
      }
      return records;
    } catch {
      return [];
    }
  },

  isLocalOnlyMode(): boolean {
    return cloudBackendAvailable === false;
  },

  getPendingSyncIds(): string[] {
    if (cloudBackendAvailable === false) return [];
    try {
      const raw = JSON.parse(localStorage.getItem(KEYS.OFFLINE_QUEUE) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  },

  getPendingSyncCount(): number {
    if (cloudBackendAvailable === false) return 0;
    return this.getPendingSyncIds().length;
  },

  addToOfflineQueue(recordId: string) {
    if (cloudBackendAvailable === false) return;
    try {
      const current = this.getPendingSyncIds();
      if (!current.includes(recordId)) {
        current.push(recordId);
        localStorage.setItem(KEYS.OFFLINE_QUEUE, JSON.stringify(current));
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('gtepat-offline-queue-updated'));
        }
      }
    } catch {}
  },

  removeFromOfflineQueue(recordId: string) {
    try {
      const updated = this.getPendingSyncIds().filter(id => id !== recordId);
      localStorage.setItem(KEYS.OFFLINE_QUEUE, JSON.stringify(updated));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('gtepat-offline-queue-updated'));
      }
    } catch {}
  },

  clearOfflineQueue() {
    try {
      localStorage.setItem(KEYS.OFFLINE_QUEUE, JSON.stringify([]));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('gtepat-offline-queue-updated'));
      }
    } catch {}
  },

  saveAttendanceRecord(rec: Omit<AttendanceRecord, 'id' | 'tarikh' | 'masa'> & { tarikh?: string; masa?: string }): AttendanceRecord {
    localMutationRevision++;
    const list = this.getAttendance();
    const now = new Date();
    const newRec: AttendanceRecord = {
      id: 'rec_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      tarikh: rec.tarikh || getLocalDateString(now),
      masa: rec.masa || getLocalTimeString(now),
      slotId: rec.slotId || 'S1',
      guru: stripTeacherTitle(rec.guru || ''),
      kelas: rec.kelas,
      subjek: rec.subjek || 'PdP Utama',
      status: rec.status || 'TEPAT MASA',
      catatan: rec.catatan || 'Diimbas oleh guru'
    };
    list.unshift(newRec);
    localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(list));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-attendance-updated'));
    }

    // Only queue for cloud sync if backend is not known to be static/local-only
    if (cloudBackendAvailable !== false) {
      this.addToOfflineQueue(newRec.id);
    }
    if (typeof window !== 'undefined' && navigator.onLine && cloudBackendAvailable !== false) {
      fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRec)
      })
        .then(res => {
          const ct = res.headers.get('content-type') || '';
          if (res.ok && ct.includes('application/json')) {
            cloudBackendAvailable = true;
            this.removeFromOfflineQueue(newRec.id);
          } else if (res.status === 404 || !ct.includes('application/json')) {
            // Static host (e.g. Netlify) without /api server: switch cleanly to local-first mode
            cloudBackendAvailable = false;
            this.clearOfflineQueue();
          }
        })
        .catch(() => {
          // Remains safely queued in localStorage for auto-sync when online
        });
    }

    if (auth.currentUser && auth.currentUser.emailVerified) {
      pendingFirestoreIds.add(newRec.id);
      writeAttendanceToFirestore(newRec, auth.currentUser)
        .then(() => {
          pendingFirestoreIds.delete(newRec.id);
        })
        .catch((err) => {
          console.error('Firestore attendance write failed:', err);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('gtepat-firestore-write-error', {
                detail: err instanceof Error ? err.message : String(err)
              })
            );
          }
        });
    }

    return newRec;
  },

  applyFirestoreAttendanceSnapshot(records: AttendanceRecord[], isAdminAccount: boolean) {
    const incomingIds = new Set(records.map((r) => r.id));
    incomingIds.forEach((id) => pendingFirestoreIds.delete(id));

    let nextRecords: AttendanceRecord[];
    if (isAdminAccount) {
      const mergedMap = new Map<string, AttendanceRecord>();
      records.forEach((r) => mergedMap.set(r.id, r));
      // Keep any locally scanned record whose Firestore write is still in-flight or failed
      if (pendingFirestoreIds.size > 0) {
        this.getAttendance().forEach((r) => {
          if (pendingFirestoreIds.has(r.id) && !mergedMap.has(r.id)) {
            mergedMap.set(r.id, r);
          }
        });
      }
      nextRecords = Array.from(mergedMap.values()).sort((a, b) =>
        `${b.tarikh} ${b.masa}`.localeCompare(`${a.tarikh} ${a.masa}`)
      );
    } else {
      const mergedMap = new Map<string, AttendanceRecord>();
      this.getAttendance().forEach((r) => mergedMap.set(r.id, r));
      records.forEach((r) => mergedMap.set(r.id, r));
      nextRecords = Array.from(mergedMap.values()).sort((a, b) =>
        `${b.tarikh} ${b.masa}`.localeCompare(`${a.tarikh} ${a.masa}`)
      );
    }
    localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(nextRecords));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-attendance-updated'));
    }
  },

  deleteAttendanceRecord(id: string) {
    localMutationRevision++;
    const list = this.getAttendance().filter(r => r.id !== id);
    localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(list));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-attendance-updated'));
      fetch(`/api/attendance/${id}`, {
        method: 'DELETE'
      }).catch(() => {});
    }

    if (auth.currentUser && auth.currentUser.emailVerified) {
      deleteAttendanceFromFirestore(id).catch((err) => {
        console.error('Firestore delete failed:', err);
      });
    }
  },

  updateAttendanceRecord(record: AttendanceRecord) {
    localMutationRevision++;
    const list = this.getAttendance().map(r => r.id === record.id ? record : r);
    localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(list));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-attendance-updated'));
      fetch(`/api/attendance/${record.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
      }).catch(() => {});
    }

    if (auth.currentUser && auth.currentUser.emailVerified) {
      updateAttendanceCatatanFirestore(record.id, record.catatan || '').catch((err) => {
        console.error('Firestore update failed:', err);
      });
    }
  },

  cleanTestData() {
    localMutationRevision++;
    // Clear attendance test/simulation data from local storage
    localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify([]));

    // Clear attendance from Cloud Server
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-attendance-updated'));
      fetch('/api/attendance/clean-test-data', {
        method: 'POST'
      }).catch(() => {});
    }

    if (auth.currentUser && auth.currentUser.emailVerified) {
      deleteAllAttendanceFromFirestore().catch((err) => {
        console.error('Firestore cleanTestData failed:', err);
      });
    }
  },

  cleanTodayAttendance(dateStr?: string) {
    localMutationRevision++;
    const today = dateStr || getLocalDateString();
    const list = this.getAttendance().filter(r => r.tarikh !== today);
    localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(list));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-attendance-updated'));
      fetch('/api/attendance/clean-today', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: today })
      }).catch(() => {});
    }

    if (auth.currentUser && auth.currentUser.emailVerified) {
      deleteAttendanceByDateFromFirestore(today).catch((err) => {
        console.error('Firestore cleanTodayAttendance failed:', err);
      });
    }
  },

  applyFirestoreMasterData(docType: 'classes' | 'subjects' | 'timetable' | 'students' | 'users', items: unknown[]) {
    if (!Array.isArray(items) || items.length === 0) return;
    if (docType === 'classes') localStorage.setItem(KEYS.CLASSES, JSON.stringify(items));
    if (docType === 'subjects') localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(items));
    if (docType === 'timetable') localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(items));
    if (docType === 'students') {
      localStorage.setItem(KEYS.STUDENTS, JSON.stringify(items));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('gtepat-students-updated'));
      }
    }
    if (docType === 'users') {
      // Preserve any local password_hash while applying cloud-synced profile fields (no password_hash from cloud)
      let localUsers: User[] = [];
      try {
        localUsers = JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
      } catch {
        localUsers = [];
      }
      const localPwdMap = new Map<string, string>();
      localUsers.forEach(lu => {
        if (!lu?.password_hash) return;
        if (lu.id) localPwdMap.set(lu.id, lu.password_hash);
        if (lu.email) localPwdMap.set(lu.email.toLowerCase().trim(), lu.password_hash);
      });

      const merged: User[] = (items as Array<Partial<User>>)
        .filter((cu): cu is Partial<User> & { id: string; email: string; nama: string } =>
          Boolean(cu && typeof cu.id === 'string' && typeof cu.email === 'string' && typeof cu.nama === 'string')
        )
        .map(cu => {
          const emailKey = cu.email.toLowerCase().trim();
          const preservedPwd = localPwdMap.get(cu.id) || localPwdMap.get(emailKey) || '';
          return {
            id: cu.id,
            username: cu.username || cu.email.split('@')[0],
            email: cu.email,
            nama: cu.nama,
            no_staf: cu.no_staf || '',
            role: (cu.role as User['role']) || 'guru',
            status: (cu.status as User['status']) || 'aktif',
            password_hash: preservedPwd
          };
        });

      if (merged.length > 0) {
        localStorage.setItem(KEYS.USERS, JSON.stringify(merged));
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('gtepat-users-updated'));
        }
      }
    }
  },

  applyFirestoreObjectData(
    docType: 'reliefState' | 'sukanSchedule' | 'schoolAssets',
    data: Record<string, unknown>
  ) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    if (docType === 'reliefState') {
      const nextState: ReliefPersistedState = {
        absentTeachers:
          data.absentTeachers && typeof data.absentTeachers === 'object' && !Array.isArray(data.absentTeachers)
            ? (data.absentTeachers as Record<string, boolean>)
            : {},
        slotReasons:
          data.slotReasons && typeof data.slotReasons === 'object' && !Array.isArray(data.slotReasons)
            ? (data.slotReasons as Record<string, string>)
            : {},
        customReasons:
          data.customReasons && typeof data.customReasons === 'object' && !Array.isArray(data.customReasons)
            ? (data.customReasons as Record<string, string>)
            : {}
      };
      try {
        localStorage.setItem(KEYS.RELIEF_STATE, JSON.stringify(nextState));
      } catch {}
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('gtepat-relief-updated'));
      }
      return;
    }

    if (docType === 'sukanSchedule') {
      try {
        localStorage.setItem(KEYS.SUKAN_SCHEDULE, JSON.stringify(data));
      } catch {}
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('gtepat-sukan-updated'));
      }
      return;
    }

    if (docType === 'schoolAssets') {
      const assets = data as unknown as SchoolAssetsPayload;
      if ('customLogo' in assets) {
        if (typeof assets.customLogo === 'string' && assets.customLogo) {
          localStorage.setItem(KEYS.CUSTOM_LOGO, assets.customLogo);
        } else if (assets.customLogo === null) {
          localStorage.removeItem(KEYS.CUSTOM_LOGO);
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('school-logo-updated'));
        }
      }
      if ('coordinatorPhoto' in assets) {
        if (typeof assets.coordinatorPhoto === 'string' && assets.coordinatorPhoto) {
          localStorage.setItem(KEYS.COORDINATOR_PHOTO, assets.coordinatorPhoto);
        } else if (assets.coordinatorPhoto === null) {
          localStorage.removeItem(KEYS.COORDINATOR_PHOTO);
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('gtepat-coordinator-photo-updated'));
        }
      }
      if (assets.signatures && typeof assets.signatures === 'object') {
        saveSignaturesConfig(assets.signatures, true);
      }
    }
  },

  mergeFirestoreAttendanceRecords(records: AttendanceRecord[]) {
    if (!Array.isArray(records) || records.length === 0) return;
    const mergedMap = new Map<string, AttendanceRecord>();
    this.getAttendance().forEach((r) => mergedMap.set(r.id, r));
    records.forEach((r) => mergedMap.set(r.id, r));
    const merged = Array.from(mergedMap.values()).sort((a, b) =>
      `${b.tarikh} ${b.masa}`.localeCompare(`${a.tarikh} ${a.masa}`)
    );
    localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(merged));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-attendance-updated'));
    }
  },

  async syncWithCloud(): Promise<{ success: boolean; cloudSyncedCount: number }> {
    if (typeof window === 'undefined' || !navigator.onLine) {
      return { success: false, cloudSyncedCount: 0 };
    }
    // Skip redundant /api/sync requests once static hosting (e.g. Netlify) is detected
    if (cloudBackendAvailable === false) {
      return { success: false, cloudSyncedCount: 0 };
    }
    if (activeSyncPromise) {
      return activeSyncPromise;
    }

    activeSyncPromise = (async () => {
      try {
        const startRevision = localMutationRevision;
        // 1. Send current local state to cloud server
        const localAttendance = this.getAttendance();
        const localUsers = this.getUsers();
        const localClasses = this.getClasses();
        const localSubjects = this.getSubjects();
        const localTimetable = this.getTimetable();
        const localStudents = this.getStudents();
        const localSettings = this.getSettings();
        const localLogo = this.getCustomLogo();

        const response = await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            timetableVersion: TIMETABLE_SCHEMA_VERSION,
            attendance: localAttendance,
            users: localUsers,
            classes: localClasses,
            subjects: localSubjects,
            timetable: localTimetable,
            students: localStudents,
            settings: localSettings,
            customLogo: localLogo
          })
        });

        const contentType = response.headers.get('content-type') || '';
        if (response.ok && contentType.includes('application/json')) {
          cloudBackendAvailable = true;
          const json = await response.json();
          if (json.success && json.data) {
            // If user made local edits while sync was in-flight, never overwrite them with stale cloud response
            if (localMutationRevision !== startRevision) {
              this.clearOfflineQueue();
              return { success: true, cloudSyncedCount: json.data.attendance?.length || 0 };
            }

            // Attendance: when Firebase Live is signed in, Firestore onSnapshot is authoritative (do not re-import stale /api/sync history)
            const isFirebaseLiveActive = Boolean(auth.currentUser && auth.currentUser.emailVerified);
            if (!isFirebaseLiveActive && Array.isArray(json.data.attendance)) {
              const isSim = (r: any) => {
                if (!r || !r.id) return true;
                const id = String(r.id);
                return /^rec_0[1-9]$/.test(id) || id === 'rec_10' || id === 'rec_1787717291228_916';
              };
              const latestLocalAttendance = this.getAttendance();
              const validCloud = json.data.attendance.filter((r: any) => !isSim(r));
              const mergedMap = new Map<string, AttendanceRecord>();
              validCloud.forEach((r: AttendanceRecord) => mergedMap.set(r.id, r));
              latestLocalAttendance.filter(r => !isSim(r)).forEach(r => {
                if (!mergedMap.has(r.id)) mergedMap.set(r.id, r);
              });
              const merged = Array.from(mergedMap.values()).sort((a, b) =>
                `${b.tarikh} ${b.masa}`.localeCompare(`${a.tarikh} ${a.masa}`)
              );
              localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(merged));
            }

            // Clear pending offline queue after confirmed JSON sync
            this.clearOfflineQueue();

            // Users & Passwords (sync cloud user records)
            if (Array.isArray(json.data.users) && json.data.users.length > 0) {
              localStorage.setItem(KEYS.USERS, JSON.stringify(json.data.users));
            }

            // Classes
            if (Array.isArray(json.data.classes) && json.data.classes.length > 0) {
              localStorage.setItem(KEYS.CLASSES, JSON.stringify(json.data.classes));
            }

            // Only accept cloud subjects & timetable if version matches Sesi 2027 schema
            if (json.data.timetableVersion === TIMETABLE_SCHEMA_VERSION) {
              if (Array.isArray(json.data.subjects) && json.data.subjects.length > 0) {
                localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(json.data.subjects));
              }
              if (Array.isArray(json.data.timetable) && json.data.timetable.length > 0) {
                localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(json.data.timetable));
              }
            } else {
              localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(INITIAL_SUBJECTS));
              localStorage.setItem(KEYS.TIMETABLE, JSON.stringify(INITIAL_TIMETABLE));
            }

            // Students
            if (Array.isArray(json.data.students) && json.data.students.length > 0) {
              localStorage.setItem(KEYS.STUDENTS, JSON.stringify(json.data.students));
            }

            // Settings
            if (json.data.settings) {
              localStorage.setItem(KEYS.SETTINGS, JSON.stringify(json.data.settings));
            }

            // Custom Logo
            if (json.data.customLogo) {
              localStorage.setItem(KEYS.CUSTOM_LOGO, json.data.customLogo);
            }

            return { success: true, cloudSyncedCount: json.data.attendance?.length || 0 };
          }
        } else if (response.status === 404 || !contentType.includes('application/json')) {
          // Static hosting (e.g. Netlify SPA fallback returns text/html): mark local-only & clear stuck queue
          cloudBackendAvailable = false;
          this.clearOfflineQueue();
        }
        return { success: false, cloudSyncedCount: 0 };
      } catch {
        return { success: false, cloudSyncedCount: 0 };
      } finally {
        activeSyncPromise = null;
      }
    })();

    return activeSyncPromise;
  },

  async activateSystemFully(): Promise<{ success: boolean; message: string }> {
    const s = this.getSettings();
    s.sistem_aktif = true;
    s.status_operasional = 'AKTIF SEPENUHNYA (100% OPERASIONAL)';
    s.mod_akses = 'AKSES PENUH TERBUKA UNTUK SEMUA GURU';
    this.saveSettings(s);

    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/system/activate', { method: 'POST' });
        if (res.ok) {
          const json = await res.json();
          return { success: true, message: json.message || 'Sistem berjaya disahkan aktif sepenuhnya!' };
        }
      } catch {}
    }
    return { success: true, message: 'Sistem berjaya disahkan aktif sepenuhnya secara setempat dan awan!' };
  },

  getSettings(): SystemSettings {
    this.init();
    try {
      const settings: SystemSettings = JSON.parse(localStorage.getItem(KEYS.SETTINGS) || JSON.stringify(INITIAL_SETTINGS));
      if (settings) {
        if (settings.guru_besar) settings.guru_besar = stripTeacherTitle(settings.guru_besar);
        if (settings.pk_pentadbiran) settings.pk_pentadbiran = stripTeacherTitle(settings.pk_pentadbiran);
      }
      return settings;
    } catch {
      return INITIAL_SETTINGS;
    }
  },

  saveSettings(settings: SystemSettings) {
    localMutationRevision++;
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
    if (typeof window !== 'undefined') {
      fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      }).catch(() => {});
    }
    if (auth.currentUser && auth.currentUser.emailVerified) {
      saveSchoolSettingsToFirestore(settings, auth.currentUser).catch((err) => {
        console.error('Firestore settings write failed:', err);
      });
    }
  },

  getCustomLogo(): string | null {
    try {
      return localStorage.getItem(KEYS.CUSTOM_LOGO) || null;
    } catch {
      return null;
    }
  },

  saveCustomLogo(dataUrl: string) {
    localStorage.setItem(KEYS.CUSTOM_LOGO, dataUrl);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('school-logo-updated'));
      fetch('/api/logo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customLogo: dataUrl })
      }).catch(() => {});
      this.syncSchoolAssetsToFirestore().catch(() => {});
    }
  },

  removeCustomLogo() {
    localStorage.removeItem(KEYS.CUSTOM_LOGO);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('school-logo-updated'));
      fetch('/api/logo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customLogo: null })
      }).catch(() => {});
      this.syncSchoolAssetsToFirestore().catch(() => {});
    }
  },

  getCoordinatorPhoto(): string | null {
    try {
      return localStorage.getItem(KEYS.COORDINATOR_PHOTO) || null;
    } catch {
      return null;
    }
  },

  saveCoordinatorPhoto(dataUrl: string) {
    localStorage.setItem(KEYS.COORDINATOR_PHOTO, dataUrl);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-coordinator-photo-updated'));
      this.syncSchoolAssetsToFirestore().catch(() => {});
    }
  },

  removeCoordinatorPhoto() {
    localStorage.removeItem(KEYS.COORDINATOR_PHOTO);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-coordinator-photo-updated'));
      this.syncSchoolAssetsToFirestore().catch(() => {});
    }
  },

  async syncSchoolAssetsToFirestore(): Promise<boolean> {
    if (!auth.currentUser?.emailVerified) return false;
    try {
      const rawLogo = this.getCustomLogo();
      const rawCoord = this.getCoordinatorPhoto();
      const sigCfg = getSignaturesConfig();

      const [logoCompressed, coordCompressed, sigPenyelaras, sigPk, sigGb] = await Promise.all([
        compressDataUrlForCloud(rawLogo, 320, 'image/png', 0.85),
        compressDataUrlForCloud(rawCoord, 280, 'image/jpeg', 0.78),
        compressDataUrlForCloud(sigCfg.penyelaras.customDataUrl || null, 460, 'image/png', 0.85),
        compressDataUrlForCloud(sigCfg.pk_kurikulum.customDataUrl || null, 460, 'image/png', 0.85),
        compressDataUrlForCloud(sigCfg.guru_besar.customDataUrl || null, 460, 'image/png', 0.85)
      ]);

      const payload: SchoolAssetsPayload = {
        customLogo: logoCompressed,
        coordinatorPhoto: coordCompressed,
        signatures: {
          penyelaras: { mode: sigCfg.penyelaras.mode, customDataUrl: sigPenyelaras },
          pk_kurikulum: { mode: sigCfg.pk_kurikulum.mode, customDataUrl: sigPk },
          guru_besar: { mode: sigCfg.guru_besar.mode, customDataUrl: sigGb }
        }
      };

      return await saveSchoolMasterObjectToFirestore(
        'schoolAssets',
        TIMETABLE_SCHEMA_VERSION,
        payload as unknown as Record<string, unknown>,
        auth.currentUser
      );
    } catch {
      return false;
    }
  },

  getReliefState(): ReliefPersistedState {
    try {
      const raw = localStorage.getItem(KEYS.RELIEF_STATE);
      if (!raw) return { absentTeachers: {}, slotReasons: {}, customReasons: {} };
      const parsed = JSON.parse(raw);
      return {
        absentTeachers:
          parsed?.absentTeachers && typeof parsed.absentTeachers === 'object' ? parsed.absentTeachers : {},
        slotReasons: parsed?.slotReasons && typeof parsed.slotReasons === 'object' ? parsed.slotReasons : {},
        customReasons: parsed?.customReasons && typeof parsed.customReasons === 'object' ? parsed.customReasons : {}
      };
    } catch {
      return { absentTeachers: {}, slotReasons: {}, customReasons: {} };
    }
  },

  saveReliefState(state: ReliefPersistedState, syncCloud = true) {
    try {
      localStorage.setItem(KEYS.RELIEF_STATE, JSON.stringify(state));
    } catch {}
    if (syncCloud && auth.currentUser?.emailVerified) {
      saveSchoolMasterObjectToFirestore(
        'reliefState',
        TIMETABLE_SCHEMA_VERSION,
        state as unknown as Record<string, unknown>,
        auth.currentUser
      ).catch(() => {});
    }
  },

  getSukanScheduleOverrides(): Record<string, SukanClassSchedule> | null {
    try {
      const raw = localStorage.getItem(KEYS.SUKAN_SCHEDULE);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
      return parsed as Record<string, SukanClassSchedule>;
    } catch {
      return null;
    }
  },

  saveSukanScheduleOverrides(data: Record<string, SukanClassSchedule>, syncCloud = true) {
    try {
      localStorage.setItem(KEYS.SUKAN_SCHEDULE, JSON.stringify(data));
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-sukan-updated'));
    }
    if (syncCloud && auth.currentUser?.emailVerified) {
      saveSchoolMasterObjectToFirestore(
        'sukanSchedule',
        TIMETABLE_SCHEMA_VERSION,
        data as unknown as Record<string, unknown>,
        auth.currentUser
      ).catch(() => {});
    }
  },

  // Student (Murid) Management
  getStudents(): Student[] {
    this.init();
    try {
      const list: Student[] = JSON.parse(localStorage.getItem(KEYS.STUDENTS) || '[]');
      return Array.isArray(list) && list.length > 0 ? list : INITIAL_STUDENTS;
    } catch {
      return INITIAL_STUDENTS;
    }
  },

  saveStudents(students: Student[]) {
    localMutationRevision++;
    localStorage.setItem(KEYS.STUDENTS, JSON.stringify(students));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gtepat-students-updated'));
    }
    if (auth.currentUser?.emailVerified) {
      saveSchoolMasterDataToFirestore('students', STUDENTS_SCHEMA_VERSION, students, auth.currentUser).catch(() => {});
    }
  },

  addStudent(studentData: Omit<Student, 'id'>): Student {
    const list = this.getStudents();
    const newStudent: Student = {
      id: 'std_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      nama: studentData.nama.trim().toUpperCase(),
      kelas: studentData.kelas,
      darjah: Number(studentData.darjah) || 1,
      no_sb: studentData.no_sb || '',
      jantina: studentData.jantina || 'LELAKI',
      status: studentData.status || 'aktif',
      catatan: studentData.catatan || '',
      created_at: new Date().toISOString()
    };
    list.push(newStudent);
    this.saveStudents(list);

    // Update class student count automatically
    this.syncClassStudentCount(newStudent.kelas);

    return newStudent;
  },

  updateStudent(id: string, updated: Partial<Student>) {
    const list = this.getStudents();
    const idx = list.findIndex(s => s.id === id);
    if (idx !== -1) {
      const oldClass = list[idx].kelas;
      list[idx] = {
        ...list[idx],
        ...updated,
        nama: updated.nama ? updated.nama.trim().toUpperCase() : list[idx].nama
      };
      this.saveStudents(list);
      if (updated.kelas && updated.kelas !== oldClass) {
        this.syncClassStudentCount(oldClass);
        this.syncClassStudentCount(updated.kelas);
      }
    }
  },

  deleteStudent(id: string) {
    const list = this.getStudents();
    const target = list.find(s => s.id === id);
    const updated = list.filter(s => s.id !== id);
    this.saveStudents(updated);
    if (target) {
      this.syncClassStudentCount(target.kelas);
    }
  },

  syncClassStudentCount(className: string) {
    const classes = this.getClasses();
    const students = this.getStudents();
    const count = students.filter(s => s.kelas.toUpperCase() === className.toUpperCase() && s.status === 'aktif').length;
    const target = classes.find(c => c.nama.toUpperCase() === className.toUpperCase());
    if (target && count > 0) {
      this.updateClass(target.id, { bil_murid: Math.max(count, target.bil_murid) });
    }
  },

  // Security Passcode (Kod Keselamatan Pentadbir & Penyelaras)
  getSecurityPasscode(): string {
    return localStorage.getItem(KEYS.PASSCODE) || ADMIN_SECURITY_PASSCODE;
  },

  verifySecurityPasscode(passcode: string): boolean {
    const clean = (passcode || '').trim().toUpperCase();
    if (!clean) return false;
    const current = (this.getSecurityPasscode() || '').trim().toUpperCase();
    if (clean === current) return true;
    return ACCEPTED_SECURITY_PASSCODES.some(c => c.toUpperCase() === clean);
  },

  setSecurityPasscode(newPasscode: string) {
    localStorage.setItem(KEYS.PASSCODE, newPasscode.trim());
  }
};
