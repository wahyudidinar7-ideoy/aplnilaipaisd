import React, { useRef } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Upload,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { ClassSelectorBar } from '@/src/components/ClassSelectorBar';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import {
  calculateFinalScore,
  formatScore,
  getMasteryStatus,
  getPredicate,
  KKTP_THRESHOLD,
} from '@/src/lib/raport-calc';
import { exportBackupJson, triggerDownloadFile } from '@/src/lib/storage';
import type { GradeLevel, NavSection, RaportAppData, RombelType } from '@/src/types/raport';

interface DashboardViewProps {
  data: RaportAppData;
  onChangeClass: (grade: GradeLevel, rombel: RombelType) => void;
  onNavigate: (section: NavSection) => void;
  onOpenReportForStudent: (studentId: string) => void;
  onRestoreBackup: (jsonText: string) => { ok: boolean; message: string };
  onShowToast: (message: string, type?: 'success' | 'error') => void;
}

export function DashboardView({
  data,
  onChangeClass,
  onNavigate,
  onOpenReportForStudent,
  onRestoreBackup,
  onShowToast,
}: DashboardViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const grade = data.settings.tingkatKelas;
  const rombel = data.settings.rombel;
  const classStudents = data.students.filter(
    (s) => s.kelas === grade && s.rombel === rombel
  );
  const activeWali = data.settings.waliKelasPerGrade?.[grade] ?? {
    nama: data.settings.namaWaliKelas,
    nip: data.settings.nipWaliKelas,
  };

  const studentStats = classStudents.map((student) => {
    const rec = data.records[student.id];
    const finalScore = rec ? calculateFinalScore(rec.elements, grade) : null;
    const status = getMasteryStatus(finalScore);
    const predicate = getPredicate(finalScore);
    return {
      student,
      finalScore,
      status,
      predicate,
    };
  });

  const gradedStudents = studentStats.filter((item) => item.finalScore !== null);
  const totalStudents = classStudents.length;
  const classAverage =
    gradedStudents.length > 0
      ? Math.round(
          (gradedStudents.reduce((acc, item) => acc + (item.finalScore ?? 0), 0) /
            gradedStudents.length) *
            10
        ) / 10
      : null;

  const passedCount = gradedStudents.filter((item) => (item.finalScore ?? 0) >= KKTP_THRESHOLD).length;
  const notPassedCount = gradedStudents.filter((item) => (item.finalScore ?? 0) < KKTP_THRESHOLD).length;
  const ungradedCount = totalStudents - gradedStudents.length;

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = onRestoreBackup(text);
    onShowToast(res.message, res.ok ? 'success' : 'error');
    e.target.value = '';
  };

  const handleDownloadSampleStudentsCsv = () => {
    const csv = [
      'NISN,Nama,Jenis Kelamin,NIS,Tempat Tanggal Lahir',
      '0154829101,Ahmad Fauzan,L,240101,"Depok, 12 Maret 2015"',
      '0154829102,Siti Aisyah Nurhaliza,P,240102,"Jakarta, 24 Juli 2015"',
      '0154829103,Budi Santoso,L,240103,"Bogor, 05 November 2015"',
      '0154829104,Zahra Putri Ramadhani,P,240104,"Depok, 18 Agustus 2015"',
      '0154829105,Muhammad Rizky Pratama,L,240105,"Bekasi, 09 Januari 2016"',
    ].join('\n');
    triggerDownloadFile('contoh-siswa-kelas-4.csv', '\uFEFF' + csv, 'text/csv;charset=utf-8');
    onShowToast('Template contoh-siswa-kelas-4.csv berhasil diunduh.');
  };

  const handleDownloadSampleGradesCsv = () => {
    const csv = [
      'NISN,Nama Lengkap,Elemen,Sumatif 1,Sumatif 2,STS,SAS,Tugas,Rata-Rata',
      "0154829101,Ahmad Fauzan,Al-Qur'an Hadis,92,94,90,93,95,92.8",
      '0154829101,Ahmad Fauzan,Aqidah,90,92,89,91,93,91.0',
      '0154829101,Ahmad Fauzan,Akhlak,91,93,90,92,94,92.0',
      '0154829101,Ahmad Fauzan,Fikih,88,90,89,92,91,90.0',
      '0154829101,Ahmad Fauzan,SKI,91,90,88,92,94,91.0',
      "0154829102,Siti Aisyah Nurhaliza,Al-Qur'an Hadis,95,96,94,95,97,95.4",
    ].join('\n');
    triggerDownloadFile('contoh-nilai-kelas-4.csv', '\uFEFF' + csv, 'text/csv;charset=utf-8');
    onShowToast('Contoh nilai PAI & BP Kelas 4 berhasil diunduh.');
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

      {/* Banner Ringkas Sekolah & Aksi Cepat */}
      <div className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-800 via-emerald-700 to-emerald-800 p-6 text-white">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-amber-200">
              Kurikulum Merdeka · Kelas {grade}
              {rombel} · Semester {data.settings.semester} ({data.settings.tahunAjaran})
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-balance">
              {data.settings.namaSekolah}
            </h2>
            <p className="text-sm text-emerald-100">
              Guru PAI &amp; BP: {data.settings.namaGuruPai} · Wali Kelas {grade}:{' '}
              {activeWali.nama}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="gold"
              onClick={() => onNavigate('grades')}
              className="bg-amber-500 text-slate-950 hover:bg-amber-400"
            >
              <BookOpen className="h-4 w-4" />
              Input Nilai Siswa
            </Button>
            <Button
              variant="outline"
              onClick={() => onNavigate('report')}
              className="border-emerald-300/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Eye className="h-4 w-4" />
              Pratinjau Raport
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-600">Jumlah Siswa</p>
              <Users className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
              {totalStudents}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Terdaftar di Kelas {data.settings.tingkatKelas}
              {data.settings.rombel}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-600">Rata-rata Kelas</p>
              <BarChart3 className="h-5 w-5 text-amber-600" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
              {formatScore(classAverage)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Dari {gradedStudents.length} siswa yang sudah dinilai
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-600">Siswa Tuntas (&ge; 75)</p>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-bold text-emerald-700 tabular-nums">
              {passedCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {gradedStudents.length > 0
                ? `${Math.round((passedCount / gradedStudents.length) * 100)}% ketuntasan klasikal`
                : 'Belum ada nilai masuk'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-600">Belum Tuntas (&lt; 75)</p>
              <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-bold text-amber-700 tabular-nums">
              {notPassedCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {ungradedCount > 0
                ? `${ungradedCount} siswa belum memiliki nilai`
                : 'Semua siswa sudah dinilai'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Grafik Batang Nilai Siswa & Ringkasan */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Grafik Nilai Akhir PAI &amp; BP</CardTitle>
              <CardDescription>
                Perbandingan nilai akhir siswa terhadap batas ketuntasan (KKTP {KKTP_THRESHOLD})
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => onNavigate('recap')}>
              Lihat Rekap Lengkap
            </Button>
          </CardHeader>
          <CardContent>
            {studentStats.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Users className="h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-medium text-slate-700">
                  Belum ada data siswa di kelas ini
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tambahkan siswa atau muat 5 siswa contoh di menu Data Siswa.
                </p>
                <Button className="mt-4" size="sm" onClick={() => onNavigate('students')}>
                  Buka Data Siswa
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-xs bg-emerald-600" />
                    Tuntas (&ge; {KKTP_THRESHOLD})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-xs bg-amber-500" />
                    Belum Tuntas (&lt; {KKTP_THRESHOLD})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-xs bg-slate-200" />
                    Belum Dinilai
                  </span>
                </div>

                {/* Chart Batang Responsif */}
                <div className="overflow-x-auto pb-2">
                  <div className="relative min-w-[460px] pt-6">
                    {/* Garis acuan KKTP 75 */}
                    <div
                      className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-amber-500/80"
                      style={{ bottom: `${34 + (KKTP_THRESHOLD / 100) * 180}px` }}
                    >
                      <span className=" -top-5 right-0 absolute bg-white px-1.5 text-[11px] font-medium text-amber-700 tabular-nums">
                        KKTP {KKTP_THRESHOLD}
                      </span>
                    </div>

                    <div className="flex items-end gap-3 border-b border-slate-200 px-2 pb-1">
                      {studentStats.map(({ student, finalScore, status }) => {
                        const scoreValue = finalScore ?? 0;
                        const barHeight = finalScore === null ? 16 : Math.max(20, (scoreValue / 100) * 180);
                        const barColor =
                          finalScore === null
                            ? 'bg-slate-200 text-slate-500'
                            : status === 'Tuntas'
                              ? 'bg-emerald-600 hover:bg-emerald-700'
                              : 'bg-amber-500 hover:bg-amber-600';

                        const shortName = student.namaLengkap.split(' ').slice(0, 2).join(' ');

                        return (
                          <button
                            key={student.id}
                            type="button"
                            onClick={() => onOpenReportForStudent(student.id)}
                            className="group flex flex-1 min-w-[68px] flex-col items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-md"
                            title={`Klik untuk melihat raport ${student.namaLengkap}`}
                          >
                            <span className="mb-1.5 text-xs font-semibold text-slate-800 tabular-nums">
                              {formatScore(finalScore)}
                            </span>
                            <div className="flex h-[180px] w-full max-w-[46px] items-end justify-center">
                              <div
                                className={`w-full rounded-t-md transition-colors ${barColor}`}
                                style={{ height: `${barHeight}px` }}
                              />
                            </div>
                            <span className="mt-2 w-full truncate text-center text-xs font-medium text-slate-700 group-hover:text-emerald-700">
                              {shortName}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Template Contoh & Backup/Restore */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Template &amp; Contoh Untuk Guru</CardTitle>
              <CardDescription>
                Unduh file contoh agar pengisian data siswa dan nilai lebih cepat
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={handleDownloadSampleStudentsCsv}
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                1. Contoh Siswa Kelas 4 (CSV)
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={handleDownloadSampleGradesCsv}
              >
                <Award className="h-4 w-4 text-amber-600" />
                2. Contoh Nilai PAI &amp; BP (CSV)
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => {
                  if (classStudents[0]) {
                    onOpenReportForStudent(classStudents[0].id);
                  } else {
                    onNavigate('report');
                  }
                }}
              >
                <FileText className="h-4 w-4 text-emerald-700" />
                3. Lihat Contoh Raport Resmi
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Backup &amp; Restore Data</CardTitle>
              <CardDescription>
                Simpan cadangan seluruh data browser ke file JSON atau pulihkan kembali
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => {
                  exportBackupJson(data);
                  onShowToast('File backup JSON berhasil diunduh.');
                }}
              >
                <Download className="h-4 w-4" />
                Backup Data (Download JSON)
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleRestoreFile}
              />
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                Restore Data (Upload JSON)
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
