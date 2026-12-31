import React, { useState, useEffect } from 'react';
import { AttendanceRecord, SystemSettings } from '../types';
import { SchoolLogo, getSchoolLogoPngDataUrl } from './SchoolLogo';
import { QrCodeRenderer } from './QrCodeRenderer';
import { Printer, Download, Filter, X, Building2, UserCheck, FileText, PenTool } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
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
  const [isExportingPdf, setIsExportingPdf] = useState(false);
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

  const schoolCode = settings.kod_sekolah === 'XBA0012' || !settings.kod_sekolah ? 'XBA6019' : settings.kod_sekolah;
  const lateTolerance = settings.toleransi_lewat_minit || 5;
  const pkNameDisplay = `PN. ${(settings.pk_pentadbiran || 'NURTITAH BINTI MEMBUAI').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()}`;
  const gbNameDisplay = `EN. ${(settings.guru_besar || 'MOHD ZAHARI BIN TIBIN').replace(/^(PN\.?|EN\.?)\s+/i, '').toUpperCase()}`;
  const reportQrData = 'SKK-GTEPAT-FORMAL-REPORT';

  const detectImageFormat = (dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' => {
    if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
    if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
    return 'PNG';
  };

  const generateReportQrDataUrl = async (size = 240): Promise<string | null> => {
    try {
      return await QRCode.toDataURL(reportQrData, {
        width: size,
        margin: 1,
        color: { dark: '#0f172a', light: '#ffffff' },
        errorCorrectionLevel: 'M'
      });
    } catch {
      return null;
    }
  };

  const handlePrint = async () => {
    const [logoDataUrl, qrDataUrl] = await Promise.all([
      getSchoolLogoPngDataUrl('formal-report-school-logo'),
      generateReportQrDataUrl(180)
    ]);
    const sigPenyelarasSrc = resolveSignatureSrc('penyelaras', sigConfig, true);
    const sigPkSrc = resolveSignatureSrc('pk_kurikulum', sigConfig, true);
    const sigGbSrc = resolveSignatureSrc('guru_besar', sigConfig, true);
    const printTimeStr = new Date().toLocaleTimeString('ms-MY');

    let realSeq = 0;
    const rowsHtml = reportRows.length === 0
      ? `<tr><td colspan="9" style="text-align:center;padding:18px;color:#64748b;font-style:italic;">Tiada rekod kehadiran ditemui bagi tapisan yang dipilih.</td></tr>`
      : reportRows
          .map((r) => {
            if (r.isOfficialActivity) {
              return `
          <tr class="row-official">
            <td style="text-align:center;font-weight:900;font-size:8px;color:#3730a3;">RASMI</td>
            <td style="font-family:ui-monospace,monospace;font-weight:700;font-size:9px;">${escapeHtml(r.tarikh)}</td>
            <td style="font-family:ui-monospace,monospace;text-align:center;font-weight:700;font-size:9px;">${escapeHtml(r.masa)}</td>
            <td style="font-family:ui-monospace,monospace;text-align:center;font-size:8.5px;color:#3730a3;font-weight:700;">${escapeHtml(formatSlotBadgeLabel(r.slotId, r.kelas))}</td>
            <td style="font-weight:700;color:#1e1b4b;">${escapeHtml(r.guru)}</td>
            <td style="text-align:center;font-weight:800;color:#312e81;">${escapeHtml(r.kelas)}</td>
            <td style="font-weight:700;color:#312e81;">${escapeHtml(r.subjek)}</td>
            <td style="text-align:center;"><span class="pill pill-official">${escapeHtml(r.status)}</span></td>
            <td style="font-style:italic;font-size:8.5px;color:#312e81;">${escapeHtml(r.catatan)}</td>
          </tr>
        `;
            }
            realSeq += 1;
            const statusClass = r.status === 'TEPAT MASA' ? 'pill-ontime' : 'pill-late';
            return `
          <tr class="${realSeq % 2 === 1 ? 'row-odd' : 'row-even'}">
            <td style="text-align:center;font-weight:700;">${realSeq}</td>
            <td style="font-family:ui-monospace,monospace;font-size:9px;">${escapeHtml(r.tarikh)}</td>
            <td style="font-family:ui-monospace,monospace;text-align:center;font-weight:700;font-size:9px;">${escapeHtml(r.masa)}</td>
            <td style="font-family:ui-monospace,monospace;text-align:center;font-size:8.5px;color:#334155;">${escapeHtml(formatSlotBadgeLabel(r.slotId, r.kelas))}</td>
            <td style="font-weight:700;color:#0f172a;">${escapeHtml(r.guru)}</td>
            <td style="text-align:center;font-weight:800;color:#1e293b;">${escapeHtml(r.kelas)}</td>
            <td style="color:#334155;">${escapeHtml(r.subjek)}</td>
            <td style="text-align:center;"><span class="pill ${statusClass}">${escapeHtml(r.status)}</span></td>
            <td style="font-style:italic;font-size:8.5px;color:#475569;">${escapeHtml(r.catatan || '-')}</td>
          </tr>
        `;
          })
          .join('');

    const subjectEntries = Object.entries(subjectSummary);
    const subjectSummaryHtml =
      subjectEntries.length > 0
        ? `<div class="subj-grid">
            ${subjectEntries
              .map(([subjekName, stats]) => {
                const subjekPercent = stats.total > 0 ? Math.round((stats.tepat / stats.total) * 100) : 100;
                return `<div class="subj-card">
                  <div>
                    <div class="subj-name">${escapeHtml(subjekName)}</div>
                    <div class="subj-meta">${stats.total} Sesi PdP (${stats.tepat} Tepat, ${stats.lewat} Lewat)</div>
                  </div>
                  <div class="subj-pct">${subjekPercent}%</div>
                </div>`;
              })
              .join('')}
          </div>`
        : `<div class="subj-empty">Tiada rekod imbasan guru untuk analisis mengikut mata pelajaran bagi tapisan ini.</div>`;

    const html = `<!DOCTYPE html>
    <html lang="ms">
    <head>
      <meta charset="utf-8" />
      <title>Laporan Formal Kehadiran PdP SK KEPAWA</title>
      <style>
        @page { size: A4 portrait; margin: 12mm; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        body { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #0f172a; margin: 0; font-size: 10px; line-height: 1.38; background: #fff; }
        .letterhead { display: flex; align-items: center; justify-content: space-between; gap: 14px; border-bottom: 4px double #0f172a; padding-bottom: 12px; margin-bottom: 12px; }
        .logo { width: 64px; height: 74px; object-fit: contain; flex-shrink: 0; }
        .logo-badge { width: 58px; height: 58px; border-radius: 12px; background: #0f172a; color: #fbbf24; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 16px; flex-shrink: 0; }
        .lh-center { text-align: center; flex: 1; }
        .lh-kpm { margin: 0; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.14em; color: #334155; }
        .lh-jpn { margin: 1px 0 0; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #1e293b; }
        .lh-school { margin: 2px 0; font-size: 18px; font-weight: 900; letter-spacing: 0.02em; color: #020617; text-transform: uppercase; }
        .lh-addr { margin: 1px 0 0; font-size: 8.8px; color: #475569; }
        .lh-motto { margin: 4px 0 0; font-size: 8px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.12em; }
        .qr-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 4px; text-align: center; flex-shrink: 0; background: #fff; }
        .qr-box img { width: 52px; height: 52px; display: block; margin: 0 auto; }
        .qr-box span { display: block; font-family: ui-monospace, monospace; font-size: 6.5px; font-weight: 800; color: #475569; margin-top: 2px; letter-spacing: 0.04em; }
        .meta { display: flex; justify-content: space-between; align-items: flex-start; font-size: 9px; color: #334155; border-bottom: 1px solid #cbd5e1; padding-bottom: 7px; margin-bottom: 14px; }
        .meta-row { display: flex; gap: 6px; margin-bottom: 2px; }
        .meta-label { font-weight: 800; min-width: 78px; color: #0f172a; }
        .meta-right { text-align: right; }
        .title { text-align: center; margin: 12px 0 14px; }
        .title h2 { margin: 0; font-size: 13.5px; font-weight: 900; text-transform: uppercase; text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 2px; letter-spacing: 0.02em; color: #0f172a; }
        .title p { margin: 4px 0 0; font-size: 9px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.04em; }
        .sec-box { border: 1.8px solid #1e293b; border-radius: 10px; background: #f8fafc; padding: 11px 12px; margin-bottom: 14px; break-inside: avoid; }
        .sec-title { margin: 0 0 8px; font-size: 9.5px; font-weight: 900; text-transform: uppercase; color: #0f172a; letter-spacing: 0.02em; }
        .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
        .kpi-card { background: #fff; border-radius: 8px; padding: 8px 6px; text-align: center; border: 1px solid #cbd5e1; }
        .kpi-card.kpi-green { border-color: #6ee7b7; }
        .kpi-card.kpi-amber { border-color: #fcd34d; }
        .kpi-card.kpi-maroon { border-color: #9f1239; }
        .kpi-label { font-size: 7.5px; font-weight: 800; text-transform: uppercase; color: #64748b; }
        .kpi-green .kpi-label { color: #065f46; }
        .kpi-amber .kpi-label { color: #92400e; }
        .kpi-maroon .kpi-label { color: #881337; }
        .kpi-val { font-size: 15px; font-weight: 900; margin-top: 2px; color: #0f172a; }
        .kpi-green .kpi-val { color: #047857; }
        .kpi-amber .kpi-val { color: #b45309; }
        .kpi-maroon .kpi-val { color: #881337; }
        .kpi-note { margin: 8px 0 0; font-size: 8.2px; color: #475569; font-style: italic; line-height: 1.4; }
        .table-wrap { border: 1px solid #0f172a; border-radius: 8px; overflow: hidden; margin-bottom: 14px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border-right: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; padding: 5px 6px; font-size: 8.8px; vertical-align: top; }
        th:last-child, td:last-child { border-right: none; }
        tbody tr:last-child td { border-bottom: none; }
        th { background: #0f172a; color: #fff; text-transform: uppercase; font-size: 7.8px; font-weight: 800; border-right-color: #334155; border-bottom-color: #0f172a; letter-spacing: 0.02em; }
        .row-odd { background: #fff; }
        .row-even { background: #f8fafc; }
        .row-official { background: #eef2ff; }
        .pill { display: inline-block; padding: 2px 5px; border-radius: 4px; font-size: 7px; font-weight: 900; text-transform: uppercase; line-height: 1.15; }
        .pill-ontime { background: #d1fae5; color: #064e3b; border: 1px solid #6ee7b7; }
        .pill-late { background: #fef3c7; color: #78350f; border: 1px solid #fcd34d; }
        .pill-official { background: #e0e7ff; color: #312e81; border: 1px solid #a5b4fc; }
        .subj-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 14px; }
        .subj-card { border: 1px solid #cbd5e1; border-radius: 8px; background: #fff; padding: 7px 9px; display: flex; align-items: center; justify-content: space-between; break-inside: avoid; }
        .subj-name { font-weight: 800; font-size: 9px; color: #0f172a; }
        .subj-meta { font-size: 7.6px; color: #64748b; margin-top: 1px; }
        .subj-pct { font-size: 12px; font-weight: 900; color: #0f172a; }
        .subj-empty { border: 1px dashed #cbd5e1; border-radius: 8px; padding: 10px; font-size: 8.5px; color: #64748b; font-style: italic; margin-bottom: 14px; }
        .verify-box { border: 1px solid #cbd5e1; border-radius: 10px; background: #f8fafc; padding: 10px 12px; margin-bottom: 22px; break-inside: avoid; }
        .verify-box p { margin: 0; font-size: 8.8px; color: #334155; line-height: 1.45; }
        .signs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; margin-top: 22px; break-inside: avoid; font-size: 9.2px; }
        .sig-col { display: flex; flex-direction: column; align-items: flex-start; }
        .sig-title { font-weight: 500; color: #475569; margin-bottom: 2px; }
        .sig-img-wrap { width: 100%; max-width: 190px; height: 56px; display: flex; align-items: flex-end; justify-content: flex-start; padding-left: 8px; margin-bottom: -5px; position: relative; z-index: 2; }
        .sig-wrap-pk { padding-left: 6px; margin-bottom: -6px; }
        .sig-wrap-gb { padding-left: 21px; margin-bottom: -7px; }
        .sig-img { width: auto; object-fit: contain; object-position: left bottom; }
        .sig-img-penyelaras { height: 53px; max-width: 126px; }
        .sig-img-pk { height: 51px; max-width: 132px; }
        .sig-img-gb { height: 53px; max-width: 122px; }
        .sig-line { width: 100%; max-width: 190px; border-top: 1.4px solid #0f172a; padding-top: 4px; font-weight: 800; text-transform: uppercase; font-size: 8.8px; color: #0f172a; }
        .sig-role { color: #334155; font-weight: 600; font-size: 8.3px; margin-top: 1px; }
        .sig-school { color: #64748b; font-size: 8px; margin-top: 1px; }
        .footer { margin-top: 24px; padding-top: 6px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 7.8px; color: #64748b; }
      </style>
    </head>
    <body>
      <div class="letterhead">
        ${logoDataUrl ? `<img src="${logoDataUrl}" class="logo" alt="Logo SK Kepawa" />` : `<div class="logo-badge">SKK</div>`}
        <div class="lh-center">
          <div class="lh-kpm">KEMENTERIAN PENDIDIKAN MALAYSIA</div>
          <div class="lh-jpn">JABATAN PENDIDIKAN NEGERI SABAH | PPD BEAUFORT</div>
          <div class="lh-school">SEKOLAH KEBANGSAAN KEPAWA</div>
          <div class="lh-addr">Peti Surat 367, 89808 Beaufort, Sabah | Kod Sekolah: <strong>${escapeHtml(schoolCode)}</strong> | Emel: xba6019@moe.edu.my</div>
          <div class="lh-motto">“USAHA JAYA” &bull; SISTEM G-TEPAT (GURU TEPAT, PDP HEBAT)</div>
        </div>
        ${qrDataUrl ? `<div class="qr-box"><img src="${qrDataUrl}" alt="Kod Rasmi" /><span>DOKUMEN RASMI</span></div>` : ''}
      </div>

      <div class="meta">
        <div>
          <div class="meta-row"><span class="meta-label">No. Rujukan:</span><span style="font-family:ui-monospace,monospace;">SKK/600-4/1/1/(2027/GTEPAT)</span></div>
          <div class="meta-row"><span class="meta-label">Kategori:</span><span>Laporan Pengurusan &amp; Pemantauan Kehadiran PdP Guru</span></div>
        </div>
        <div class="meta-right">
          <div><strong>Tarikh Cetakan:</strong> ${escapeHtml(formattedDate)}</div>
          <div><strong>Sesi Persekolahan:</strong> <strong>Tahun 2027</strong></div>
        </div>
      </div>

      <div class="title">
        <h2>LAPORAN FORMAL PEMANTAUAN KEHADIRAN GURU KE KELAS (PdP)</h2>
        <p>SISTEM KEHADIRAN DIGITAL G-TEPAT SK KEPAWA</p>
      </div>

      <div class="sec-box">
        <div class="sec-title">1.0 RINGKASAN EKSEKUTIF &amp; PETUNJUK PRESTASI UTAMA (KPI)</div>
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-label">Jumlah Sesi PdP</div><div class="kpi-val">${total} Sesi</div></div>
          <div class="kpi-card kpi-green"><div class="kpi-label">Tepat Masa (±${lateTolerance} Min)</div><div class="kpi-val">${tepat} Sesi</div></div>
          <div class="kpi-card kpi-amber"><div class="kpi-label">Lewat / Bertugas</div><div class="kpi-val">${lewat} Sesi</div></div>
          <div class="kpi-card kpi-maroon"><div class="kpi-label">Kadar Ketepatan</div><div class="kpi-val">${peratus}%</div></div>
        </div>
        <p class="kpi-note">
          * Nota: Jarak masa imbasan <strong>Tepat Masa</strong> ialah <strong>5 minit sebelum</strong> hingga <strong>${lateTolerance} minit selepas</strong> waktu mula slot (contoh sesi 7.00 pagi: <strong>06:55 – 07:05 PG</strong>). Sasaran ketepatan sekolah ialah sekurang-kurangnya <strong>95.0%</strong>.${officialAssemblyCount > 0 ? ` Baris <strong>Perhimpunan Rasmi (Isnin 07:00–07:30)</strong> dipaparkan automatik sebagai <strong>Aktiviti Rasmi Sekolah</strong> (${officialAssemblyCount} sesi) dan dikecualikan daripada kiraan KPI guru.` : ''}
        </p>
      </div>

      <div class="sec-title">2.0 JADUAL LOG PERINCIAN KEHADIRAN GURU MENGIKUT IMBASAN QR KELAS</div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th style="width:6%;text-align:center;">Bil</th>
              <th style="width:10%;">Tarikh</th>
              <th style="width:9%;text-align:center;">Masa</th>
              <th style="width:11%;text-align:center;">Slot</th>
              <th style="width:16%;">Nama Guru</th>
              <th style="width:9%;text-align:center;">Kelas</th>
              <th style="width:12%;">Mata Pelajaran</th>
              <th style="width:11%;text-align:center;">Status</th>
              <th>Catatan / Justifikasi</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>

      <div class="sec-title">3.0 ANALISIS MENGIKUT MATA PELAJARAN / PANITIA</div>
      ${subjectSummaryHtml}

      <div class="verify-box">
        <div class="sec-title" style="margin-bottom:4px;">4.0 PERAKUAN &amp; ULASAN PENTADBIR</div>
        <p>Laporan ini dijana secara automatik berasaskan log imbasan masa nyata Kod QR Bilik Darjah dalam aplikasi <strong>G-TEPAT SK KEPAWA</strong>. Rekod ini sah dan diperakukan bagi tujuan pemantauan keberadaan guru serta pelaporan pengurusan kurikulum sekolah 2027.</p>
      </div>

      <div class="signs">
        <div class="sig-col">
          <div class="sig-title">Disediakan oleh:</div>
          <div class="sig-img-wrap">${sigPenyelarasSrc ? `<img src="${sigPenyelarasSrc}" class="sig-img sig-img-penyelaras" alt="Tandatangan Penyelaras" />` : ''}</div>
          <div class="sig-line">(PN. NORADILAH BINTI RIBUT)</div>
          <div class="sig-role">Penyelaras G-TEPAT</div>
          <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
        </div>
        <div class="sig-col">
          <div class="sig-title">Disemak oleh:</div>
          <div class="sig-img-wrap sig-wrap-pk">${sigPkSrc ? `<img src="${sigPkSrc}" class="sig-img sig-img-pk" alt="Tandatangan PK Kurikulum" />` : ''}</div>
          <div class="sig-line">(${escapeHtml(pkNameDisplay)})</div>
          <div class="sig-role">PK Kurikulum</div>
          <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
        </div>
        <div class="sig-col">
          <div class="sig-title">Disahkan oleh:</div>
          <div class="sig-img-wrap sig-wrap-gb">${sigGbSrc ? `<img src="${sigGbSrc}" class="sig-img sig-img-gb" alt="Tandatangan Guru Besar" />` : ''}</div>
          <div class="sig-line">(${escapeHtml(gbNameDisplay)})</div>
          <div class="sig-role">Guru Besar</div>
          <div class="sig-school">Sekolah Kebangsaan Kepawa</div>
        </div>
      </div>

      <div class="footer">
        <span>Sistem Pengurusan Kehadiran Guru PdP G-TEPAT &copy; 2027 SK KEPAWA</span>
        <span style="font-family:ui-monospace,monospace;">Mukasurat 1 / 1</span>
        <span>Dicetak Pada: ${escapeHtml(printTimeStr)}</span>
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
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = 210;
      const pageH = 297;
      const marginX = 12;
      const contentW = pageW - marginX * 2; // 186mm
      const printTimeStr = new Date().toLocaleTimeString('ms-MY');

      const [logoDataUrl, qrDataUrl, sigPenyelaras, sigPk, sigGb] = await Promise.all([
        getSchoolLogoPngDataUrl('formal-report-school-logo'),
        generateReportQrDataUrl(220),
        loadImageAsDataUrl(resolveSignatureSrc('penyelaras', sigConfig, false)),
        loadImageAsDataUrl(resolveSignatureSrc('pk_kurikulum', sigConfig, false)),
        loadImageAsDataUrl(resolveSignatureSrc('guru_besar', sigConfig, false))
      ]);

      // ===== LETTERHEAD (KEPALA SURAT RASMI) =====
      if (logoDataUrl) {
        try {
          doc.addImage(logoDataUrl, detectImageFormat(logoDataUrl), marginX, 11, 20, 23.2);
        } catch {
          // skip logo if image invalid
        }
      }

      if (qrDataUrl) {
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.roundedRect(pageW - marginX - 19, 11, 19, 23, 1.2, 1.2, 'S');
        try {
          doc.addImage(qrDataUrl, 'PNG', pageW - marginX - 17.5, 12.2, 16, 16);
        } catch {}
        doc.setFont('courier', 'bold');
        doc.setFontSize(4.7);
        doc.setTextColor(71, 85, 105);
        doc.text('DOKUMEN RASMI', pageW - marginX - 9.5, 31.6, { align: 'center' });
      }

      // Center Letterhead Text
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(51, 65, 85);
      doc.text('KEMENTERIAN PENDIDIKAN MALAYSIA', pageW / 2, 15.2, { align: 'center' });
      doc.setFontSize(7.4);
      doc.setTextColor(30, 41, 59);
      doc.text('JABATAN PENDIDIKAN NEGERI SABAH  |  PPD BEAUFORT', pageW / 2, 19.3, { align: 'center' });
      doc.setFontSize(14.5);
      doc.setTextColor(2, 6, 23);
      doc.text('SEKOLAH KEBANGSAAN KEPAWA', pageW / 2, 25.4, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.9);
      doc.setTextColor(71, 85, 105);
      doc.text(`Peti Surat 367, 89808 Beaufort, Sabah  |  Kod Sekolah: ${schoolCode}  |  Emel: xba6019@moe.edu.my`, pageW / 2, 29.8, { align: 'center' });
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.4);
      doc.setTextColor(100, 116, 139);
      doc.text('"USAHA JAYA"   •   SISTEM G-TEPAT (GURU TEPAT, PDP HEBAT)', pageW / 2, 33.4, { align: 'center' });

      // Double horizontal border
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.75);
      doc.line(marginX, 37.2, pageW - marginX, 37.2);
      doc.setLineWidth(0.28);
      doc.line(marginX, 38.6, pageW - marginX, 38.6);

      // ===== METADATA ROW =====
      doc.setFontSize(7.4);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('No. Rujukan:', marginX, 43.2);
      doc.setFont('courier', 'normal');
      doc.setTextColor(51, 65, 85);
      doc.text('SKK/600-4/1/1/(2027/GTEPAT)', marginX + 19, 43.2);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('Kategori:', marginX, 47.2);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      doc.text('Laporan Pengurusan & Pemantauan Kehadiran PdP Guru', marginX + 19, 47.2);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`Tarikh Cetakan: ${formattedDate}`, pageW - marginX, 43.2, { align: 'right' });
      doc.text('Sesi Persekolahan: Tahun 2027', pageW - marginX, 47.2, { align: 'right' });

      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.line(marginX, 49.8, pageW - marginX, 49.8);

      // ===== DOCUMENT TITLE =====
      const titleText = 'LAPORAN FORMAL PEMANTAUAN KEHADIRAN GURU KE KELAS (PdP)';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.6);
      doc.setTextColor(15, 23, 42);
      doc.text(titleText, pageW / 2, 56.8, { align: 'center' });
      const titleWidth = doc.getTextWidth(titleText);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.45);
      doc.line((pageW - titleWidth) / 2, 58.1, (pageW + titleWidth) / 2, 58.1);

      doc.setFontSize(7.4);
      doc.setTextColor(71, 85, 105);
      doc.text('SISTEM KEHADIRAN DIGITAL G-TEPAT SK KEPAWA', pageW / 2, 62.2, { align: 'center' });

      // ===== 1.0 RINGKASAN EKSEKUTIF & KPI =====
      const noteText = `* Nota: Jarak masa imbasan Tepat Masa ialah 5 minit sebelum hingga ${lateTolerance} minit selepas waktu mula slot (contoh sesi 7.00 pagi: 06:55 - 07:05 PG). Sasaran ketepatan sekolah ialah sekurang-kurangnya 95.0%.${
        officialAssemblyCount > 0
          ? ` Baris Perhimpunan Rasmi (Isnin 07:00-07:30) dipaparkan automatik sebagai Aktiviti Rasmi Sekolah (${officialAssemblyCount} sesi) dan dikecualikan daripada kiraan KPI guru.`
          : ''
      }`;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(6.5);
      const wrappedNote = doc.splitTextToSize(noteText, contentW - 8);
      const noteH = wrappedNote.length * 3.1;
      const sec1Y = 66.5;
      const sec1H = 26.5 + noteH;

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.45);
      doc.roundedRect(marginX, sec1Y, contentW, sec1H, 2.2, 2.2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(15, 23, 42);
      doc.text('1.0  RINGKASAN EKSEKUTIF & PETUNJUK PRESTASI UTAMA (KPI)', marginX + 4, sec1Y + 5.8);

      const kpiGap = 2.8;
      const kpiW = (contentW - 8 - kpiGap * 3) / 4;
      const kpiY = sec1Y + 8.4;
      const kpiH = 14.2;

      const kpiCards: Array<{
        label: string;
        value: string;
        border: [number, number, number];
        labelColor: [number, number, number];
        valueColor: [number, number, number];
      }> = [
        {
          label: 'JUMLAH SESI PdP',
          value: `${total} Sesi`,
          border: [203, 213, 225],
          labelColor: [100, 116, 139],
          valueColor: [15, 23, 42]
        },
        {
          label: `TEPAT MASA (±${lateTolerance} MIN)`,
          value: `${tepat} Sesi`,
          border: [110, 231, 183],
          labelColor: [6, 95, 70],
          valueColor: [4, 120, 87]
        },
        {
          label: 'LEWAT / BERTUGAS',
          value: `${lewat} Sesi`,
          border: [252, 211, 77],
          labelColor: [146, 64, 14],
          valueColor: [180, 83, 9]
        },
        {
          label: 'KADAR KETEPATAN',
          value: `${peratus}%`,
          border: [159, 18, 57],
          labelColor: [136, 19, 55],
          valueColor: [136, 19, 55]
        }
      ];

      kpiCards.forEach((card, i) => {
        const cx = marginX + 4 + i * (kpiW + kpiGap);
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(card.border[0], card.border[1], card.border[2]);
        doc.setLineWidth(0.35);
        doc.roundedRect(cx, kpiY, kpiW, kpiH, 1.6, 1.6, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.7);
        doc.setTextColor(card.labelColor[0], card.labelColor[1], card.labelColor[2]);
        doc.text(card.label, cx + kpiW / 2, kpiY + 4.8, { align: 'center' });

        doc.setFontSize(12.2);
        doc.setTextColor(card.valueColor[0], card.valueColor[1], card.valueColor[2]);
        doc.text(card.value, cx + kpiW / 2, kpiY + 11.2, { align: 'center' });
      });

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(6.5);
      doc.setTextColor(71, 85, 105);
      doc.text(wrappedNote, marginX + 4, kpiY + kpiH + 4.2);

      // ===== 2.0 JADUAL LOG PERINCIAN KEHADIRAN =====
      const sec2TitleY = sec1Y + sec1H + 7;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(15, 23, 42);
      doc.text('2.0  JADUAL LOG PERINCIAN KEHADIRAN GURU MENGIKUT IMBASAN QR KELAS', marginX, sec2TitleY);

      let pdfSeq = 0;
      autoTable(doc, {
        startY: sec2TitleY + 2.5,
        margin: { left: marginX, right: marginX, bottom: 18 },
        head: [['BIL', 'TARIKH', 'MASA', 'SLOT', 'NAMA GURU', 'KELAS', 'MATA PELAJARAN', 'STATUS', 'CATATAN / JUSTIFIKASI']],
        body:
          reportRows.length > 0
            ? reportRows.map((r) => [
                r.isOfficialActivity ? 'RASMI' : String(++pdfSeq),
                r.tarikh,
                r.masa,
                formatSlotBadgeLabel(r.slotId, r.kelas),
                r.guru,
                r.kelas,
                r.subjek,
                r.status,
                r.catatan || '-'
              ])
            : [['-', '-', '-', '-', 'Tiada rekod kehadiran ditemui bagi tapisan yang dipilih.', '-', '-', '-', '-']],
        theme: 'grid',
        styles: {
          fontSize: 6.4,
          cellPadding: 2,
          lineColor: [203, 213, 225],
          lineWidth: 0.2,
          textColor: [30, 41, 59],
          valign: 'middle'
        },
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
          fontSize: 6.1,
          fontStyle: 'bold',
          halign: 'center',
          lineColor: [51, 65, 85]
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        columnStyles: {
          0: { cellWidth: 11, halign: 'center', fontStyle: 'bold' },
          1: { cellWidth: 17, halign: 'center', font: 'courier' },
          2: { cellWidth: 16.5, halign: 'center', font: 'courier', fontStyle: 'bold' },
          3: { cellWidth: 20, halign: 'center', font: 'courier' },
          4: { cellWidth: 29, fontStyle: 'bold' },
          5: { cellWidth: 17.5, halign: 'center', fontStyle: 'bold' },
          6: { cellWidth: 22 },
          7: { cellWidth: 19, halign: 'center', fontStyle: 'bold', fontSize: 5.7 },
          8: { cellWidth: 34, fontStyle: 'italic', fontSize: 5.9, textColor: [71, 85, 105] }
        },
        didParseCell: (data) => {
          if (data.section === 'body') {
            const rowItem = reportRows[data.row.index];
            if (rowItem?.isOfficialActivity) {
              data.cell.styles.fillColor = [238, 242, 255];
              data.cell.styles.textColor = [30, 27, 75];
              if (data.column.index === 0 || data.column.index === 4 || data.column.index === 5 || data.column.index === 6 || data.column.index === 7) {
                data.cell.styles.fontStyle = 'bold';
              }
            } else if (data.column.index === 7 && rowItem) {
              if (rowItem.status === 'TEPAT MASA') {
                data.cell.styles.fillColor = [209, 250, 229];
                data.cell.styles.textColor = [6, 78, 59];
              } else {
                data.cell.styles.fillColor = [254, 243, 199];
                data.cell.styles.textColor = [120, 53, 15];
              }
            }
          }
        }
      });

      let cursorY = ((doc as any).lastAutoTable?.finalY || 120) + 8;

      const ensureSpace = (neededH: number) => {
        if (cursorY + neededH > pageH - 18) {
          doc.addPage();
          cursorY = 16;
        }
      };

      // ===== 3.0 ANALISIS MENGIKUT MATA PELAJARAN / PANITIA =====
      const subjectEntries = Object.entries(subjectSummary);
      const subjCols = 3;
      const subjRows = Math.max(1, Math.ceil(subjectEntries.length / subjCols));
      const subjBlockH = 7 + (subjectEntries.length > 0 ? subjRows * 14.5 : 11);
      ensureSpace(subjBlockH);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(15, 23, 42);
      doc.text('3.0  ANALISIS MENGIKUT MATA PELAJARAN / PANITIA', marginX, cursorY);
      cursorY += 3;

      if (subjectEntries.length === 0) {
        doc.setDrawColor(203, 213, 225);
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(marginX, cursorY, contentW, 10, 1.5, 1.5, 'FD');
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(6.8);
        doc.setTextColor(100, 116, 139);
        doc.text('Tiada rekod imbasan guru untuk analisis mengikut mata pelajaran bagi tapisan ini.', marginX + 4, cursorY + 6.2);
        cursorY += 15;
      } else {
        const sGap = 3;
        const sCardW = (contentW - sGap * 2) / 3;
        const sCardH = 12;
        subjectEntries.forEach(([subjekName, stats], idx) => {
          const col = idx % 3;
          const row = Math.floor(idx / 3);
          const cx = marginX + col * (sCardW + sGap);
          const cy = cursorY + row * (sCardH + 2.5);
          const pct = stats.total > 0 ? Math.round((stats.tepat / stats.total) * 100) : 100;

          doc.setFillColor(255, 255, 255);
          doc.setDrawColor(203, 213, 225);
          doc.setLineWidth(0.28);
          doc.roundedRect(cx, cy, sCardW, sCardH, 1.4, 1.4, 'FD');

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.9);
          doc.setTextColor(15, 23, 42);
          doc.text(doc.splitTextToSize(subjekName, sCardW - 15)[0] || subjekName, cx + 3, cy + 5);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(5.7);
          doc.setTextColor(100, 116, 139);
          doc.text(`${stats.total} Sesi PdP (${stats.tepat} Tepat, ${stats.lewat} Lewat)`, cx + 3, cy + 9.2);

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(`${pct}%`, cx + sCardW - 3, cy + 7.5, { align: 'right' });
        });
        cursorY += subjRows * (sCardH + 2.5) + 4;
      }

      // ===== 4.0 PERAKUAN & ULASAN PENTADBIR =====
      const verifyText =
        'Laporan ini dijana secara automatik berasaskan log imbasan masa nyata Kod QR Bilik Darjah dalam aplikasi G-TEPAT SK KEPAWA. Rekod ini sah dan diperakukan bagi tujuan pemantauan keberadaan guru serta pelaporan pengurusan kurikulum sekolah 2027.';
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.9);
      const wrappedVerify = doc.splitTextToSize(verifyText, contentW - 8);
      const verifyBoxH = 10 + wrappedVerify.length * 3.3;
      ensureSpace(verifyBoxH + 8);

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.32);
      doc.roundedRect(marginX, cursorY, contentW, verifyBoxH, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.setTextColor(15, 23, 42);
      doc.text('4.0  PERAKUAN & ULASAN PENTADBIR', marginX + 4, cursorY + 5.6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.9);
      doc.setTextColor(51, 65, 85);
      doc.text(wrappedVerify, marginX + 4, cursorY + 10.2);

      cursorY += verifyBoxH + 9;

      // ===== TANDATANGAN RASMI (3 KOLUM SEIMBANG & KEMAS) =====
      const fitImageInsideBox = (
        dataUrl: string,
        maxW: number,
        maxH: number,
        fallbackW: number,
        fallbackH: number
      ): Promise<{ w: number; h: number }> =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            if (!img.naturalWidth || !img.naturalHeight) {
              resolve({ w: fallbackW, h: fallbackH });
              return;
            }
            const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
            resolve({
              w: img.naturalWidth * scale,
              h: img.naturalHeight * scale
            });
          };
          img.onerror = () => resolve({ w: fallbackW, h: fallbackH });
          img.src = dataUrl;
        });

      ensureSpace(42);
      const sigLineW = 52;
      const sigBaseY = cursorY + 21;

      const cols = [
        {
          x: marginX,
          label: 'Disediakan oleh:',
          img: sigPenyelaras,
          maxW: 30.5,
          maxH: 16.4,
          fallbackW: 30.5,
          fallbackH: 16.4,
          offsetX: 2.5,
          overlapY: 1.4,
          name: '(PN. NORADILAH BINTI RIBUT)',
          role: 'Penyelaras G-TEPAT'
        },
        {
          x: marginX + 67,
          label: 'Disemak oleh:',
          img: sigPk,
          maxW: 33.0,
          maxH: 15.1,
          fallbackW: 33.0,
          fallbackH: 15.1,
          offsetX: 1.5,
          overlapY: 1.6,
          name: `(${pkNameDisplay})`,
          role: 'PK Kurikulum'
        },
        {
          x: marginX + 134,
          label: 'Disahkan oleh:',
          img: sigGb,
          maxW: 24.5,
          maxH: 16.4,
          fallbackW: 24.5,
          fallbackH: 16.4,
          offsetX: 6.4,
          overlapY: 2.1,
          name: `(${gbNameDisplay})`,
          role: 'Guru Besar'
        }
      ];

      for (const col of cols) {
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        doc.text(col.label, col.x, sigBaseY - 18);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.4);
        doc.line(col.x, sigBaseY, col.x + sigLineW, sigBaseY);
        if (col.img) {
          try {
            const fitted = await fitImageInsideBox(col.img, col.maxW, col.maxH, col.fallbackW, col.fallbackH);
            doc.addImage(
              col.img,
              detectImageFormat(col.img),
              col.x + col.offsetX,
              sigBaseY - fitted.h + col.overlapY,
              fitted.w,
              fitted.h
            );
          } catch {}
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42);
        doc.text(col.name, col.x, sigBaseY + 4.3);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.3);
        doc.setTextColor(51, 65, 85);
        doc.text(col.role, col.x, sigBaseY + 7.9);
        doc.setTextColor(100, 116, 139);
        doc.text('Sekolah Kebangsaan Kepawa', col.x, sigBaseY + 11.4);
      }

      // ===== FOOTER KORPORAT SETIAP HALAMAN =====
      const totalPages = doc.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.25);
        doc.line(marginX, pageH - 12, pageW - marginX, pageH - 12);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.6);
        doc.setTextColor(148, 163, 184);
        doc.text('Sistem Pengurusan Kehadiran Guru PdP G-TEPAT © 2027 SK KEPAWA', marginX, pageH - 7.8);
        doc.setFont('courier', 'normal');
        doc.text(`Mukasurat ${p} / ${totalPages}`, pageW / 2, pageH - 7.8, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.text(`Dicetak Pada: ${printTimeStr}`, pageW - marginX, pageH - 7.8, { align: 'right' });
      }

      doc.save(`Laporan_Formal_GTEPAT_SK_KEPAWA_${todayStr}.pdf`);
      onShowToast?.('PDF Laporan Formal berjaya dimuat turun!', 'success');
    } catch (err) {
      console.error('PDF export error:', err);
      onShowToast?.('Gagal menjana fail PDF. Sila cuba lagi.', 'error');
    } finally {
      setIsExportingPdf(false);
    }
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
        formatSlotBadgeLabel(r.slotId, r.kelas),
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
              disabled={isExportingPdf}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-black transition flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExportingPdf ? 'Menjana PDF...' : 'Muat Turun PDF'}</span>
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
            {officialAssemblyCount > 0 && (
              <span className="text-indigo-700 font-bold"> (+ {officialAssemblyCount} aktiviti rasmi)</span>
            )}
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
                <SchoolLogo id="formal-report-school-logo" className="w-full h-full" />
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
                <div className="border border-slate-300 rounded p-1 inline-block bg-white">
                  <QrCodeRenderer
                    value={reportQrData}
                    size={64}
                    className="mx-auto rounded-none shadow-none"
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
                                {formatSlotBadgeLabel(r.slotId, r.kelas)}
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
                              {formatSlotBadgeLabel(r.slotId, r.kelas)}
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

          {/* Triple Official Signature Area (Balanced & Clean Proportions) */}
          <div className="mt-8 pt-4 font-sans text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-slate-900">
              {/* 1. Penyelaras (Disediakan oleh) */}
              <div className="flex flex-col items-start">
                <p className="font-medium text-xs text-slate-600 mb-0.5">Disediakan oleh:</p>
                <div className="w-full max-w-[215px] h-[62px] flex items-end justify-start pl-3 -mb-[6px] relative z-10">
                  {previewPenyelarasSig && (
                    <img
                      src={previewPenyelarasSig}
                      alt="Tandatangan Penyelaras"
                      className="h-[58px] w-auto max-w-[138px] object-contain object-left-bottom"
                    />
                  )}
                </div>
                <div className="w-full max-w-[215px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                  <p className="font-extrabold uppercase text-[11px] text-slate-900">(PN. NORADILAH BINTI RIBUT)</p>
                  <p className="text-[11px] text-slate-700 font-medium">Penyelaras G-TEPAT</p>
                  <p className="text-[11px] text-slate-500">Sekolah Kebangsaan Kepawa</p>
                </div>
              </div>

              {/* 2. Disemak oleh (PK Kurikulum) */}
              <div className="flex flex-col items-start">
                <p className="font-medium text-xs text-slate-600 mb-0.5">Disemak oleh:</p>
                <div className="w-full max-w-[215px] h-[62px] flex items-end justify-start pl-2 -mb-[7px] relative z-10">
                  {previewPkSig && (
                    <img
                      src={previewPkSig}
                      alt="Tandatangan PK Kurikulum"
                      className="h-[56px] w-auto max-w-[144px] object-contain object-left-bottom"
                    />
                  )}
                </div>
                <div className="w-full max-w-[215px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                  <p className="font-extrabold uppercase text-[11px] text-slate-900">
                    ({pkNameDisplay})
                  </p>
                  <p className="text-[11px] text-slate-700 font-medium">PK Kurikulum</p>
                  <p className="text-[11px] text-slate-500">Sekolah Kebangsaan Kepawa</p>
                </div>
              </div>

              {/* 3. Disahkan oleh (Guru Besar) */}
              <div className="flex flex-col items-start">
                <p className="font-medium text-xs text-slate-600 mb-0.5">Disahkan oleh:</p>
                <div className="w-full max-w-[215px] h-[62px] flex items-end justify-start pl-[26px] -mb-[8px] relative z-10">
                  {previewGbSig && (
                    <img
                      src={previewGbSig}
                      alt="Tandatangan Guru Besar"
                      className="h-[58px] w-auto max-w-[132px] object-contain object-left-bottom"
                    />
                  )}
                </div>
                <div className="w-full max-w-[215px] border-t-[1.5px] border-slate-900 pt-1.5 leading-snug">
                  <p className="font-extrabold uppercase text-[11px] text-slate-900">
                    ({gbNameDisplay})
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
