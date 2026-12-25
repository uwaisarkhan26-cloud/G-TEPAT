import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  Printer,
  RefreshCw,
  Filter,
  BarChart3,
  BookOpen,
  School,
  CheckCircle2,
  AlertTriangle,
  Clock
} from 'lucide-react';
import { AttendanceRecord } from '../types';
import { getLocalDateString } from '../utils/attendanceTiming';

interface AnalitikViewProps {
  records: AttendanceRecord[];
  onOpenFormalPrintModal: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

type PeriodFilter = 'today' | 'week' | 'month' | 'all';

interface StatBucket {
  label: string;
  total: number;
  tepat: number;
  lewat: number;
  percent: number;
}

const buildBuckets = (
  records: AttendanceRecord[],
  keyExtractor: (r: AttendanceRecord) => string
): StatBucket[] => {
  const map: Record<string, { total: number; tepat: number; lewat: number }> = {};
  records.forEach((r) => {
    const key = (keyExtractor(r) || 'Lain-lain').trim();
    if (!map[key]) {
      map[key] = { total: 0, tepat: 0, lewat: 0 };
    }
    map[key].total += 1;
    if (r.status === 'TEPAT MASA') map[key].tepat += 1;
    else map[key].lewat += 1;
  });

  return Object.entries(map)
    .map(([label, s]) => ({
      label,
      total: s.total,
      tepat: s.tepat,
      lewat: s.lewat,
      percent: s.total > 0 ? Math.round((s.tepat / s.total) * 100) : 0
    }))
    .sort((a, b) => b.total - a.total || b.percent - a.percent || a.label.localeCompare(b.label));
};

export const AnalitikView: React.FC<AnalitikViewProps> = ({
  records,
  onOpenFormalPrintModal,
  onRefresh,
  isRefreshing = false
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [selectedClass, setSelectedClass] = useState<string>('all');

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.kelas && r.kelas.trim()) set.add(r.kelas.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [records]);

  const filteredRecords = useMemo(() => {
    const now = new Date();
    const todayStr = getLocalDateString(now);
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 6);
    const weekAgoStr = getLocalDateString(weekAgo);
    const monthPrefix = todayStr.slice(0, 7);

    return records.filter((r) => {
      if (period === 'today' && r.tarikh !== todayStr) return false;
      if (period === 'week' && (r.tarikh < weekAgoStr || r.tarikh > todayStr)) return false;
      if (period === 'month' && !r.tarikh.startsWith(monthPrefix)) return false;
      if (selectedClass !== 'all' && (r.kelas || '').trim() !== selectedClass) return false;
      return true;
    });
  }, [records, period, selectedClass]);

  const total = filteredRecords.length;
  const tepat = useMemo(
    () => filteredRecords.filter((r) => r.status === 'TEPAT MASA').length,
    [filteredRecords]
  );
  const lewat = total - tepat;
  const percent = total > 0 ? Math.round((tepat / total) * 100) : 0;

  // Dynamic SVG Donut math
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const tepatDash = total > 0 ? (tepat / total) * circumference : 0;
  const lewatDash = total > 0 ? (lewat / total) * circumference : 0;

  const teacherBuckets = useMemo(
    () => buildBuckets(filteredRecords, (r) => r.guru || 'Tidak Dinyatakan'),
    [filteredRecords]
  );

  const classBuckets = useMemo(
    () => buildBuckets(filteredRecords, (r) => r.kelas || 'Tidak Dinyatakan'),
    [filteredRecords]
  );

  const subjectBuckets = useMemo(
    () => buildBuckets(filteredRecords, (r) => r.subjek || 'PdP Utama'),
    [filteredRecords]
  );

  const periodLabels: Record<PeriodFilter, string> = {
    today: 'Hari Ini',
    week: '7 Hari Lepas',
    month: 'Bulan Ini',
    all: 'Keseluruhan'
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-xs font-black uppercase">
              ANALITIK PRESTASI
            </span>
            <h3 className="text-xl font-extrabold text-slate-900">Analitik &amp; Visualisasi Kehadiran</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Statistik dinamik ketepatan masa PdP guru SK Kepawa mengikut tempoh, kelas, dan mata pelajaran.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onRefresh && (
            <button
              id="btn-analitik-segar-semula"
              onClick={onRefresh}
              disabled={isRefreshing}
              className={`px-3.5 py-2.5 rounded-2xl text-xs font-black shadow-sm transition flex items-center gap-1.5 border cursor-pointer ${
                isRefreshing
                  ? 'bg-purple-100 text-purple-950 border-purple-300 cursor-wait'
                  : 'bg-purple-50 hover:bg-purple-100 text-purple-900 border-purple-200 active:scale-95'
              }`}
              title="Segar Semula Data Analitik"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-purple-600 ${isRefreshing ? 'animate-spin text-purple-800' : ''}`} />
              <span>{isRefreshing ? 'Menjana Analitik...' : 'Segar Semula'}</span>
            </button>
          )}

          <button
            onClick={onOpenFormalPrintModal}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-black shadow transition flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-gold-400" />
            <span>Cetak Laporan Formal</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-500 px-2 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-purple-600" /> Tempoh:
          </span>
          {(['today', 'week', 'month', 'all'] as PeriodFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                period === key
                  ? 'bg-purple-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {periodLabels[key]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label htmlFor="analitik-kelas-filter" className="text-xs font-bold text-slate-500 whitespace-nowrap">
              Kelas:
            </label>
            <select
              id="analitik-kelas-filter"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
            >
              <option value="all">Semua Kelas</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
            {total} Rekod
          </span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
            <span>Jumlah Sesi</span>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{total}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{periodLabels[period]}</div>
        </div>
        <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-emerald-800">
            <span>Tepat Masa</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-1">{tepat}</div>
          <div className="text-[11px] text-emerald-700/80 mt-0.5">Mengikut had toleransi</div>
        </div>
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-amber-800">
            <span>Lewat</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-700 mt-1">{lewat}</div>
          <div className="text-[11px] text-amber-700/80 mt-0.5">Melebihi had / luar waktu</div>
        </div>
        <div className="p-4 bg-purple-50 rounded-2xl border border-purple-200 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-purple-800">
            <span>Kadar Ketepatan</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-900 mt-1">{total > 0 ? `${percent}%` : '—'}</div>
          <div className="text-[11px] text-purple-700/80 mt-0.5">Sasaran KPI ≥ 95%</div>
        </div>
      </div>

      {/* Real Dynamic Donut + System Evaluation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm text-center flex flex-col items-center justify-center">
          <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-5">
            Nisbah Keseluruhan Ketepatan Masa
          </h4>

          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
              {/* Background ring */}
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="22"
              />
              {/* Tepat Masa arc */}
              {tepatDash > 0 && (
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="22"
                  strokeDasharray={`${tepatDash} ${circumference}`}
                  strokeDashoffset="0"
                  strokeLinecap="butt"
                  className="transition-all duration-700 ease-out"
                />
              )}
              {/* Lewat arc */}
              {lewatDash > 0 && (
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="22"
                  strokeDasharray={`${lewatDash} ${circumference}`}
                  strokeDashoffset={-tepatDash}
                  strokeLinecap="butt"
                  className="transition-all duration-700 ease-out"
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-black text-slate-900">
                {total > 0 ? `${percent}%` : '0%'}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">
                {total > 0 ? 'Tepat Masa' : 'Tiada Data'}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs font-bold">
            <span className="flex items-center gap-2 text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
              Tepat Masa: {tepat} ({total > 0 ? `${Math.round((tepat / total) * 100)}%` : '0%'})
            </span>
            <span className="flex items-center gap-2 text-amber-700 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
              <span className="w-3 h-3 rounded-full bg-amber-500"></span>
              Lewat: {lewat} ({total > 0 ? `${Math.round((lewat / total) * 100)}%` : '0%'})
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-black uppercase text-gold-600 mb-2">
              <TrendingUp className="w-4 h-4" /> Impak &amp; Penilaian Program
            </div>
            <h4 className="text-lg font-black text-slate-900 mb-3">Penilaian Sistem G-TEPAT 2027</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pelaksanaan imbasan QR Kod Bilik Darjah membolehkan pentadbir SK KEPAWA memantau ketepatan masa guru masuk ke kelas secara langsung. Ini meningkatkan masa instruksional (MMI) dan pembelajaran bermakna untuk murid.
            </p>
          </div>

          <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs font-semibold text-slate-700">
            <div className="flex justify-between">
              <span>Tempoh Paparan:</span>
              <strong className="text-slate-900">
                {periodLabels[period]}{selectedClass !== 'all' ? ` • ${selectedClass}` : ''}
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Sasaran Ketepatan Masa (KPI):</span>
              <strong className="text-slate-900">≥ 95.0%</strong>
            </div>
            <div className="flex justify-between">
              <span>Status Semasa:</span>
              <strong
                className={
                  total === 0
                    ? 'text-slate-500'
                    : percent >= 95
                      ? 'text-emerald-600'
                      : percent >= 80
                        ? 'text-blue-600'
                        : 'text-amber-600'
                }
              >
                {total === 0
                  ? 'Tiada Rekod Dalam Tempoh Ini'
                  : percent >= 95
                    ? 'Cemerlang / Mencapai Sasaran'
                    : percent >= 80
                      ? 'Baik / Dalam Pemantauan'
                      : 'Perlu Perhatian Segera'}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Breakdown Bar Charts: Class & Subject */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Class Bar Chart */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <School className="w-4 h-4 text-purple-600" />
              Pecahan Mengikut Kelas
            </h4>
            <span className="text-[11px] font-bold text-slate-500">{classBuckets.length} Kelas</span>
          </div>

          {classBuckets.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 italic">
              Tiada rekod kehadiran bagi kelas untuk tempoh ini.
            </div>
          ) : (
            <div className="space-y-3.5">
              {classBuckets.map((b) => (
                <div key={b.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-900">{b.label}</span>
                    <span className="text-slate-600 font-semibold">
                      {b.tepat} Tepat • {b.lewat} Lewat{' '}
                      <strong className={b.percent >= 95 ? 'text-emerald-700' : b.percent >= 80 ? 'text-blue-700' : 'text-amber-700'}>
                        ({b.percent}%)
                      </strong>
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${b.total > 0 ? (b.tepat / b.total) * 100 : 0}%` }}
                      title={`Tepat Masa: ${b.tepat}`}
                    />
                    <div
                      className="h-full bg-amber-500 transition-all duration-500"
                      style={{ width: `${b.total > 0 ? (b.lewat / b.total) * 100 : 0}%` }}
                      title={`Lewat: ${b.lewat}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Subject Bar Chart */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              Pecahan Mengikut Subjek
            </h4>
            <span className="text-[11px] font-bold text-slate-500">{subjectBuckets.length} Subjek</span>
          </div>

          {subjectBuckets.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 italic">
              Tiada rekod kehadiran bagi subjek untuk tempoh ini.
            </div>
          ) : (
            <div className="space-y-3.5">
              {subjectBuckets.map((b) => (
                <div key={b.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-extrabold text-slate-900 truncate">{b.label}</span>
                    <span className="text-slate-600 font-semibold whitespace-nowrap">
                      {b.tepat} Tepat • {b.lewat} Lewat{' '}
                      <strong className={b.percent >= 95 ? 'text-emerald-700' : b.percent >= 80 ? 'text-blue-700' : 'text-amber-700'}>
                        ({b.percent}%)
                      </strong>
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${b.total > 0 ? (b.tepat / b.total) * 100 : 0}%` }}
                      title={`Tepat Masa: ${b.tepat}`}
                    />
                    <div
                      className="h-full bg-amber-500 transition-all duration-500"
                      style={{ width: `${b.total > 0 ? (b.lewat / b.total) * 100 : 0}%` }}
                      title={`Lewat: ${b.lewat}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Teacher Breakdown Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-purple-600" />
            Prestasi Kehadiran Mengikut Guru
          </h4>
          <span className="text-xs font-semibold text-slate-500">{teacherBuckets.length} Guru Dikesan</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold border-b border-slate-200">
                <th className="p-3.5 pl-5">Nama Guru</th>
                <th className="p-3.5 text-center">Jumlah Sesi</th>
                <th className="p-3.5 text-center">Tepat Masa</th>
                <th className="p-3.5 text-center">Lewat</th>
                <th className="p-3.5 text-right pr-5">Peratus Ketepatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teacherBuckets.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 italic">
                    Tiada rekod kehadiran dijumpai untuk tempoh/penapis ini.
                  </td>
                </tr>
              ) : (
                teacherBuckets.map((stat) => (
                  <tr key={stat.label} className="hover:bg-slate-50 transition">
                    <td className="p-3.5 pl-5 font-black text-slate-900">{stat.label}</td>
                    <td className="p-3.5 text-center font-bold text-slate-700">{stat.total}</td>
                    <td className="p-3.5 text-center font-bold text-emerald-700">{stat.tepat}</td>
                    <td className="p-3.5 text-center font-bold text-amber-700">{stat.lewat}</td>
                    <td className="p-3.5 text-right pr-5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full font-black text-xs ${
                          stat.percent >= 95
                            ? 'bg-emerald-100 text-emerald-800'
                            : stat.percent >= 80
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {stat.percent}%
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
