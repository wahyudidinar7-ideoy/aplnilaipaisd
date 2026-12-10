import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  Printer,
  Search,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ClassSelectorBar } from '@/src/components/ClassSelectorBar';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { exportElementsToPdf } from '@/src/lib/pdf-export';
import {
  calculateElementAverage,
  calculateFinalScore,
  formatScore,
  getMasteryStatus,
  getPredicate,
  KKTP_THRESHOLD,
} from '@/src/lib/raport-calc';
import { exportBackupJson, exportRecapCsv } from '@/src/lib/storage';
import type {
  GradeLevel,
  RaportAppData,
  RombelType,
  SchoolSettings,
  Student,
  WaliKelasInfo,
} from '@/src/types/raport';

interface RecapViewProps {
  data: RaportAppData;
  onChangeClass: (grade: GradeLevel, rombel: RombelType) => void;
  onOpenReport: (studentId: string) => void;
  onOpenGrades: (studentId: string) => void;
  onRestoreBackup: (jsonText: string) => { ok: boolean; message: string };
  onShowToast: (message: string, type?: 'success' | 'error') => void;
}

type StatusFilter = 'all' | 'Tuntas' | 'Belum Tuntas';

interface RecapRow {
  student: Student;
  qh: number | null;
  aq: number | null;
  ak: number | null;
  fk: number | null;
  ski: number | null;
  finalScore: number | null;
  predicate: ReturnType<typeof getPredicate>;
  status: ReturnType<typeof getMasteryStatus>;
}

const MAX_ROWS_INTERMEDIATE = 14;
const MAX_ROWS_LAST_PAGE = 10;

interface RecapPageChunk {
  rows: RecapRow[];
  startIndex: number;
}

function paginateRecapRows(allRows: RecapRow[]): RecapPageChunk[] {
  if (allRows.length === 0) {
    return [{ rows: [], startIndex: 0 }];
  }
  const pages: RecapPageChunk[] = [];
  let offset = 0;
  while (offset < allRows.length) {
    const remaining = allRows.length - offset;
    if (remaining <= MAX_ROWS_LAST_PAGE) {
      pages.push({ rows: allRows.slice(offset), startIndex: offset });
      break;
    }
    const take =
      remaining <= MAX_ROWS_INTERMEDIATE
        ? remaining - Math.min(3, remaining - MAX_ROWS_LAST_PAGE)
        : MAX_ROWS_INTERMEDIATE;
    pages.push({ rows: allRows.slice(offset, offset + take), startIndex: offset });
    offset += take;
  }
  return pages;
}

interface RecapF4SheetProps {
  pageRows: RecapRow[];
  startIndex: number;
  isFirstPage: boolean;
  isLastPage: boolean;
  pageNumber: number;
  totalPages: number;
  settings: SchoolSettings;
  waliKelas: WaliKelasInfo;
  includeSki: boolean;
  classAverage: number | null;
  passedCount: number;
  notPassedCount: number;
  totalRowsCount: number;
}

function RecapF4Sheet({
  pageRows,
  startIndex,
  isFirstPage,
  isLastPage,
  pageNumber,
  totalPages,
  settings,
  waliKelas,
  includeSki,
  classAverage,
  passedCount,
  notPassedCount,
  totalRowsCount,
}: RecapF4SheetProps) {
  return (
    <article className="recap-f4-sheet print-page-break flex min-h-[756px] w-[1160px] flex-col bg-white px-11 py-9 text-slate-900">
      <div>
        {/* KOP SEKOLAH RESMI */}
        <header className="flex items-center gap-4 border-b-[3px] border-double border-slate-900 pb-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-emerald-800 bg-emerald-50 p-1 text-emerald-800">
            {settings.logoSekolah ? (
              <img
                src={settings.logoSekolah}
                alt={`Logo ${settings.namaSekolah}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <svg
                viewBox="0 0 48 48"
                className="h-9 w-9"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M24 4L28.8 15.2L40 16.4L31.6 24.4L34 36L24 30L14 36L16.4 24.4L8 16.4L19.2 15.2L24 4Z" />
                <path d="M16 39H32" strokeLinecap="round" />
              </svg>
            )}
          </div>
          <div className="flex-1 text-center">
            <p className="text-[11px] font-semibold tracking-wider text-emerald-900 uppercase">
              Laporan Evaluasi Hasil Belajar · Kurikulum Merdeka
            </p>
            <h2 className="mt-0.5 text-lg font-bold uppercase tracking-tight text-slate-950 leading-tight">
              {settings.namaSekolah}
            </h2>
            <p className="text-[11px] text-slate-700">
              NPSN: {settings.npsn} · {settings.alamatSekolah}
            </p>
          </div>
        </header>

        {/* JUDUL & IDENTITAS KELAS */}
        <div className="mt-3 flex flex-wrap items-end justify-between gap-2 border-b border-slate-300 pb-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-950">
              REKAPITULASI NILAI MATA PELAJARAN PENDIDIKAN AGAMA ISLAM DAN BUDI PEKERTI
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-700">
              Kelas / Rombel: <strong className="text-slate-950">Kelas {settings.tingkatKelas}{settings.rombel}</strong> ·
              Semester: <strong className="text-slate-950">{settings.semester}</strong> ·
              Tahun Ajaran: <strong className="text-slate-950">{settings.tahunAjaran}</strong>
            </p>
          </div>
          <div className="text-right text-[11px] text-slate-700">
            <span>KKTP Ketuntasan: </span>
            <strong className="font-mono text-slate-950 tabular-nums">{settings.kktp ?? KKTP_THRESHOLD}</strong>
            {totalPages > 1 && (
              <span className="ml-3 text-slate-500">
                (Halaman {pageNumber} / {totalPages})
              </span>
            )}
          </div>
        </div>

        {/* TABEL REKAP RESMI */}
        <div className="mt-3">
          <table className="w-full border-collapse border border-slate-400 text-[11px]">
            <thead>
              <tr className="bg-emerald-50 text-slate-950">
                <th className="border border-slate-400 px-2 py-2 text-center w-9">No</th>
                <th className="border border-slate-400 px-2.5 py-2 text-left w-28">NISN</th>
                <th className="border border-slate-400 px-2.5 py-2 text-left">Nama Lengkap</th>
                <th className="border border-slate-400 px-2 py-2 text-center w-10">L/P</th>
                <th className="border border-slate-400 px-2 py-2 text-center w-24">
                  Al-Qur&apos;an Hadis
                </th>
                <th className="border border-slate-400 px-2 py-2 text-center w-16">Aqidah</th>
                <th className="border border-slate-400 px-2 py-2 text-center w-16">Akhlak</th>
                <th className="border border-slate-400 px-2 py-2 text-center w-16">Fikih</th>
                <th className="border border-slate-400 px-2 py-2 text-center w-16">SKI</th>
                <th className="border border-slate-400 px-2 py-2 text-center w-20">Nilai Akhir</th>
                <th className="border border-slate-400 px-2 py-2 text-center w-16">Predikat</th>
                <th className="border border-slate-400 px-2.5 py-2 text-center w-28">Status</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 && isFirstPage ? (
                <tr>
                  <td
                    colSpan={12}
                    className="border border-slate-400 px-4 py-8 text-center text-slate-500"
                  >
                    Tidak ada data siswa untuk ditampilkan.
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => (
                  <tr key={row.student.id} className={idx % 2 === 1 ? 'bg-slate-50/50' : ''}>
                    <td className="border border-slate-400 px-2 py-1.5 text-center tabular-nums">
                      {startIndex + idx + 1}
                    </td>
                    <td className="border border-slate-400 px-2.5 py-1.5 font-mono text-[10.5px] tabular-nums">
                      {row.student.nisn}
                    </td>
                    <td className="border border-slate-400 px-2.5 py-1.5 font-medium text-slate-950">
                      {row.student.namaLengkap}
                    </td>
                    <td className="border border-slate-400 px-2 py-1.5 text-center">
                      {row.student.jenisKelamin}
                    </td>
                    <td className="border border-slate-400 px-2 py-1.5 text-center font-mono tabular-nums">
                      {formatScore(row.qh)}
                    </td>
                    <td className="border border-slate-400 px-2 py-1.5 text-center font-mono tabular-nums">
                      {formatScore(row.aq)}
                    </td>
                    <td className="border border-slate-400 px-2 py-1.5 text-center font-mono tabular-nums">
                      {formatScore(row.ak)}
                    </td>
                    <td className="border border-slate-400 px-2 py-1.5 text-center font-mono tabular-nums">
                      {formatScore(row.fk)}
                    </td>
                    <td className="border border-slate-400 px-2 py-1.5 text-center font-mono tabular-nums">
                      {includeSki ? formatScore(row.ski) : '-'}
                    </td>
                    <td className="border border-slate-400 px-2 py-1.5 text-center font-mono font-bold text-slate-950 tabular-nums">
                      {formatScore(row.finalScore)}
                    </td>
                    <td className="border border-slate-400 px-2 py-1.5 text-center font-bold">
                      {row.predicate.letter}
                    </td>
                    <td className="border border-slate-400 px-2.5 py-1.5 text-center font-medium">
                      {row.status === 'Tuntas'
                        ? 'Tuntas'
                        : row.status === 'Belum Tuntas'
                          ? 'Belum Tuntas'
                          : 'Belum Dinilai'}
                    </td>
                  </tr>
                ))
              )}

              {isLastPage && totalRowsCount > 0 && (
                <tr className="bg-emerald-50/70 font-bold text-slate-950">
                  <td colSpan={9} className="border border-slate-400 px-2.5 py-1.5 text-right">
                    Rata-Rata Nilai Akhir Kelas ({totalRowsCount} Siswa · Tuntas: {passedCount} · Belum Tuntas: {notPassedCount})
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5 text-center font-mono text-xs tabular-nums text-emerald-900">
                    {formatScore(classAverage)}
                  </td>
                  <td colSpan={2} className="border border-slate-400 px-2 py-1.5 text-center">
                    {classAverage !== null
                      ? `${getPredicate(Math.round(classAverage)).letter} (${getPredicate(Math.round(classAverage)).label})`
                      : '-'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PENGESAHAN RESMI (Halaman Terakhir, langsung setelah tabel rekap) */}
      {isLastPage ? (
        <footer className="mt-6 pt-1 text-[11px]">
          <div className="grid grid-cols-3 gap-6 text-center">
            <div className="flex flex-col justify-between">
              <div>
                <p className="text-slate-700">Mengetahui,</p>
                <p className="font-medium">Kepala Sekolah {settings.namaSekolah}</p>
              </div>
              <div className="mt-11">
                <p className="font-bold underline">{settings.namaKepalaSekolah}</p>
                <p className="font-mono text-[10px] text-slate-700 tabular-nums">
                  NIP. {settings.nipKepalaSekolah || '-'}
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <p className="text-slate-600">&nbsp;</p>
                <p className="font-medium">
                  Wali Kelas {settings.tingkatKelas}
                  {settings.rombel}
                </p>
              </div>
              <div className="mt-11">
                <p className="font-bold underline">{waliKelas.nama || settings.namaWaliKelas}</p>
                <p className="font-mono text-[10px] text-slate-700 tabular-nums">
                  NIP. {waliKelas.nip || settings.nipWaliKelas || '-'}
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <p>
                  {settings.kota}, {settings.tanggalRaport}
                </p>
                <p className="font-medium">Guru PAI &amp; Budi Pekerti</p>
              </div>
              <div className="mt-11">
                <p className="font-bold underline">{settings.namaGuruPai}</p>
                <p className="font-mono text-[10px] text-slate-700 tabular-nums">
                  NIP. {settings.nipGuruPai || '-'}
                </p>
              </div>
            </div>
          </div>
        </footer>
      ) : (
        <footer className="mt-4 flex items-center justify-between text-[10px] text-slate-500">
          <span>
            Rekap Nilai PAI &amp; BP · Kelas {settings.tingkatKelas}
            {settings.rombel} · {settings.namaSekolah}
          </span>
          <span>Bersambung ke halaman berikutnya...</span>
        </footer>
      )}
    </article>
  );
}

export function RecapView({
  data,
  onChangeClass,
  onOpenReport,
  onOpenGrades,
  onRestoreBackup,
  onShowToast,
}: RecapViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(85);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const offscreenPrintRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isPreviewOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPreviewOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPreviewOpen]);

  const grade = data.settings.tingkatKelas;
  const rombel = data.settings.rombel;
  const kktp = data.settings.kktp ?? KKTP_THRESHOLD;
  const includeSki = grade >= 3;
  const classStudents = useMemo(
    () => data.students.filter((s) => s.kelas === grade && s.rombel === rombel),
    [data.students, grade, rombel]
  );

  const activeWali: WaliKelasInfo = data.settings.waliKelasPerGrade?.[grade] ?? {
    nama: data.settings.namaWaliKelas,
    nip: data.settings.nipWaliKelas,
  };

  const rows: RecapRow[] = useMemo(() => {
    const q = search.trim().toLowerCase();
    return classStudents
      .map((student) => {
        const rec = data.records[student.id];
        const qh = rec ? calculateElementAverage(rec.elements.quranHadis) : null;
        const aq = rec ? calculateElementAverage(rec.elements.aqidah) : null;
        const ak = rec ? calculateElementAverage(rec.elements.akhlak) : null;
        const fk = rec ? calculateElementAverage(rec.elements.fikih) : null;
        const ski = rec && includeSki ? calculateElementAverage(rec.elements.ski) : null;
        const finalScore = rec ? calculateFinalScore(rec.elements, grade) : null;
        const predicate = getPredicate(finalScore);
        const status = getMasteryStatus(finalScore, kktp);

        return {
          student,
          qh,
          aq,
          ak,
          fk,
          ski,
          finalScore,
          predicate,
          status,
        };
      })
      .filter((row) => {
        const matchesSearch =
          !q ||
          row.student.namaLengkap.toLowerCase().includes(q) ||
          row.student.nisn.toLowerCase().includes(q);
        const matchesFilter = filter === 'all' || row.status === filter;
        return matchesSearch && matchesFilter;
      });
  }, [classStudents, data.records, grade, includeSki, kktp, search, filter]);

  const { classAverage, passedCount, notPassedCount } = useMemo(() => {
    const graded = rows.filter((r) => r.finalScore !== null);
    const avg =
      graded.length > 0
        ? Math.round(
            (graded.reduce((acc, item) => acc + (item.finalScore ?? 0), 0) / graded.length) * 10
          ) / 10
        : null;
    const passed = graded.filter((r) => (r.finalScore ?? 0) >= kktp).length;
    const notPassed = graded.filter((r) => (r.finalScore ?? 0) < kktp).length;
    return { classAverage: avg, passedCount: passed, notPassedCount: notPassed };
  }, [rows, kktp]);

  const paginatedSheets = useMemo(() => paginateRecapRows(rows), [rows]);

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = onRestoreBackup(text);
    onShowToast(res.message, res.ok ? 'success' : 'error');
    e.target.value = '';
  };

  const handleOpenPreview = () => {
    setPreviewZoom(85);
    setIsPreviewOpen(true);
  };

  const handlePrint = () => {
    window.print();
    if (window.self !== window.top) {
      onShowToast(
        'Dialog cetak dijalankan. Jika pratinjau memblokir jendela cetak, gunakan tombol Download PDF.'
      );
    }
  };

  const handleExportPdf = async () => {
    if (!offscreenPrintRef.current) return;
    const sheetElements = Array.from(
      offscreenPrintRef.current.querySelectorAll<HTMLElement>('.recap-f4-sheet')
    );
    if (sheetElements.length === 0) return;

    setIsExportingPdf(true);
    try {
      const filename = `rekap-nilai-pai-kelas-${grade}${rombel}-F4-landscape.pdf`;
      await exportElementsToPdf(sheetElements, filename, 'f4', 'landscape', { x: 2, y: 2 });
      onShowToast('File PDF rekap nilai F4 Landscape berhasil diunduh.');
    } catch {
      onShowToast('Gagal membuat PDF rekap nilai. Silakan coba lagi.', 'error');
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <ClassSelectorBar
          tingkatKelas={grade}
          rombel={rombel}
          studentCount={classStudents.length}
          waliKelasPerGrade={data.settings.waliKelasPerGrade}
          onChangeClass={onChangeClass}
        />
      </div>

      <Card className="no-print">
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle>
              Rekap Nilai PAI &amp; BP — Kelas {data.settings.tingkatKelas}
              {data.settings.rombel}
            </CardTitle>
            <CardDescription>
              Semester {data.settings.semester} · Tahun Ajaran {data.settings.tahunAjaran} · Batas Ketuntasan (KKTP): {kktp}
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button
              onClick={handleOpenPreview}
              disabled={classStudents.length === 0 || isExportingPdf}
            >
              <Eye className="h-4 w-4" />
              Pratinjau
            </Button>
            <Button
              variant="gold"
              onClick={handleExportPdf}
              disabled={classStudents.length === 0 || isExportingPdf}
            >
              {isExportingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {isExportingPdf ? 'Membuat PDF...' : 'Download PDF'}
            </Button>
            <Button
              variant="outline"
              onClick={handlePrint}
              disabled={classStudents.length === 0}
            >
              <Printer className="h-4 w-4" />
              Cetak
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                exportRecapCsv(data);
                onShowToast('File rekap nilai Excel (CSV) berhasil diunduh.');
              }}
              disabled={classStudents.length === 0}
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel (CSV)
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                exportBackupJson(data);
                onShowToast('File backup JSON berhasil diunduh.');
              }}
            >
              <Download className="h-4 w-4" />
              Backup JSON
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleRestoreFile}
            />
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4" />
              Restore JSON
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Search & Status Filter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari siswa di tabel rekap..."
                className="pl-10"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(['all', 'Tuntas', 'Belum Tuntas'] as StatusFilter[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    filter === item
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item === 'all' ? 'Semua Siswa' : item}
                </button>
              ))}
            </div>
          </div>

          {/* Tabel Rekap Interaktif */}
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-3.5 py-3 w-12">No</th>
                  <th className="px-3.5 py-3">NISN</th>
                  <th className="px-3.5 py-3">Nama Lengkap</th>
                  <th className="px-3.5 py-3 text-center">L/P</th>
                  <th className="px-3.5 py-3 text-right">Al-Qur&apos;an Hadis</th>
                  <th className="px-3.5 py-3 text-right">Aqidah</th>
                  <th className="px-3.5 py-3 text-right">Akhlak</th>
                  <th className="px-3.5 py-3 text-right">Fikih</th>
                  <th className="px-3.5 py-3 text-right">SKI</th>
                  <th className="px-3.5 py-3 text-right">Nilai Akhir</th>
                  <th className="px-3.5 py-3 text-center">Predikat</th>
                  <th className="px-3.5 py-3">Status</th>
                  <th className="px-3.5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="px-4 py-10 text-center text-slate-500">
                      Tidak ada data siswa yang cocok dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr key={row.student.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-3.5 py-3 text-slate-500 tabular-nums">{idx + 1}</td>
                      <td className="px-3.5 py-3 font-mono text-xs text-slate-600 tabular-nums">
                        {row.student.nisn}
                      </td>
                      <td className="px-3.5 py-3 font-semibold text-slate-900">
                        {row.student.namaLengkap}
                      </td>
                      <td className="px-3.5 py-3 text-center text-slate-700">
                        {row.student.jenisKelamin}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono tabular-nums">
                        {formatScore(row.qh)}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono tabular-nums">
                        {formatScore(row.aq)}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono tabular-nums">
                        {formatScore(row.ak)}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono tabular-nums">
                        {formatScore(row.fk)}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono tabular-nums text-slate-600">
                        {includeSki ? formatScore(row.ski) : '-'}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono font-bold text-slate-950 tabular-nums">
                        {formatScore(row.finalScore)}
                      </td>
                      <td className="px-3.5 py-3 text-center font-bold text-slate-900">
                        {row.predicate.letter}
                      </td>
                      <td className="px-3.5 py-3">
                        {row.status === 'Tuntas' ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            Lulus / Tuntas
                          </span>
                        ) : row.status === 'Belum Tuntas' ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            Belum Tuntas
                          </span>
                        ) : (
                          <span className="text-slate-400">Belum Dinilai</span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onOpenGrades(row.student.id)}
                          >
                            Nilai
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenReport(row.student.id)}
                          >
                            <FileText className="h-3.5 w-3.5 text-emerald-700" />
                            Raport
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Dokumen Resmi Rekap F4 Landscape untuk Print & Export PDF */}
      <div
        ref={offscreenPrintRef}
        data-pdf-offscreen="true"
        className="recap-f4-print-root fixed -left-[12000px] top-0 w-[1160px] pointer-events-none print:static print:left-auto print:w-full print:pointer-events-auto"
        aria-hidden="true"
      >
        {paginatedSheets.map((pageChunk, pageIdx) => (
          <RecapF4Sheet
            key={`print-recap-page-${pageIdx}`}
            pageRows={pageChunk.rows}
            startIndex={pageChunk.startIndex}
            isFirstPage={pageIdx === 0}
            isLastPage={pageIdx === paginatedSheets.length - 1}
            pageNumber={pageIdx + 1}
            totalPages={paginatedSheets.length}
            settings={data.settings}
            waliKelas={activeWali}
            includeSki={includeSki}
            classAverage={classAverage}
            passedCount={passedCount}
            notPassedCount={notPassedCount}
            totalRowsCount={rows.length}
          />
        ))}
      </div>

      {/* Modal Pratinjau Rekap Nilai F4 Landscape */}
      {isPreviewOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-slate-900/85 backdrop-blur-xs no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Rekap Nilai F4 Landscape"
        >
          {/* Bar Kontrol Pratinjau */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 bg-slate-900 px-4 py-3 text-white sm:px-6">
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">
                Pratinjau Rekap Nilai F4 Landscape (330 × 215 mm) — Kelas {grade}
                {rombel}
              </p>
              <p className="text-xs text-slate-300">
                Semester {data.settings.semester} ({data.settings.tahunAjaran}) · Lengkap dengan Kop Sekolah &amp; Pengesahan
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => setPreviewZoom((z) => Math.max(50, z - 10))}
                  className="rounded p-1 text-slate-200 hover:bg-slate-700 cursor-pointer"
                  aria-label="Perkecil pratinjau"
                  title="Perkecil"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-[48px] text-center font-mono text-xs font-semibold tabular-nums">
                  {previewZoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewZoom((z) => Math.min(125, z + 10))}
                  className="rounded p-1 text-slate-200 hover:bg-slate-700 cursor-pointer"
                  aria-label="Perbesar pratinjau"
                  title="Perbesar"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={handlePrint}
                disabled={isExportingPdf}
                className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700 hover:text-white"
              >
                <Printer className="h-4 w-4" />
                Cetak
              </Button>

              <Button
                size="sm"
                variant="gold"
                onClick={handleExportPdf}
                disabled={isExportingPdf}
              >
                {isExportingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                {isExportingPdf ? 'Membuat PDF...' : 'Download PDF'}
              </Button>

              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Tutup pratinjau"
                title="Tutup Pratinjau"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Kanvas Kertas F4 Landscape Pratinjau */}
          <div className="flex-1 overflow-auto p-4 sm:p-8">
            <div
              className="mx-auto flex flex-col items-center gap-8 origin-top transition-transform duration-150"
              style={{
                transform: `scale(${previewZoom / 100})`,
                width: 'fit-content',
              }}
            >
              {paginatedSheets.map((pageChunk, pageIdx) => (
                <div key={`preview-recap-${pageIdx}`} className="w-[1160px] space-y-2">
                  <div className="flex items-center justify-between px-1 text-xs text-slate-300">
                    <span>
                      Lembar {pageIdx + 1} dari {paginatedSheets.length} · Rekap Nilai Kelas {grade}
                      {rombel}
                    </span>
                    <span>Format Landscape · Ukuran F4 (330 × 215 mm)</span>
                  </div>

                  <div className="rounded-sm shadow-2xl">
                    <RecapF4Sheet
                      pageRows={pageChunk.rows}
                      startIndex={pageChunk.startIndex}
                      isFirstPage={pageIdx === 0}
                      isLastPage={pageIdx === paginatedSheets.length - 1}
                      pageNumber={pageIdx + 1}
                      totalPages={paginatedSheets.length}
                      settings={data.settings}
                      waliKelas={activeWali}
                      includeSki={includeSki}
                      classAverage={classAverage}
                      passedCount={passedCount}
                      notPassedCount={notPassedCount}
                      totalRowsCount={rows.length}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
