import React, { useState, useEffect, useCallback } from 'react';
import { 
  LayoutDashboard,
  CalendarDays,
  Camera,
  ClipboardCheck,
  Menu as MenuIcon,
  Shield,
  User as UserIcon,
  LogOut
} from 'lucide-react';
import { 
  User, 
  ClassItem, 
  SubjectItem, 
  TimetableSlot, 
  AttendanceRecord, 
  SystemSettings, 
  SessionData,
  Student
} from './types';
import { StorageService, stripTeacherTitle } from './services/storageService';
import { INITIAL_USERS, SUKAN_RABU_QR_CONFIG, STUDENTS_SCHEMA_VERSION, TIMETABLE_SCHEMA_VERSION, isSukanRabuTarget } from './data/initialData';
import { evaluateScanTiming, getLocalDateString, getLocalTimeString, getSlotWindows } from './utils/attendanceTiming';
import { resolveClassFromQrPayload } from './utils/qrClassMatcher';
import { findActiveReliefForScan } from './utils/reliefMatcher';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ToastContainer, ToastMessage } from './components/Toast';
import { TestAccountsModal } from './components/TestAccountsModal';
import { ResetPasswordModal } from './components/ResetPasswordModal';
import { LogoutModal } from './components/LogoutModal';
import { LogoManagerModal } from './components/LogoManagerModal';
import { FormalReportPrintModal } from './components/FormalReportPrintModal';
import { QrView, ClassQrModal } from './components/QrPanelModal';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DashboardView } from './components/DashboardView';
import { LiveMonitoringView } from './components/LiveMonitoringView';
import { LaporanView } from './components/LaporanView';
import { KelasView } from './components/KelasView';
import { SubjekView } from './components/SubjekView';
import { JadualView } from './components/JadualView';
import { ScanQrView } from './components/ScanQrView';
import { RekodView } from './components/RekodView';
import { AnalitikView } from './components/AnalitikView';
import { PenggunaView } from './components/PenggunaView';
import { TetapanView } from './components/TetapanView';
import { ProfilView } from './components/ProfilView';
import { LoginView } from './components/LoginView';
import { ResetModal } from './components/ResetModal';
import { ShareAppModal } from './components/ShareAppModal';
import { ReliefView } from './components/ReliefView';
import { SukanView } from './components/SukanView';
import { KawalanKelasView } from './components/KawalanKelasView';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from './firebase';
import {
  ensureFirebaseUserProfile,
  loadSchoolMasterDataFromFirestore,
  loadSchoolMasterObjectFromFirestore,
  loadSchoolSettingsFromFirestore,
  matchGoogleUserToSchoolAccount,
  resolveFirebaseAdminStatus,
  saveSchoolMasterDataToFirestore,
  saveSchoolMasterObjectToFirestore,
  signInWithGoogleFirebase,
  signOutFirebase,
  subscribeAttendanceLive
} from './services/firebaseService';
import { SIGNATURES_LOCAL_SAVED_EVENT } from './utils/signatureStorage';
import { getCurrentGpsPosition, getDistanceMeters } from './utils/gpsHelper';

export default function App() {
  const [session, setSession] = useState<SessionData | null>(null);
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Database state
  const [users, setUsers] = useState<User[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [settings, setSettings] = useState<SystemSettings>(StorageService.getSettings());

  // Modals
  const [isTestAccountsOpen, setIsTestAccountsOpen] = useState<boolean>(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState<boolean>(false);
  const [isFormalReportOpen, setIsFormalReportOpen] = useState<boolean>(false);
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState<boolean>(false);
  const [isLogoManagerOpen, setIsLogoManagerOpen] = useState<boolean>(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState<boolean>(false);
  const [isShareAppOpen, setIsShareAppOpen] = useState<boolean>(false);
  const [resetPasswordUser, setResetPasswordUser] = useState<User | null>(null);
  const [pendingScanClass, setPendingScanClass] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [classQrModalData, setClassQrModalData] = useState<{ isOpen: boolean; className: string; qrPayload: string }>({
    isOpen: false,
    className: '',
    qrPayload: ''
  });
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState<boolean>(false);

  const isAdmin = session?.role === 'admin' || session?.role === 'pentadbir' || session?.role === 'penyelaras';

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    const id = 'toast_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const refreshData = useCallback(() => {
    setUsers(StorageService.getUsers());
    setClasses(StorageService.getClasses());
    setSubjects(StorageService.getSubjects());
    setTimetable(StorageService.getTimetable());
    setAttendance(StorageService.getAttendance());
    setSettings(StorageService.getSettings());
  }, []);

  const handleManualRefresh = useCallback(async (silentOrEvent: boolean | unknown = false) => {
    const silent = silentOrEvent === true;
    refreshData();
    setIsSyncing(true);
    try {
      await StorageService.syncWithCloud();
      refreshData();
      if (!silent) {
        const recCount = StorageService.getAttendance().length;
        showToast(`Data berjaya disegarkan semula! (${recCount} rekod kehadiran terkini diselaraskan)`, 'success');
      }
    } catch {
      refreshData();
      if (!silent) {
        showToast('Data setempat disegarkan semula.', 'info');
      }
    } finally {
      setTimeout(() => {
        setIsSyncing(false);
      }, 350);
    }
  }, [refreshData, showToast]);

  const handleOpenResetPassword = (userToReset?: User) => {
    if (userToReset) {
      setResetPasswordUser(userToReset);
    } else if (session) {
      const current = users.find(u => u.id === session.user_id) || users[0];
      setResetPasswordUser(current || null);
    } else {
      setResetPasswordUser(users[0] || null);
    }
    setIsResetPasswordModalOpen(true);
  };

  const handleConfirmResetPassword = (userId: string, newPassword: string) => {
    const res = StorageService.resetUserPassword(userId, newPassword);
    refreshData();
    if (res.success && res.user) {
      showToast(`Kata laluan bagi ${res.user.nama} berjaya dikemaskini (${newPassword})!`, 'success');
    } else {
      showToast('Kata laluan berjaya dikemaskini!', 'success');
    }
  };

  useEffect(() => {
    StorageService.init();
    refreshData();
    // Background cloud sync on startup
    StorageService.syncWithCloud().then((res) => {
      if (res.success && res.cloudSyncedCount > 0) {
        refreshData();
      }
    });

    // Periodic cloud sync every 15 seconds
    const interval = setInterval(() => {
      StorageService.syncWithCloud().then((res) => {
        if (res.success) {
          refreshData();
        }
      });
    }, 15000);

    // Restore active session if already logged in (keeps panels immediately active)
    const savedSession = sessionStorage.getItem('gtepat_authenticated_session_v6') || localStorage.getItem('gtepat_remembered_session');
    if (savedSession) {
      try {
        const parsed = JSON.parse(savedSession);
        if (parsed && parsed.email) {
          setSession(parsed);
          const isAdm = parsed.role === 'admin' || parsed.role === 'pentadbir' || parsed.role === 'penyelaras';
          if (!isAdm) {
            setCurrentTab('scan-qr');
          }
        }
      } catch (e) {
        // ignore
      }
    }

    // Detect URL Scan Parameters & PWA Home Screen Shortcuts
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const tabParam = urlParams.get('tab');
      if (tabParam === 'scan-qr') {
        setCurrentTab('scan-qr');
      }
      const scanTarget = urlParams.get('scan') || urlParams.get('kelas') || urlParams.get('class') || urlParams.get('qr') || urlParams.get('code');
      if (scanTarget) {
        const cleanTarget = decodeURIComponent(scanTarget).trim();
        if (isSukanRabuTarget(cleanTarget)) {
          setPendingScanClass(SUKAN_RABU_QR_CONFIG.nama);
          showToast(`Imbasan Kod QR Sukan & Permainan (Rabu 7.00–8.00 PG) dikesan! Sila log masuk untuk mengesahkan kehadiran bertugas.`, 'info');
        } else {
          // Match with known classes strictly
          const qrMatch = resolveClassFromQrPayload(cleanTarget, StorageService.getClasses());
          if (qrMatch.matched && qrMatch.className) {
            setPendingScanClass(qrMatch.className);
            showToast(`Imbasan Kod QR dikesan bagi Kelas ${qrMatch.className}! Sila log masuk untuk merekod kehadiran.`, 'info');
          } else {
            showToast(`Kod QR "${cleanTarget}" tidak dikenali sebagai kelas rasmi SK Kepawa.`, 'warning');
          }
        }
      }
    } catch (e) {
      console.warn('URL param parse error:', e);
    }

    // Automatically sync pending offline records when internet reconnects
    const handleOnlineReconnect = () => {
      const pending = StorageService.getPendingSyncCount();
      StorageService.syncWithCloud().then((res) => {
        refreshData();
        if (res.success && pending > 0) {
          showToast(`Sambungan internet pulih! ${pending} rekod luar talian berjaya diselaraskan ke awan.`, 'success');
        }
      });
    };

    // Instant same-browser cross-tab sync & return-to-tab cloud sync
    const handleStorageChange = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith('gtepat_')) {
        refreshData();
      }
    };
    const handleLocalAttendanceEvent = () => {
      refreshData();
    };
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshData();
        StorageService.syncWithCloud().then((res) => {
          if (res.success) refreshData();
        });
      }
    };

    const handleFirestoreWriteError = (e: Event) => {
      const detail = (e as CustomEvent<string>)?.detail || '';
      showToast(
        detail.includes('permission') || detail.includes('PERMISSION_DENIED')
          ? 'Rekod disimpan di peranti, tetapi kebenaran Firestore menolak muat naik. Sila log masuk semula dengan Google/DELIMa.'
          : 'Rekod disimpan di peranti, namun segerak Firebase tergendala sementara.',
        'warning'
      );
    };

    const handleUsersUpdatedEvent = () => {
      setUsers(StorageService.getUsers());
    };

    window.addEventListener('online', handleOnlineReconnect);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('gtepat-attendance-updated', handleLocalAttendanceEvent);
    window.addEventListener('gtepat-users-updated', handleUsersUpdatedEvent);
    window.addEventListener('gtepat-firestore-write-error', handleFirestoreWriteError);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnlineReconnect);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('gtepat-attendance-updated', handleLocalAttendanceEvent);
      window.removeEventListener('gtepat-users-updated', handleUsersUpdatedEvent);
      window.removeEventListener('gtepat-firestore-write-error', handleFirestoreWriteError);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [refreshData, showToast]);

  // Firebase Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser && fbUser.emailVerified) {
        try {
          const isFbAdmin = await resolveFirebaseAdminStatus(fbUser);
          setIsFirebaseAdmin(isFbAdmin);
          const matched = matchGoogleUserToSchoolAccount(fbUser, StorageService.getUsers());
          ensureFirebaseUserProfile(fbUser, matched, isFbAdmin).catch(() => {});
          loadSchoolSettingsFromFirestore()
            .then((cloudSettings) => {
              if (cloudSettings) {
                const merged = { ...StorageService.getSettings(), ...cloudSettings };
                localStorage.setItem('gtepat_system_settings_v10', JSON.stringify(merged));
                setSettings(merged);
              }
            })
            .catch(() => {});

          Promise.all([
            loadSchoolMasterDataFromFirestore<ClassItem>('classes'),
            loadSchoolMasterDataFromFirestore<SubjectItem>('subjects'),
            loadSchoolMasterDataFromFirestore<TimetableSlot>('timetable'),
            loadSchoolMasterDataFromFirestore<Student>('students'),
            loadSchoolMasterDataFromFirestore<User>('users'),
            loadSchoolMasterObjectFromFirestore<Record<string, unknown>>('reliefState'),
            loadSchoolMasterObjectFromFirestore<Record<string, unknown>>('sukanSchedule'),
            loadSchoolMasterObjectFromFirestore<Record<string, unknown>>('schoolAssets')
          ])
            .then(([clsDoc, sbjDoc, ttDoc, stdDoc, usersDoc, reliefDoc, sukanDoc, assetsDoc]) => {
              let updated = false;
              if (clsDoc?.items?.length) {
                StorageService.applyFirestoreMasterData('classes', clsDoc.items);
                updated = true;
              }
              if (sbjDoc?.items?.length && sbjDoc.schemaVersion === TIMETABLE_SCHEMA_VERSION) {
                StorageService.applyFirestoreMasterData('subjects', sbjDoc.items);
                updated = true;
              } else if (isFbAdmin) {
                saveSchoolMasterDataToFirestore(
                  'subjects',
                  TIMETABLE_SCHEMA_VERSION,
                  StorageService.getSubjects(),
                  fbUser
                ).catch(() => {});
              }
              if (ttDoc?.items?.length && ttDoc.schemaVersion === TIMETABLE_SCHEMA_VERSION) {
                StorageService.applyFirestoreMasterData('timetable', ttDoc.items);
                updated = true;
              } else if (isFbAdmin) {
                saveSchoolMasterDataToFirestore(
                  'timetable',
                  TIMETABLE_SCHEMA_VERSION,
                  StorageService.getTimetable(),
                  fbUser
                ).catch(() => {});
              }
              if (stdDoc?.items?.length && stdDoc.schemaVersion === STUDENTS_SCHEMA_VERSION) {
                StorageService.applyFirestoreMasterData('students', stdDoc.items);
              } else if (isFbAdmin) {
                saveSchoolMasterDataToFirestore(
                  'students',
                  STUDENTS_SCHEMA_VERSION,
                  StorageService.getStudents(),
                  fbUser
                ).catch(() => {});
              }
              if (usersDoc?.items?.length) {
                StorageService.applyFirestoreMasterData('users', usersDoc.items);
                setUsers(StorageService.getUsers());
              } else if (isFbAdmin) {
                const sanitizedUsers = StorageService.getUsers().map(({ password_hash: _omit, ...rest }) => rest);
                saveSchoolMasterDataToFirestore(
                  'users',
                  TIMETABLE_SCHEMA_VERSION,
                  sanitizedUsers,
                  fbUser
                ).catch(() => {});
              }
              if (reliefDoc?.data) {
                StorageService.applyFirestoreObjectData('reliefState', reliefDoc.data);
              }
              if (sukanDoc?.data && sukanDoc.schemaVersion === TIMETABLE_SCHEMA_VERSION) {
                StorageService.applyFirestoreObjectData('sukanSchedule', sukanDoc.data);
              } else if (isFbAdmin) {
                saveSchoolMasterObjectToFirestore(
                  'sukanSchedule',
                  TIMETABLE_SCHEMA_VERSION,
                  {},
                  fbUser
                ).catch(() => {});
              }
              if (assetsDoc?.data) {
                StorageService.applyFirestoreObjectData('schoolAssets', assetsDoc.data);
              }
              if (updated) {
                setClasses(StorageService.getClasses());
                setSubjects(StorageService.getSubjects());
                setTimetable(StorageService.getTimetable());
              }
            })
            .catch(() => {});

          const existingSess = sessionStorage.getItem('gtepat_authenticated_session_v6') || localStorage.getItem('gtepat_remembered_session');
          if (!existingSess) {
            const effectiveRole = isFbAdmin && matched.role === 'guru' ? 'admin' : matched.role;
            const autoSession: SessionData = {
              session_id: 'fb_' + fbUser.uid.slice(0, 10),
              user_id: matched.id,
              username: matched.username,
              nama: matched.nama,
              role: effectiveRole,
              email: fbUser.email || matched.email,
              created_at: new Date().toISOString(),
              expires_at: new Date(Date.now() + 7 * 86400000).toISOString()
            };
            sessionStorage.setItem('gtepat_authenticated_session_v6', JSON.stringify(autoSession));
            localStorage.setItem('gtepat_remembered_session', JSON.stringify(autoSession));
            setSession(autoSession);
            setCurrentTab(
              effectiveRole === 'admin' || effectiveRole === 'pentadbir' || effectiveRole === 'penyelaras'
                ? 'dashboard'
                : 'scan-qr'
            );
          }
        } catch (err) {
          console.error('Firebase auth init check failed:', err);
          setIsFirebaseAdmin(false);
        }
      } else {
        setIsFirebaseAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Real-time Firestore attendance listener (gated on authReady + verified Firebase user)
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) return;
    const unsubscribe = subscribeAttendanceLive(
      firebaseUser,
      isFirebaseAdmin,
      (fbRecords) => {
        StorageService.applyFirestoreAttendanceSnapshot(fbRecords, isFirebaseAdmin);
        setAttendance(StorageService.getAttendance());
      },
      (err) => {
        console.error('Firebase live attendance listener error:', err);
      }
    );
    return unsubscribe;
  }, [authReady, firebaseUser, isFirebaseAdmin]);

  useEffect(() => {
    const syncSignaturesToCloud = () => {
      if (authReady && firebaseUser?.emailVerified) {
        StorageService.syncSchoolAssetsToFirestore().catch(() => {});
      }
    };
    window.addEventListener(SIGNATURES_LOCAL_SAVED_EVENT, syncSignaturesToCloud);
    return () => window.removeEventListener(SIGNATURES_LOCAL_SAVED_EVENT, syncSignaturesToCloud);
  }, [authReady, firebaseUser]);

  const handleLogin = async (
    identifier: string, 
    pass: string, 
    remember: boolean, 
    securityPasscode?: string,
    portalType: 'admin' | 'guru' = 'admin'
  ): Promise<{ success: boolean; message: string }> => {
    let rawIdentifier = (identifier || '').trim();
    const rawPass = (pass || '').trim();

    // Support matching by: email, username, full name (with or without title), first/partial name, or role keywords
    const cleanEmail = rawIdentifier.toLowerCase();
    const cleanUsername = cleanEmail.replace('@moe-dl.edu.my', '').trim();
    const cleanNameNoTitle = stripTeacherTitle(rawIdentifier).toLowerCase();

    // Re-fetch users freshly from StorageService to guarantee up-to-date master state
    const currentUsers = StorageService.getUsers();
    
    const matchesUser = (u: User) => {
      const uEmail = u.email.trim().toLowerCase();
      const uUser = u.username.trim().toLowerCase();
      const uNama = u.nama.trim().toLowerCase();
      const uNamaNoTitle = stripTeacherTitle(u.nama).toLowerCase();
      return (
        uEmail === cleanEmail ||
        uUser === cleanUsername ||
        uUser === cleanEmail ||
        uEmail === `${cleanUsername}@moe-dl.edu.my` ||
        uNama === cleanEmail ||
        (cleanNameNoTitle.length >= 3 && uNamaNoTitle.includes(cleanNameNoTitle)) ||
        (cleanEmail.length >= 3 && uNama.includes(cleanEmail))
      );
    };

    let user = currentUsers.find(matchesUser) || INITIAL_USERS.find(matchesUser);

    // Support convenient keywords: admin, gb, pk, pentadbir, penyelaras, guru
    if (!user) {
      if (cleanEmail === 'admin' || cleanEmail === 'gb' || cleanEmail === 'zahari') {
        user = currentUsers.find(u => u.role === 'admin') || INITIAL_USERS[0];
      } else if (cleanEmail === 'pk' || cleanEmail === 'pentadbir' || cleanEmail === 'nurtitah') {
        user = currentUsers.find(u => u.role === 'pentadbir') || INITIAL_USERS[1];
      } else if (cleanEmail === 'penyelaras' || cleanEmail === 'noradilah') {
        user = currentUsers.find(u => u.role === 'penyelaras') || INITIAL_USERS[10];
      } else if (cleanEmail === 'guru' || cleanEmail === 'cikgu') {
        user = currentUsers.find(u => u.role === 'guru') || INITIAL_USERS[2];
      }
    }

    if (!user) {
      return { 
        success: false, 
        message: 'Pengguna tidak dijumpai. Sila pilih nama anda dari Senarai Guru atau masukkan ID DELIMa yang sah.' 
      };
    }

    const isTargetAdmin = user.role === 'admin' || user.role === 'pentadbir' || user.role === 'penyelaras';
    const currentPass = user.password_hash || StorageService.getUserPassword(user.id) || '';

    const isPassValid =
      rawPass.length > 0 &&
      currentPass.length > 0 &&
      (rawPass === currentPass || rawPass === currentPass.trim());

    // Passcode check: Only if attempting Admin access with an admin account
    if (portalType === 'admin' && isTargetAdmin) {
      const code = (securityPasscode || '').trim();
      if (!code || (!isPassValid && !StorageService.verifySecurityPasscode(code))) {
        return {
          success: false,
          message: 'Pengesahan tidak sah. Sila log masuk menggunakan butang Google / DELIMa.'
        };
      }
    }

    if (!isPassValid) {
      return {
        success: false,
        message: 'Kata laluan tidak sah. Sila gunakan butang Log Masuk Google / DELIMa.'
      };
    }

    const newSession: SessionData = {
      session_id: 'sess_' + Date.now(),
      user_id: user.id,
      username: user.username,
      nama: user.nama,
      role: user.role,
      email: user.email,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + (remember ? 7 * 86400000 : 86400000)).toISOString()
    };

    sessionStorage.setItem('gtepat_authenticated_session_v6', JSON.stringify(newSession));
    if (remember) {
      localStorage.setItem('gtepat_remembered_session', JSON.stringify(newSession));
    }
    setSession(newSession);
    setUsers(currentUsers);
    
    // Check if there was a pending QR scan from phone camera URL
    if (pendingScanClass) {
      const targetClass = pendingScanClass;
      setPendingScanClass(null);
      setTimeout(() => {
        handleScanSuccessWithSession(targetClass, newSession);
      }, 500);
      return { success: true, message: `Selamat datang, ${user.nama}! Kehadiran kelas ${targetClass} disahkan.` };
    }

    const isUserAdmin = user.role === 'admin' || user.role === 'pentadbir' || user.role === 'penyelaras';
    if (isUserAdmin) {
      setCurrentTab('dashboard');
    } else {
      setCurrentTab('scan-qr');
    }
    return { success: true, message: `Selamat datang, ${user.nama}!` };
  };

  const handleGoogleLogin = async (): Promise<{ success: boolean; message: string }> => {
    try {
      const fbUser = await signInWithGoogleFirebase();
      if (!fbUser.emailVerified) {
        return {
          success: false,
          message: 'Akaun Google/DELIMa anda belum disahkan emelnya.'
        };
      }
      const isFbAdmin = await resolveFirebaseAdminStatus(fbUser);
      const currentUsers = StorageService.getUsers();
      const matched = matchGoogleUserToSchoolAccount(fbUser, currentUsers);
      await ensureFirebaseUserProfile(fbUser, matched, isFbAdmin).catch(() => {});

      const effectiveRole = isFbAdmin && matched.role === 'guru' ? 'admin' : matched.role;
      const newSession: SessionData = {
        session_id: 'fb_' + fbUser.uid.slice(0, 10),
        user_id: matched.id,
        username: matched.username,
        nama: matched.nama,
        role: effectiveRole,
        email: fbUser.email || matched.email,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 7 * 86400000).toISOString()
      };

      sessionStorage.setItem('gtepat_authenticated_session_v6', JSON.stringify(newSession));
      localStorage.setItem('gtepat_remembered_session', JSON.stringify(newSession));
      setFirebaseUser(fbUser);
      setIsFirebaseAdmin(isFbAdmin);
      setAuthReady(true);
      setSession(newSession);

      if (pendingScanClass) {
        return { success: true, message: `Segerak Firebase aktif! Mengesahkan kehadiran kelas ${pendingScanClass}...` };
      }

      const isUserAdmin = effectiveRole === 'admin' || effectiveRole === 'pentadbir' || effectiveRole === 'penyelaras';
      setCurrentTab(isUserAdmin ? 'dashboard' : 'scan-qr');
      return { success: true, message: `Log masuk Google/Firebase berjaya: ${matched.nama}` };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        return { success: false, message: 'Log masuk Google dibatalkan.' };
      }
      if (msg.includes('unauthorized-domain')) {
        return {
          success: false,
          message: `Domain "${window.location.hostname}" belum ditambah dalam Firebase Console (Authentication > Settings > Authorized domains).`
        };
      }
      return { success: false, message: 'Log masuk Google gagal. Sila benarkan tetingkap pop-up pelayar anda.' };
    }
  };

  const handleLogoutConfirm = () => {
    sessionStorage.removeItem('gtepat_authenticated_session_v6');
    localStorage.removeItem('gtepat_remembered_session');
    signOutFirebase().catch(() => {});
    setSession(null);
    setIsFirebaseAdmin(false);
    setIsLogoutOpen(false);
    showToast('Anda telah berjaya log keluar dari sistem G-TEPAT.', 'info');
  };

  const handleScanSuccessWithSession = async (
    className: string,
    currentSession: SessionData,
    stayOnMonitoring = false
  ) => {
    const now = new Date();
    const todayDate = getLocalDateString(now);
    const days: Array<'Isnin' | 'Selasa' | 'Rabu' | 'Khamis' | 'Jumaat'> = ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'];
    const dayIndex = now.getDay();
    const isWeekend = dayIndex === 0 || dayIndex === 6;
    const currentDay = (dayIndex >= 1 && dayIndex <= 5) ? days[dayIndex - 1] : 'Isnin';

    // Optional weekend guard (configured in Tetapan Sistem)
    if (settings?.sekat_hujung_minggu && isWeekend) {
      showToast(
        'Imbasan hari Sabtu/Ahad disekat oleh pentadbir. Sila hubungi Admin jika ada aktiviti khas.',
        'warning'
      );
      return;
    }

    // Optional GPS Geofencing check (configured in Tetapan Sistem)
    if (
      settings?.gps_enabled &&
      typeof settings.gps_lat === 'number' &&
      typeof settings.gps_lng === 'number'
    ) {
      try {
        const pos = await getCurrentGpsPosition();
        const radius = Number(settings.gps_radius_m) || 250;
        const dist = getDistanceMeters(pos.lat, pos.lng, settings.gps_lat, settings.gps_lng);
        if (dist > radius) {
          showToast(
            `Lokasi anda di luar kawasan SK Kepawa (${dist}m dari sekolah; had dibenarkan ${radius}m).`,
            'error'
          );
          return;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal mengesahkan lokasi GPS semasa.';
        showToast(msg, 'error');
        return;
      }
    }

    const toleranceMins = settings?.toleransi_lewat_minit || 5;
    const isSukanTarget = isSukanRabuTarget(className);
    const activeClasses = classes.length > 0 ? classes : StorageService.getClasses();
    const classResolution = !isSukanTarget ? resolveClassFromQrPayload(className, activeClasses) : null;
    const resolvedClassName = classResolution?.matched && classResolution.className
      ? classResolution.className
      : className.trim().toUpperCase();
    const timing = evaluateScanTiming(now, toleranceMins, 5, isSukanTarget ? undefined : resolvedClassName);
    const activeSlotId = timing.activeSlot.id;
    const isAdm = currentSession.role === 'admin' || currentSession.role === 'pentadbir' || currentSession.role === 'penyelaras';

    const parseSecondsOfDay = (masa: string): number | null => {
      const parts = (masa || '').split(':').map(Number);
      if (parts.length < 2 || parts.some(isNaN)) return null;
      return parts[0] * 3600 + parts[1] * 60 + (parts[2] || 0);
    };

    const hasRecentDuplicate = (targetClass: string, targetSlot: string): AttendanceRecord | undefined => {
      const nowSecs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
      const teacherClean = stripTeacherTitle(currentSession.nama).toUpperCase();
      return StorageService.getAttendance().find((r) => {
        if (r.tarikh !== todayDate) return false;
        if (stripTeacherTitle(r.guru).toUpperCase() !== teacherClean) return false;
        if ((r.kelas || '').toUpperCase() !== targetClass.toUpperCase()) return false;
        if ((r.slotId || '') !== targetSlot) return false;
        const recSecs = parseSecondsOfDay(r.masa);
        return recSecs !== null && Math.abs(nowSecs - recSecs) <= 180;
      });
    };

    if (isSukanRabuTarget(className)) {
      if (!timing.isSchoolDay || currentDay !== 'Rabu') {
        showToast(
          `Imbasan ditolak: Kod QR ${SUKAN_RABU_QR_CONFIG.nama} hanya dibuka pada hari Rabu (07:00–08:00 PG). Hari ini ialah ${timing.isSchoolDay ? currentDay : 'hujung minggu'}.`,
          'warning'
        );
        return;
      }
      const currentMins = now.getHours() * 60 + now.getMinutes();
      const sukanSlotId = currentMins >= 7 * 60 + 30 && currentMins < 8 * 60 ? 'S2' : 'S1';

      const dupSukan = hasRecentDuplicate(SUKAN_RABU_QR_CONFIG.nama, sukanSlotId);
      if (dupSukan) {
        showToast(
          `Kehadiran ${SUKAN_RABU_QR_CONFIG.nama} (${sukanSlotId}) telah pun direkodkan pada ${dupSukan.masa}.`,
          'info'
        );
        setCurrentTab(isAdm ? 'rekod' : 'scan-qr');
        return;
      }

      const scanTimeStr = getLocalTimeString(now);
      const isValidWedEarlyOrOnTime =
        currentDay === 'Rabu' && !timing.isOutsideSchoolHours && currentMins <= 8 * 60 + toleranceMins;
      const sukanStatus: 'TEPAT MASA' | 'LEWAT' = isValidWedEarlyOrOnTime ? 'TEPAT MASA' : 'LEWAT';
      const sukanNote =
        sukanStatus === 'TEPAT MASA'
          ? `Imbasan QR ${SUKAN_RABU_QR_CONFIG.nama} (07:00–08:00 PG) • Guru Bertanggungjawab & Bertugas (Semua Guru) • ${SUKAN_RABU_QR_CONFIG.lokasi}`
          : currentDay !== 'Rabu'
            ? `Imbasan QR ${SUKAN_RABU_QR_CONFIG.nama} di luar hari Rabu (${currentDay} ${scanTimeStr.slice(0, 5)}) • Sesi rasmi: Rabu 07:00–08:00 PG`
            : `Lewat — Imbasan QR ${SUKAN_RABU_QR_CONFIG.nama} pada ${scanTimeStr.slice(0, 5)} (Melebihi had 08:00 PG)`;

      StorageService.saveAttendanceRecord({
        tarikh: todayDate,
        masa: scanTimeStr,
        guru: currentSession.nama,
        kelas: SUKAN_RABU_QR_CONFIG.nama,
        subjek: SUKAN_RABU_QR_CONFIG.subjek,
        slotId: sukanSlotId,
        status: sukanStatus,
        catatan: sukanNote
      });
      refreshData();
      setTimeout(() => {
        StorageService.syncWithCloud().then((res) => {
          if (res.success) refreshData();
        });
      }, 350);

      if (sukanStatus === 'TEPAT MASA') {
        showToast(`Kehadiran bertugas Sukan & Permainan (Rabu 7.00–8.00 PG) bagi ${currentSession.nama} berjaya direkodkan!`, 'success');
      } else {
        showToast(sukanNote, 'warning');
      }

      setCurrentTab(isAdm ? (stayOnMonitoring ? 'monitoring-live' : 'dashboard') : 'scan-qr');
      return;
    }

    // resolvedClassName already normalized strictly against official classes list above

    // Match timetable slot accurately using normalized day, slot, class, and teacher names
    const activeTimetable = timetable.length > 0 ? timetable : StorageService.getTimetable();
    const activeSubjects = subjects.length > 0 ? subjects : StorageService.getSubjects();
    const normalizeText = (v?: string | null) => (v || '').trim().toUpperCase();
    const teacherClean = stripTeacherTitle(currentSession.nama).toUpperCase();
    const isSameTeacher = (guruName?: string | null) => {
      const g = stripTeacherTitle(guruName || '').toUpperCase();
      if (!g || !teacherClean) return false;
      return g === teacherClean || g.includes(teacherClean) || teacherClean.includes(g);
    };
    const isSameClass = (clsName?: string | null) =>
      normalizeText(clsName) === normalizeText(resolvedClassName);
    const isSameSlot = (slotVal?: string | null) =>
      normalizeText(slotVal) === normalizeText(activeSlotId);

    const resolveSubjectLabel = (subjekCodeOrName?: string | null) => {
      const raw = (subjekCodeOrName || '').trim();
      if (!raw) return 'PdP Utama';
      const byCode = activeSubjects.find(
        (s) => normalizeText(s.kod) === normalizeText(raw) || normalizeText(s.nama) === normalizeText(raw)
      );
      return byCode ? byCode.nama : raw;
    };

    const slotOrderIndex = (sId?: string | null): number => {
      const match = /^S(\d+)$/i.exec((sId || '').trim());
      return match ? Number(match[1]) : 999;
    };

    const activeUsers = users.length > 0 ? users : StorageService.getUsers();
    const reliefState = StorageService.getReliefState();

    const isAllTeachersSlot = (guruName?: string | null) =>
      normalizeText(guruName).includes('SEMUA GURU');

    // 1. Exact real-time match for THIS teacher (or all-teacher sessions like Perhimpunan / KOKO) in THIS class & slot
    const exactCurrentMatch = !timing.isOutsideSchoolHours
      ? activeTimetable.find(
          (t) =>
            t.hari === currentDay &&
            isSameClass(t.kelas) &&
            isSameSlot(t.slotId) &&
            (isSameTeacher(t.guru) || isAllTeachersSlot(t.guru))
        )
      : undefined;

    // 2. Class slot currently scheduled at activeSlotId (used ONLY to detect i-Relief or explain mismatch)
    const classSlotAtActiveTime = !timing.isOutsideSchoolHours
      ? activeTimetable.find((t) => t.hari === currentDay && isSameClass(t.kelas) && isSameSlot(t.slotId))
      : undefined;

    const reliefMatch = !timing.isOutsideSchoolHours && !exactCurrentMatch && classSlotAtActiveTime
      ? findActiveReliefForScan({
          hari: currentDay,
          kelas: resolvedClassName,
          slotId: activeSlotId,
          scannedTeacherName: currentSession.nama,
          matchingSlot: classSlotAtActiveTime,
          timetable: activeTimetable,
          users: activeUsers,
          classes: activeClasses,
          reliefState
        })
      : null;

    const isMatchedReliefScan = Boolean(reliefMatch?.isMatchedRelief);
    const isUnmatchedReliefScan = Boolean(reliefMatch?.isAnyReliefSlot && !reliefMatch.isMatchedRelief);

    // 3. This teacher's OWN slots in the scanned class today (sorted chronologically)
    const myTodaySlots = activeTimetable
      .filter((t) => t.hari === currentDay && isSameClass(t.kelas) && isSameTeacher(t.guru))
      .sort((a, b) => slotOrderIndex(a.slotId) - slotOrderIndex(b.slotId));

    // Prefer first slot today not yet recorded by this teacher in this class
    const alreadyRecordedSlotIdsToday = new Set(
      StorageService.getAttendance()
        .filter(
          (r) =>
            r.tarikh === todayDate &&
            isSameTeacher(r.guru) &&
            isSameClass(r.kelas)
        )
        .map((r) => normalizeText(r.slotId))
    );
    const nextUnrecordedMySlotToday = myTodaySlots.find(
      (s) => !alreadyRecordedSlotIdsToday.has(normalizeText(s.slotId))
    );

    // 4. This teacher's OWN slots in the scanned class on OTHER days (fallback only when no slot today)
    const myOtherDaySlots = activeTimetable
      .filter((t) => isSameClass(t.kelas) && isSameTeacher(t.guru))
      .sort((a, b) => slotOrderIndex(a.slotId) - slotOrderIndex(b.slotId));

    let matching = exactCurrentMatch;
    let usedFallbackTeacherSlot = false;
    let usedOtherDayTeacherSlot = false;

    if (!matching && (isMatchedReliefScan || isUnmatchedReliefScan) && classSlotAtActiveTime) {
      matching = classSlotAtActiveTime;
    } else if (!matching && myTodaySlots.length > 0) {
      matching = nextUnrecordedMySlotToday || myTodaySlots[myTodaySlots.length - 1];
      usedFallbackTeacherSlot = true;
    } else if (!matching && myOtherDaySlots.length > 0) {
      matching = myOtherDaySlots[0];
      usedOtherDayTeacherSlot = true;
    }

    // Strict guard: NEVER record another teacher's class/subject under this teacher's name
    if (!matching) {
      const hintNow = classSlotAtActiveTime
        ? ` (slot semasa ${classSlotAtActiveTime.slotId}: ${resolveSubjectLabel(classSlotAtActiveTime.subjek)} oleh ${classSlotAtActiveTime.guru})`
        : '';
      showToast(
        `Imbasan ditolak: ${currentSession.nama} tiada jadual mata pelajaran atau tugasan i-Relief di kelas ${resolvedClassName}${hintNow}.`,
        'error'
      );
      return;
    }

    // Detect if this teacher is scheduled in another class right now
    const teacherScheduledSlotNow = activeTimetable.find(
      (t) => t.hari === currentDay && isSameSlot(t.slotId) && isSameTeacher(t.guru) && !isSameClass(t.kelas)
    );
    const isOtherTeacherScheduledHere =
      !timing.isOutsideSchoolHours &&
      !isMatchedReliefScan &&
      !isUnmatchedReliefScan &&
      Boolean(classSlotAtActiveTime) &&
      !isSameTeacher(classSlotAtActiveTime?.guru) &&
      !exactCurrentMatch;

    const subjekName = resolveSubjectLabel(matching.subjek);
    const slotId =
      exactCurrentMatch || isMatchedReliefScan || isUnmatchedReliefScan
        ? activeSlotId
        : matching.slotId;
    const allSlotWindows = getSlotWindows(toleranceMins, 5, resolvedClassName);
    const resolvedSlotWindow = allSlotWindows.find((w) => w.id === slotId) || timing.activeSlot;
    const masaLabel = resolvedSlotWindow.code || matching.masa || '07:00-07:30';
    const scanTimeStr = getLocalTimeString(now);

    const reliefNote = isMatchedReliefScan && reliefMatch
      ? ` • [i-RELIEF] Guru Ganti menggantikan ${reliefMatch.originalTeacher} (${reliefMatch.reason})`
      : isUnmatchedReliefScan && reliefMatch
        ? ` • [i-RELIEF: Semakan] Guru asal ${reliefMatch.originalTeacher} (${reliefMatch.reason}) tidak hadir; guru ganti sistem ialah ${reliefMatch.assignedTeacher}`
        : '';
    const slotMismatchNote = reliefNote || (usedOtherDayTeacherSlot
      ? ` • Padanan Jadual Guru: Tiada jadual ${currentDay} di ${resolvedClassName}; dipadankan subjek guru (${matching.hari} ${matching.slotId}: ${subjekName})`
      : usedFallbackTeacherSlot && !timing.isOutsideSchoolHours
        ? teacherScheduledSlotNow
          ? ` • Padanan Subjek Guru (${matching.slotId} ${masaLabel}) • Nota: Waktu ini (${activeSlotId}) guru dijadualkan di ${teacherScheduledSlotNow.kelas}`
          : ` • Padanan Subjek Guru (${matching.slotId} ${masaLabel}) — diimbas di luar waktu slot sebenar`
        : isOtherTeacherScheduledHere && classSlotAtActiveTime
          ? ` • Semakan Jadual: Slot ${activeSlotId} ${resolvedClassName} dijadualkan kepada ${classSlotAtActiveTime.guru}`
          : '');

    let finalReasonNote = timing.reasonNote;
    let finalStatus: 'TEPAT MASA' | 'LEWAT' = timing.status;
    const scanMins = now.getHours() * 60 + now.getMinutes();

    if (timing.isOutsideSchoolHours) {
      const scanHHMM = scanTimeStr.slice(0, 5);
      finalStatus = 'LEWAT';
      finalReasonNote = !timing.isSchoolDay
        ? `Di luar hari persekolahan (Imbasan ${scanHHMM} • Slot ${slotId}: ${masaLabel})`
        : `Lewat — Imbasan ${scanHHMM} di luar waktu sesi sekolah (Slot ${slotId}: ${masaLabel} • Zon tepat masa ${resolvedSlotWindow.windowDisplay})`;
    } else if (usedFallbackTeacherSlot || usedOtherDayTeacherSlot) {
      // Evaluate strictly against the teacher's matched slot window
      if (usedOtherDayTeacherSlot) {
        finalStatus = 'LEWAT';
        finalReasonNote = `Imbasan luar hari jadual (${currentDay} ${scanTimeStr.slice(0, 5)} • Jadual rasmi: ${matching.hari} ${slotId} ${masaLabel})`;
      } else if (scanMins >= resolvedSlotWindow.earlyStartMinutes && scanMins <= resolvedSlotWindow.lateCutoffMinutes) {
        finalStatus = 'TEPAT MASA';
        finalReasonNote = `Tepat Masa (Zon ${resolvedSlotWindow.windowDisplay} • Slot ${slotId}: ${masaLabel})`;
      } else if (scanMins < resolvedSlotWindow.earlyStartMinutes) {
        finalStatus = 'TEPAT MASA';
        finalReasonNote = `Hadir Awal Sebelum Slot ${slotId} (${masaLabel})`;
      } else {
        const diffLate = scanMins - resolvedSlotWindow.startMinutes;
        finalStatus = 'LEWAT';
        finalReasonNote = `Lewat ${diffLate} minit dari ${resolvedSlotWindow.startTimeDisplay} (Had tepat masa: ${resolvedSlotWindow.windowDisplay.split('–')[1]?.trim() || resolvedSlotWindow.startTimeDisplay})`;
      }
    }

    const dupClass = hasRecentDuplicate(resolvedClassName, slotId);
    if (dupClass) {
      showToast(
        `Kehadiran kelas ${resolvedClassName} (${slotId}) telah pun direkodkan pada ${dupClass.masa}.`,
        'info'
      );
      setCurrentTab(isAdm ? (stayOnMonitoring ? 'monitoring-live' : 'dashboard') : 'scan-qr');
      return;
    }

    StorageService.saveAttendanceRecord({
      tarikh: todayDate,
      masa: scanTimeStr,
      guru: currentSession.nama,
      kelas: resolvedClassName,
      subjek: subjekName,
      slotId: slotId,
      status: finalStatus,
      catatan: `Imbasan QR ${resolvedClassName} (${usedOtherDayTeacherSlot ? matching.hari : currentDay} ${masaLabel}) • ${finalReasonNote}${slotMismatchNote}`
    });
    refreshData();
    setTimeout(() => {
      StorageService.syncWithCloud().then((res) => {
        if (res.success) refreshData();
      });
    }, 350);

    if (isMatchedReliefScan && reliefMatch) {
      showToast(
        `Kehadiran i-RELIEF ${resolvedClassName} (${subjekName}) menggantikan ${reliefMatch.originalTeacher} berjaya direkodkan (${finalStatus})!`,
        finalStatus === 'TEPAT MASA' ? 'success' : 'warning'
      );
    } else if (isUnmatchedReliefScan && reliefMatch) {
      showToast(
        `Direkodkan sebagai i-RELIEF ${resolvedClassName} (${subjekName}). Nota: Guru ganti sistem bagi ${reliefMatch.originalTeacher} ialah ${reliefMatch.assignedTeacher}.`,
        'warning'
      );
    } else if (usedOtherDayTeacherSlot || (usedFallbackTeacherSlot && !timing.isOutsideSchoolHours)) {
      showToast(
        `Direkodkan mengikut subjek guru: ${resolvedClassName} (${subjekName} · ${slotId} ${masaLabel}) — ${finalStatus}.`,
        finalStatus === 'TEPAT MASA' ? 'success' : 'warning'
      );
    } else if (finalStatus === 'TEPAT MASA') {
      showToast(`Kehadiran TEPAT MASA bagi kelas ${resolvedClassName} (${subjekName}) berjaya direkodkan!`, 'success');
    } else {
      showToast(`Kehadiran kelas ${resolvedClassName} (${subjekName}) direkodkan (${finalReasonNote}).`, 'warning');
    }
    
    if (isAdm) {
      setCurrentTab(stayOnMonitoring ? 'monitoring-live' : 'dashboard');
    } else {
      setCurrentTab('scan-qr');
    }
  };

  const handleScanSuccess = (className: string) => {
    if (!session) return;
    handleScanSuccessWithSession(className, session, currentTab === 'monitoring-live');
  };

  // Auto-process pending URL QR scan when user already has an active remembered session
  useEffect(() => {
    if (!session || !pendingScanClass || classes.length === 0) return;
    const targetClass = pendingScanClass;
    setPendingScanClass(null);
    try {
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, document.title, cleanUrl || '/');
    } catch {}
    handleScanSuccessWithSession(targetClass, session);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, pendingScanClass, classes.length]);

  const getPageTitle = () => {
    switch (currentTab) {
      case 'dashboard': return session?.role === 'guru' ? 'Dashboard Guru' : 'Dashboard Utama';
      case 'monitoring-live': return 'Panel Monitoring Live (Admin)';
      case 'pengguna': return 'Pengurusan Pengguna DELIMa';
      case 'kelas': return 'Pengurusan Kelas';
      case 'subjek': return 'Pengurusan Subjek';
      case 'jadual': return 'Jadual Waktu PdP 2027';
      case 'sukan': return 'Jadual Sukan & Kokurikulum Rabu';
      case 'relief': return 'Panel I-RELIEF';
      case 'scan-qr': return 'Imbas QR Kelas (PdP)';
      case 'qr': return 'Panel Kod QR Kelas';
      case 'rekod': return 'Rekod Kehadiran PdP';
      case 'kawalan-kelas': return 'Rekod Kawalan Kelas';
      case 'analitik': return 'Analitik & Graf';
      case 'laporan': return 'Laporan Sistem & Cetak Formal';
      case 'tetapan': return 'Tetapan Sistem';
      case 'profil': return 'Profil Saya';
      default: return 'G-TEPAT SK KEPAWA';
    }
  };

  if (!session) {
    return (
      <div className="min-h-screen font-sans bg-[#180306] antialiased selection:bg-amber-400 selection:text-[#240509]">
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <OfflineIndicator />
        <TestAccountsModal
          isOpen={isTestAccountsOpen}
          onClose={() => setIsTestAccountsOpen(false)}
          onSelectAccount={(email, pass) => handleLogin(email, pass, true)}
        />
        <ResetPasswordModal
          isOpen={isResetPasswordModalOpen}
          user={resetPasswordUser}
          onClose={() => setIsResetPasswordModalOpen(false)}
          onConfirmReset={handleConfirmResetPassword}
          onShowToast={showToast}
          users={users}
        />
        <LogoManagerModal
          isOpen={isLogoManagerOpen}
          onClose={() => setIsLogoManagerOpen(false)}
          onShowToast={showToast}
          onRefresh={refreshData}
        />
        <ResetModal
          isOpen={isResetModalOpen}
          onClose={() => setIsResetModalOpen(false)}
          onRefresh={refreshData}
          onShowToast={showToast}
        />
        <ShareAppModal
          isOpen={isShareAppOpen}
          onClose={() => setIsShareAppOpen(false)}
          onShowToast={showToast}
        />
        <LoginView
          onLogin={handleLogin}
          onGoogleLogin={handleGoogleLogin}
          onOpenTestAccounts={() => setIsTestAccountsOpen(true)}
          onOpenLogoManager={() => setIsLogoManagerOpen(true)}
          onOpenResetPassword={(u) => handleOpenResetPassword(u)}
          onOpenResetModal={() => setIsResetModalOpen(true)}
          onOpenShareApp={() => setIsShareAppOpen(true)}
          onShowToast={showToast}
          pendingScanClass={pendingScanClass}
          onSetPendingScanClass={setPendingScanClass}
          users={users}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#180306] flex flex-col md:flex-row font-sans antialiased text-amber-50 selection:bg-amber-400 selection:text-[#240509]">
      {/* Toast Overlay */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <OfflineIndicator />

      {/* Global Modals */}
      <TestAccountsModal
        isOpen={isTestAccountsOpen}
        onClose={() => setIsTestAccountsOpen(false)}
        onSelectAccount={(email, pass) => handleLogin(email, pass, true)}
      />

      <ResetPasswordModal
        isOpen={isResetPasswordModalOpen}
        user={resetPasswordUser}
        onClose={() => setIsResetPasswordModalOpen(false)}
        onConfirmReset={handleConfirmResetPassword}
        onShowToast={showToast}
        users={users}
      />

      <LogoManagerModal
        isOpen={isLogoManagerOpen}
        onClose={() => setIsLogoManagerOpen(false)}
        onShowToast={showToast}
        onRefresh={refreshData}
      />

      <ResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onRefresh={refreshData}
        onShowToast={showToast}
      />

      <LogoutModal
        isOpen={isLogoutOpen}
        onClose={() => setIsLogoutOpen(false)}
        onConfirm={handleLogoutConfirm}
      />

      {/* Formal Report Printable Modal */}
      <FormalReportPrintModal
        isOpen={isFormalReportOpen}
        onClose={() => setIsFormalReportOpen(false)}
        records={attendance}
        settings={settings}
        onShowToast={showToast}
      />

      {/* Class QR Code Fullscreen Modal */}
      <ClassQrModal
        isOpen={classQrModalData.isOpen}
        className={classQrModalData.className}
        qrPayload={classQrModalData.qrPayload}
        onClose={() => setClassQrModalData({ isOpen: false, className: '', qrPayload: '' })}
      />

      {/* Share App Modal for Phone / Teachers */}
      <ShareAppModal
        isOpen={isShareAppOpen}
        onClose={() => setIsShareAppOpen(false)}
        onShowToast={showToast}
      />

      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onNavigate={setCurrentTab}
        session={session}
        onOpenLogout={() => setIsLogoutOpen(true)}
        onOpenLogoManager={() => setIsLogoManagerOpen(true)}
        onOpenResetModal={() => setIsResetModalOpen(true)}
        onOpenShareApp={() => setIsShareAppOpen(true)}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Container */}
      <main className="flex-grow flex flex-col overflow-x-hidden min-w-0 pb-24 md:pb-6">
        <Header
          title={getPageTitle()}
          session={session}
          onOpenTestAccounts={() => setIsTestAccountsOpen(true)}
          onOpenLogoManager={() => setIsLogoManagerOpen(true)}
          onOpenResetModal={() => setIsResetModalOpen(true)}
          onOpenPrintReport={() => setIsFormalReportOpen(true)}
          onOpenLiveMonitoring={() => setCurrentTab('monitoring-live')}
          onOpenScanner={() => setCurrentTab('scan-qr')}
          onOpenShareApp={() => setIsShareAppOpen(true)}
          onOpenLogout={() => setIsLogoutOpen(true)}
          onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          onRefresh={handleManualRefresh}
          isRefreshing={isSyncing}
          isFirebaseConnected={Boolean(firebaseUser && firebaseUser.emailVerified)}
          firebaseEmail={firebaseUser?.email || null}
          onConnectFirebase={async () => {
            const res = await handleGoogleLogin();
            showToast(res.message, res.success ? 'success' : 'warning');
          }}
          onSwitchUser={(targetEmail) => {
            if (!isAdmin) return;
            const user = users.find(u => u.email.toLowerCase() === targetEmail.toLowerCase());
            if (user) {
              const switchedSession: SessionData = {
                session_id: 'sess_' + Date.now(),
                user_id: user.id,
                username: user.username,
                nama: user.nama,
                role: user.role,
                email: user.email,
                created_at: new Date().toISOString(),
                expires_at: new Date(Date.now() + 7 * 86400000).toISOString()
              };
              sessionStorage.setItem('gtepat_authenticated_session_v6', JSON.stringify(switchedSession));
              localStorage.setItem('gtepat_remembered_session', JSON.stringify(switchedSession));
              setSession(switchedSession);
              showToast(`Berjaya beralih ke peranan ${user.nama} (${user.role.toUpperCase()})`, 'success');
            }
          }}
        />

        <div className="p-2.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto flex-grow">
          <PwaInstallBanner />

          {/* Access Restriction Notice for Non-Admin trying to access restricted views */}
          {session && !isAdmin && currentTab !== 'scan-qr' && currentTab !== 'profil' && (
            <div className="bg-[#2b060c] border-2 border-amber-400/60 rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-[0_0_24px_rgba(245,158,11,0.14)] my-4 max-w-xl mx-auto animate-fade-in">
              <div className="w-16 h-16 bg-gradient-to-tr from-amber-400 to-amber-500 text-[#240509] rounded-2xl flex items-center justify-center mx-auto shadow-md">
                <Shield className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-amber-300 uppercase tracking-tight">
                  AKSES TERHAD KEPADA PENTADBIR SAHAJA
                </h3>
                <p className="text-xs text-amber-100/80 mt-1.5 leading-relaxed">
                  Dashboard utama dan pengurusan sistem dihadkan khusus untuk Pentadbir Sekolah (Guru Besar & PK). Pengguna lain (Guru) hanya dibenarkan membuat imbasan Kod QR kehadiran PdP.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCurrentTab('scan-qr')}
                className="px-6 py-3 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] font-black text-xs rounded-2xl shadow-md transition flex items-center gap-2 mx-auto cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Buka Pengimbas Kod QR PdP</span>
              </button>
            </div>
          )}

          {isAdmin && currentTab === 'dashboard' && (
            <DashboardView
              session={session}
              records={attendance}
              classes={classes}
              subjects={subjects}
              onNavigate={setCurrentTab}
              onOpenFormalPrintModal={() => setIsFormalReportOpen(true)}
              onRefresh={handleManualRefresh}
              isRefreshing={isSyncing}
            />
          )}

          {isAdmin && currentTab === 'monitoring-live' && (
            <LiveMonitoringView
              session={session}
              records={attendance}
              classes={classes}
              subjects={subjects}
              users={users}
              onNavigate={setCurrentTab}
              onOpenFormalPrintModal={() => setIsFormalReportOpen(true)}
              onOpenQrModal={(cName, qPayload) => setClassQrModalData({ isOpen: true, className: cName, qrPayload: qPayload })}
              onRefresh={handleManualRefresh}
              isRefreshing={isSyncing}
              onQuickCheckIn={handleScanSuccess}
              isFirebaseConnected={Boolean(firebaseUser && firebaseUser.emailVerified)}
              onConnectFirebase={async () => {
                const res = await handleGoogleLogin();
                showToast(res.message, res.success ? 'success' : 'warning');
              }}
            />
          )}

          {isAdmin && currentTab === 'laporan' && (
            <LaporanView
              records={attendance}
              settings={settings}
              onOpenFormalPrintModal={() => setIsFormalReportOpen(true)}
              onRefresh={handleManualRefresh}
              isRefreshing={isSyncing}
            />
          )}

          {isAdmin && currentTab === 'kelas' && (
            <KelasView
              classes={classes}
              users={users}
              session={session}
              onRefresh={handleManualRefresh}
              onShowToast={showToast}
              onOpenQrModal={(cName, qPayload) => setClassQrModalData({ isOpen: true, className: cName, qrPayload: qPayload })}
            />
          )}

          {isAdmin && currentTab === 'subjek' && (
            <SubjekView
              subjects={subjects}
              session={session}
              onRefresh={handleManualRefresh}
              onShowToast={showToast}
            />
          )}

          {isAdmin && currentTab === 'jadual' && (
            <JadualView
              timetable={timetable}
              classes={classes}
              subjects={subjects}
              users={users}
              session={session}
              onRefresh={handleManualRefresh}
              onShowToast={showToast}
            />
          )}

          {isAdmin && currentTab === 'sukan' && (
            <SukanView
              classes={classes}
              users={users}
              records={attendance}
              onOpenQrModal={(cName, qPayload) => setClassQrModalData({ isOpen: true, className: cName, qrPayload: qPayload })}
              onShowToast={showToast}
            />
          )}

          {isAdmin && currentTab === 'relief' && (
            <ReliefView
              timetable={timetable}
              users={users}
              classes={classes}
              settings={settings}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'scan-qr' && (
            <ScanQrView
              classes={classes}
              session={session}
              onScanSuccess={handleScanSuccess}
              records={attendance}
              toleransiMinit={settings?.toleransi_lewat_minit || 5}
              isFirebaseConnected={Boolean(firebaseUser && firebaseUser.emailVerified)}
              onConnectFirebase={async () => {
                const res = await handleGoogleLogin();
                showToast(res.message, res.success ? 'success' : 'warning');
              }}
            />
          )}

          {isAdmin && currentTab === 'qr' && (
            <QrView
              classes={classes}
              users={users}
              onOpenClassQrModal={(cName, qPayload) => setClassQrModalData({ isOpen: true, className: cName, qrPayload: qPayload })}
              onNavigateToScanner={() => setCurrentTab('scan-qr')}
            />
          )}

          {isAdmin && currentTab === 'rekod' && (
            <RekodView
              records={attendance}
              classes={classes}
              subjects={subjects}
              users={users}
              session={session}
              onRefresh={handleManualRefresh}
              isRefreshing={isSyncing}
              onShowToast={showToast}
              onOpenFormalPrintModal={() => setIsFormalReportOpen(true)}
              firebaseUser={firebaseUser}
              isFirebaseAdmin={isFirebaseAdmin}
            />
          )}

          {isAdmin && currentTab === 'kawalan-kelas' && (
            <KawalanKelasView
              timetable={timetable}
              records={attendance}
              classes={classes}
              subjects={subjects}
              users={users}
              settings={settings}
              onRefresh={handleManualRefresh}
              isRefreshing={isSyncing}
              onShowToast={showToast}
              onNavigate={setCurrentTab}
            />
          )}

          {isAdmin && currentTab === 'analitik' && (
            <AnalitikView
              records={attendance}
              onOpenFormalPrintModal={() => setIsFormalReportOpen(true)}
              onRefresh={handleManualRefresh}
              isRefreshing={isSyncing}
            />
          )}

          {isAdmin && currentTab === 'pengguna' && (
            <PenggunaView
              users={users}
              session={session}
              onOpenResetPassword={handleOpenResetPassword}
              onShowToast={showToast}
            />
          )}

          {isAdmin && currentTab === 'tetapan' && (
            <TetapanView
              settings={settings}
              onRefresh={handleManualRefresh}
              onShowToast={showToast}
              onOpenResetModal={() => setIsResetModalOpen(true)}
            />
          )}

          {currentTab === 'profil' && (
            <ProfilView
              session={session}
              settings={settings}
              onOpenResetPassword={() => handleOpenResetPassword()}
            />
          )}
        </div>

        {/* Desktop Floating Quick Scan Button */}
        {session && currentTab !== 'scan-qr' && (
          <button
            onClick={() => setCurrentTab('scan-qr')}
            className="hidden sm:flex fixed bottom-6 right-6 z-40 bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-amber-400 text-[#240509] font-black px-4 py-3 rounded-2xl shadow-2xl shadow-amber-500/35 items-center gap-2 border-2 border-amber-200 transform hover:scale-105 active:scale-95 transition cursor-pointer group"
            title="Buka Pengimbas Kod QR Pintu Bilik Darjah"
          >
            <Camera className="w-5 h-5 text-[#240509] group-hover:rotate-12 transition transform" />
            <span className="text-xs tracking-tight">Imbas QR Masuk Kelas</span>
            <span className="w-2 h-2 rounded-full bg-emerald-700 animate-ping" />
          </button>
        )}

        {/* Mobile Sticky Bottom Navigation Bar - compact single-row, clear touch targets */}
        <nav className="no-print md:hidden fixed bottom-0 left-0 right-0 bg-[#220409]/98 backdrop-blur-md border-t border-amber-500/35 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-50 shadow-2xl">
          {!isAdmin ? (
            <div className="grid grid-cols-3 items-center gap-1">
              <button
                onClick={() => setCurrentTab('scan-qr')}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-black py-1 px-2 rounded-xl transition cursor-pointer ${
                  currentTab === 'scan-qr' ? 'text-amber-400 bg-amber-400/10' : 'text-amber-100/75 hover:text-amber-200'
                }`}
              >
                <Camera className="w-5 h-5 text-amber-400" />
                <span className="whitespace-nowrap">Imbas QR</span>
              </button>

              <button
                onClick={() => setCurrentTab('profil')}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold py-1 px-2 rounded-xl transition cursor-pointer ${
                  currentTab === 'profil' ? 'text-amber-400 font-black bg-amber-400/10' : 'text-amber-100/75 hover:text-amber-200'
                }`}
              >
                <UserIcon className="w-5 h-5" />
                <span className="whitespace-nowrap">Profil</span>
              </button>

              <button
                onClick={() => setIsLogoutOpen(true)}
                className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold py-1 px-2 rounded-xl text-rose-300 hover:text-rose-200 transition cursor-pointer"
              >
                <LogOut className="w-5 h-5" />
                <span className="whitespace-nowrap">Keluar</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-5 items-center gap-1">
              <button
                onClick={() => setCurrentTab('dashboard')}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold py-1 px-1 rounded-xl transition cursor-pointer ${
                  currentTab === 'dashboard' ? 'text-amber-400 font-black bg-amber-400/10' : 'text-amber-100/75 hover:text-amber-200'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span className="whitespace-nowrap">Utama</span>
              </button>

              <button
                onClick={() => setCurrentTab('scan-qr')}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-black py-1 px-1 rounded-xl transition cursor-pointer ${
                  currentTab === 'scan-qr'
                    ? 'bg-amber-400 text-[#240509] shadow-md'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                }`}
                title="Imbas QR Kelas"
              >
                <Camera className="w-4 h-4" />
                <span className="whitespace-nowrap">Imbas QR</span>
              </button>

              <button
                onClick={() => setCurrentTab('jadual')}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold py-1 px-1 rounded-xl transition cursor-pointer ${
                  currentTab === 'jadual' ? 'text-amber-400 font-black bg-amber-400/10' : 'text-amber-100/75 hover:text-amber-200'
                }`}
              >
                <CalendarDays className="w-4 h-4" />
                <span className="whitespace-nowrap">Jadual</span>
              </button>

              <button
                onClick={() => setCurrentTab('rekod')}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold py-1 px-1 rounded-xl transition cursor-pointer ${
                  currentTab === 'rekod' ? 'text-amber-400 font-black bg-amber-400/10' : 'text-amber-100/75 hover:text-amber-200'
                }`}
              >
                <ClipboardCheck className="w-4 h-4" />
                <span className="whitespace-nowrap">Rekod</span>
              </button>

              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold py-1 px-1 rounded-xl text-amber-100/80 hover:text-amber-200 transition cursor-pointer"
              >
                <MenuIcon className="w-4 h-4" />
                <span className="whitespace-nowrap">Menu</span>
              </button>
            </div>
          )}
        </nav>
      </main>
    </div>
  );
}
