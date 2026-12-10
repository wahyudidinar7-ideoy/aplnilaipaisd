import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Printer,
  Search,
  Upload,
  AlertTriangle,
} from 'lucide-react';
import { ClassSelectorBar } from '@/src/components/ClassSelectorBar';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import {
  calculateElementAverage,
  calculateFinalScore,
  formatScore,
  getMasteryStatus,
  getPredicate,
  KKTP_THRESHOLD,
} from '@/src/lib/raport-calc';
import { exportElementsToPdf } from '@/src/lib/pdf-export';
import { exportBackupJson, exportRecapCsv } from '@/src/lib/storage';
import type { GradeLevel, RaportAppData, RombelType } from '@/src/types/raport';

interface RecapViewProps {
  data: RaportAppData;
  onChangeClass: (grade: GradeLevel, rombel: RombelType) => void;
  onOpenReport: (studentId: string) => void;
  onOpenGrades: (studentId: string) => void;
  onRestoreBackup: (jsonText: string) => { ok: boolean; message: string };
  onShowToast: (message: string, type?: 'success' | 'error') => void;
}

type StatusFilter = 'all' | 'Tuntas' | 'Belum Tuntas';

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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const printAreaRef = useRef<HTMLDivElement | null>(null);

  const grade = data.settings.tingkatKelas;
  const rombel = data.settings.rombel;
  const includeSki = grade >= 3;
  const classStudents = useMemo(
    () => data.students.filter((s) => s.kelas === grade && s.rombel === rombel),
    [data.students, grade, rombel]
  );

  const rows = useMemo(() => {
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
        const status = getMasteryStatus(finalScore);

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
  }, [classStudents, data.records, grade, includeSki, search, filter]);

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = onRestoreBackup(text);
    onShowToast(res.message, res.ok ? 'success' : 'error');
    e.target.value = '';
  };

  const handleExportPdf = async () => {
    if (!printAreaRef.current) return;
    setIsExportingPdf(true);
    try {
      const filename = `rekap-nilai-pai-kelas-${grade}${rombel}.pdf`;
      await exportElementsToPdf([printAreaRef.current], filename, 'f4');
      onShowToast('File PDF rekap nilai F4 berhasil diunduh.');
    } catch {
      onShowToast('Gagal membuat PDF rekap nilai. Silakan coba lagi.', 'error');
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <ClassSelectorBar
        tingkatKelas={grade}
        rombel={rombel}
        studentCount={classStudents.length}
        waliKelasPerGrade={data.settings.waliKelasPerGrade}
        onChangeClass={onChangeClass}
      />

      <Card>
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between no-print">
          <div>
            <CardTitle>
              Rekap Nilai PAI &amp; BP — Kelas {data.settings.tingkatKelas}
              {data.settings.rombel}
            </CardTitle>
            <CardDescription>
              Semester {data.settings.semester} · Tahun Ajaran {data.settings.tahunAjaran} · Batas Ketuntasan (KKTP): {KKTP_THRESHOLD}
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button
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
              onClick={() => {
                window.print();
                if (window.self !== window.top) {
                  onShowToast(
                    'Dialog cetak dijalankan. Jika pratinjau memblokir jendela cetak, gunakan tombol Download PDF.'
                  );
                }
              }}
              disabled={classStudents.length === 0}
            >
              <Printer className="h-4 w-4" />
              Cetak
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
          {/* Header khusus ketika diprint */}
          <div className="hidden print-only mb-4 border-b-2 border-black pb-3 text-center">
            <h2 className="text-lg font-bold uppercase">{data.settings.namaSekolah}</h2>
            <p className="text-sm">
              REKAPITULASI NILAI MATA PELAJARAN PAI &amp; BUDI PEKERTI — KELAS{' '}
              {data.settings.tingkatKelas}
              {data.settings.rombel}
            </p>
            <p className="text-xs">
              Semester {data.settings.semester} · Tahun Ajaran {data.settings.tahunAjaran}
            </p>
          </div>

          {/* Search & Status Filter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between no-print">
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

          {/* Tabel Rekap */}
          <div ref={printAreaRef} className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-3.5 py-3 w-12">No</th>
                  <th className="px-3.5 py-3">NISN</th>
                  <th className="px-3.5 py-3">Nama Lengkap</th>
                  <th className="px-3 py-3 text-center">L/P</th>
                  <th className="px-3.5 py-3 text-right">Al-Qur&apos;an Hadis</th>
                  <th className="px-3.5 py-3 text-right">Aqidah</th>
                  <th className="px-3.5 py-3 text-right">Akhlak</th>
                  <th className="px-3.5 py-3 text-right">Fikih</th>
                  <th className="px-3.5 py-3 text-right">SKI</th>
                  <th className="px-3.5 py-3 text-right">Nilai Akhir</th>
                  <th className="px-3.5 py-3 text-center">Predikat</th>
                  <th className="px-3.5 py-3">Status</th>
                  <th className="px-3.5 py-3 text-right no-print">Aksi</th>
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
                      <td className="px-3.5 py-3 text-right no-print">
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
    </div>
  );
}
