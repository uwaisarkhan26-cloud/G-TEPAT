import {
  User as FirebaseUser,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { AttendanceRecord, SystemSettings, User } from '../types';
import { INITIAL_USERS } from '../data/initialData';

// Constants synchronized 1:1 with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  EMAIL_MAX: 160,
  NAMA_MAX: 120,
  ROLE_MAX: 20,
  NO_STAF_MAX: 40,
  STATUS_MAX: 20,
  TARIKH_LEN: 10,
  TARIKH_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  MASA_MAX: 20,
  SLOT_ID_MAX: 30,
  KELAS_MAX: 60,
  SUBJEK_MAX: 100,
  CATATAN_MAX: 300,
  DAERAH_MAX: 80,
  NEGERI_MAX: 80,
  KOD_SEKOLAH_MAX: 20,
  TAHUN_SESI_MAX: 20
} as const;

export const BOOTSTRAPPED_ADMIN_EMAILS = [
  'uwaisarkhan26@gmail.com',
  'g-77263791@moe-dl.edu.my',
  'g-66232911@moe-dl.edu.my',
  'g-38232909@moe-dl.edu.my'
];

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const sanitizeId = (rawId: string, prefix = 'rec'): string => {
  const cleaned = (rawId || '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, BLUEPRINT_LIMITS.ID_MAX);
  if (!cleaned || !BLUEPRINT_LIMITS.ID_PATTERN.test(cleaned)) {
    return `${prefix}_${Date.now()}`;
  }
  return cleaned;
};

const clampStr = (val: string | undefined | null, max: number, fallback = '-'): string => {
  const trimmed = (val ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, max);
};

export const matchGoogleUserToSchoolAccount = (
  firebaseUser: FirebaseUser,
  schoolUsers: User[]
): User => {
  const email = (firebaseUser.email || '').trim().toLowerCase();
  const displayName = (firebaseUser.displayName || '').trim();
  const allUsers = schoolUsers.length > 0 ? schoolUsers : INITIAL_USERS;

  const exactEmail = allUsers.find((u) => u.email.trim().toLowerCase() === email);
  if (exactEmail) return exactEmail;

  // Bootstrapped owner email maps to Admin / Guru Besar portal access
  if (email === 'uwaisarkhan26@gmail.com') {
    const adminUser = allUsers.find((u) => u.role === 'admin') || INITIAL_USERS[0];
    return {
      ...adminUser,
      email: firebaseUser.email || adminUser.email
    };
  }

  // Fuzzy match by displayName if teacher signs in with personal Gmail
  if (displayName.length >= 4) {
    const upperDisplay = displayName.toUpperCase();
    const matchedName = allUsers.find(
      (u) =>
        u.nama.toUpperCase() === upperDisplay ||
        u.nama.toUpperCase().includes(upperDisplay) ||
        upperDisplay.includes(u.nama.toUpperCase())
    );
    if (matchedName) {
      return {
        ...matchedName,
        email: firebaseUser.email || matchedName.email
      };
    }
  }

  return {
    id: firebaseUser.uid,
    username: email.split('@')[0] || firebaseUser.uid.slice(0, 16),
    email: firebaseUser.email || `${firebaseUser.uid}@moe-dl.edu.my`,
    nama: (displayName || email.split('@')[0] || 'GURU SK KEPAWA').toUpperCase(),
    no_staf: 'DELIMA-GOOGLE',
    role: 'guru',
    status: 'aktif'
  };
};

export async function signInWithGoogleFirebase(): Promise<FirebaseUser> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function resolveFirebaseAdminStatus(firebaseUser: FirebaseUser): Promise<boolean> {
  if (!firebaseUser.emailVerified) return false;
  const emailLower = (firebaseUser.email || '').trim().toLowerCase();
  if (BOOTSTRAPPED_ADMIN_EMAILS.includes(emailLower)) {
    return true;
  }
  const adminPath = `admins/${firebaseUser.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', firebaseUser.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, adminPath);
  }
}

export async function ensureFirebaseUserProfile(
  firebaseUser: FirebaseUser,
  matchedSchoolUser: User,
  isVerifiedAdmin: boolean
): Promise<void> {
  if (!firebaseUser.uid || !firebaseUser.emailVerified || !firebaseUser.email) return;
  const safeUid = sanitizeId(firebaseUser.uid, 'usr');
  const userPath = `users/${safeUid}`;
  try {
    const userRef = doc(db, 'users', safeUid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: safeUid,
        email: clampStr(firebaseUser.email, BLUEPRINT_LIMITS.EMAIL_MAX),
        nama: clampStr(matchedSchoolUser.nama, BLUEPRINT_LIMITS.NAMA_MAX, 'GURU SK KEPAWA'),
        role: isVerifiedAdmin ? matchedSchoolUser.role : 'guru',
        no_staf: clampStr(matchedSchoolUser.no_staf, BLUEPRINT_LIMITS.NO_STAF_MAX, 'DELIMA'),
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeAttendanceLive(
  firebaseUser: FirebaseUser,
  isAdminAccount: boolean,
  onRecords: (records: AttendanceRecord[]) => void,
  onPermissionError?: (err: Error) => void
): () => void {
  if (!firebaseUser || !firebaseUser.emailVerified) {
    return () => {};
  }

  const path = 'attendance';
  const q = isAdminAccount
    ? query(collection(db, path), orderBy('tarikh', 'desc'), limit(200))
    : query(collection(db, path), where('uid', '==', firebaseUser.uid), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: AttendanceRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          tarikh: String(data.tarikh || ''),
          masa: String(data.masa || ''),
          slotId: String(data.slotId || 'S1'),
          guru: String(data.guru || ''),
          kelas: String(data.kelas || ''),
          subjek: String(data.subjek || 'PdP Utama'),
          status: data.status === 'LEWAT' ? 'LEWAT' : 'TEPAT MASA',
          catatan: data.catatan ? String(data.catatan) : ''
        };
      });
      onRecords(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onPermissionError && wrapped instanceof Error) {
          onPermissionError(wrapped);
        }
      }
    }
  );
}

export async function writeAttendanceToFirestore(
  record: AttendanceRecord,
  firebaseUser: FirebaseUser
): Promise<void> {
  if (!firebaseUser || !firebaseUser.emailVerified || !firebaseUser.email) return;

  const safeId = sanitizeId(record.id, 'rec');
  const safeUid = sanitizeId(firebaseUser.uid, 'usr');
  const safeTarikh = BLUEPRINT_LIMITS.TARIKH_PATTERN.test(record.tarikh)
    ? record.tarikh
    : new Date().toISOString().slice(0, 10);

  const path = `attendance/${safeId}`;
  const payload: Record<string, unknown> = {
    id: safeId,
    uid: safeUid,
    authorEmail: clampStr(firebaseUser.email, BLUEPRINT_LIMITS.EMAIL_MAX),
    tarikh: safeTarikh,
    masa: clampStr(record.masa, BLUEPRINT_LIMITS.MASA_MAX, '07:00:00'),
    slotId: clampStr(record.slotId, BLUEPRINT_LIMITS.SLOT_ID_MAX, 'S1'),
    guru: clampStr(record.guru, BLUEPRINT_LIMITS.NAMA_MAX, 'GURU SK KEPAWA'),
    kelas: clampStr(record.kelas, BLUEPRINT_LIMITS.KELAS_MAX, '1 JINGGA'),
    subjek: clampStr(record.subjek, BLUEPRINT_LIMITS.SUBJEK_MAX, 'PdP Utama'),
    status: record.status === 'LEWAT' ? 'LEWAT' : 'TEPAT MASA',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  if (record.catatan !== undefined) {
    payload.catatan = clampStr(record.catatan, BLUEPRINT_LIMITS.CATATAN_MAX, '');
  }

  try {
    await setDoc(doc(db, 'attendance', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAttendanceCatatanFirestore(
  recordId: string,
  catatan: string
): Promise<void> {
  const safeId = sanitizeId(recordId, 'rec');
  const path = `attendance/${safeId}`;
  try {
    await updateDoc(doc(db, 'attendance', safeId), {
      catatan: clampStr(catatan, BLUEPRINT_LIMITS.CATATAN_MAX, ''),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAttendanceFromFirestore(recordId: string): Promise<void> {
  const safeId = sanitizeId(recordId, 'rec');
  const path = `attendance/${safeId}`;
  try {
    await deleteDoc(doc(db, 'attendance', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAttendanceByDateFromFirestore(dateStr: string): Promise<void> {
  const path = 'attendance';
  try {
    const q = query(collection(db, path), where('tarikh', '==', dateStr), limit(200));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllAttendanceFromFirestore(): Promise<void> {
  const path = 'attendance';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadSchoolSettingsFromFirestore(): Promise<Partial<SystemSettings> | null> {
  const path = 'schoolConfig/main';
  try {
    const snap = await getDoc(doc(db, 'schoolConfig', 'main'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      nama_sekolah: String(d.nama_sekolah || ''),
      kod_sekolah: String(d.kod_sekolah || 'XBA6019'),
      daerah: String(d.daerah || 'Beaufort'),
      negeri: String(d.negeri || 'Sabah'),
      tahun_sesi: String(d.tahun_sesi || '2027'),
      toleransi_lewat_minit: Number(d.toleransi_lewat_minit ?? 5),
      guru_besar: String(d.guru_besar || 'MOHD ZAHARI BIN TIBIN'),
      pk_pentadbiran: String(d.pk_pentadbiran || 'NURTITAH BINTI MEMBUAI')
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSchoolSettingsToFirestore(
  settings: SystemSettings,
  firebaseUser: FirebaseUser
): Promise<void> {
  if (!firebaseUser || !firebaseUser.emailVerified) return;
  const path = 'schoolConfig/main';
  try {
    await setDoc(doc(db, 'schoolConfig', 'main'), {
      nama_sekolah: clampStr(settings.nama_sekolah, BLUEPRINT_LIMITS.NAMA_MAX, 'SEKOLAH KEBANGSAAN KEPAWA'),
      kod_sekolah: clampStr(settings.kod_sekolah, BLUEPRINT_LIMITS.KOD_SEKOLAH_MAX, 'XBA6019'),
      daerah: clampStr(settings.daerah, BLUEPRINT_LIMITS.DAERAH_MAX, 'Beaufort'),
      negeri: clampStr(settings.negeri, BLUEPRINT_LIMITS.NEGERI_MAX, 'Sabah'),
      tahun_sesi: clampStr(settings.tahun_sesi, BLUEPRINT_LIMITS.TAHUN_SESI_MAX, '2027'),
      toleransi_lewat_minit: Math.min(60, Math.max(0, Number(settings.toleransi_lewat_minit) || 5)),
      guru_besar: clampStr(settings.guru_besar, BLUEPRINT_LIMITS.NAMA_MAX, 'MOHD ZAHARI BIN TIBIN'),
      pk_pentadbiran: clampStr(settings.pk_pentadbiran, BLUEPRINT_LIMITS.NAMA_MAX, 'NURTITAH BINTI MEMBUAI'),
      updatedBy: sanitizeId(firebaseUser.uid, 'usr'),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
