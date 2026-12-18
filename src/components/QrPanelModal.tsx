import React, { useState, useMemo } from 'react';
import {
  QrCode,
  Printer,
  Download,
  X,
  Eye,
  Check,
  Search,
  Filter,
  Copy,
  Camera,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  FileText,
  Trophy,
  Users,
  Clock,
  MapPin
} from 'lucide-react';
import { ClassItem, User } from '../types';
import { SchoolLogo } from './SchoolLogo';
import { QrCodeRenderer } from './QrCodeRenderer';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { StorageService } from '../services/storageService';
import { INITIAL_USERS, SUKAN_RABU_QR_CONFIG, isSukanRabuTarget } from '../data/initialData';
import { escapeHtml, printHtmlDocument } from '../utils/printHelper';

interface QrViewProps {
  classes: ClassItem[];
  users?: User[];
  onOpenClassQrModal: (className: string, qrPayload: string) => void;
  onNavigateToScanner?: () => void;
}

interface PosterPrintEntry {
  nama: string;
  darjah?: number;
  guru_kelas?: string;
  pembantu_guru_kelas?: string;
  qrPayload: string;
  qrDataUrl: string;
  isSukanRabu?: boolean;
  scheduleLine?: string;
  locationLine?: string;
  dutyTeachers?: string[];
}

const buildPosterPrintHtml = (
  posters: PosterPrintEntry[],
  customLogo: string | null
) => {
  const pagesHtml = posters
    .map((item, idx) => {
      const teachersGrid =
        item.isSukanRabu && item.dutyTeachers && item.dutyTeachers.length > 0
          ? `<div class="duty-box">
              <div class="duty-title">SENARAI GURU BERTANGGUNGJAWAB &amp; BERTUGAS (SEMUA GURU · ${item.dutyTeachers.length} ORANG)</div>
              <div class="duty-grid">
                ${item.dutyTeachers
                  .map((name, i) => `<div class="duty-item">${i + 1}. ${escapeHtml(name)}</div>`)
                  .join('')}
              </div>
            </div>`
          : '';

      return `
      <div class="poster-page ${idx < posters.length - 1 ? 'page-break' : ''}">
        <div class="poster-header">
          ${
            customLogo
              ? `<img src="${customLogo}" alt="Logo" class="logo-img" />`
              : `<div class="logo-badge">SKK</div>`
          }
          <div class="school-info">
            <h2>SEKOLAH KEBANGSAAN KEPAWA</h2>
            <p>PETI SURAT 143, 89807 BEAUFORT, SABAH</p>
            <p class="meta">KOD SEKOLAH: XBA6019 | SESI PERSEKOLAHAN 2027</p>
          </div>
        </div>

        <div class="poster-body">
          <div class="tag ${item.isSukanRabu ? 'tag-kokum' : ''}">
            ${item.isSukanRabu ? 'POSTER KOD QR KOKURIKULUM · HARI RABU (G-TEPAT)' : 'POSTER KOD QR KEHADIRAN PdP (G-TEPAT)'}
          </div>
          <h1 class="${item.isSukanRabu ? 'kokum-title' : ''}">${escapeHtml(item.nama)}</h1>
          ${
            item.isSukanRabu
              ? `<p class="teacher-line">${escapeHtml(item.scheduleLine || 'SETIAP HARI RABU • JAM 07.00 – 08.00 PAGI (SLOT 1 & 2)')}</p>
                 <p class="assistant-line">${escapeHtml(item.locationLine || 'LOKASI: TAPAK PERHIMPUNAN / PADANG • PdP BERMULA 08.00 PAGI')}</p>`
              : `${
                  item.darjah || item.guru_kelas
                    ? `<p class="teacher-line">${
                        item.darjah ? `TAHUN ${escapeHtml(item.darjah)} &bull; ` : ''
                      }GURU KELAS: ${escapeHtml((item.guru_kelas || '-').toUpperCase())}</p>`
                    : ''
                }
                ${
                  item.pembantu_guru_kelas
                    ? `<p class="assistant-line">PEMBANTU GURU KELAS: ${escapeHtml(item.pembantu_guru_kelas.toUpperCase())}</p>`
                    : ''
                }`
          }
          <div class="qr-frame ${item.isSukanRabu ? 'qr-frame-kokum' : ''}">
            <img src="${item.qrDataUrl}" alt="QR ${escapeHtml(item.nama)}" />
            <div class="qr-payload">${escapeHtml(item.qrPayload)}</div>
          </div>
          ${teachersGrid}
        </div>

        <div class="poster-footer">
          <p class="instruction">${
            item.isSukanRabu
              ? 'ARAHAN: SEMUA GURU BERTANGGUNGJAWAB & BERTUGAS DIKEHENDAKI MENGIMBAS KOD QR INI PADA HARI RABU JAM 07.00 – 08.00 PAGI SEBELUM PdP W1 BERMULA JAM 08.00 PAGI.'
              : 'ARAHAN: GURU MATA PELAJARAN DIKEHENDAKI MENGIMBAS KOD QR INI MENGGUNAKAN KAMERA TELEFON ATAU SISTEM G-TEPAT SEMASA MEMASUKI KELAS.'
          }</p>
          <p class="stamp">Dicetak secara automatik oleh Sistem G-TEPAT SK KEPAWA 2027</p>
        </div>
      </div>
    `;
    })
    .join('');

  return `<!DOCTYPE html>
  <html lang="ms">
  <head>
    <meta charset="utf-8" />
    <title>Poster Kod QR SK KEPAWA 2027</title>
    <style>
      @page { size: A4 portrait; margin: 12mm; }
      * { box-sizing: border-box; }
      body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #0f172a; margin: 0; background: #fff; }
      .poster-page {
        border: 3px solid #0f172a;
        border-radius: 18px;
        padding: 20px 22px;
        min-height: 262mm;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        text-align: center;
      }
      .page-break { page-break-after: always; }
      .poster-header {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 16px;
        border-bottom: 3px solid #0f172a;
        padding-bottom: 12px;
      }
      .logo-img { width: 60px; height: 60px; object-fit: contain; }
      .logo-badge {
        width: 56px; height: 56px; border-radius: 14px;
        background: #0f172a; color: #fbbf24;
        display: flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 18px;
      }
      .school-info { text-align: left; }
      .school-info h2 { margin: 0; font-size: 19px; font-weight: 900; }
      .school-info p { margin: 2px 0 0; font-size: 11px; font-weight: 700; color: #334155; }
      .school-info .meta { font-size: 10.5px; color: #475569; }
      .tag {
        display: inline-block; background: #0f172a; color: #fff;
        font-size: 11.5px; font-weight: 900; letter-spacing: 0.08em;
        padding: 6px 16px; border-radius: 8px;
        -webkit-print-color-adjust: exact; print-color-adjust: exact;
      }
      .tag-kokum {
        background: #065f46;
        color: #fef3c7;
        border: 2px solid #f59e0b;
      }
      .poster-body h1 { margin: 12px 0 4px; font-size: 44px; font-weight: 900; letter-spacing: -0.02em; }
      .poster-body h1.kokum-title { font-size: 32px; margin: 10px 0 4px; color: #064e3b; }
      .teacher-line { margin: 4px 0 0; font-size: 14px; font-weight: 800; color: #1e293b; }
      .assistant-line { margin: 3px 0 0; font-size: 11.5px; font-weight: 700; color: #475569; }
      .qr-frame {
        margin: 16px auto 0;
        padding: 16px;
        border: 3px solid #0f172a;
        border-radius: 20px;
        display: inline-block;
        background: #fff;
      }
      .qr-frame-kokum {
        border-color: #065f46;
        padding: 12px;
      }
      .qr-frame img { width: 290px; height: 290px; display: block; margin: 0 auto; }
      .qr-frame-kokum img { width: 235px; height: 235px; }
      .qr-payload {
        margin-top: 10px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px; font-weight: 800;
        background: #f1f5f9; border: 1.5px solid #0f172a;
        padding: 5px 10px; border-radius: 8px; word-break: break-all;
      }
      .duty-box {
        margin-top: 14px;
        border: 2px solid #065f46;
        border-radius: 12px;
        padding: 10px 12px;
        background: #ecfdf5;
        text-align: left;
        -webkit-print-color-adjust: exact; print-color-adjust: exact;
      }
      .duty-title {
        font-size: 10px;
        font-weight: 900;
        color: #064e3b;
        margin-bottom: 6px;
        text-align: center;
        letter-spacing: 0.04em;
      }
      .duty-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 3px 12px;
      }
      .duty-item {
        font-size: 9.5px;
        font-weight: 700;
        color: #0f172a;
      }
      .poster-footer { border-top: 3px solid #0f172a; padding-top: 10px; }
      .poster-footer .instruction { margin: 0; font-size: 11px; font-weight: 800; }
      .poster-footer .stamp { margin: 4px 0 0; font-size: 10px; color: #475569; font-weight: 600; }
    </style>
  </head>
  <body>${pagesHtml}</body>
  </html>`;
};

export const QrView: React.FC<QrViewProps> = ({
  classes,
  users,
  onOpenClassQrModal,
  onNavigateToScanner
}) => {
  const [downloadingClass, setDownloadingClass] = useState<string | null>(null);
  const [copiedClass, setCopiedClass] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDarjah, setSelectedDarjah] = useState<string>('all');
  const [qrFormat, setQrFormat] = useState<'url' | 'code'>('url');
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [isPrintingAll, setIsPrintingAll] = useState(false);
  const [showAllDutyTeachers, setShowAllDutyTeachers] = useState(false);

  const activeDutyUsers = useMemo(() => {
    const list = users && users.length > 0 ? users : StorageService.getUsers();
    return list.length > 0 ? list : INITIAL_USERS;
  }, [users]);

  const dutyTeacherNames = useMemo(
    () => activeDutyUsers.map((u) => u.nama),
    [activeDutyUsers]
  );

  const getOrigin = () => {
    let origin = window.location.origin;
    // Never encode internal aistudio.google.com URL which triggers Google 403 error on phones
    if (origin.includes('aistudio.google.com') || origin.includes('localhost')) {
      origin = 'https://g-tepat.netlify.app';
    }
    return origin;
  };

  // Generate payload based on format
  const getClassPayload = (cls: ClassItem) => {
    if (qrFormat === 'url') {
      return `${getOrigin()}/?scan=${encodeURIComponent(cls.nama)}`;
    }
    return cls.qr_code || ('SKK-2027-' + cls.nama.replace(/\s+/g, ''));
  };

  const getSukanPayload = () => {
    if (qrFormat === 'url') {
      return `${getOrigin()}/?scan=${encodeURIComponent(SUKAN_RABU_QR_CONFIG.scanParam)}`;
    }
    return SUKAN_RABU_QR_CONFIG.qrCode;
  };

  const sukanPayload = getSukanPayload();

  // Filtered classes
  const filteredClasses = useMemo(() => {
    return classes.filter(cls => {
      const matchSearch = cls.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          cls.guru_kelas.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (cls.pembantu_guru_kelas && cls.pembantu_guru_kelas.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchDarjah = selectedDarjah === 'all' || cls.darjah.toString() === selectedDarjah;
      return matchSearch && matchDarjah;
    });
  }, [classes, searchQuery, selectedDarjah]);

  const handleDownloadQr = async (className: string, payload: string) => {
    try {
      setDownloadingClass(className);
      const dataUrl = await QRCode.toDataURL(payload, {
        width: 1200,
        margin: 3,
        color: { dark: '#0f172a', light: '#ffffff' },
        errorCorrectionLevel: 'H'
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `POSTER_KOD_QR_SK_KEPAWA_${className.replace(/[^A-Z0-9]+/gi, '_')}_2027.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error('Download QR Error:', e);
    } finally {
      setTimeout(() => setDownloadingClass(null), 1200);
    }
  };

  const handleCopyPayload = (payload: string, className: string) => {
    navigator.clipboard.writeText(payload);
    setCopiedClass(className);
    setTimeout(() => setCopiedClass(null), 2000);
  };

  const handlePrintSukanPoster = async () => {
    setIsPrintingAll(true);
    try {
      const qrDataUrl = await QRCode.toDataURL(sukanPayload, {
        width: 900,
        margin: 2,
        color: { dark: '#064e3b', light: '#ffffff' },
        errorCorrectionLevel: 'H'
      });
      const html = buildPosterPrintHtml(
        [
          {
            nama: SUKAN_RABU_QR_CONFIG.nama,
            qrPayload: sukanPayload,
            qrDataUrl,
            isSukanRabu: true,
            scheduleLine: `HARI RABU • MASA: 07.00 – 08.00 PAGI (SLOT 1 & 2)`,
            locationLine: `LOKASI: ${SUKAN_RABU_QR_CONFIG.lokasi.toUpperCase()} • PdP BERMULA 08.00 PAGI`,
            dutyTeachers: dutyTeacherNames
          }
        ],
        StorageService.getCustomLogo()
      );
      printHtmlDocument(html);
    } finally {
      setIsPrintingAll(false);
    }
  };

  const handleTriggerPrintAll = async () => {
    setIsPrintingAll(true);
    try {
      const sukanQrDataUrl = await QRCode.toDataURL(sukanPayload, {
        width: 800,
        margin: 2,
        color: { dark: '#064e3b', light: '#ffffff' },
        errorCorrectionLevel: 'H'
      });

      const classPosters: PosterPrintEntry[] = await Promise.all(
        classes.map(async (cls) => {
          const qrPayload = getClassPayload(cls);
          const qrDataUrl = await QRCode.toDataURL(qrPayload, {
            width: 800,
            margin: 2,
            color: { dark: '#0f172a', light: '#ffffff' },
            errorCorrectionLevel: 'H'
          });
          return {
            nama: cls.nama,
            darjah: cls.darjah,
            guru_kelas: cls.guru_kelas,
            pembantu_guru_kelas: cls.pembantu_guru_kelas,
            qrPayload,
            qrDataUrl
          };
        })
      );

      const posters: PosterPrintEntry[] = [
        ...classPosters,
        {
          nama: SUKAN_RABU_QR_CONFIG.nama,
          qrPayload: sukanPayload,
          qrDataUrl: sukanQrDataUrl,
          isSukanRabu: true,
          scheduleLine: `HARI RABU • MASA: 07.00 – 08.00 PAGI (SLOT 1 & 2)`,
          locationLine: `LOKASI: ${SUKAN_RABU_QR_CONFIG.lokasi.toUpperCase()} • PdP BERMULA 08.00 PAGI`,
          dutyTeachers: dutyTeacherNames
        }
      ];

      const html = buildPosterPrintHtml(posters, StorageService.getCustomLogo());
      printHtmlDocument(html);
    } finally {
      setIsPrintingAll(false);
    }
  };

  const handleDownloadAllPdf = async () => {
    setIsPrintingAll(true);
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      for (let i = 0; i < classes.length; i++) {
        const cls = classes[i];
        if (i > 0) doc.addPage();
        const qrPayload = getClassPayload(cls);
        const qrDataUrl = await QRCode.toDataURL(qrPayload, {
          width: 900,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' },
          errorCorrectionLevel: 'H'
        });
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(1);
        doc.roundedRect(12, 12, 186, 273, 4, 4, 'S');
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('SEKOLAH KEBANGSAAN KEPAWA, BEAUFORT', 105, 28, { align: 'center' });
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text('KOD SEKOLAH: XBA6019 | SESI PERSEKOLAHAN 2027', 105, 35, { align: 'center' });
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('POSTER KOD QR KEHADIRAN PdP (G-TEPAT)', 105, 50, { align: 'center' });
        doc.setFontSize(34);
        doc.text(cls.nama.toUpperCase(), 105, 68, { align: 'center' });
        doc.setFontSize(12);
        doc.text(`TAHUN ${cls.darjah} | GURU KELAS: ${(cls.guru_kelas || '-').toUpperCase()}`, 105, 78, { align: 'center' });
        doc.addImage(qrDataUrl, 'PNG', 45, 92, 120, 120);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.text(qrPayload, 105, 224, { align: 'center', maxWidth: 165 });
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('Imbas kod QR ini semasa memasuki kelas menggunakan kamera telefon atau aplikasi G-TEPAT.', 105, 258, {
          align: 'center',
          maxWidth: 165
        });
      }

      // Add Sukan & Permainan (Rabu) poster page
      doc.addPage();
      const sukanQrDataUrl = await QRCode.toDataURL(sukanPayload, {
        width: 900,
        margin: 2,
        color: { dark: '#064e3b', light: '#ffffff' },
        errorCorrectionLevel: 'H'
      });
      doc.setDrawColor(6, 95, 70);
      doc.setLineWidth(1.1);
      doc.roundedRect(12, 12, 186, 273, 4, 4, 'S');
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('SEKOLAH KEBANGSAAN KEPAWA, BEAUFORT', 105, 25, { align: 'center' });
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'normal');
      doc.text('KOD SEKOLAH: XBA6019 | SESI PERSEKOLAHAN 2027', 105, 31, { align: 'center' });
      doc.setFontSize(10.5);
      doc.setFont('helvetica', 'bold');
      doc.text('POSTER KOD QR KOKURIKULUM · HARI RABU (G-TEPAT)', 105, 42, { align: 'center' });
      doc.setFontSize(22);
      doc.text('SUKAN & PERMAINAN (RABU)', 105, 54, { align: 'center' });
      doc.setFontSize(10.5);
      doc.text('MASA: SETIAP RABU 07.00 - 08.00 PAGI (SLOT 1 & 2) | TAPAK PERHIMPUNAN / PADANG', 105, 62, { align: 'center' });
      doc.addImage(sukanQrDataUrl, 'PNG', 57.5, 68, 95, 95);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.text(sukanPayload, 105, 170, { align: 'center', maxWidth: 165 });
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'bold');
      doc.text(`GURU BERTANGGUNGJAWAB & BERTUGAS: SEMUA GURU (${dutyTeacherNames.length} GURU)`, 105, 182, { align: 'center' });
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      dutyTeacherNames.forEach((teacher, idx) => {
        const colX = idx % 2 === 0 ? 22 : 110;
        const rowY = 191 + Math.floor(idx / 2) * 7.5;
        doc.text(`${idx + 1}. ${teacher}`, colX, rowY);
      });
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'bold');
      doc.text('Semua guru bertugas dikehendaki mengimbas kod QR ini setiap Rabu jam 07.00 - 08.00 pagi sebelum PdP bermula jam 08.00 pagi.', 105, 266, {
        align: 'center',
        maxWidth: 165
      });

      doc.save('POSTER_KOD_QR_SEMUA_KELAS_&_SUKAN_SK_KEPAWA_2027.pdf');
    } finally {
      setIsPrintingAll(false);
    }
  };

  const totalPosterCount = classes.length + 1;

  return (
    <div className="space-y-6">
      {/* Top Banner Card */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-gold-400 text-slate-950 text-xs font-black uppercase tracking-wider">
              PANEL KOD QR KELAS &amp; SUKAN RASMI
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-black uppercase flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> AKTIF (SESI 2027)
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
            Poster Kod QR Pintu Bilik Darjah &amp; Sukan Rabu
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Jana, cetak poster bersaiz A4, atau muat turun fail PNG resolusi tinggi untuk kelas (1–6) serta sesi Sukan &amp; Permainan Rabu (7.00–8.00 pagi).
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {onNavigateToScanner && (
            <button
              type="button"
              onClick={onNavigateToScanner}
              className="px-3.5 py-2.5 bg-kepawa-50 hover:bg-kepawa-100 text-kepawa-800 border border-kepawa-200 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              title="Buka Pengimbas Kamera QR Kehadiran"
            >
              <Camera className="w-4 h-4 text-kepawa-700" />
              <span>Buka Pengimbas Kamera</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsPrintPreviewOpen(true)}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white rounded-2xl text-xs font-black shadow-md transition flex items-center gap-2 cursor-pointer"
            title="Pratonton & Cetak Lembaran Poster Lengkap A4"
          >
            <Printer className="w-4 h-4 text-gold-400" />
            <span>Cetak Semua Poster A4 ({totalPosterCount})</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Format Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 font-bold flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-gold-500" /> Format QR:
          </span>
          <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setQrFormat('url')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                qrFormat === 'url'
                  ? 'bg-white text-kepawa-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Sesuai diimbas terus menggunakan kamera telefon bimbit biasa (Samsung / iPhone / Google Lens) atau dalam app"
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
              <span>Pautan Web Pintar (Kamera Telefon)</span>
            </button>
            <button
              type="button"
              onClick={() => setQrFormat('code')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                qrFormat === 'code'
                  ? 'bg-white text-kepawa-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Format teks kod ringkas SKK-2027-XXXX"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>Kod Teks Sahaja</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 font-bold flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Tahun:
            </span>
            <div className="flex flex-wrap gap-1">
              {['all', '1', '2', '3', '4', '5', '6'].map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setSelectedDarjah(d)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                    selectedDarjah === d
                      ? 'bg-kepawa-700 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {d === 'all' ? 'Semua' : `T${d}`}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari kelas, guru..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-kepawa-500"
            />
          </div>
        </div>
      </div>

      {/* DEDICATED SPECIAL QR CARD: SUKAN & PERMAINAN (HARI RABU 07:00 - 08:00 PAGI) */}
      <div className="bg-gradient-to-br from-[#052e22] via-[#064e3b] to-[#1b0307] rounded-3xl border-2 border-amber-400/70 p-6 shadow-xl text-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Info & Duty Teachers List */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-amber-400 text-[#240509] text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow">
                <Trophy className="w-3.5 h-3.5" /> KOD QR KHAS KOKURIKULUM RABU
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 text-[10px] font-black uppercase flex items-center gap-1">
                <Clock className="w-3 h-3" /> RABU • 07.00 – 08.00 PAGI
              </span>
              <span className="px-3 py-1 rounded-full bg-white/10 text-amber-200 border border-amber-400/30 text-[10px] font-black uppercase flex items-center gap-1">
                <MapPin className="w-3 h-3 text-amber-300" /> {SUKAN_RABU_QR_CONFIG.lokasi}
              </span>
            </div>

            <div>
              <h3 className="text-2xl sm:text-3xl font-black text-amber-300 tracking-tight">
                {SUKAN_RABU_QR_CONFIG.nama}
              </h3>
              <p className="text-xs text-emerald-100/90 mt-1 font-medium leading-relaxed">
                {SUKAN_RABU_QR_CONFIG.subjek} (Slot 1 &amp; 2). Semua guru dikehendaki mengimbas kod QR ini semasa bertugas di padang / tapak perhimpunan sebelum PdP W1 bermula jam 8.00 pagi.
              </p>
            </div>

            {/* Duty Teachers Roster Card */}
            <div className="p-4 rounded-2xl bg-black/30 border border-emerald-400/30 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-black text-amber-300 uppercase">
                  <Users className="w-4 h-4 text-emerald-300" />
                  <span>Guru Bertanggungjawab &amp; Bertugas: Semua Guru ({dutyTeacherNames.length}/{dutyTeacherNames.length})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAllDutyTeachers((prev) => !prev)}
                  className="text-[11px] font-bold text-emerald-200 hover:text-white underline cursor-pointer"
                >
                  {showAllDutyTeachers ? 'Ringkaskan Senarai' : 'Papar Semua 13 Nama'}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(showAllDutyTeachers ? activeDutyUsers : activeDutyUsers.slice(0, 6)).map((u, idx) => (
                  <span
                    key={u.id}
                    className="px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-500/30 text-[11px] font-bold text-emerald-100"
                  >
                    {idx + 1}. {u.nama}
                  </span>
                ))}
                {!showAllDutyTeachers && activeDutyUsers.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setShowAllDutyTeachers(true)}
                    className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/40 text-[11px] font-black text-amber-300 hover:bg-amber-400/30 cursor-pointer"
                  >
                    +{activeDutyUsers.length - 6} Guru Lain
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenClassQrModal(SUKAN_RABU_QR_CONFIG.nama, sukanPayload)}
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#240509] text-xs font-black transition flex items-center gap-1.5 shadow cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>Poster Penuh</span>
              </button>
              <button
                type="button"
                disabled={isPrintingAll}
                onClick={handlePrintSukanPoster}
                className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-black transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Printer className="w-4 h-4 text-amber-300" />
                <span>Cetak Poster A4</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadQr(SUKAN_RABU_QR_CONFIG.nama, sukanPayload)}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow"
              >
                {downloadingClass === SUKAN_RABU_QR_CONFIG.nama ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Disimpan</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Muat Turun PNG HD</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Live QR Preview */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div className="p-5 bg-white rounded-3xl border-4 border-amber-400 shadow-2xl text-center max-w-full">
              <QrCodeRenderer
                value={sukanPayload}
                size={210}
                fgColor="#064e3b"
                className="mx-auto bg-white p-1 rounded-xl"
              />
              <button
                type="button"
                onClick={() => handleCopyPayload(sukanPayload, SUKAN_RABU_QR_CONFIG.nama)}
                className="mt-3 text-[10px] font-mono text-slate-800 font-bold bg-emerald-50 py-1.5 px-3 rounded-lg border border-emerald-300 hover:bg-emerald-100 flex items-center justify-center gap-1.5 mx-auto transition max-w-[230px] truncate cursor-pointer"
                title="Salin Kod QR Sukan & Permainan"
              >
                {copiedClass === SUKAN_RABU_QR_CONFIG.nama ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-700 flex-shrink-0" />
                    <span className="text-emerald-800 font-bold">Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-emerald-700 flex-shrink-0" />
                    <span className="truncate">{sukanPayload}</span>
                  </>
                )}
              </button>
              <p className="text-[10px] font-black text-emerald-900 mt-2 uppercase">
                Imbasan Khas Rabu 7.00 – 8.00 Pagi
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Grid of Class QR Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClasses.map((cls) => {
          const qrPayload = getClassPayload(cls);
          const isDownloading = downloadingClass === cls.nama;
          const isCopied = copiedClass === cls.nama;

          return (
            <div
              key={cls.id}
              className="bg-white rounded-3xl border-2 border-slate-200 p-6 text-center shadow-md hover:shadow-xl transition relative overflow-hidden flex flex-col justify-between group"
            >
              {/* Header Badge */}
              <div className="bg-gradient-to-r from-kepawa-900 via-kepawa-800 to-slate-900 text-white p-3.5 -mx-6 -mt-6 mb-4 flex items-center justify-between px-6 border-b border-kepawa-950">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5">
                    <SchoolLogo className="w-full h-full" />
                  </div>
                  <span className="text-xs font-extrabold tracking-wider text-white">SK KEPAWA</span>
                </div>
                <span className="text-[10px] bg-gold-400 text-slate-950 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider">
                  PdP QR 2027
                </span>
              </div>

              {/* Class Info */}
              <div className="my-2">
                <div className="inline-block px-3 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold mb-1">
                  TAHUN {cls.darjah}
                </div>
                <h4 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">{cls.nama}</h4>
                <p className="text-xs text-slate-600 font-bold mt-1">
                  Guru Kelas: <span className="text-slate-900">{cls.guru_kelas}</span>
                </p>
                {cls.pembantu_guru_kelas && (
                  <p className="text-[11px] text-slate-500 font-medium">
                    Pembantu: {cls.pembantu_guru_kelas}
                  </p>
                )}
              </div>

              {/* Dynamic QR Code Canvas Image */}
              <div className="my-4 p-4 bg-slate-50 rounded-2xl border-2 border-slate-200/80 inline-block mx-auto shadow-inner group-hover:border-kepawa-400 transition max-w-full overflow-hidden">
                <QrCodeRenderer
                  value={qrPayload}
                  size={190}
                  className="mx-auto bg-white p-1 rounded-xl shadow-xs"
                />

                {/* Code payload badge with copy */}
                <button
                  type="button"
                  onClick={() => handleCopyPayload(qrPayload, cls.nama)}
                  className="mt-3 text-[10px] font-mono text-slate-700 font-bold bg-white py-1.5 px-3 rounded-lg border border-slate-200 hover:bg-slate-100 flex items-center justify-center gap-1.5 mx-auto transition max-w-[200px] truncate cursor-pointer"
                  title="Salin Kod QR Payload"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                      <span className="text-emerald-700 font-bold">Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{qrPayload}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Instructions */}
              <p className="text-[10px] text-slate-400 italic mb-4">
                {qrFormat === 'url'
                  ? 'Boleh diimbas dengan Kamera Telefon pintar (Samsung/iPhone) atau pengimbas G-TEPAT.'
                  : 'Imbas menggunakan menu "Imbas QR Kelas" semasa memulakan PdP.'}
              </p>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenClassQrModal(cls.nama, qrPayload)}
                  className="flex-1 py-2 px-3 rounded-xl bg-kepawa-700 hover:bg-kepawa-800 text-white text-xs font-black transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                  title="Papar Skrin Penuh Poster Rasmi"
                >
                  <Eye className="w-3.5 h-3.5 text-gold-400" />
                  <span>Poster Penuh</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadQr(cls.nama, qrPayload)}
                  className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 border border-slate-200 cursor-pointer"
                  title="Muat Turun Gambar PNG Resolusi Tinggi (1200px)"
                >
                  {isDownloading ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="hidden sm:inline">Disimpan</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">PNG HD</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredClasses.length === 0 && (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center text-slate-400">
          <QrCode className="w-12 h-12 mx-auto mb-2 opacity-30" />
          <p className="text-sm font-bold text-slate-700">Tiada kod QR kelas dijumpai untuk carian ini.</p>
          <p className="text-xs text-slate-400 mt-1">Sila tukar pilihan tapisan atau kata kunci carian.</p>
        </div>
      )}

      {/* =========================================================================
          BATCH PRINT PREVIEW MODAL (ALL A4 SHEETS)
          ========================================================================= */}
      {isPrintPreviewOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fade-in no-print">
          <div className="bg-white text-slate-900 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gold-400 text-slate-950 flex items-center justify-center font-bold">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Cetak Semua Poster Kod QR Bilik Darjah &amp; Sukan Rabu</h3>
                  <p className="text-xs text-slate-500">
                    Format sedia cetak ({totalPosterCount} poster: {classes.length} bilik darjah + 1 Sukan &amp; Permainan Rabu - 1 poster setiap halaman A4)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPrintPreviewOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-2 rounded-xl hover:bg-slate-200 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Preview Area */}
            <div className="p-6 overflow-y-auto flex-1 bg-slate-100 space-y-6">
              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Tip: Gunakan butang <strong>"Cetak Sekarang"</strong> atau <strong>"Muat Turun PDF"</strong> untuk poster A4 berkualiti tinggi.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isPrintingAll}
                    onClick={handleDownloadAllPdf}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" /> Muat Turun PDF
                  </button>
                  <button
                    type="button"
                    disabled={isPrintingAll}
                    onClick={handleTriggerPrintAll}
                    className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-black shadow flex items-center gap-1.5 hover:bg-slate-800 cursor-pointer disabled:opacity-60"
                  >
                    <Printer className="w-3.5 h-3.5 text-gold-400" /> {isPrintingAll ? 'Menjana...' : 'Cetak Sekarang (Semua)'}
                  </button>
                </div>
              </div>

              {/* Visual Preview of the printable pages */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {classes.map((cls) => {
                  const qrPayload = getClassPayload(cls);
                  return (
                    <div
                      key={cls.id}
                      className="bg-white border-2 border-slate-900 rounded-3xl p-6 text-center shadow-lg relative flex flex-col justify-between"
                    >
                      <div>
                        {/* School Crest Header */}
                        <div className="flex items-center justify-center gap-3 border-b-2 border-slate-900 pb-3 mb-3">
                          <div className="w-12 h-12">
                            <SchoolLogo className="w-full h-full" />
                          </div>
                          <div className="text-left">
                            <h5 className="font-black text-sm text-slate-900 leading-tight">SK KEPAWA, BEAUFORT</h5>
                            <p className="text-[10px] text-slate-600 font-bold">KOD SEKOLAH: XBA6019 | SESI 2027</p>
                            <p className="text-[9px] text-gold-700 font-black tracking-widest">SISTEM G-TEPAT (KEHADIRAN PdP)</p>
                          </div>
                        </div>

                        <div className="my-2">
                          <span className="px-3 py-1 bg-slate-900 text-white text-xs font-black rounded-lg uppercase tracking-wider">
                            BILIK DARJAH TAHUN {cls.darjah}
                          </span>
                          <h2 className="text-3xl font-black text-slate-900 mt-2 tracking-tight">
                            {cls.nama}
                          </h2>
                          <p className="text-xs font-bold text-slate-700 mt-0.5">
                            Guru Kelas: <span className="font-black">{cls.guru_kelas}</span>
                          </p>
                        </div>

                        {/* Large QR Display */}
                        <div className="my-3 p-3 bg-slate-50 border-2 border-slate-900 rounded-2xl inline-block mx-auto max-w-full">
                          <QrCodeRenderer
                            value={qrPayload}
                            size={180}
                            className="mx-auto bg-white p-1 rounded-xl"
                          />
                          <div className="mt-2 text-[10px] font-mono font-bold text-slate-900 bg-white py-1 px-3 rounded-lg border border-slate-300 truncate max-w-[240px]">
                            {qrPayload}
                          </div>
                        </div>
                      </div>

                      {/* Footer instructions */}
                      <div className="pt-2 border-t border-slate-200 text-[10px] text-slate-500 font-semibold">
                        Sila imbas kod ini semasa masuk ke kelas menggunakan kamera telefon atau aplikasi G-TEPAT.
                      </div>
                    </div>
                  );
                })}

                {/* Preview Card for Sukan & Permainan (Rabu) */}
                <div className="bg-white border-2 border-emerald-800 rounded-3xl p-6 text-center shadow-lg relative flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-center gap-3 border-b-2 border-emerald-800 pb-3 mb-3">
                      <div className="w-12 h-12">
                        <SchoolLogo className="w-full h-full" />
                      </div>
                      <div className="text-left">
                        <h5 className="font-black text-sm text-slate-900 leading-tight">SK KEPAWA, BEAUFORT</h5>
                        <p className="text-[10px] text-slate-600 font-bold">KOD SEKOLAH: XBA6019 | SESI 2027</p>
                        <p className="text-[9px] text-emerald-700 font-black tracking-widest">KOKURIKULUM RABU (07.00–08.00 PG)</p>
                      </div>
                    </div>

                    <div className="my-2">
                      <span className="px-3 py-1 bg-emerald-800 text-amber-200 text-xs font-black rounded-lg uppercase tracking-wider">
                        RABU • 07.00 – 08.00 PAGI
                      </span>
                      <h2 className="text-2xl font-black text-emerald-950 mt-2 tracking-tight">
                        {SUKAN_RABU_QR_CONFIG.nama}
                      </h2>
                      <p className="text-xs font-bold text-slate-700 mt-0.5">
                        Guru Bertugas: <span className="font-black">Semua Guru ({dutyTeacherNames.length} Guru)</span>
                      </p>
                    </div>

                    <div className="my-3 p-3 bg-emerald-50 border-2 border-emerald-800 rounded-2xl inline-block mx-auto max-w-full">
                      <QrCodeRenderer
                        value={sukanPayload}
                        size={180}
                        fgColor="#064e3b"
                        className="mx-auto bg-white p-1 rounded-xl"
                      />
                      <div className="mt-2 text-[10px] font-mono font-bold text-slate-900 bg-white py-1 px-3 rounded-lg border border-emerald-300 truncate max-w-[240px]">
                        {sukanPayload}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-emerald-200 text-[10px] text-emerald-900 font-semibold">
                    Semua guru bertanggungjawab &amp; bertugas mengimbas QR ini setiap Rabu jam 07.00 – 08.00 pagi.
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsPrintPreviewOpen(false)}
                className="px-4 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs hover:bg-slate-200 transition cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={isPrintingAll}
                onClick={handleDownloadAllPdf}
                className="px-4 py-2.5 bg-emerald-600 text-white font-black rounded-xl text-xs shadow-md hover:bg-emerald-700 transition flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>Muat Turun PDF ({totalPosterCount} Poster)</span>
              </button>
              <button
                type="button"
                disabled={isPrintingAll}
                onClick={handleTriggerPrintAll}
                className="px-5 py-2.5 bg-slate-900 text-white font-black rounded-xl text-xs shadow-md hover:bg-slate-800 transition flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Printer className="w-4 h-4 text-gold-400" />
                <span>Cetak Semua ({totalPosterCount} Poster)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface ClassQrModalProps {
  isOpen: boolean;
  className: string;
  qrPayload: string;
  onClose: () => void;
}

export const ClassQrModal: React.FC<ClassQrModalProps> = ({
  isOpen,
  className,
  qrPayload,
  onClose
}) => {
  const [isCopied, setIsCopied] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  if (!isOpen) return null;

  const isSukan = isSukanRabuTarget(className) || isSukanRabuTarget(qrPayload);
  const dutyTeachers = StorageService.getUsers();
  const teacherNames = (dutyTeachers.length > 0 ? dutyTeachers : INITIAL_USERS).map((u) => u.nama);

  const handleDownload = async () => {
    try {
      const dataUrl = await QRCode.toDataURL(qrPayload, {
        width: 1200,
        margin: 3,
        color: { dark: isSukan ? '#064e3b' : '#0f172a', light: '#ffffff' },
        errorCorrectionLevel: 'H'
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `POSTER_QR_${className.replace(/[^A-Z0-9]+/gi, '_')}_SK_KEPAWA_2027.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error(e);
    }
  };

  const handlePrintPoster = async () => {
    setIsPrinting(true);
    try {
      const qrDataUrl = await QRCode.toDataURL(qrPayload, {
        width: 900,
        margin: 2,
        color: { dark: isSukan ? '#064e3b' : '#0f172a', light: '#ffffff' },
        errorCorrectionLevel: 'H'
      });
      if (isSukan) {
        const html = buildPosterPrintHtml(
          [
            {
              nama: SUKAN_RABU_QR_CONFIG.nama,
              qrPayload,
              qrDataUrl,
              isSukanRabu: true,
              scheduleLine: 'HARI RABU • MASA: 07.00 – 08.00 PAGI (SLOT 1 & 2)',
              locationLine: `LOKASI: ${SUKAN_RABU_QR_CONFIG.lokasi.toUpperCase()} • PdP BERMULA 08.00 PAGI`,
              dutyTeachers: teacherNames
            }
          ],
          StorageService.getCustomLogo()
        );
        printHtmlDocument(html);
      } else {
        const clsMatch = StorageService.getClasses().find(c => c.nama === className);
        const html = buildPosterPrintHtml(
          [
            {
              nama: className,
              darjah: clsMatch?.darjah,
              guru_kelas: clsMatch?.guru_kelas,
              pembantu_guru_kelas: clsMatch?.pembantu_guru_kelas,
              qrPayload,
              qrDataUrl
            }
          ],
          StorageService.getCustomLogo()
        );
        printHtmlDocument(html);
      }
    } finally {
      setIsPrinting(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(qrPayload);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in no-print">
      <div className="bg-white text-slate-900 rounded-3xl shadow-2xl max-w-md w-full p-6 text-center border border-slate-100 my-auto">
        <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-extrabold text-kepawa-700">
              {isSukan ? 'SK KEPAWA - KOD QR SUKAN RABU' : 'SK KEPAWA - KOD QR KELAS'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="w-16 h-16 mx-auto mb-2">
          <SchoolLogo className="w-full h-full" />
        </div>

        <h3 className={`font-black text-slate-900 tracking-tight mb-0.5 ${isSukan ? 'text-2xl text-emerald-950' : 'text-3xl'}`}>
          {className}
        </h3>
        <p className="text-xs text-slate-500 font-bold mb-3">
          {isSukan
            ? 'RABU 07.00 – 08.00 PAGI • TAPAK PERHIMPUNAN / PADANG'
            : 'SISTEM KEHADIRAN GURU PdP (G-TEPAT 2027)'}
        </p>

        {/* High Resolution Display */}
        <div className={`p-6 bg-white border-2 rounded-3xl inline-block shadow-xl my-1 max-w-full ${isSukan ? 'border-emerald-800' : 'border-slate-900'}`}>
          <QrCodeRenderer
            value={qrPayload}
            size={230}
            fgColor={isSukan ? '#064e3b' : '#0f172a'}
            className="mx-auto bg-white p-2 rounded-2xl"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="mt-3 text-xs font-mono font-bold text-slate-800 bg-slate-50 hover:bg-slate-100 py-1.5 px-3 rounded-lg border border-slate-300 flex items-center justify-center gap-1.5 mx-auto transition max-w-[280px] truncate cursor-pointer"
            title="Salin Kod / Pautan QR"
          >
            {isCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span className="text-emerald-700 font-bold">Tersalin ke papan keratan!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                <span className="truncate">{qrPayload}</span>
              </>
            )}
          </button>
        </div>

        {isSukan && (
          <div className="mt-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-left">
            <div className="text-[10px] font-black text-emerald-900 uppercase mb-1.5 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-700" />
              <span>Guru Bertanggungjawab &amp; Bertugas ({teacherNames.length} Guru):</span>
            </div>
            <div className="max-h-28 overflow-y-auto grid grid-cols-1 gap-0.5 text-[10px] font-bold text-slate-700">
              {teacherNames.map((n, i) => (
                <div key={n}>{i + 1}. {n}</div>
              ))}
            </div>
          </div>
        )}

        <p className="text-xs text-amber-800 font-bold mt-3 bg-amber-50 py-2.5 px-3.5 rounded-xl border border-amber-200 leading-relaxed">
          📱 <strong>Cara Imbas:</strong> {isSukan
            ? 'Semua guru bertugas mengimbas kod QR ini pada hari Rabu jam 7.00 – 8.00 pagi sebelum PdP W1 bermula jam 8.00 pagi.'
            : <>Halakan kamera telefon pintar anda (kamera Samsung/iPhone/Lens) terus ke kod QR ini, atau gunakan menu <strong>"Imbas QR Kelas"</strong> dalam app.</>}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={isPrinting}
            onClick={handlePrintPoster}
            className="px-4 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black shadow flex items-center gap-1.5 hover:bg-slate-800 transition cursor-pointer disabled:opacity-60"
          >
            <Printer className="w-3.5 h-3.5 text-gold-400" /> {isPrinting ? 'Menjana...' : 'Cetak Poster'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-4 py-2.5 bg-gold-400 text-slate-950 rounded-xl text-xs font-black shadow flex items-center gap-1.5 hover:bg-gold-500 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Muat Turun PNG HD
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200 transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

