import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  School,
  RotateCw,
  Upload,
  Download,
  Plus,
  QrCode,
  Edit,
  Trash2,
  Users,
  CalendarCheck,
  X,
  FileSpreadsheet,
  Calendar,
  Clock,
  BookOpen,
  Printer,
  Sparkles,
  Search,
  CheckSquare,
  Square,
  AlertTriangle,
  Copy,
  ArrowUpDown,
  CheckCircle2,
  GraduationCap
} from 'lucide-react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ClassItem, User, SessionData, Student } from '../types';
import { StorageService } from '../services/storageService';
import { INITIAL_DAYS, OFFICIAL_MASTER_SCHEDULE } from '../data/initialData';
import { QrCodeRenderer } from './QrCodeRenderer';
import { getLocalDateString } from '../utils/attendanceTiming';

interface KelasViewProps {
  classes: ClassItem[];
  users: User[];
  session: SessionData;
  onRefresh: (silent?: boolean) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onOpenQrModal: (className: string, qrPayload: string) => void;
}

const getClassQrCode = (cls: Pick<ClassItem, 'nama' | 'qr_code'>) =>
  cls.qr_code || `SKK-2027-${cls.nama.replace(/\s+/g, '').toUpperCase()}`;

export const KelasView: React.FC<KelasViewProps> = ({
  classes,
  users,
  onRefresh,
  onShowToast,
  onOpenQrModal
}) => {
  // Main Tab: 'kelas' vs 'murid'
  const [activeMainTab, setActiveMainTab] = useState<'kelas' | 'murid'>('kelas');

  // Students state (always synced with storage when classes change or Firestore updates)
  const [students, setStudents] = useState<Student[]>(() => StorageService.getStudents());
  useEffect(() => {
    setStudents(StorageService.getStudents());
  }, [classes]);

  useEffect(() => {
    const syncStudents = () => setStudents(StorageService.getStudents());
    window.addEventListener('gtepat-students-updated', syncStudents);
    window.addEventListener('storage', syncStudents);
    return () => {
      window.removeEventListener('gtepat-students-updated', syncStudents);
      window.removeEventListener('storage', syncStudents);
    };
  }, []);

  const [studentSearch, setStudentSearch] = useState('');
  const [studentDarjahFilter, setStudentDarjahFilter] = useState('all');
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [studentFormNama, setStudentFormNama] = useState('');
  const [studentFormKelas, setStudentFormKelas] = useState(() => classes[4]?.nama || classes[0]?.nama || '5 KUNING');
  const [studentFormDarjah, setStudentFormDarjah] = useState(5);
  const [studentFormNoSb, setStudentFormNoSb] = useState('');
  const [studentFormJantina, setStudentFormJantina] = useState<'LELAKI' | 'PEREMPUAN'>('LELAKI');
  const [studentFormStatus, setStudentFormStatus] = useState<'aktif' | 'pindah' | 'tidak_aktif'>('aktif');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [duplicateWarningClass, setDuplicateWarningClass] = useState<string | null>(null);
  const [editingClass, setEditingClass] = useState<ClassItem | null>(null);
  const [deletingClass, setDeletingClass] = useState<ClassItem | null>(null);
  const [isResetOfficialModalOpen, setIsResetOfficialModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedClassForSchedule, setSelectedClassForSchedule] = useState<ClassItem | null>(null);
  const [isBatchQrModalOpen, setIsBatchQrModalOpen] = useState(false);
  const [isBatchDeleteModalOpen, setIsBatchDeleteModalOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Search, filter, and sorting
  const [classSearch, setClassSearch] = useState('');
  const [darjahFilter, setDarjahFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'darjah' | 'nama' | 'bil_murid'>('darjah');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Multi-select batch state
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);

  // Form states for Add / Edit Class
  const [formNama, setFormNama] = useState('');
  const [formDarjah, setFormDarjah] = useState(1);
  const [formGuruKelas, setFormGuruKelas] = useState('');
  const [formPembantuGuru, setFormPembantuGuru] = useState('');
  const [formBilMurid, setFormBilMurid] = useState(25);

  // Upload modal states
  const [uploadTab, setUploadTab] = useState<'file' | 'paste'>('file');
  const [pasteText, setPasteText] = useState('');
  const [importMode, setImportMode] = useState<'append' | 'overwrite'>('append');
  const [parsedPreview, setParsedPreview] = useState<Array<{ nama: string; darjah: number; guru_kelas: string; pembantu_guru_kelas: string; bil_murid: number }>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const teachers = useMemo(() => {
    const list = users.filter(u => u.role === 'guru' || u.role === 'pentadbir' || u.role === 'penyelaras' || u.role === 'admin');
    return list.length > 0 ? list : users;
  }, [users]);

  const teacherNames = useMemo(() => teachers.map(t => t.nama), [teachers]);

  const totalMurid = useMemo(() => {
    return classes.reduce((acc, curr) => acc + (Number(curr.bil_murid) || 0), 0);
  }, [classes]);

  // Filtered and sorted classes
  const processedClasses = useMemo(() => {
    let list = [...classes];

    if (classSearch.trim()) {
      const q = classSearch.toLowerCase().trim();
      list = list.filter(c =>
        c.nama.toLowerCase().includes(q) ||
        c.guru_kelas.toLowerCase().includes(q) ||
        (c.pembantu_guru_kelas && c.pembantu_guru_kelas.toLowerCase().includes(q)) ||
        `tahun ${c.darjah}`.includes(q) ||
        (c.qr_code && c.qr_code.toLowerCase().includes(q))
      );
    }

    if (darjahFilter !== 'all') {
      const dNum = Number(darjahFilter);
      list = list.filter(c => c.darjah === dNum);
    }

    list.sort((a, b) => {
      let comp = 0;
      if (sortBy === 'darjah') {
        comp = a.darjah - b.darjah;
        if (comp === 0) comp = a.nama.localeCompare(b.nama);
      } else if (sortBy === 'nama') {
        comp = a.nama.localeCompare(b.nama);
      } else if (sortBy === 'bil_murid') {
        comp = a.bil_murid - b.bil_murid;
      }
      return sortOrder === 'asc' ? comp : -comp;
    });

    return list;
  }, [classes, classSearch, darjahFilter, sortBy, sortOrder]);

  // Filtered and processed students
  const processedStudents = useMemo(() => {
    let list = [...students];
    if (studentSearch.trim()) {
      const q = studentSearch.toLowerCase().trim();
      list = list.filter(s =>
        s.nama.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q) ||
        (s.no_sb && s.no_sb.toLowerCase().includes(q)) ||
        `tahun ${s.darjah}`.includes(q)
      );
    }
    if (studentDarjahFilter !== 'all') {
      const dNum = Number(studentDarjahFilter);
      list = list.filter(s => s.darjah === dNum);
    }
    return list;
  }, [students, studentSearch, studentDarjahFilter]);

  // Selection helpers
  const handleToggleSelect = (id: string) => {
    setSelectedClassIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedClassIds.length === processedClasses.length && processedClasses.length > 0) {
      setSelectedClassIds([]);
    } else {
      setSelectedClassIds(processedClasses.map(c => c.id));
    }
  };

  // Add / Edit Class Modal triggers
  const openAdd = () => {
    setFormNama('');
    setFormDarjah(1);
    setFormGuruKelas(teachers[0]?.nama || '');
    setFormPembantuGuru('');
    setFormBilMurid(25);
    setDuplicateWarningClass(null);
    setIsAddModalOpen(true);
  };

  const openEdit = (cls: ClassItem) => {
    setEditingClass(cls);
    setFormNama(cls.nama);
    setFormDarjah(cls.darjah);
    setFormGuruKelas(cls.guru_kelas || teachers[0]?.nama || '');
    setFormPembantuGuru(cls.pembantu_guru_kelas || '');
    setFormBilMurid(cls.bil_murid);
  };

  const commitAddClass = (cleanNama: string) => {
    StorageService.addClass({
      nama: cleanNama,
      darjah: Number(formDarjah) || 1,
      guru_kelas: formGuruKelas || 'TIADA GURU',
      pembantu_guru_kelas: formPembantuGuru,
      bil_murid: Number(formBilMurid) || 0
    });

    onShowToast(`Kelas ${cleanNama} berjaya ditambah!`, 'success');
    setDuplicateWarningClass(null);
    setIsAddModalOpen(false);
    onRefresh(true);
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNama = formNama.trim().toUpperCase();
    if (!cleanNama) {
      onShowToast('Sila masukkan nama kelas.', 'error');
      return;
    }

    const exists = classes.some(c => c.nama.toUpperCase() === cleanNama);
    if (exists && duplicateWarningClass !== cleanNama) {
      setDuplicateWarningClass(cleanNama);
      return;
    }

    commitAddClass(cleanNama);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;
    const cleanNama = formNama.trim().toUpperCase();
    if (!cleanNama) {
      onShowToast('Sila masukkan nama kelas.', 'error');
      return;
    }

    StorageService.updateClass(editingClass.id, {
      nama: cleanNama,
      darjah: Number(formDarjah) || 1,
      guru_kelas: formGuruKelas || editingClass.guru_kelas,
      pembantu_guru_kelas: formPembantuGuru,
      bil_murid: Number(formBilMurid) || 0
    });

    setStudents(StorageService.getStudents());
    onShowToast(`Maklumat kelas ${cleanNama} berjaya dikemaskini.`, 'success');
    setEditingClass(null);
    onRefresh(true);
  };

  const handleConfirmDelete = () => {
    if (!deletingClass) return;
    const name = deletingClass.nama;
    StorageService.deleteClass(deletingClass.id);
    setSelectedClassIds(prev => prev.filter(id => id !== deletingClass.id));
    setDeletingClass(null);
    onShowToast(`Kelas ${name} telah berjaya dipadam.`, 'info');
    onRefresh(true);
  };

  const handleBatchDelete = () => {
    if (selectedClassIds.length === 0) return;
    const count = selectedClassIds.length;
    StorageService.deleteClassesBatch(selectedClassIds);
    setSelectedClassIds([]);
    setIsBatchDeleteModalOpen(false);
    onShowToast(`Berjaya memadam ${count} kelas terpilih.`, 'info');
    onRefresh(true);
  };

  const handleConfirmResetToOfficial = () => {
    StorageService.resetClassesToOfficial();
    setSelectedClassIds([]);
    setStudents(StorageService.getStudents());
    setIsResetOfficialModalOpen(false);
    onShowToast('Senarai kelas rasmi SK Kepawa Sesi 2027 berjaya dipulihkan!', 'success');
    onRefresh(true);
  };

  // Student handlers
  const openAddStudentModal = () => {
    const defaultCls = classes.find(c => c.darjah === 5) || classes[0];
    setStudentFormNama('');
    setStudentFormDarjah(defaultCls?.darjah || 5);
    setStudentFormKelas(defaultCls?.nama || '5 KUNING');
    setStudentFormNoSb('');
    setStudentFormJantina('LELAKI');
    setIsAddStudentModalOpen(true);
  };

  const openEditStudentModal = (st: Student) => {
    setEditingStudent(st);
    setStudentFormNama(st.nama);
    setStudentFormDarjah(st.darjah);
    setStudentFormKelas(st.kelas);
    setStudentFormNoSb(st.no_sb || '');
    setStudentFormJantina((st.jantina as 'LELAKI' | 'PEREMPUAN') || 'LELAKI');
    setStudentFormStatus((st.status as 'aktif' | 'pindah' | 'tidak_aktif') || 'aktif');
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentFormNama.trim()) {
      onShowToast('Sila masukkan nama penuh murid.', 'error');
      return;
    }
    const cleanNama = studentFormNama.trim().toUpperCase();
    StorageService.addStudent({
      nama: cleanNama,
      kelas: studentFormKelas,
      darjah: Number(studentFormDarjah) || 1,
      no_sb: studentFormNoSb.trim(),
      jantina: studentFormJantina,
      status: 'aktif'
    });
    setStudents(StorageService.getStudents());
    onShowToast(`Murid ${cleanNama} berjaya didaftarkan ke Kelas ${studentFormKelas}!`, 'success');
    setIsAddStudentModalOpen(false);
    setStudentFormNama('');
    setStudentFormNoSb('');
    onRefresh(true);
  };

  const handleSaveEditStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    if (!studentFormNama.trim()) {
      onShowToast('Sila masukkan nama penuh murid.', 'error');
      return;
    }
    const cleanNama = studentFormNama.trim().toUpperCase();
    StorageService.updateStudent(editingStudent.id, {
      nama: cleanNama,
      kelas: studentFormKelas,
      darjah: Number(studentFormDarjah) || 1,
      no_sb: studentFormNoSb.trim(),
      jantina: studentFormJantina,
      status: studentFormStatus
    });
    setStudents(StorageService.getStudents());
    onShowToast(`Rekod murid ${cleanNama} berjaya dikemaskini.`, 'success');
    setEditingStudent(null);
    onRefresh(true);
  };

  const handleConfirmDeleteStudent = () => {
    if (!deletingStudent) return;
    const name = deletingStudent.nama;
    StorageService.deleteStudent(deletingStudent.id);
    setStudents(StorageService.getStudents());
    setDeletingStudent(null);
    onShowToast(`Rekod murid ${name} telah dipadam.`, 'info');
    onRefresh(true);
  };

  const handleDownloadStudentsCsv = () => {
    let csv = '\uFEFF';
    csv += 'ID,Nama Murid,Kelas,Tahun/Darjah,No Surat Beranak/MyKid,Jantina,Status\n';
    students.forEach(s => {
      csv += `"${s.id}","${s.nama}","${s.kelas}","${s.darjah}","${s.no_sb || ''}","${s.jantina || 'LELAKI'}","${s.status}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Senarai_Murid_SK_Kepawa_2027_${getLocalDateString()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast(`Senarai ${students.length} murid berjaya dimuat turun ke CSV.`, 'success');
  };

  // Export CSV Classes
  const handleDownloadCsv = (targetClasses: ClassItem[] = classes) => {
    let csv = '\uFEFF';
    csv += 'ID,Nama Kelas,Tahun/Darjah,Guru Kelas,Pembantu Guru Kelas,Bilangan Murid,Kod QR\n';
    targetClasses.forEach(c => {
      const qCode = getClassQrCode(c);
      csv += `"${c.id}","${c.nama}","${c.darjah}","${c.guru_kelas}","${c.pembantu_guru_kelas || ''}","${c.bil_murid}","${qCode}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Senarai_Kelas_SK_Kepawa_2027_${getLocalDateString()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast(`Fail CSV (${targetClasses.length} kelas) berjaya dimuat turun.`, 'success');
  };

  // Download Sample Template CSV
  const handleDownloadTemplate = () => {
    let csv = '\uFEFF';
    csv += 'Nama Kelas,Darjah,Guru Kelas,Pembantu Guru Kelas,Bilangan Murid\n';
    csv += '1 JINGGA,1,NORADILAH BINTI RIBUT,KHAYSAR BIN MOHD NOOR,28\n';
    csv += '2 BIRU,2,ASNAH BINTI MD DANIL,NURTITAH BINTI MEMBUAI,26\n';
    csv += '3 UNGU,3,NORMAWATI BINTI ISMAIL,SITI HABIBAH BINTI TAIP,27\n';
    csv += '4 HIJAU,4,ROHIDAH @ NORIDAH BINTI MASLIN,MIMI NUR SHAHERA BINTI HAMINUS,29\n';
    csv += '5 KUNING,5,DAYANG SABARIAH @ MILAH BINTI JOAS,SARIPAH BINTI OMAR,25\n';
    csv += '6 MERAH,6,NORLIANA E BINTI MUSNIN,SITI FAIRUZ BINTI ABD RAHMAN,30\n';

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'templat_import_kelas_sk_kepawa_2027.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast('Templat CSV contoh berjaya dimuat turun.', 'info');
  };

  // Parse Raw Text / CSV for Import
  const parseCsvText = (text: string) => {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return [];

    const items: Array<{ nama: string; darjah: number; guru_kelas: string; pembantu_guru_kelas: string; bil_murid: number }> = [];
    const firstLineLower = lines[0].toLowerCase();
    const startIndex = (firstLineLower.includes('nama') || firstLineLower.includes('kelas') || firstLineLower.includes('darjah')) ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i];
      const delimiter = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
      const parts = line.split(delimiter).map(p => p.replace(/^["']|["']$/g, '').trim());

      if (parts.length > 0 && parts[0]) {
        const nama = parts[0].toUpperCase();
        const darjah = Number(parts[1]) || 1;
        const guru_kelas = parts[2] || 'TIADA GURU';
        const pembantu_guru_kelas = parts[3] || '';
        const bil_murid = Number(parts[4]) || 25;

        items.push({ nama, darjah, guru_kelas, pembantu_guru_kelas, bil_murid });
      }
    }
    return items;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;
      const parsed = parseCsvText(text);
      setParsedPreview(parsed);
      if (parsed.length === 0) {
        onShowToast('Tiada rekod data dijumpai dalam fail CSV tersebut.', 'warning');
      } else {
        onShowToast(`${parsed.length} data kelas berjaya dibaca untuk pengesahan.`, 'info');
      }
    };
    reader.readAsText(file);
  };

  const handlePasteChange = (val: string) => {
    setPasteText(val);
    setParsedPreview(parseCsvText(val));
  };

  const handleExecuteImport = () => {
    if (parsedPreview.length === 0) {
      onShowToast('Sila pilih fail atau masukkan data kelas terlebih dahulu.', 'error');
      return;
    }

    StorageService.importClassesBulk(parsedPreview, importMode === 'overwrite');
    onShowToast(`Berjaya mengimport ${parsedPreview.length} data kelas (${importMode === 'overwrite' ? 'Ganti Semua' : 'Tambah'})!`, 'success');
    setIsUploadModalOpen(false);
    setParsedPreview([]);
    setPasteText('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onRefresh(true);
  };

  // Helpers for schedule & subjects per class
  const getClassScheduleItems = (className: string) => {
    const upper = className.toUpperCase().trim();
    const official = OFFICIAL_MASTER_SCHEDULE.filter(item => item.kelas.toUpperCase() === upper);
    if (official.length > 0) return official;

    // Fallback to live timetable slots if this is a custom/renamed class
    const liveSlots = StorageService.getTimetable().filter(t => t.kelas.toUpperCase() === upper);
    return liveSlots.map((slot, idx) => ({
      id: `live_${slot.id}_${idx}`,
      hari: slot.hari,
      slotIds: [slot.slotId],
      masa: slot.masa || slot.slotId,
      kelas: slot.kelas,
      subjek: slot.subjek,
      subjekKod: slot.subjek,
      guru: slot.guru
    }));
  };

  const getClassPeriodsCount = (className: string) => {
    const upper = className.toUpperCase().trim();
    const officialCount = OFFICIAL_MASTER_SCHEDULE.filter(item => item.kelas.toUpperCase() === upper)
      .reduce((acc, curr) => acc + curr.slotIds.length, 0);
    if (officialCount > 0) return officialCount;
    return StorageService.getTimetable().filter(t => t.kelas.toUpperCase() === upper).length;
  };

  const getClassSubjectList = (className: string) => {
    const upper = className.toUpperCase().trim();
    const subs = new Set<string>();
    const official = OFFICIAL_MASTER_SCHEDULE.filter(item => item.kelas.toUpperCase() === upper);
    if (official.length > 0) {
      official.forEach(i => subs.add(i.subjekKod));
    } else {
      StorageService.getTimetable().filter(t => t.kelas.toUpperCase() === upper).forEach(t => subs.add(t.subjek));
    }
    return Array.from(subs);
  };

  // Hidden-iframe print helper (reliable inside sandboxed iframe)
  const printHtmlInHiddenIframe = (htmlDoc: string) => {
    try {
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
            onShowToast('Dialog cetakan dokumen dibuka.', 'success');
          } catch {
            window.print();
          } finally {
            setTimeout(() => {
              if (document.body.contains(iframe)) {
                document.body.removeChild(iframe);
              }
            }, 1500);
          }
        }, 250);
      } else {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
        window.print();
      }
    } catch {
      onShowToast('Pelayar menyekat dialog cetak terus. Sila gunakan butang Muat Turun PDF.', 'warning');
    }
  };

  // Print & PDF for Batch QR Cards
  const handlePrintBatchQr = async () => {
    try {
      const cardsHtml = await Promise.all(
        classes.map(async (cls) => {
          const qrPayload = getClassQrCode(cls);
          const dataUrl = await QRCode.toDataURL(qrPayload, {
            width: 300,
            margin: 2,
            color: { dark: '#0f172a', light: '#ffffff' },
            errorCorrectionLevel: 'H'
          });
          return `
            <div class="card">
              <div class="card-head">
                <div class="school">SK KEPAWA, BEAUFORT</div>
                <div class="sesi">SESI PERSEKOLAHAN 2027</div>
              </div>
              <div class="lbl">KOD IMBASAN KEHADIRAN</div>
              <div class="cls-name">${cls.nama}</div>
              <div class="badge">Tahun ${cls.darjah}</div>
              <div class="qr-box"><img src="${dataUrl}" alt="${qrPayload}" /></div>
              <div class="code">${qrPayload}</div>
              <div class="guru">Guru: ${cls.guru_kelas}</div>
              ${cls.pembantu_guru_kelas ? `<div class="asst">Pembantu: ${cls.pembantu_guru_kelas}</div>` : ''}
            </div>
          `;
        })
      );

      const htmlDoc = `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8" />
  <title>Kad Kod QR Kelas SK Kepawa 2027</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    body { font-family: Arial, Helvetica, sans-serif; margin: 0; color: #0f172a; background: #fff; }
    h1 { text-align: center; font-size: 14px; margin: 0 0 10px; text-transform: uppercase; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .card { border: 2px solid #0f172a; border-radius: 14px; padding: 12px; text-align: center; page-break-inside: avoid; }
    .card-head { background: #0f172a; color: #fff; border-radius: 8px; padding: 6px; margin-bottom: 8px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .school { font-size: 10px; font-weight: 800; }
    .sesi { font-size: 9px; color: #fcd34d; font-weight: 700; }
    .lbl { font-size: 9px; color: #64748b; font-weight: 700; letter-spacing: 0.08em; }
    .cls-name { font-size: 20px; font-weight: 900; margin: 2px 0; }
    .badge { display: inline-block; background: #fef3c7; color: #78350f; font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 99px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .qr-box { margin: 8px auto; display: inline-block; padding: 6px; border: 2px solid #0f172a; border-radius: 10px; }
    .qr-box img { width: 130px; height: 130px; display: block; }
    .code { font-family: monospace; font-size: 10px; font-weight: 700; color: #475569; margin-top: 4px; }
    .guru { font-size: 10px; font-weight: 700; margin-top: 4px; }
    .asst { font-size: 9px; color: #475569; }
  </style>
</head>
<body>
  <h1>LEMBARAN KAD KOD QR PINTU BILIK DARJAH - SK KEPAWA (SESI 2027)</h1>
  <div class="grid">${cardsHtml.join('')}</div>
</body>
</html>`;

      printHtmlInHiddenIframe(htmlDoc);
    } catch {
      onShowToast('Ralat menyediakan paparan cetakan Kod QR.', 'error');
    }
  };

  const handleDownloadBatchQrPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const cardW = 86;
      const cardH = 118;
      const marginX = 14;
      const gapX = pageWidth - marginX * 2 - cardW * 2;

      for (let i = 0; i < classes.length; i++) {
        const idxOnPage = i % 4;
        if (i > 0 && idxOnPage === 0) doc.addPage();
        if (idxOnPage === 0) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(79, 9, 23);
          doc.text('LEMBARAN KAD KOD QR KELAS - SK KEPAWA (SESI 2027)', pageWidth / 2, 12, { align: 'center' });
        }

        const col = idxOnPage % 2;
        const row = Math.floor(idxOnPage / 2);
        const x = marginX + col * (cardW + gapX);
        const y = 18 + row * (cardH + 10);

        const cls = classes[i];
        const qrPayload = getClassQrCode(cls);
        const qrDataUrl = await QRCode.toDataURL(qrPayload, {
          width: 400,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' },
          errorCorrectionLevel: 'H'
        });

        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.6);
        doc.roundedRect(x, y, cardW, cardH, 3, 3);

        doc.setFillColor(15, 23, 42);
        doc.roundedRect(x + 4, y + 4, cardW - 8, 12, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8);
        doc.text('SK KEPAWA, BEAUFORT', x + cardW / 2, y + 9, { align: 'center' });
        doc.setTextColor(253, 224, 71);
        doc.setFontSize(7);
        doc.text('SESI PERSEKOLAHAN 2027', x + cardW / 2, y + 13.5, { align: 'center' });

        doc.setTextColor(15, 23, 42);
        doc.setFontSize(16);
        doc.text(cls.nama, x + cardW / 2, y + 26, { align: 'center' });
        doc.setFontSize(8.5);
        doc.setTextColor(146, 64, 14);
        doc.text(`Tahun ${cls.darjah}`, x + cardW / 2, y + 31.5, { align: 'center' });

        doc.addImage(qrDataUrl, 'PNG', x + (cardW - 50) / 2, y + 36, 50, 50);

        doc.setFont('courier', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text(qrPayload, x + cardW / 2, y + 93, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42);
        doc.text(`Guru: ${cls.guru_kelas}`, x + cardW / 2, y + 101, { align: 'center', maxWidth: cardW - 8 });
        if (cls.pembantu_guru_kelas) {
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(100, 116, 139);
          doc.text(`Pembantu: ${cls.pembantu_guru_kelas}`, x + cardW / 2, y + 107, { align: 'center', maxWidth: cardW - 8 });
        }
      }

      doc.save('KAD_KOD_QR_SEMUA_KELAS_SK_KEPAWA_2027.pdf');
      onShowToast('Fail PDF Semua Kod QR Kelas berjaya dimuat turun!', 'success');
    } catch {
      onShowToast('Gagal menjana fail PDF Kod QR.', 'error');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const getScheduleRoom = (subjekKod: string, className: string) => {
    const code = (subjekKod || '').toUpperCase();
    if (code === 'KOKO') return 'Tapak Perhimpunan / Padang';
    if (code === 'PERHIMPUNAN') return 'Tapak Perhimpunan';
    if (code === 'SN') return 'Makmal Sains';
    if (code === 'PAI' || code === 'PI' || code === 'TSM' || code === 'TAS') return 'Surau';
    if (code === 'RBT') return 'Bengkel RBT';
    if (code === 'MZ' || code === 'MK') return 'Bilik Muzik';
    if (code === 'NILAM') return 'Pusat Sumber';
    if (code === 'PJ' || code === 'PK' || code === 'PJPK' || code === 'PJ/PK') return 'Padang Sekolah';
    return className;
  };

  // Print & PDF for Single Class Schedule Modal
  const handlePrintClassSchedule = () => {
    if (!selectedClassForSchedule) return;
    const scheduleItems = getClassScheduleItems(selectedClassForSchedule.nama);
    const rowsHtml = scheduleItems.length === 0
      ? `<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b;">Tiada slot jadual direkodkan bagi kelas ${selectedClassForSchedule.nama}.</td></tr>`
      : scheduleItems.map(item => `
        <tr>
          <td style="font-weight:800;">${item.hari}</td>
          <td style="font-family:monospace;font-weight:700;">${item.masa}</td>
          <td style="font-weight:700;">${item.subjek}</td>
          <td style="font-family:monospace;text-align:center;">${item.subjekKod}</td>
          <td>${item.guru || 'Semua Guru / Perhimpunan'}</td>
          <td>${getScheduleRoom(item.subjekKod, selectedClassForSchedule.nama)}</td>
        </tr>
      `).join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8" />
  <title>Jadual Kelas ${selectedClassForSchedule.nama} - SK Kepawa 2027</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; }
    .head { border-bottom: 3px solid #6e0c1f; padding-bottom: 10px; margin-bottom: 12px; }
    .head h1 { margin: 0; font-size: 16px; color: #4f0917; }
    .head p { margin: 3px 0 0; font-size: 11px; color: #334155; }
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
    th, td { border: 1px solid #94a3b8; padding: 6px 8px; text-align: left; }
    th { background: #0f172a; color: #fff; text-transform: uppercase; font-size: 10px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    tr:nth-child(even) td { background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  </style>
</head>
<body>
  <div class="head">
    <h1>JADUAL WAKTU KELAS ${selectedClassForSchedule.nama} — SK KEPAWA (SESI 2027)</h1>
    <p>Guru Kelas: <strong>${selectedClassForSchedule.guru_kelas}</strong>${selectedClassForSchedule.pembantu_guru_kelas ? ` | Pembantu: <strong>${selectedClassForSchedule.pembantu_guru_kelas}</strong>` : ''} | Bil. Murid: <strong>${selectedClassForSchedule.bil_murid} orang</strong></p>
  </div>
  <table>
    <thead>
      <tr>
        <th>Hari</th>
        <th>Masa</th>
        <th>Mata Pelajaran</th>
        <th>Kod</th>
        <th>Guru Pengajar</th>
        <th>Kelas</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`;
    printHtmlInHiddenIframe(htmlDoc);
  };

  const handleDownloadClassSchedulePdf = () => {
    if (!selectedClassForSchedule) return;
    setIsGeneratingPdf(true);
    try {
      const scheduleItems = getClassScheduleItems(selectedClassForSchedule.nama);
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(79, 9, 23);
      doc.text(`JADUAL WAKTU KELAS ${selectedClassForSchedule.nama} - SK KEPAWA (2027)`, 14, 16);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Guru Kelas: ${selectedClassForSchedule.guru_kelas}${selectedClassForSchedule.pembantu_guru_kelas ? ` | Pembantu: ${selectedClassForSchedule.pembantu_guru_kelas}` : ''} | Murid: ${selectedClassForSchedule.bil_murid} orang`,
        14,
        22,
        { maxWidth: pageWidth - 28 }
      );

      doc.setDrawColor(110, 12, 31);
      doc.setLineWidth(0.7);
      doc.line(14, 27, pageWidth - 14, 27);

      const body = scheduleItems.length === 0
        ? [['-', '-', `Tiada slot jadual untuk kelas ${selectedClassForSchedule.nama}`, '-', '-', '-']]
        : scheduleItems.map(item => [
            item.hari,
            item.masa,
            item.subjek,
            item.subjekKod,
            item.guru || 'Semua Guru / Perhimpunan',
            getScheduleRoom(item.subjekKod, selectedClassForSchedule.nama)
          ]);

      autoTable(doc, {
        startY: 31,
        head: [['Hari', 'Masa', 'Mata Pelajaran', 'Kod', 'Guru Pengajar', 'Lokasi']],
        body,
        theme: 'grid',
        margin: { left: 14, right: 14 },
        styles: { fontSize: 8, cellPadding: 2.3, textColor: [15, 23, 42] },
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] }
      });

      doc.save(`JADUAL_KELAS_${selectedClassForSchedule.nama.replace(/\s+/g, '_')}_2027.pdf`);
      onShowToast(`PDF Jadual Kelas ${selectedClassForSchedule.nama} berjaya dimuat turun!`, 'success');
    } catch {
      onShowToast('Gagal menjana PDF jadual kelas.', 'error');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-kepawa-100 text-kepawa-800 text-xs font-black uppercase">
              PENGURUSAN KELAS &amp; JADUAL INDUK 2027
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-black uppercase flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> AKTIF &amp; SEGERAK
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
            Senarai Pengurusan Kelas SK KEPAWA
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar, kemaskini, padam kelas, jana kod QR automatik, serta semak jadual waktu PdP bagi sesi persekolahan 2027.
          </p>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setStudents(StorageService.getStudents());
              onRefresh(false);
            }}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-300 shadow-sm cursor-pointer"
            title="Segerak & Kemaskini Pangkalan Data"
          >
            <RotateCw className="w-4 h-4" />
            <span>Kemaskini</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setParsedPreview([]);
              setPasteText('');
              setIsUploadModalOpen(true);
            }}
            className="px-3.5 py-2.5 bg-purple-50 hover:bg-purple-100 active:bg-purple-200 text-purple-700 border border-purple-200 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
            title="Muat Naik Fail CSV atau Salin dari Excel"
          >
            <Upload className="w-4 h-4" />
            <span>Muat Naik Data</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownloadCsv(classes)}
            className="px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 active:bg-emerald-200 text-emerald-700 border border-emerald-200 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
            title="Muat Turun Semua Data Kelas ke CSV"
          >
            <Download className="w-4 h-4" />
            <span>Muat Turun CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setIsBatchQrModalOpen(true)}
            className="px-3.5 py-2.5 bg-amber-50 hover:bg-amber-100 active:bg-amber-200 text-amber-800 border border-amber-200 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
            title="Papar & Cetak Semua Kad Kod QR Pintu Kelas"
          >
            <QrCode className="w-4 h-4" />
            <span>Cetak Semua Kod QR</span>
          </button>

          <button
            type="button"
            onClick={openAdd}
            className="px-4 py-2.5 bg-kepawa-600 hover:bg-kepawa-700 active:scale-95 text-white rounded-2xl text-xs font-black shadow-md shadow-kepawa-600/20 transition flex items-center gap-2 cursor-pointer"
            title="Tambah Kelas Baru"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kelas</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-bold uppercase">Jumlah Kelas Berdaftar</p>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">{classes.length} Kelas</h4>
            <span className="text-[10px] font-bold text-kepawa-700">Tahun 1 - Tahun 6</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-kepawa-100 text-kepawa-700 flex items-center justify-center text-xl font-bold">
            <School className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-bold uppercase">Jumlah Keseluruhan Murid</p>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">{totalMurid} Orang</h4>
            <span className="text-[10px] font-bold text-purple-700">Purata {Math.round(totalMurid / (classes.length || 1))} murid / kelas</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center text-xl font-bold">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-bold uppercase">Sesi Persekolahan</p>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">2027</h4>
            <span className="text-[10px] font-bold text-amber-700">SK KEPAWA BEAUFORT</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl font-bold">
            <CalendarCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-bold uppercase">Jumlah Sesi PdP Induk</p>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">{OFFICIAL_MASTER_SCHEDULE.length} Sesi</h4>
            <span className="text-[10px] font-bold text-emerald-700">Isnin - Jumaat (Lengkap)</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl font-bold">
            <BookOpen className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Tab Switcher: Pengurusan Kelas vs Senarai Murid */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-2 bg-slate-100 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveMainTab('kelas')}
            className={`px-4 py-2.5 rounded-xl font-black text-xs transition flex items-center gap-2 shadow-sm cursor-pointer ${
              activeMainTab === 'kelas'
                ? 'bg-kepawa-800 text-white shadow-md shadow-kepawa-900/20'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <School className="w-4 h-4" />
            <span>Pengurusan Kelas ({classes.length} Kelas)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMainTab('murid')}
            className={`px-4 py-2.5 rounded-xl font-black text-xs transition flex items-center gap-2 shadow-sm cursor-pointer ${
              activeMainTab === 'murid'
                ? 'bg-purple-800 text-white shadow-md shadow-purple-900/20'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Senarai Murid ({students.length} Orang)</span>
            <span className="px-1.5 py-0.5 bg-amber-400 text-amber-950 rounded-md text-[10px] font-black">
              Aktif
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeMainTab === 'murid' ? (
            <>
              <button
                type="button"
                onClick={handleDownloadStudentsCsv}
                className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Eksport CSV Murid</span>
              </button>
              <button
                type="button"
                onClick={openAddStudentModal}
                className="px-3.5 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 shadow-md shadow-purple-700/20 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Murid Baru</span>
              </button>
            </>
          ) : (
            <span className="text-xs font-bold text-slate-500 pr-2">
              Sesi Persekolahan 2027
            </span>
          )}
        </div>
      </div>

      {activeMainTab === 'kelas' ? (
        <>
          {/* Batch Actions Bar (when items are selected) */}
          {selectedClassIds.length > 0 && (
            <div className="p-4 bg-slate-900 text-white rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-3 animate-fade-in border border-slate-800">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2.5 py-1 bg-kepawa-500 text-white font-black rounded-lg">
                  {selectedClassIds.length}
                </span>
                <span className="font-bold">Kelas dipilih daripada senarai</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const selectedList = classes.filter(c => selectedClassIds.includes(c.id));
                    handleDownloadCsv(selectedList);
                  }}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Muat Turun CSV ({selectedClassIds.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsBatchDeleteModalOpen(true)}
                  className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-red-600/30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Padam ({selectedClassIds.length}) Kelas</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedClassIds([])}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Batal Pilihan
                </button>
              </div>
            </div>
          )}

          {/* Classes Table Card */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-3">
            {/* Table Filter and Controls Bar */}
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-bold text-slate-600">Darjah:</span>
                  <select
                    value={darjahFilter}
                    onChange={(e) => setDarjahFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 text-xs focus:ring-2 focus:ring-kepawa-500 cursor-pointer"
                  >
                    <option value="all">Semua Tahun (1 - 6)</option>
                    <option value="1">Tahun 1</option>
                    <option value="2">Tahun 2</option>
                    <option value="3">Tahun 3</option>
                    <option value="4">Tahun 4</option>
                    <option value="5">Tahun 5</option>
                    <option value="6">Tahun 6</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-bold text-slate-600">Susun:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'darjah' | 'nama' | 'bil_murid')}
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 text-xs focus:ring-2 focus:ring-kepawa-500 cursor-pointer"
                  >
                    <option value="darjah">Mengikut Tahun</option>
                    <option value="nama">Mengikut Nama Kelas</option>
                    <option value="bil_murid">Mengikut Bil Murid</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                    className="p-1.5 bg-white border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer"
                    title={`Susunan ${sortOrder === 'asc' ? 'Menaik (A-Z)' : 'Menurun (Z-A)'}`}
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari kelas, guru, kod..."
                    value={classSearch}
                    onChange={(e) => setClassSearch(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-kepawa-500 shadow-sm"
                  />
                  {classSearch && (
                    <button
                      type="button"
                      onClick={() => setClassSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Kosongkan carian kelas"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <span className="text-xs text-slate-500 font-bold shrink-0">
                  {processedClasses.length} daripada {classes.length} kelas
                </span>
              </div>
            </div>

            {/* Table Content */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[750px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold border-b border-slate-200">
                    <th className="p-3.5 pl-4 w-10 text-center">
                      <button
                        type="button"
                        onClick={handleSelectAll}
                        className="text-slate-500 hover:text-slate-900 transition cursor-pointer"
                        title={selectedClassIds.length === processedClasses.length ? 'Nyahpilih Semua' : 'Pilih Semua'}
                      >
                        {selectedClassIds.length === processedClasses.length && processedClasses.length > 0 ? (
                          <CheckSquare className="w-4 h-4 text-kepawa-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                    </th>
                    <th className="p-3.5">Nama Kelas &amp; Kod</th>
                    <th className="p-3.5">Tahun / Darjah</th>
                    <th className="p-3.5">Guru Kelas &amp; Pembantu</th>
                    <th className="p-3.5 text-center">Bilangan Murid</th>
                    <th className="p-3.5 text-center">Subjek Utama</th>
                    <th className="p-3.5 text-center">Waktu PdP / Mggu</th>
                    <th className="p-3.5 text-right pr-5">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {processedClasses.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-10 text-center text-slate-400">
                        <School className="w-10 h-10 mx-auto mb-2 opacity-30" />
                        <p className="font-bold text-slate-600">Tiada kelas dijumpai.</p>
                        <p className="text-xs text-slate-400 mt-1">Sila tambah kelas baru atau sesuaikan carian anda.</p>
                        <button
                          type="button"
                          onClick={openAdd}
                          className="mt-4 px-4 py-2 bg-kepawa-600 text-white font-bold rounded-xl text-xs inline-flex items-center gap-1.5 shadow cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Tambah Kelas Sekarang
                        </button>
                      </td>
                    </tr>
                  ) : (
                    processedClasses.map((cls) => {
                      const subjekList = getClassSubjectList(cls.nama);
                      const periodCount = getClassPeriodsCount(cls.nama);
                      const isSelected = selectedClassIds.includes(cls.id);
                      const qrVal = getClassQrCode(cls);

                      return (
                        <tr
                          key={cls.id}
                          className={`transition ${isSelected ? 'bg-amber-50/70' : 'hover:bg-slate-50'}`}
                        >
                          <td className="p-3.5 pl-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleSelect(cls.id)}
                              className="text-slate-500 hover:text-slate-900 transition cursor-pointer"
                              aria-label={`Pilih kelas ${cls.nama}`}
                            >
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-kepawa-600" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400" />
                              )}
                            </button>
                          </td>

                          <td className="p-3.5 font-black text-slate-900">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-kepawa-700 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                                {cls.darjah}
                              </div>
                              <div>
                                <div className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                                  <span>{cls.nama}</span>
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                                  <span className="px-1.5 py-0.2 bg-slate-100 rounded text-slate-600 border border-slate-200">
                                    {qrVal}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5 font-bold text-slate-700">
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold">
                              Tahun {cls.darjah}
                            </span>
                          </td>

                          <td className="p-3.5 font-bold text-slate-800">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center text-[10px] font-black shrink-0 border border-amber-200">
                                {(cls.guru_kelas || 'G').charAt(0)}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900 truncate max-w-xs">{cls.guru_kelas}</div>
                                {cls.pembantu_guru_kelas && (
                                  <div className="text-[10px] text-slate-500 flex items-center gap-1 font-medium mt-0.5">
                                    <span className="text-[9px] font-bold px-1 py-0.2 bg-slate-100 text-slate-600 rounded">Pembantu:</span>
                                    <span className="truncate max-w-[180px]">{cls.pembantu_guru_kelas}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5 text-center font-black text-slate-800">
                            <span className="px-2.5 py-1 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-xs">
                              {cls.bil_murid} Murid
                            </span>
                          </td>

                          <td className="p-3.5 text-center">
                            <div className="flex flex-wrap items-center justify-center gap-1 max-w-[200px] mx-auto">
                              {subjekList.slice(0, 4).map(s => (
                                <span key={s} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-black border border-slate-200">
                                  {s}
                                </span>
                              ))}
                              {subjekList.length > 4 && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-bold">
                                  +{subjekList.length - 4}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="p-3.5 text-center font-bold text-slate-800">
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-black">
                              {periodCount || 48} Slot / Mggu
                            </span>
                          </td>

                          {/* Action Buttons */}
                          <td className="p-3.5 text-right pr-5">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedClassForSchedule(cls)}
                                className="px-2.5 py-1.5 rounded-xl bg-kepawa-50 text-kepawa-800 hover:bg-kepawa-100 font-bold text-[11px] transition inline-flex items-center gap-1 border border-kepawa-200 shadow-sm cursor-pointer"
                                title="Lihat Jadual Waktu Kelas"
                              >
                                <Calendar className="w-3.5 h-3.5 text-kepawa-700" /> Jadual
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setStudentDarjahFilter(String(cls.darjah));
                                  setStudentSearch(cls.nama);
                                  setActiveMainTab('murid');
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 font-bold text-[11px] transition inline-flex items-center gap-1 border border-purple-200 shadow-sm cursor-pointer"
                                title={`Lihat Senarai Murid ${cls.nama}`}
                              >
                                <Users className="w-3.5 h-3.5 text-purple-600" /> Murid
                              </button>

                              <button
                                type="button"
                                onClick={() => onOpenQrModal(cls.nama, qrVal)}
                                className="px-2.5 py-1.5 rounded-xl bg-amber-50 text-amber-900 hover:bg-amber-100 font-bold text-[11px] transition inline-flex items-center gap-1 border border-amber-200 shadow-sm cursor-pointer"
                                title="Papar & Cetak Kod QR Kelas"
                              >
                                <QrCode className="w-3.5 h-3.5 text-amber-700" /> QR
                              </button>

                              <button
                                type="button"
                                onClick={() => openEdit(cls)}
                                className="px-2.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-[11px] transition inline-flex items-center gap-1 border border-blue-200 shadow-sm cursor-pointer"
                                title="Kemaskini Maklumat Kelas"
                              >
                                <Edit className="w-3.5 h-3.5 text-blue-600" /> Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeletingClass(cls)}
                                className="p-1.5 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 font-bold text-[11px] transition inline-flex items-center border border-red-200 shadow-sm cursor-pointer"
                                title="Padam Kelas"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-600" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer info and template reset */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="font-bold text-kepawa-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Muat Turun Templat Contoh CSV
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={() => setIsResetOfficialModalOpen(true)}
                  className="font-bold text-amber-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" /> Pulihkan 6 Kelas Rasmi 2027
                </button>
              </div>
              <span className="font-semibold text-slate-400">
                Sistem G-TEPAT SK KEPAWA (Sesi 2027)
              </span>
            </div>
          </div>
        </>
      ) : (
        /* =========================================================================
           SENARAI MURID (STUDENTS VIEW)
           ========================================================================= */
        <div className="space-y-4">
          {/* Target Students Highlight Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-gradient-to-r from-amber-500/10 via-amber-50 to-white border-2 border-amber-300 rounded-2xl shadow-sm flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-md">
                5
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-amber-200 text-amber-900 rounded font-black text-[10px] uppercase">
                    Murid Berdaftar 2027
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">Tahun 5</span>
                </div>
                <h4 className="font-black text-slate-900 text-sm mt-0.5 truncate">
                  MOHAMAD AIMAN BIN ERWAN
                </h4>
                <div className="flex items-center gap-2 text-xs text-slate-600 mt-1 font-semibold">
                  <span className="px-2 py-0.5 bg-white rounded border border-slate-200 font-bold text-amber-800">
                    Kelas: 5 KUNING
                  </span>
                  <span>•</span>
                  <span className="font-mono text-slate-500">SB: 150412-12-6123</span>
                </div>
              </div>
              <span className="px-2 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-[10px] font-black border border-emerald-200 shrink-0">
                AKTIF
              </span>
            </div>

            <div className="p-4 bg-gradient-to-r from-emerald-500/10 via-emerald-50 to-white border-2 border-emerald-300 rounded-2xl shadow-sm flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-md">
                4
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 rounded font-black text-[10px] uppercase">
                    Murid Berdaftar 2027
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">Tahun 4</span>
                </div>
                <h4 className="font-black text-slate-900 text-sm mt-0.5 truncate">
                  MOHAMAD RIMAN BIN ERWAN
                </h4>
                <div className="flex items-center gap-2 text-xs text-slate-600 mt-1 font-semibold">
                  <span className="px-2 py-0.5 bg-white rounded border border-slate-200 font-bold text-emerald-800">
                    Kelas: 4 HIJAU
                  </span>
                  <span>•</span>
                  <span className="font-mono text-slate-500">SB: 160825-12-7019</span>
                </div>
              </div>
              <span className="px-2 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-[10px] font-black border border-emerald-200 shrink-0">
                AKTIF
              </span>
            </div>
          </div>

          {/* Students Table Card */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-3">
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-bold text-slate-600">Tahun:</span>
                  <select
                    value={studentDarjahFilter}
                    onChange={(e) => setStudentDarjahFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 text-xs focus:ring-2 focus:ring-purple-500 cursor-pointer"
                  >
                    <option value="all">Semua Tahun (1 - 6)</option>
                    <option value="1">Tahun 1</option>
                    <option value="2">Tahun 2</option>
                    <option value="3">Tahun 3</option>
                    <option value="4">Tahun 4 (Mohamad Riman)</option>
                    <option value="5">Tahun 5 (Mohamad Aiman)</option>
                    <option value="6">Tahun 6</option>
                  </select>
                </div>
                {(studentDarjahFilter !== 'all' || studentSearch) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStudentDarjahFilter('all');
                      setStudentSearch('');
                    }}
                    className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-[11px] font-bold transition cursor-pointer"
                  >
                    Papar Semua Murid
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-72">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari nama murid, no SB, kelas..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-sm"
                  />
                  {studentSearch && (
                    <button
                      type="button"
                      onClick={() => setStudentSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Kosongkan carian murid"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <span className="text-xs text-slate-500 font-bold shrink-0">
                  {processedStudents.length} daripada {students.length} murid
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold border-b border-slate-200">
                    <th className="p-3.5 pl-4 w-12 text-center">Bil</th>
                    <th className="p-3.5">Nama Penuh Murid</th>
                    <th className="p-3.5">Tahun &amp; Kelas</th>
                    <th className="p-3.5">No Surat Beranak / KP</th>
                    <th className="p-3.5 text-center">Jantina</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-right pr-5">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {processedStudents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-10 text-center text-slate-400">
                        <GraduationCap className="w-10 h-10 mx-auto mb-2 opacity-30 text-purple-600" />
                        <p className="font-bold text-slate-600">Tiada murid dijumpai.</p>
                        <p className="text-xs text-slate-400 mt-1">Sila sesuaikan carian atau daftar murid baru.</p>
                        <button
                          type="button"
                          onClick={openAddStudentModal}
                          className="mt-4 px-4 py-2 bg-purple-700 text-white font-bold rounded-xl text-xs inline-flex items-center gap-1.5 shadow cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Tambah Murid
                        </button>
                      </td>
                    </tr>
                  ) : (
                    processedStudents.map((st, idx) => {
                      const isTargetStudent =
                        st.nama.toUpperCase().includes('AIMAN') ||
                        st.nama.toUpperCase().includes('RIMAN');

                      return (
                        <tr
                          key={st.id}
                          className={`transition ${isTargetStudent ? 'bg-amber-50/50 hover:bg-amber-50' : 'hover:bg-slate-50'}`}
                        >
                          <td className="p-3.5 pl-4 text-center font-bold text-slate-400">
                            {idx + 1}
                          </td>

                          <td className="p-3.5 font-black text-slate-900">
                            <div className="flex items-center gap-2.5">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 shadow-sm ${
                                isTargetStudent
                                  ? 'bg-amber-500 text-white'
                                  : st.jantina === 'PEREMPUAN'
                                  ? 'bg-pink-100 text-pink-700'
                                  : 'bg-purple-100 text-purple-700'
                              }`}>
                                {st.nama.charAt(0)}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span>{st.nama}</span>
                                  {isTargetStudent && (
                                    <span className="px-1.5 py-0.2 bg-amber-200 text-amber-900 font-black rounded text-[9px] uppercase border border-amber-300">
                                      Baharu
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  ID: {st.id}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5 font-bold text-slate-800">
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-lg bg-purple-100 text-purple-900 text-xs font-bold border border-purple-200">
                                Tahun {st.darjah}
                              </span>
                              <span className="font-bold text-slate-700">
                                {st.kelas}
                              </span>
                            </div>
                          </td>

                          <td className="p-3.5 font-mono text-xs text-slate-600 font-bold">
                            {st.no_sb || '-'}
                          </td>

                          <td className="p-3.5 text-center font-bold">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                              st.jantina === 'PEREMPUAN'
                                ? 'bg-pink-50 text-pink-700 border border-pink-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}>
                              {st.jantina || 'LELAKI'}
                            </span>
                          </td>

                          <td className="p-3.5 text-center">
                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black border ${
                              st.status === 'aktif'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}>
                              {st.status?.toUpperCase() || 'AKTIF'}
                            </span>
                          </td>

                          <td className="p-3.5 text-right pr-5">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditStudentModal(st)}
                                className="px-2 py-1 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-[11px] transition inline-flex items-center gap-1 border border-blue-200 shadow-sm cursor-pointer"
                                title="Edit Rekod Murid"
                              >
                                <Edit className="w-3.5 h-3.5 text-blue-600" /> Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingStudent(st)}
                                className="p-1.5 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 font-bold text-[11px] transition inline-flex items-center border border-red-200 shadow-sm cursor-pointer"
                                title="Padam Rekod Murid"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-600" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
              <div className="flex items-center gap-3">
                <span className="font-bold text-purple-700 inline-flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5" /> Jumlah: {students.length} Orang Murid SK Kepawa 2027
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-amber-800 font-bold">
                  Mohamad Aiman (Tahun 5) &amp; Mohamad Riman (Tahun 4) Disahkan Berdaftar
                </span>
              </div>
              <button
                type="button"
                onClick={handleDownloadStudentsCsv}
                className="font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Muat Turun Senarai Murid (CSV)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          ADD CLASS MODAL
          ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 my-auto text-slate-900">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-kepawa-100 text-kepawa-700 flex items-center justify-center text-lg font-bold">
                  <School className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Tambah Kelas Baru</h3>
                  <p className="text-xs text-slate-500">Daftar maklumat kelas bagi sesi persekolahan 2027</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-2 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdd} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Nama Kelas</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 1 JINGGA atau 4 GEMILANG"
                  value={formNama}
                  onChange={(e) => {
                    setFormNama(e.target.value);
                    setDuplicateWarningClass(null);
                  }}
                  className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-kepawa-500"
                />
              </div>

              {duplicateWarningClass && (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 space-y-2">
                  <p className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Kelas &ldquo;{duplicateWarningClass}&rdquo; sudah wujud dalam senarai.</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => commitAddClass(duplicateWarningClass)}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-black text-[11px] cursor-pointer"
                    >
                      Ya, Teruskan Tambah
                    </button>
                    <button
                      type="button"
                      onClick={() => setDuplicateWarningClass(null)}
                      className="px-3 py-1.5 bg-white border border-amber-300 text-amber-900 rounded-lg font-bold text-[11px] cursor-pointer"
                    >
                      Ubah Nama Kelas
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Tahun / Darjah</label>
                  <select
                    value={formDarjah}
                    onChange={(e) => setFormDarjah(Number(e.target.value))}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-kepawa-500"
                  >
                    <option value={1}>Tahun 1</option>
                    <option value={2}>Tahun 2</option>
                    <option value={3}>Tahun 3</option>
                    <option value={4}>Tahun 4</option>
                    <option value={5}>Tahun 5</option>
                    <option value={6}>Tahun 6</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Bilangan Murid</label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    required
                    value={formBilMurid}
                    onChange={(e) => setFormBilMurid(Number(e.target.value))}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-kepawa-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Guru Kelas</label>
                  <select
                    value={formGuruKelas}
                    onChange={(e) => setFormGuruKelas(e.target.value)}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-kepawa-500"
                  >
                    {formGuruKelas && !teacherNames.includes(formGuruKelas) && (
                      <option value={formGuruKelas}>{formGuruKelas}</option>
                    )}
                    {teachers.map(t => (
                      <option key={t.id} value={t.nama}>{t.nama}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Pembantu Guru Kelas</label>
                  <select
                    value={formPembantuGuru}
                    onChange={(e) => setFormPembantuGuru(e.target.value)}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-kepawa-500"
                  >
                    <option value="">-- Tiada Pembantu --</option>
                    {formPembantuGuru && !teacherNames.includes(formPembantuGuru) && (
                      <option value={formPembantuGuru}>{formPembantuGuru}</option>
                    )}
                    {teachers.map(t => (
                      <option key={t.id} value={t.nama}>{t.nama}</option>
                    ))}
                  </select>
                </div>
              </div>

              {formNama.trim() && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Kod QR Dijana:</span>
                    <span className="font-mono font-black text-slate-800 text-xs">
                      SKK-2027-{formNama.trim().toUpperCase().replace(/\s+/g, '')}
                    </span>
                  </div>
                  <QrCode className="w-5 h-5 text-kepawa-600" />
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-kepawa-600 hover:bg-kepawa-700 text-white font-bold rounded-xl shadow-md shadow-kepawa-600/20 cursor-pointer"
                >
                  Simpan &amp; Tambah Kelas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          EDIT CLASS MODAL
          ========================================================================= */}
      {editingClass && (
        <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 my-auto text-slate-900">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-lg font-bold">
                  <Edit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Kemaskini Maklumat Kelas</h3>
                  <p className="text-xs text-slate-500">Edit rekod kelas {editingClass.nama}</p>
                </div>
              </div>
              <button type="button" onClick={() => setEditingClass(null)} className="text-slate-400 hover:text-slate-600 p-2 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Nama Kelas</label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Tahun / Darjah</label>
                  <select
                    value={formDarjah}
                    onChange={(e) => setFormDarjah(Number(e.target.value))}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value={1}>Tahun 1</option>
                    <option value={2}>Tahun 2</option>
                    <option value={3}>Tahun 3</option>
                    <option value={4}>Tahun 4</option>
                    <option value={5}>Tahun 5</option>
                    <option value={6}>Tahun 6</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Bilangan Murid</label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    required
                    value={formBilMurid}
                    onChange={(e) => setFormBilMurid(Number(e.target.value))}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Guru Kelas</label>
                  <select
                    value={formGuruKelas}
                    onChange={(e) => setFormGuruKelas(e.target.value)}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {formGuruKelas && !teacherNames.includes(formGuruKelas) && (
                      <option value={formGuruKelas}>{formGuruKelas}</option>
                    )}
                    {teachers.map(t => (
                      <option key={t.id} value={t.nama}>{t.nama}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Pembantu Guru Kelas</label>
                  <select
                    value={formPembantuGuru}
                    onChange={(e) => setFormPembantuGuru(e.target.value)}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- Tiada Pembantu --</option>
                    {formPembantuGuru && !teacherNames.includes(formPembantuGuru) && (
                      <option value={formPembantuGuru}>{formPembantuGuru}</option>
                    )}
                    {teachers.map(t => (
                      <option key={t.id} value={t.nama}>{t.nama}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 flex items-center justify-between text-blue-900">
                <div>
                  <span className="text-[10px] text-blue-700 font-bold uppercase block">Kod QR Baharu:</span>
                  <span className="font-mono font-black text-xs">
                    SKK-2027-{formNama.trim().toUpperCase().replace(/\s+/g, '')}
                  </span>
                </div>
                <QrCode className="w-5 h-5 text-blue-600" />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  Kemaskini Kelas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          DELETE CLASS CONFIRMATION MODAL
          ========================================================================= */}
      {deletingClass && (
        <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100 text-center my-auto text-slate-900">
            <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-slate-900">Adakah anda pasti?</h3>
            <p className="text-xs text-slate-600 mt-1">
              Anda akan memadam kelas <strong className="text-red-600">{deletingClass.nama}</strong> ({deletingClass.guru_kelas}). Tindakan ini tidak boleh dibatalkan.
            </p>

            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setDeletingClass(null)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-red-600/20 cursor-pointer"
              >
                Ya, Padam Kelas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          RESET OFFICIAL CLASSES CONFIRMATION MODAL (replaces window.confirm)
          ========================================================================= */}
      {isResetOfficialModalOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100 text-center my-auto text-slate-900">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4">
              <RotateCw className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-slate-900">Pulihkan 6 Kelas Rasmi 2027?</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Senarai kelas akan disusun semula kepada 6 kelas rasmi SK Kepawa Sesi 2027 (<strong>1 JINGGA</strong> hingga <strong>6 MERAH</strong>).
            </p>

            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setIsResetOfficialModalOpen(false)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmResetToOfficial}
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-amber-600/20 cursor-pointer"
              >
                Ya, Pulihkan Kelas 2027
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          BATCH DELETE MODAL
          ========================================================================= */}
      {isBatchDeleteModalOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100 text-center my-auto text-slate-900">
            <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-slate-900">Padam {selectedClassIds.length} Kelas?</h3>
            <p className="text-xs text-slate-600 mt-1">
              Semua {selectedClassIds.length} rekod kelas yang dipilih akan dipadam dari pangkalan data sistem.
            </p>

            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setIsBatchDeleteModalOpen(false)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleBatchDelete}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-red-600/20 cursor-pointer"
              >
                Padam {selectedClassIds.length} Kelas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          CSV / DATA IMPORT MODAL (UPLOAD & PASTE)
          ========================================================================= */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 border border-slate-100 max-h-[90vh] flex flex-col my-auto text-slate-900">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center text-lg font-bold">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Muat Naik &amp; Import Data Kelas</h3>
                  <p className="text-xs text-slate-500">Import senarai kelas melalui fail CSV atau salin tampal terus dari Excel</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsUploadModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-2 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto py-4 space-y-4 flex-1 text-xs">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                <button
                  type="button"
                  onClick={() => setUploadTab('file')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    uploadTab === 'file' ? 'bg-purple-100 text-purple-800' : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4" /> Pilih Fail CSV
                </button>
                <button
                  type="button"
                  onClick={() => setUploadTab('paste')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    uploadTab === 'paste' ? 'bg-purple-100 text-purple-800' : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <Copy className="w-4 h-4" /> Salin / Tampal Teks Excel
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1">
                    <FileSpreadsheet className="w-4 h-4 text-purple-700" /> Susunan Lajur:
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="text-[11px] font-bold text-purple-700 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> Muat Turun Templat Contoh
                  </button>
                </div>
                <code className="block bg-white p-2 rounded-xl border border-purple-200 font-mono text-[11px] text-purple-800">
                  Nama Kelas, Darjah, Guru Kelas, Pembantu Guru Kelas, Bilangan Murid
                </code>
              </div>

              {uploadTab === 'file' && (
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1.5">Pilih Fail CSV (.csv / .txt)</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleFileUpload}
                    className="w-full text-xs text-slate-700 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-purple-100 file:text-purple-700 hover:file:bg-purple-200 cursor-pointer border border-slate-200 p-2 rounded-xl"
                  />
                </div>
              )}

              {uploadTab === 'paste' && (
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1.5">
                    Tampal Baris Teks (Dari Excel / Google Sheets)
                  </label>
                  <textarea
                    rows={5}
                    value={pasteText}
                    onChange={(e) => handlePasteChange(e.target.value)}
                    placeholder="Contoh:&#10;1 JINGGA, 1, NORADILAH BINTI RIBUT, KHAYSAR BIN MOHD NOOR, 28&#10;2 BIRU, 2, ASNAH BINTI MD DANIL, NURTITAH BINTI MEMBUAI, 26"
                    className="w-full p-3 font-mono text-xs bg-slate-50 text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <label className={`p-3 rounded-2xl border cursor-pointer flex items-center gap-2.5 transition ${
                  importMode === 'append' ? 'bg-purple-50 border-purple-300 text-purple-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}>
                  <input
                    type="radio"
                    name="importMode"
                    checked={importMode === 'append'}
                    onChange={() => setImportMode('append')}
                    className="text-purple-600 focus:ring-purple-500"
                  />
                  <div>
                    <div className="font-bold text-xs">Tambah ke Sedia Ada</div>
                    <div className="text-[10px] text-slate-500">Kekalkan kelas semasa &amp; tambah data baharu</div>
                  </div>
                </label>

                <label className={`p-3 rounded-2xl border cursor-pointer flex items-center gap-2.5 transition ${
                  importMode === 'overwrite' ? 'bg-purple-50 border-purple-300 text-purple-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}>
                  <input
                    type="radio"
                    name="importMode"
                    checked={importMode === 'overwrite'}
                    onChange={() => setImportMode('overwrite')}
                    className="text-purple-600 focus:ring-purple-500"
                  />
                  <div>
                    <div className="font-bold text-xs">Ganti Semua Data</div>
                    <div className="text-[10px] text-slate-500">Padam kelas semasa &amp; ganti dengan data baharu</div>
                  </div>
                </label>
              </div>

              {parsedPreview.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-xs">
                      Pratonton Data Dikenal Pasti ({parsedPreview.length} Kelas):
                    </span>
                    <span className="text-[10px] text-emerald-600 font-bold">Format Sah</span>
                  </div>

                  <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-100 sticky top-0 text-slate-700 font-bold">
                        <tr>
                          <th className="p-2">Nama Kelas</th>
                          <th className="p-2">Darjah</th>
                          <th className="p-2">Guru Kelas</th>
                          <th className="p-2">Pembantu</th>
                          <th className="p-2 text-center">Murid</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedPreview.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="p-2 font-black text-slate-900">{item.nama}</td>
                            <td className="p-2 font-bold text-slate-700">Tahun {item.darjah}</td>
                            <td className="p-2 font-bold text-slate-800 truncate max-w-[120px]">{item.guru_kelas}</td>
                            <td className="p-2 text-slate-600 truncate max-w-[100px]">{item.pembantu_guru_kelas || '-'}</td>
                            <td className="p-2 text-center font-bold text-slate-800">{item.bil_murid}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 cursor-pointer"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleExecuteImport}
                disabled={parsedPreview.length === 0}
                className={`px-5 py-2.5 font-bold rounded-xl transition flex items-center gap-2 ${
                  parsedPreview.length > 0
                    ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-600/20 cursor-pointer'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>Import {parsedPreview.length} Kelas Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          BATCH QR PRINTING MODAL (SEMUA KOD QR KELAS DALAM SATU LEMBARAN)
          ========================================================================= */}
      {isBatchQrModalOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full p-6 border border-slate-100 max-h-[92vh] flex flex-col my-auto text-slate-900">
            <div className="flex flex-wrap justify-between items-center gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center text-lg font-bold">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Lembaran Kad Kod QR Semua Kelas</h3>
                  <p className="text-xs text-slate-500">Sedia untuk dicetak dan ditampal di hadapan pintu bilik darjah sesi 2027</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={handleDownloadBatchQrPdf}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{isGeneratingPdf ? 'Menjana PDF...' : 'Muat Turun PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintBatchQr}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Lembaran</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsBatchQrModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-2 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto py-6 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {classes.map((cls) => {
                  const qrPayload = getClassQrCode(cls);
                  return (
                    <div
                      key={cls.id}
                      className="border-2 border-slate-900 rounded-3xl p-5 bg-white text-center flex flex-col items-center justify-between shadow-sm relative overflow-hidden"
                    >
                      <div className="w-full bg-slate-900 text-white py-1.5 px-3 rounded-xl mb-3">
                        <p className="text-[10px] font-black tracking-wider uppercase">SK KEPAWA, BEAUFORT</p>
                        <p className="text-[9px] text-amber-300 font-bold">SESI PERSEKOLAHAN 2027</p>
                      </div>

                      <div className="my-1">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">KOD IMBASAN KEHADIRAN</span>
                        <h4 className="text-2xl font-black text-slate-900 uppercase tracking-tight">{cls.nama}</h4>
                        <span className="inline-block px-2.5 py-0.5 bg-amber-100 text-amber-900 rounded-full font-black text-[10px] mt-0.5">
                          Tahun {cls.darjah}
                        </span>
                      </div>

                      <div className="p-3 bg-white border-2 border-slate-900 rounded-2xl my-3 shadow-inner">
                        <QrCodeRenderer value={qrPayload} size={150} />
                      </div>

                      <div className="w-full pt-2 border-t border-slate-200 text-xs">
                        <p className="font-mono text-[10px] text-slate-600 font-bold">{qrPayload}</p>
                        <p className="font-bold text-slate-800 text-[11px] mt-1 truncate">Guru: {cls.guru_kelas}</p>
                        {cls.pembantu_guru_kelas && (
                          <p className="text-[10px] text-slate-500 truncate">Pembantu: {cls.pembantu_guru_kelas}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>{classes.length} Kad Kod QR Kelas bersedia untuk cetakan</span>
              <button
                type="button"
                onClick={() => setIsBatchQrModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          CLASS TIMETABLE MODAL (JADUAL WAKTU KELAS MENGIKUT JADUAL INDUK 2027)
          ========================================================================= */}
      {selectedClassForSchedule && (() => {
        const classSchedule = getClassScheduleItems(selectedClassForSchedule.nama);
        return (
          <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full p-6 border border-slate-100 max-h-[90vh] flex flex-col my-auto text-slate-900">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-kepawa-700 text-white flex items-center justify-center text-xl font-black shadow-md">
                    {selectedClassForSchedule.darjah}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-black uppercase">
                        JADUAL INDUK RASMI 2027
                      </span>
                      <span className="text-xs font-bold text-slate-500">
                        Tahun {selectedClassForSchedule.darjah}
                      </span>
                    </div>
                    <h3 className="text-xl font-black text-slate-900">
                      Jadual Waktu Kelas {selectedClassForSchedule.nama}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Guru Kelas: <strong className="text-slate-900">{selectedClassForSchedule.guru_kelas}</strong>
                      {selectedClassForSchedule.pembantu_guru_kelas && (
                        <> | Pembantu: <strong className="text-slate-900">{selectedClassForSchedule.pembantu_guru_kelas}</strong></>
                      )}
                      {' '}| Murid: <strong className="text-slate-900">{selectedClassForSchedule.bil_murid} orang</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isGeneratingPdf}
                    onClick={handleDownloadClassSchedulePdf}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold transition flex items-center gap-1.5 shadow cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isGeneratingPdf ? 'Menjana...' : 'Muat Turun PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintClassSchedule}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Cetak</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedClassForSchedule(null)}
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto py-4 space-y-4 flex-1">
                {classSchedule.length === 0 ? (
                  <div className="p-10 text-center bg-slate-50 rounded-2xl border border-slate-200">
                    <Calendar className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                    <p className="font-bold text-slate-700 text-sm">
                      Tiada sesi jadual induk dipetakan bagi kelas {selectedClassForSchedule.nama}.
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Anda boleh menambah slot waktu bagi kelas ini melalui panel Jadual Waktu PdP 2027.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[700px]">
                      <thead>
                        <tr className="bg-slate-900 text-white text-[11px] font-black uppercase tracking-wider">
                          <th className="p-3 rounded-l-xl w-24">HARI</th>
                          <th className="p-3">SESI &amp; MASA</th>
                          <th className="p-3">MATA PELAJARAN</th>
                          <th className="p-3">KOD</th>
                          <th className="p-3">GURU PENGAJAR</th>
                          <th className="p-3 rounded-r-xl">LOKASI / BILIK</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-xs font-medium">
                        {INITIAL_DAYS.map((day) => {
                          const dayItems = classSchedule.filter(item => item.hari === day);
                          if (dayItems.length === 0) return null;

                          const dayBadgeColor =
                            day === 'Isnin' ? 'bg-blue-100 text-blue-900 border-blue-200' :
                            day === 'Selasa' ? 'bg-purple-100 text-purple-900 border-purple-200' :
                            day === 'Rabu' ? 'bg-emerald-100 text-emerald-900 border-emerald-200' :
                            day === 'Khamis' ? 'bg-amber-100 text-amber-900 border-amber-200' :
                            'bg-rose-100 text-rose-900 border-rose-200';

                          return dayItems.map((item, itemIdx) => (
                            <tr key={item.id} className="hover:bg-slate-50 transition">
                              {itemIdx === 0 && (
                                <td
                                  rowSpan={dayItems.length}
                                  className="p-3 font-black align-top border-r border-slate-200 bg-slate-50/50"
                                >
                                  <span className={`px-2.5 py-1 rounded-lg text-xs font-black border block text-center ${dayBadgeColor}`}>
                                    {day}
                                  </span>
                                  <div className="text-[10px] text-slate-400 font-bold text-center mt-1">
                                    {dayItems.length} Sesi
                                  </div>
                                </td>
                              )}
                              <td className="p-3 font-mono font-bold text-slate-800">
                                <div className="flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                                  <span>{item.masa}</span>
                                </div>
                              </td>
                              <td className="p-3 font-bold text-slate-900">{item.subjek}</td>
                              <td className="p-3 font-mono font-bold text-slate-700">
                                <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px]">
                                  {item.subjekKod}
                                </span>
                              </td>
                              <td className="p-3 font-bold text-slate-800">
                                <div className="flex items-center gap-1.5">
                                  <div className="w-5 h-5 rounded-full bg-kepawa-100 text-kepawa-800 flex items-center justify-center text-[10px] font-black shrink-0">
                                    {item.guru ? item.guru.charAt(0) : 'P'}
                                  </div>
                                  <span className="truncate max-w-xs">{item.guru || 'Semua Guru / Perhimpunan'}</span>
                                </div>
                              </td>
                              <td className="p-3 text-slate-600 font-semibold">
                                {getScheduleRoom(item.subjekKod, selectedClassForSchedule.nama)}
                              </td>
                            </tr>
                          ));
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5 font-bold text-kepawa-800">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  Data diselaraskan secara automatik mengikut Jadual Induk Rasmi SK Kepawa 2027.
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedClassForSchedule(null)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* =========================================================================
          ADD STUDENT MODAL
          ========================================================================= */}
      {isAddStudentModalOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 my-auto text-slate-900">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center text-lg font-bold">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Daftar Murid Baharu</h3>
                  <p className="text-xs text-slate-500">Pendaftaran enrolmen murid ke dalam kelas SK Kepawa 2027</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsAddStudentModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-2 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Nama Penuh Murid</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: MOHAMAD AIMAN BIN ERWAN"
                  value={studentFormNama}
                  onChange={(e) => setStudentFormNama(e.target.value)}
                  className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold uppercase focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Tahun / Darjah</label>
                  <select
                    value={studentFormDarjah}
                    onChange={(e) => {
                      const d = Number(e.target.value);
                      setStudentFormDarjah(d);
                      const matchingClass = classes.find(c => c.darjah === d);
                      if (matchingClass) setStudentFormKelas(matchingClass.nama);
                    }}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {[1, 2, 3, 4, 5, 6].map(d => (
                      <option key={d} value={d}>Tahun {d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Kelas</label>
                  <select
                    value={studentFormKelas}
                    onChange={(e) => setStudentFormKelas(e.target.value)}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {classes.map(c => (
                      <option key={c.id} value={c.nama}>
                        {c.nama} (Tahun {c.darjah})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">No SB / MyKid</label>
                  <input
                    type="text"
                    placeholder="Contoh: 150412-12-6123"
                    value={studentFormNoSb}
                    onChange={(e) => setStudentFormNoSb(e.target.value)}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Jantina</label>
                  <select
                    value={studentFormJantina}
                    onChange={(e) => setStudentFormJantina(e.target.value as 'LELAKI' | 'PEREMPUAN')}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="LELAKI">Lelaki</option>
                    <option value="PEREMPUAN">Perempuan</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddStudentModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-purple-700 text-white rounded-xl font-bold hover:bg-purple-800 transition shadow-md shadow-purple-700/20 cursor-pointer"
                >
                  Simpan Murid
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          EDIT STUDENT MODAL
          ========================================================================= */}
      {editingStudent && (
        <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 my-auto text-slate-900">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-lg font-bold">
                  <Edit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Kemaskini Rekod Murid</h3>
                  <p className="text-xs text-slate-500">Edit maklumat murid {editingStudent.nama}</p>
                </div>
              </div>
              <button type="button" onClick={() => setEditingStudent(null)} className="text-slate-400 hover:text-slate-600 p-2 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditStudent} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Nama Penuh Murid</label>
                <input
                  type="text"
                  required
                  value={studentFormNama}
                  onChange={(e) => setStudentFormNama(e.target.value)}
                  className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Tahun / Darjah</label>
                  <select
                    value={studentFormDarjah}
                    onChange={(e) => setStudentFormDarjah(Number(e.target.value))}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {[1, 2, 3, 4, 5, 6].map(d => (
                      <option key={d} value={d}>Tahun {d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Kelas</label>
                  <select
                    value={studentFormKelas}
                    onChange={(e) => setStudentFormKelas(e.target.value)}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {!classes.some(c => c.nama === studentFormKelas) && studentFormKelas && (
                      <option value={studentFormKelas}>{studentFormKelas}</option>
                    )}
                    {classes.map(c => (
                      <option key={c.id} value={c.nama}>
                        {c.nama} (Tahun {c.darjah})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">No SB / MyKid</label>
                  <input
                    type="text"
                    value={studentFormNoSb}
                    onChange={(e) => setStudentFormNoSb(e.target.value)}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Jantina</label>
                  <select
                    value={studentFormJantina}
                    onChange={(e) => setStudentFormJantina(e.target.value as 'LELAKI' | 'PEREMPUAN')}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="LELAKI">Lelaki</option>
                    <option value="PEREMPUAN">Perempuan</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Status</label>
                  <select
                    value={studentFormStatus}
                    onChange={(e) => setStudentFormStatus(e.target.value as 'aktif' | 'pindah' | 'tidak_aktif')}
                    className="w-full p-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="pindah">Pindah</option>
                    <option value="tidak_aktif">Tidak Aktif</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  Kemaskini Murid
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          DELETE STUDENT CONFIRMATION MODAL (replaces window.confirm)
          ========================================================================= */}
      {deletingStudent && (
        <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100 text-center my-auto text-slate-900">
            <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-slate-900">Padam Rekod Murid?</h3>
            <p className="text-xs text-slate-600 mt-1">
              Anda akan memadam rekod murid <strong className="text-red-600">{deletingStudent.nama}</strong> ({deletingStudent.kelas}).
            </p>

            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setDeletingStudent(null)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteStudent}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-red-600/20 cursor-pointer"
              >
                Ya, Padam Murid
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
