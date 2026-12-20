import React, { useState, useEffect } from 'react';
import { AttendanceRecord, SystemSettings } from '../types';
import { SchoolLogo } from './SchoolLogo';
import { Printer, Download, Filter, X, Building2, UserCheck, FileText, PenTool } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { StorageService } from '../services/storageService';
import { formatSlotBadgeLabel, getLocalDateString, sortAttendanceChronologically } from '../utils/attendanceTiming';
import { buildReportRowsWithOfficialAssembly } from '../utils/officialActivities';
import { escapeHtml, printHtmlDocument } from '../utils/printHelper';
import { SignatureManagerModal } from './SignatureManagerModal';
import {
  SignaturesConfigMap,
  SIGNATURES_UPDATED_EVENT,
  getSignaturesConfig,
  resolveSignatureSrc
} from '../utils/signatureStorage';

interface FormalReportPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  records: AttendanceRecord[];
  settings: SystemSettings;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const FormalReportPrintModal: React.FC<FormalReportPrintModalProps> = ({
  isOpen,
  onClose,
  records,
  settings,
  onShowToast
}) => {
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'month' | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'TEPAT MASA' | 'LEWAT'>('all');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [isSigManagerOpen, setIsSigManagerOpen] = useState(false);
  const [sigConfig, setSigConfig] = useState<SignaturesConfigMap>(() => getSignaturesConfig());

  useEffect(() => {
    const syncSignatures = () => setSigConfig(getSignaturesConfig());
    window.addEventListener(SIGNATURES_UPDATED_EVENT, syncSignatures);
    window.addEventListener('storage', syncSignatures);
    return () => {
      window.removeEventListener(SIGNATURES_UPDATED_EVENT, syncSignatures);
      window.removeEventListener('storage', syncSignatures);
    };
  }, []);

  if (!isOpen) return null;

  const now = new Date();
  const todayStr = getLocalDateString(now);
  const sevenDaysAgo = getLocalDateString(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000));
  const thirtyDaysAgo = getLocalDateString(new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000));

  const filteredRecords = sortAttendanceChronologically(
    records.filter(r => {
      // Date filter
      if (dateFilter === 'today' && r.tarikh !== todayStr) return false;
      if (dateFilter === 'week' && r.tarikh < sevenDaysAgo) return false;
      if (dateFilter === 'month' && r.tarikh < thirtyDaysAgo) return false;

      // Status filter
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;

      // Class filter
      if (selectedClass !== 'all' && r.kelas !== selectedClass) return false;

      return true;
    }),
    'asc'
  );

  const total = filteredRecords.length;
  const tepat = filteredRecords.filter(r => r.status === 'TEPAT MASA').length;
  const lewat = filteredRecords.filter(r => r.status === 'LEWAT').length;
  const peratus = total > 0 ? Math.round((tepat / total) * 100) : 100;

  const { rows: reportRows, officialAssemblyCount } = buildReportRowsWithOfficialAssembly(
    filteredRecords,
    dateFilter,
    'asc',
    {
      includeOfficial: statusFilter === 'all' && selectedClass === 'all',
      referenceDate: now
    }
  );

  // Grouping by subject for summary table
  const subjectSummary: Record<string, { total: number; tepat: number; lewat: number }> = {};
  filteredRecords.forEach(r => {
    const sbj = r.subjek || 'PdP Umum';
    if (!subjectSummary[sbj]) {
      subjectSummary[sbj] = { total: 0, tepat: 0, lewat: 0 };
    }
    subjectSummary[sbj].total += 1;
    if (r.status === 'TEPAT MASA') subjectSummary[sbj].tepat += 1;
    else subjectSummary[sbj].lewat += 1;
  });

  const uniqueClasses = Array.from(new Set(records.map(r => r.kelas))).filter(Boolean);

  const handlePrint = () => {
    const customLogo = StorageService.getCustomLogo();
    const sigPenyelarasSrc = resolveSignatureSrc('penyelaras', sigConfig, true);
    const sigPkSrc = resolveSignatureSrc('pk_kurikulum', sigConfig, true);
    const sigGbSrc = resolveSignatureSrc('guru_besar', sigConfig, true);
    let realSeq = 0;
    const rowsHtml = reportRows.length === 0
      ? `<tr><td colspan="9" style="text-align:center;padding:18px;color:#64748b;font-style:italic;">Tiada rekod kehadiran ditemui bagi tapisan yang dipilih.</td></tr>`
      : reportRows
          .map((r) => {
            if (r.isOfficialActivity) {
              return `
          <tr style="background:#eef2ff;color:#1e1b4b;">
            <td style="text-align:center;font-weight:800;font-size:8.5px;">RASMI</td>
            <td style="font-family:monospace;font-weight:700;">${escapeHtml(r.tarikh)}</td>
            <td style="font-family:monospace;text-align:center;font-weight:700;">${escapeHtml(r.masa)}</td>
            <td style="font-family:monospace;text-align:center;">${escapeHtml(formatSlotBadgeLabel(r.slotId))}</td>
            <td style="font-weight:700;">${escapeHtml(r.guru)}</td>
            <td style="text-align:center;font-weight:800;">${escapeHtml(r.kelas)}</td>
            <td style="font-weight:700;">${escapeHtml(r.subjek)}</td>
            <td style="text-align:center;font-weight:800;font-size:8.5px;">${escapeHtml(r.status)}</td>
            <td style="font-style:italic;">${escapeHtml(r.catatan)}</td>
          </tr>
        `;
            }
            realSeq += 1;
            return `
          <tr>
            <td style="text-align:center;font-weight:700;">${realSeq}</td>
            <td style="font-family:monospace;">${escapeHtml(r.tarikh)}</td>
            <td style="font-family:monospace;text-align:center;font-weight:700;">${escapeHtml(r.masa)}</td>
            <td style="font-family:monospace;text-align:center;">${escapeHtml(formatSlotBadgeLabel(r.slotId))}</td>
            <td style="font-weight:700;">${escapeHtml(r.guru)}</td>
            <td style="text-align:center;font-weight:800;">${escapeHtml(r.kelas)}</td>
            <td>${escapeHtml(r.subjek)}</td>
            <td style="text-align:center;font-weight:800;">${escapeHtml(r.status)}</td>
            <td>${escapeHtml(r.catatan || '-')}</td>
          </tr>
        `;
          })
          .join('');

    const html = `<!DOCTYPE html>
    <html lang="ms">
    <head>
      <meta charset="utf-8" />
      <title>Laporan Formal Kehadiran PdP SK KEPAWA</title>
      <style>
        @page { size: A4 portrait; margin: 12mm; }
        * { box-sizing: border-box; }
        body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #0f172a; margin: 0; font-size: 11px; }
        .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px double #0f172a; padding-bottom: 10px; margin-bottom: 12px; gap: 14px; }
        .logo { width: 58px; height: 58px; object-fit: contain; }
        .logo-badge { width: 54px; height: 54px; border-radius: 12px; background: #0f172a; color: #fbbf24; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 16px; }
        .center { text-align: center; flex: 1; }
        .center h4 { margin: 0; font-size: 10px; text-transform: uppercase; color: #334155; }
        .center h1 { margin: 3px 0; font-size: 18px; font-weight: 900; }
        .center p { margin: 0; font-size: 10px; color: #475569; }
        .meta { display: flex; justify-content: space-between; font-size: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-bottom: 12px; }
        .title { text-align: center; margin: 10px 0 14px; }
        .title h2 { margin: 0; font-size: 14px; font-weight: 900; text-decoration: underline; }
        .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
        .kpi-card { border: 1.5px solid #334155; border-radius: 8px; padding: 8px; text-align: center; }
        .kpi-label { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #475569; }
        .kpi-val { font-size: 16px; font-weight: 900; margin-top: 2px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th, td { border: 1px solid #334155; padding: 5px 6px; font-size: 10px; }
        th { background: #0f172a; color: #fff; text-transform: uppercase; font-size: 9px; }
        .signs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 32px; padding-top: 8px; font-size: 10.5px; }
        .sig-title { font-weight: 500; color: #475569; margin-bottom: 4px; font-size: 10.5px; }
        .sig-img-wrap { height: 74px; display: flex; align-items: flex-end; justify-content: flex-start; padding-left: 8px; margin-bottom: -4px; }
        .sig-img { width: auto; max-width: 170px; object-fit: contain; object-position: left bottom; }
        .sig-img-penyelaras { height: 70px; }
        .sig-img-pk { height: 68px; margin-bottom: -2px; }
        .sig-img-gb { height: 72px; }
        .sig-line { width: 90%; max-width: 220px; border-top: 1.5px solid #0f172a; padding-top: 5px; font-weight: 800; text-transform: uppercase; color: #0f172a; }
        .sig-role { color: #334155; font-weight: 500; margin-top: 1px; }
        .sig-school { color: #64748b; margin-top: 1px; }
      </style>
    </head>
    <body>
      <div class="header">
        ${customLogo ? `<img src="${customLogo}" class="logo" />` : `<div class="logo-badge">SKK</div>`}
        <div class="center">
          <h4>KEMENTERIAN PENDIDIKAN MALAYSIA &bull; JPN SABAH &bull; PPD BEAUFORT</h4>
          <h1>SEKOLAH KEBANGSAAN KEPAWA</h1>
          <p>Kod Sekolah: ${escapeHtml(settings.kod_sekolah || 'XBA6019')} | Sistem Kehadiran Guru PdP G-TEPAT</p>
        </div>
      </div>
      <div class="meta">
        <div><strong>No. Rujukan:</strong> SKK/600-4/1/1/(2027/GTEPAT)</div>
        <div><strong>Tarikh Cetakan:</strong> ${escapeHtml(formattedDate)} | <strong>Sesi:</strong> Tahun 2027</div>
      </div>
      <div class="title">
        <h2>LAPORAN FORMAL PEMANTAUAN KEHADIRAN GURU KE KELAS (PdP)</h2>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Jumlah Sesi</div><div class="kpi-val">${total}</div></div>
        <div class="kpi-card"><div class="kpi-label">Tepat Masa</div><div class="kpi-val">${tepat}</div></div>
        <div class="kpi-card"><div class="kpi-label">Lewat / Bertugas</div><div class="kpi-val">${lewat}</div></div>
        <div class="kpi-card"><div class="kpi-label">Kadar Ketepatan</div><div class="kpi-val">${peratus}%</div></div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Bil</th><th>Tarikh</th><th>Masa</th><th>Slot</th><th>Nama Guru</th><th>Kelas</th><th>Mata Pelajaran</th><th>Status</th><th>Catatan</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      ${officialAssemblyCount > 0 ? `<p style="font-size:9px;color:#334155;font-style:italic;margin-top:6px;">* Baris <strong>Perhimpunan Rasmi (Isnin 07:00–07:30)</strong> dimasukkan secara automatik sebagai <strong>Aktiviti Rasmi Sekolah</strong> (${officialAssemblyCount} sesi) dan dikecualikan daripada kiraan KPI Tepat Masa/Lewat guru.</p>` : ''}
      <div class="signs">
        <div>
          <div class="sig-title">Disediakan oleh:</div>
          <div class="sig-img-wrap">${sigPenyelarasSrc ? `<img src="${sigPenyelarasSrc}" class="sig-img sig-img-penyelaras" alt="Tandatangan Penyelaras" />` : ''}</div>
          <div class="sig-line">(PN. NORADILAH BINTI RIBUT)</div>
          <div class="sig-role">Penyelaras G-TEPAT</div>
          <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
        </div>
        <div>
          <div class="sig-title">Disemak oleh:</div>
          <div class="sig-img-wrap">${sigPkSrc ? `<img src="${sigPkSrc}" class="sig-img sig-img-pk" alt="Tandatangan PK Kurikulum" />` : ''}</div>
          <div class="sig-line">(PN. ${escapeHtml((settings.pk_pentadbiran || 'NURTITAH BINTI MEMBUAI').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase())})</div>
          <div class="sig-role">PK Kurikulum</div>
          <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
        </div>
        <div>
          <div class="sig-title">Disahkan oleh:</div>
          <div class="sig-img-wrap">${sigGbSrc ? `<img src="${sigGbSrc}" class="sig-img sig-img-gb" alt="Tandatangan Guru Besar" />` : ''}</div>
          <div class="sig-line">(EN. ${escapeHtml((settings.guru_besar || 'MOHD ZAHARI BIN TIBIN').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase())})</div>
          <div class="sig-role">Guru Besar</div>
          <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
        </div>
      </div>
    </body>
    </html>`;
    printHtmlDocument(html);
  };

  const loadImageAsDataUrl = async (url: string | null): Promise<string | null> => {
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
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('SEKOLAH KEBANGSAAN KEPAWA, BEAUFORT', 105, 16, { align: 'center' });
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('LAPORAN FORMAL PEMANTAUAN KEHADIRAN GURU KE KELAS (PdP) - SESI 2027', 105, 22, { align: 'center' });
    doc.setFontSize(9);
    doc.text(`Tarikh Cetakan: ${formattedDate}   |   Jumlah: ${total}   |   Tepat Masa: ${tepat}   |   Lewat: ${lewat}   |   Ketepatan: ${peratus}%`, 105, 29, { align: 'center' });

    let pdfSeq = 0;
    autoTable(doc, {
      startY: 35,
      head: [['Bil', 'Tarikh', 'Masa', 'Slot', 'Nama Guru', 'Kelas', 'Subjek', 'Status', 'Catatan']],
      body:
        reportRows.length > 0
          ? reportRows.map((r) => [
              r.isOfficialActivity ? 'RASMI' : String(++pdfSeq),
              r.tarikh,
              r.masa,
              formatSlotBadgeLabel(r.slotId),
              r.guru,
              r.kelas,
              r.subjek,
              r.status,
              r.catatan || '-'
            ])
          : [['-', '-', '-', '-', 'Tiada rekod kehadiran', '-', '-', '-', '-']],
      styles: { fontSize: 7.2, cellPadding: 2 },
      headStyles: { fillColor: [15, 23, 42] },
      didParseCell: (data) => {
        if (data.section === 'body' && reportRows[data.row.index]?.isOfficialActivity) {
          data.cell.styles.fillColor = [238, 242, 255];
          data.cell.styles.textColor = [30, 27, 75];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 120;
    const sigBaseY = finalY > 225 ? (doc.addPage(), 40) : finalY + 34;

    const [sigPenyelaras, sigPk, sigGb] = await Promise.all([
      loadImageAsDataUrl(resolveSignatureSrc('penyelaras', sigConfig, false)),
      loadImageAsDataUrl(resolveSignatureSrc('pk_kurikulum', sigConfig, false)),
      loadImageAsDataUrl(resolveSignatureSrc('guru_besar', sigConfig, false))
    ]);

    const cols = [
      {
        x: 14,
        label: 'Disediakan oleh:',
        img: sigPenyelaras,
        w: 39,
        h: 20.9,
        offsetX: 2.5,
        overlapY: 1.0,
        name: '(PN. NORADILAH BINTI RIBUT)',
        role: 'Penyelaras G-TEPAT'
      },
      {
        x: 78,
        label: 'Disemak oleh:',
        img: sigPk,
        w: 42,
        h: 19.2,
        offsetX: 1.5,
        overlapY: 1.2,
        name: `(PN. ${(settings.pk_pentadbiran || 'NURTITAH BINTI MEMBUAI').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()})`,
        role: 'PK Kurikulum'
      },
      {
        x: 142,
        label: 'Disahkan oleh:',
        img: sigGb,
        w: 31,
        h: 20.8,
        offsetX: 2.5,
        overlapY: 1.0,
        name: `(EN. ${(settings.guru_besar || 'MOHD ZAHARI BIN TIBIN').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()})`,
        role: 'Guru Besar'
      }
    ];

    cols.forEach((col) => {
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(col.label, col.x, sigBaseY - 25);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.45);
      doc.line(col.x, sigBaseY, col.x + 52, sigBaseY);
      if (col.img) {
        try {
          doc.addImage(col.img, 'PNG', col.x + col.offsetX, sigBaseY - col.h + col.overlapY, col.w, col.h);
        } catch {}
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(15, 23, 42);
      doc.text(col.name, col.x, sigBaseY + 4.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      doc.text(col.role, col.x, sigBaseY + 8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Sekolah Kebangsaan Kepawa', col.x, sigBaseY + 12.5);
    });

    doc.save(`Laporan_Formal_GTEPAT_SK_KEPAWA_${todayStr}.pdf`);
  };

  const handleExportCsv = () => {
    const csvCell = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = ['Bil,Tarikh,Masa,Slot,Nama Guru,Kelas,Mata Pelajaran,Status,Catatan'];
    let csvSeq = 0;
    reportRows.forEach((r) => {
      rows.push([
        r.isOfficialActivity ? 'RASMI' : ++csvSeq,
        r.tarikh,
        r.masa,
        formatSlotBadgeLabel(r.slotId),
        r.guru,
        r.kelas,
        r.subjek,
        r.status,
        r.catatan || '-'
      ].map(csvCell).join(','));
    });
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Laporan_Formal_G-TEPAT_SK_KEPAWA_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex justify-center p-2 sm:p-4 md:p-6 animate-fade-in print:p-0 print:bg-white">
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full flex flex-col border border-slate-200 overflow-hidden my-auto print:border-none print:shadow-none print:rounded-none print:my-0">
        
        {/* Modal Top Control Bar (Hidden when printing) */}
        <div className="no-print bg-slate-900 text-white p-4 px-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold-500/20 text-gold-400 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                Paparan Cetak Laporan Formal
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-400 text-slate-950 uppercase">
                  Rasmi KPM / SKK
                </span>
              </h3>
              <p className="text-xs text-slate-400">Format rasmi laporan pemantauan kehadiran PdP SK KEPAWA</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSigManagerOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-bold transition flex items-center gap-1.5 border border-amber-400/40 cursor-pointer"
              title="Urus mod tandatangan rasmi, lukis, muat naik atau kosong"
            >
              <PenTool className="w-3.5 h-3.5 text-amber-300" />
              <span>Urus Tandatangan</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1.5 border border-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Eksport CSV</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Muat Turun PDF</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-slate-950 text-xs font-black shadow-lg transition flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>CETAK LAPORAN SEKARANG</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Controls (Hidden in Print) */}
        <div className="no-print bg-slate-50 border-b border-slate-200 p-4 px-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-slate-600 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-kepawa-600" /> Tapis Data:
            </span>

            {/* Date filter */}
            <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shadow-sm">
              <button
                onClick={() => setDateFilter('today')}
                className={`px-3 py-1 rounded-md font-bold transition ${dateFilter === 'today' ? 'bg-kepawa-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Hari Ini
              </button>
              <button
                onClick={() => setDateFilter('week')}
                className={`px-3 py-1 rounded-md font-bold transition ${dateFilter === 'week' ? 'bg-kepawa-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'}`}
              >
                7 Hari
              </button>
              <button
                onClick={() => setDateFilter('month')}
                className={`px-3 py-1 rounded-md font-bold transition ${dateFilter === 'month' ? 'bg-kepawa-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Bulan Ini
              </button>
              <button
                onClick={() => setDateFilter('all')}
                className={`px-3 py-1 rounded-md font-bold transition ${dateFilter === 'all' ? 'bg-kepawa-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Semua
              </button>
            </div>

            {/* Class filter */}
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-semibold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-kepawa-500"
            >
              <option value="all">Semua Kelas</option>
              {uniqueClasses.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-semibold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-kepawa-500"
            >
              <option value="all">Semua Status</option>
              <option value="TEPAT MASA">Hanya Tepat Masa</option>
              <option value="LEWAT">Hanya Lewat / Catatan</option>
            </select>
          </div>

          <div className="text-slate-500 font-medium">
            Menunjukkan <strong className="text-slate-900 font-bold">{filteredRecords.length}</strong> daripada {records.length} rekod
          </div>
        </div>

        {/* ======================================================== */}
        {/* OFFICIAL PRINTABLE FORMAL REPORT SHEET                   */}
        {/* ======================================================== */}
        <div className="print-area p-6 sm:p-10 md:p-12 overflow-y-auto max-h-[75vh] print:max-h-none print:overflow-visible text-slate-900 font-serif leading-normal bg-white">
          
          {/* Official Letterhead (Kepala Surat Rasmi) */}
          <div className="border-b-4 border-double border-slate-900 pb-5 mb-6">
            <div className="flex items-center justify-between gap-6">
              {/* School Logo */}
              <div className="w-24 h-28 flex-shrink-0">
                <SchoolLogo className="w-full h-full" />
              </div>

              {/* Letterhead Text Header */}
              <div className="flex-grow text-center font-sans">
                <h4 className="text-xs font-bold uppercase tracking-widest text-slate-700">KEMENTERIAN PENDIDIKAN MALAYSIA</h4>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">JABATAN PENDIDIKAN NEGERI SABAH | PPD BEAUFORT</h4>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 uppercase mt-0.5">
                  SEKOLAH KEBANGSAAN KEPAWA
                </h1>
                <p className="text-[11px] text-slate-600 font-normal mt-0.5">
                  Peti Surat 367, 89808 Beaufort, Sabah | Kod Sekolah: <span className="font-bold font-mono">{settings.kod_sekolah === 'XBA0012' || !settings.kod_sekolah ? 'XBA6019' : settings.kod_sekolah}</span> | Emel: xba6019@moe.edu.my
                </p>
                <div className="mt-1 flex items-center justify-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  <span>“USAHA JAYA”</span> • <span>SISTEM G-TEPAT (GURU TEPAT, PDP HEBAT)</span>
                </div>
              </div>

              {/* QR Badge / Code */}
              <div className="w-20 text-center flex-shrink-0 font-sans hidden sm:block">
                <div className="border border-slate-300 rounded p-1 inline-block">
                  <img
                    src="https://api.qrserver.com/v1/create-qr-code/?size=70x70&data=SKK-GTEPAT-FORMAL-REPORT"
                    alt="Kod Rasmi"
                    className="w-16 h-16 mx-auto"
                  />
                  <span className="text-[9px] font-mono block text-slate-500 font-bold mt-0.5">DOKUMEN RASMI</span>
                </div>
              </div>
            </div>
          </div>

          {/* Reference Numbers and Date Metadata */}
          <div className="flex justify-between items-start text-xs font-sans text-slate-700 mb-6 pb-2 border-b border-slate-200">
            <div>
              <div className="flex gap-2">
                <span className="font-bold w-24">No. Rujukan:</span>
                <span className="font-mono">SKK/600-4/1/1/(2027/GTEPAT)</span>
              </div>
              <div className="flex gap-2">
                <span className="font-bold w-24">Kategori:</span>
                <span>Laporan Pengurusan & Pemantauan Kehadiran PdP Guru</span>
              </div>
            </div>
            <div className="text-right">
              <div className="flex gap-2 justify-end">
                <span className="font-bold">Tarikh Cetakan:</span>
                <span>{formattedDate}</span>
              </div>
              <div className="flex gap-2 justify-end">
                <span className="font-bold">Sesi Persekolahan:</span>
                <span className="font-bold">Tahun 2027</span>
              </div>
            </div>
          </div>

          {/* Document Title Header */}
          <div className="text-center my-6 font-sans">
            <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-slate-900 underline decoration-2 underline-offset-4">
              LAPORAN FORMAL PEMANTAUAN KEHADIRAN GURU KE KELAS (PdP)
            </h2>
            <p className="text-xs font-bold text-slate-600 mt-1 uppercase">
              SISTEM KEHADIRAN DIGITAL G-TEPAT SK KEPAWA
            </p>
          </div>

          {/* Executive Summary Box */}
          <div className="my-6 p-4 rounded-xl border-2 border-slate-800 bg-slate-50/70 font-sans">
            <h4 className="text-xs font-black uppercase text-slate-900 mb-3 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-kepawa-700" />
              1.0 RINGKASAN EKSEKUTIF & PETUNJUK PRESTASI UTAMA (KPI)
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-white p-3 rounded-lg border border-slate-300">
                <div className="text-[10px] uppercase font-bold text-slate-500">Jumlah Sesi PdP</div>
                <div className="text-xl font-black text-slate-900 mt-0.5">{total} Sesi</div>
              </div>

              <div className="bg-white p-3 rounded-lg border border-emerald-300">
                <div className="text-[10px] uppercase font-bold text-emerald-800">Tepat Masa (±{settings.toleransi_lewat_minit || 5} Min)</div>
                <div className="text-xl font-black text-emerald-700 mt-0.5">{tepat} Sesi</div>
              </div>

              <div className="bg-white p-3 rounded-lg border border-amber-300">
                <div className="text-[10px] uppercase font-bold text-amber-800">Lewat / Bertugas</div>
                <div className="text-xl font-black text-amber-700 mt-0.5">{lewat} Sesi</div>
              </div>

              <div className="bg-white p-3 rounded-lg border border-kepawa-300">
                <div className="text-[10px] uppercase font-bold text-kepawa-800">Kadar Ketepatan</div>
                <div className="text-xl font-black text-kepawa-700 mt-0.5">{peratus}%</div>
              </div>
            </div>

            <p className="text-[11px] text-slate-600 mt-3 italic leading-relaxed">
              * Nota: Jarak masa imbasan <strong>Tepat Masa</strong> ialah <strong>5 minit sebelum</strong> hingga <strong>{settings.toleransi_lewat_minit || 5} minit selepas</strong> waktu mula slot (contoh sesi 7.00 pagi: <strong>06:55 – 07:05 PG</strong>). Sasaran ketepatan sekolah ialah sekurang-kurangnya <strong>95.0%</strong>.
              {officialAssemblyCount > 0 && (
                <> Baris <strong>Perhimpunan Rasmi (Isnin 07:00–07:30)</strong> dipaparkan automatik sebagai <strong>Aktiviti Rasmi Sekolah</strong> ({officialAssemblyCount} sesi) dan dikecualikan daripada kiraan KPI guru.</>
              )}
            </p>
          </div>

          {/* Section 2: Detailed Records Tabulation Table */}
          <div className="my-6 font-sans">
            <h4 className="text-xs font-black uppercase text-slate-900 mb-2">
              2.0 JADUAL LOG PERINCIAN KEHADIRAN GURU MENGIKUT IMBASAN QR KELAS
            </h4>

            <div className="border border-slate-900 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold uppercase text-[10px]">
                    <th className="p-2 border-r border-slate-700 text-center w-9">BIL</th>
                    <th className="p-2 border-r border-slate-700 w-24">TARIKH</th>
                    <th className="p-2 border-r border-slate-700 w-20 text-center">MASA</th>
                    <th className="p-2 border-r border-slate-700 w-24 text-center">SLOT</th>
                    <th className="p-2 border-r border-slate-700">NAMA GURU</th>
                    <th className="p-2 border-r border-slate-700 w-24 text-center">KELAS</th>
                    <th className="p-2 border-r border-slate-700 w-28">MATA PELAJARAN</th>
                    <th className="p-2 border-r border-slate-700 w-24 text-center">STATUS</th>
                    <th className="p-2">CATATAN / JUSTIFIKASI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {reportRows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-6 text-center text-slate-500 italic">
                        Tiada rekod kehadiran ditemui bagi tapisan yang dipilih.
                      </td>
                    </tr>
                  ) : (
                    (() => {
                      let tableSeq = 0;
                      return reportRows.map((r) => {
                        if (r.isOfficialActivity) {
                          return (
                            <tr key={r.id} className="bg-indigo-50/80 text-indigo-950">
                              <td className="p-2 border-r border-slate-300 text-center font-black text-[9px] text-indigo-800">RASMI</td>
                              <td className="p-2 border-r border-slate-300 font-mono text-[10px] font-bold">{r.tarikh}</td>
                              <td className="p-2 border-r border-slate-300 font-mono text-center text-[10px] font-bold">{r.masa}</td>
                              <td className="p-2 border-r border-slate-300 font-mono text-center text-[10px] font-semibold text-indigo-800">
                                {formatSlotBadgeLabel(r.slotId)}
                              </td>
                              <td className="p-2 border-r border-slate-300 font-bold text-indigo-950">{r.guru}</td>
                              <td className="p-2 border-r border-slate-300 text-center font-extrabold text-indigo-900">{r.kelas}</td>
                              <td className="p-2 border-r border-slate-300 font-bold text-indigo-900">{r.subjek}</td>
                              <td className="p-2 border-r border-slate-300 text-center font-bold">
                                <span className="inline-block px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase bg-indigo-100 text-indigo-900 border border-indigo-300">
                                  {r.status}
                                </span>
                              </td>
                              <td className="p-2 text-indigo-900/90 italic text-[10px]">{r.catatan}</td>
                            </tr>
                          );
                        }
                        tableSeq += 1;
                        return (
                          <tr key={r.id} className={tableSeq % 2 === 1 ? 'bg-white' : 'bg-slate-50/80'}>
                            <td className="p-2 border-r border-slate-300 text-center font-bold">{tableSeq}</td>
                            <td className="p-2 border-r border-slate-300 font-mono text-[10px]">{r.tarikh}</td>
                            <td className="p-2 border-r border-slate-300 font-mono text-center text-[10px] font-bold">{r.masa}</td>
                            <td className="p-2 border-r border-slate-300 font-mono text-center text-[10px] font-semibold text-slate-700">
                              {formatSlotBadgeLabel(r.slotId)}
                            </td>
                            <td className="p-2 border-r border-slate-300 font-bold text-slate-900">{r.guru}</td>
                            <td className="p-2 border-r border-slate-300 text-center font-extrabold text-slate-800">{r.kelas}</td>
                            <td className="p-2 border-r border-slate-300 font-medium text-slate-700">{r.subjek}</td>
                            <td className="p-2 border-r border-slate-300 text-center font-bold">
                              <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                                r.status === 'TEPAT MASA' ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' : 'bg-amber-100 text-amber-900 border border-amber-300'
                              }`}>
                                {r.status}
                              </span>
                            </td>
                            <td className="p-2 text-slate-600 italic text-[10px]">{r.catatan || '-'}</td>
                          </tr>
                        );
                      });
                    })()
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: Summary by Subject */}
          <div className="my-6 font-sans">
            <h4 className="text-xs font-black uppercase text-slate-900 mb-2">
              3.0 ANALISIS MENGIKUT MATA PELAJARAN / PANITIA
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Object.entries(subjectSummary).map(([subjekName, stats]) => {
                const subjekPercent = stats.total > 0 ? Math.round((stats.tepat / stats.total) * 100) : 100;
                return (
                  <div key={subjekName} className="p-2.5 rounded-lg border border-slate-300 bg-white flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{subjekName}</div>
                      <div className="text-[10px] text-slate-500">{stats.total} Sesi PdP ({stats.tepat} Tepat, {stats.lewat} Lewat)</div>
                    </div>
                    <span className="font-extrabold text-sm text-slate-900">{subjekPercent}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 4: Administrator Acknowledgment & Verification */}
          <div className="my-6 p-4 rounded-xl border border-slate-300 bg-slate-50/50 font-sans text-xs">
            <h4 className="text-xs font-black uppercase text-slate-900 mb-1.5 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-slate-700" />
              4.0 PERAKUAN & ULASAN PENTADBIR
            </h4>
            <p className="text-slate-700 leading-relaxed text-[11px]">
              Laporan ini dijana secara automatik berasaskan log imbasan masa nyata Kod QR Bilik Darjah dalam aplikasi <strong>G-TEPAT SK KEPAWA</strong>. Rekod ini sah dan diperakukan bagi tujuan pemantauan keberadaan guru serta pelaporan pengurusan kurikulum sekolah 2027.
            </p>
          </div>

          {/* Triple Official Signature Area (Clean Format Without Stamp) */}
          <div className="mt-10 pt-4 font-sans text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-slate-900">
              {/* 1. Penyelaras (Disediakan oleh) */}
              <div>
                <p className="font-medium text-xs text-slate-600 mb-1">Disediakan oleh:</p>
                <div className="h-[80px] flex items-end justify-start pl-3 -mb-[5px]">
                  {previewPenyelarasSig && (
                    <img
                      src={previewPenyelarasSig}
                      alt="Tandatangan Penyelaras"
                      className="h-[76px] w-auto max-w-[180px] object-contain object-left-bottom"
                    />
                  )}
                </div>
                <div className="w-[90%] max-w-[230px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                  <p className="font-extrabold uppercase text-[11px] text-slate-900">(PN. NORADILAH BINTI RIBUT)</p>
                  <p className="text-[11px] text-slate-700 font-medium">Penyelaras G-TEPAT</p>
                  <p className="text-[11px] text-slate-500">Sekolah Kebangsaan Kepawa</p>
                </div>
              </div>

              {/* 2. Disemak oleh (PK Kurikulum) */}
              <div>
                <p className="font-medium text-xs text-slate-600 mb-1">Disemak oleh:</p>
                <div className="h-[80px] flex items-end justify-start pl-2 -mb-[7px]">
                  {previewPkSig && (
                    <img
                      src={previewPkSig}
                      alt="Tandatangan PK Kurikulum"
                      className="h-[74px] w-auto max-w-[190px] object-contain object-left-bottom"
                    />
                  )}
                </div>
                <div className="w-[90%] max-w-[230px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                  <p className="font-extrabold uppercase text-[11px] text-slate-900">
                    (PN. {(settings.pk_pentadbiran || 'NURTITAH BINTI MEMBUAI').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()})
                  </p>
                  <p className="text-[11px] text-slate-700 font-medium">PK Kurikulum</p>
                  <p className="text-[11px] text-slate-500">Sekolah Kebangsaan Kepawa</p>
                </div>
              </div>

              {/* 3. Disahkan oleh (Guru Besar) */}
              <div>
                <p className="font-medium text-xs text-slate-600 mb-1">Disahkan oleh:</p>
                <div className="h-[80px] flex items-end justify-start pl-3 -mb-[5px]">
                  {previewGbSig && (
                    <img
                      src={previewGbSig}
                      alt="Tandatangan Guru Besar"
                      className="h-[76px] w-auto max-w-[175px] object-contain object-left-bottom"
                    />
                  )}
                </div>
                <div className="w-[90%] max-w-[230px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                  <p className="font-extrabold uppercase text-[11px] text-slate-900">
                    (EN. {(settings.guru_besar || 'MOHD ZAHARI BIN TIBIN').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()})
                  </p>
                  <p className="text-[11px] text-slate-700 font-medium">Guru Besar</p>
                  <p className="text-[11px] text-slate-500">Sekolah Kebangsaan Kepawa</p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer watermark & page count */}
          <div className="mt-8 pt-3 border-t border-slate-200 text-center font-sans text-[10px] text-slate-400 flex items-center justify-between">
            <span>Sistem Pengurusan Kehadiran Guru PdP G-TEPAT © 2027 SK KEPAWA</span>
            <span className="font-mono">Mukasurat 1 / 1</span>
            <span>Dicetak Pada: {new Date().toLocaleTimeString('ms-MY')}</span>
          </div>

        </div>

      </div>

      <SignatureManagerModal
        isOpen={isSigManagerOpen}
        onClose={() => setIsSigManagerOpen(false)}
        settings={settings}
        onShowToast={onShowToast || (() => {})}
        onSaved={(updated) => setSigConfig(updated)}
      />
    </div>
  );
};
