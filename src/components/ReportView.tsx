import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Loader2,
  Printer,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ClassSelectorBar } from '@/src/components/ClassSelectorBar';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import { Select } from '@/src/components/ui/select';
import { exportElementsToPdf } from '@/src/lib/pdf-export';
import {
  calculateElementAverage,
  calculateFinalScore,
  formatScore,
  generateAutoDescriptions,
  getPredicate,
  isElementActiveForGrade,
  PAI_ELEMENTS,
} from '@/src/lib/raport-calc';
import type {
  GradeLevel,
  NavSection,
  RaportAppData,
  RombelType,
  SchoolSettings,
  Student,
  StudentAcademicRecord,
  WaliKelasInfo,
} from '@/src/types/raport';

interface ReportViewProps {
  data: RaportAppData;
  selectedStudentId: string;
  onChangeClass: (grade: GradeLevel, rombel: RombelType) => void;
  onSelectStudentId: (studentId: string) => void;
  onNavigate: (section: NavSection) => void;
  onShowToast: (message: string, type?: 'success' | 'error') => void;
}

const ATTITUDE_ROWS = [
  { key: 'disiplin' as const, label: 'Disiplin' },
  { key: 'jujur' as const, label: 'Jujur' },
  { key: 'tanggungJawab' as const, label: 'Tanggung Jawab' },
  { key: 'sopanSantun' as const, label: 'Sopan Santun' },
  { key: 'peduli' as const, label: 'Peduli' },
];

interface RaportSheetBodyProps {
  student: Student;
  record: StudentAcademicRecord | undefined;
  settings: SchoolSettings;
  waliKelas: WaliKelasInfo;
}

function RaportSheetBody({ student, record, settings, waliKelas }: RaportSheetBodyProps) {
  const grade = settings.tingkatKelas;
  const finalScore = record ? calculateFinalScore(record.elements, grade) : null;
  const finalPred = getPredicate(finalScore);

  const autoDesc = record
    ? generateAutoDescriptions(student.namaLengkap, record, grade)
    : { deskripsiUmum: '', deskripsiTertinggi: '', deskripsiPerluDitingkatkan: '' };

  const descTertinggi =
    record?.descriptions.deskripsiTertinggi?.trim() || autoDesc.deskripsiTertinggi;
  const descDitingkatkan =
    record?.descriptions.deskripsiPerluDitingkatkan?.trim() ||
    autoDesc.deskripsiPerluDitingkatkan;
  const descUmum = record?.descriptions.deskripsiUmum?.trim() || autoDesc.deskripsiUmum;

  return (
    <>
      {/* KOP SEKOLAH RESMI */}
      <header className="flex items-center gap-3.5 border-b-[3px] border-double border-slate-900 pb-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-emerald-800 bg-emerald-50 text-emerald-800 p-1">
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
            Laporan Hasil Belajar Peserta Didik · Kurikulum Merdeka
          </p>
          <h2 className="mt-0.5 text-lg font-bold uppercase tracking-tight text-slate-950 leading-tight">
            {settings.namaSekolah}
          </h2>
          <p className="text-[11px] text-slate-700">
            NPSN: {settings.npsn} · {settings.alamatSekolah}
          </p>
        </div>
      </header>

      {/* JUDUL RAPORT */}
      <div className="mt-2.5 text-center">
        <h3 className="text-[13px] font-bold uppercase tracking-wide text-slate-950">
          RAPORT MATA PELAJARAN PENDIDIKAN AGAMA ISLAM DAN BUDI PEKERTI
        </h3>
      </div>

      {/* IDENTITAS SISWA */}
      <section className="mt-2.5 grid grid-cols-1 gap-x-6 gap-y-1 rounded-md border border-slate-300 bg-slate-50/50 px-3 py-2 text-[11px] sm:grid-cols-2">
        <div className="grid grid-cols-[112px_10px_1fr]">
          <span className="text-slate-600">Nama Siswa</span>
          <span>:</span>
          <span className="font-bold text-slate-950">{student.namaLengkap}</span>
        </div>
        <div className="grid grid-cols-[112px_10px_1fr]">
          <span className="text-slate-600">Kelas / Rombel</span>
          <span>:</span>
          <span className="font-semibold">
            Kelas {settings.tingkatKelas}
            {settings.rombel}
          </span>
        </div>
        <div className="grid grid-cols-[112px_10px_1fr]">
          <span className="text-slate-600">NISN / NIS</span>
          <span>:</span>
          <span className="font-mono tabular-nums">
            {student.nisn} / {student.nis}
          </span>
        </div>
        <div className="grid grid-cols-[112px_10px_1fr]">
          <span className="text-slate-600">Semester</span>
          <span>:</span>
          <span>{settings.semester}</span>
        </div>
        <div className="grid grid-cols-[112px_10px_1fr]">
          <span className="text-slate-600">Tempat, Tgl Lahir</span>
          <span>:</span>
          <span>{student.tempatTanggalLahir}</span>
        </div>
        <div className="grid grid-cols-[112px_10px_1fr]">
          <span className="text-slate-600">Tahun Ajaran</span>
          <span>:</span>
          <span className="tabular-nums">{settings.tahunAjaran}</span>
        </div>
      </section>

      {/* A. CAPAIAN KOMPETENSI PAI & BP */}
      <section className="mt-3">
        <h4 className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-950">
          A. Nilai dan Capaian Kompetensi PAI &amp; Budi Pekerti
        </h4>
        <table className="w-full border-collapse border border-slate-400 text-[11px]">
          <thead>
            <tr className="bg-emerald-50 text-slate-900">
              <th className="border border-slate-400 px-2 py-1.5 text-center w-9">No</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left">
                Elemen Mata Pelajaran
              </th>
              <th className="border border-slate-400 px-2 py-1.5 text-center w-24">
                Nilai Elemen
              </th>
              <th className="border border-slate-400 px-2 py-1.5 text-center w-28">
                Predikat
              </th>
            </tr>
          </thead>
          <tbody>
            {PAI_ELEMENTS.map((el, index) => {
              const active = isElementActiveForGrade(el.key, grade);
              const avg =
                active && record
                  ? calculateElementAverage(record.elements[el.key])
                  : null;
              const pred = getPredicate(avg === null ? null : Math.round(avg));

              return (
                <tr key={el.key}>
                  <td className="border border-slate-400 px-2 py-1 text-center tabular-nums">
                    {index + 1}
                  </td>
                  <td className="border border-slate-400 px-2 py-1 font-medium">
                    {el.label}
                    {!active && (
                      <span className="ml-1.5 text-[10px] font-normal text-slate-500">
                        (Khusus Kelas 3–6)
                      </span>
                    )}
                  </td>
                  <td className="border border-slate-400 px-2 py-1 text-center font-mono font-semibold tabular-nums">
                    {active ? formatScore(avg) : '-'}
                  </td>
                  <td className="border border-slate-400 px-2 py-1 text-center">
                    {active && avg !== null ? `${pred.letter} (${pred.label})` : '-'}
                  </td>
                </tr>
              );
            })}
            <tr className="bg-slate-50 font-bold">
              <td colSpan={2} className="border border-slate-400 px-2 py-1.5 text-right">
                Nilai Akhir PAI &amp; Budi Pekerti
              </td>
              <td className="border border-slate-400 px-2 py-1.5 text-center font-mono text-xs tabular-nums text-emerald-900">
                {formatScore(finalScore)}
              </td>
              <td className="border border-slate-400 px-2 py-1.5 text-center">
                {finalScore !== null ? `${finalPred.letter} (${finalPred.label})` : '-'}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Tabel Deskripsi Capaian */}
        <table className="mt-2 w-full border-collapse border border-slate-400 text-[11px]">
          <thead>
            <tr className="bg-emerald-50 text-slate-900">
              <th className="border border-slate-400 px-2.5 py-1.5 text-left w-1/2">
                Capaian Kompetensi Tertinggi
              </th>
              <th className="border border-slate-400 px-2.5 py-1.5 text-left w-1/2">
                Aspek Yang Perlu Ditingkatkan
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-400 px-2.5 py-1.5 align-top leading-snug">
                {descTertinggi || 'Belum ada deskripsi capaian tertinggi.'}
              </td>
              <td className="border border-slate-400 px-2.5 py-1.5 align-top leading-snug">
                {descDitingkatkan || 'Belum ada catatan peningkatan.'}
              </td>
            </tr>
            <tr>
              <td
                colSpan={2}
                className="border border-slate-400 bg-slate-50/70 px-2.5 py-1.5 leading-snug"
              >
                <strong className="font-semibold">Ringkasan Capaian: </strong>
                {descUmum || 'Nilai belum lengkap untuk menampilkan deskripsi akhir.'}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* B. SIKAP SPIRITUAL & SOSIAL */}
      <section className="mt-3">
        <h4 className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-950">
          B. Sikap Spiritual &amp; Sosial
        </h4>
        <table className="w-full border-collapse border border-slate-400 text-[11px]">
          <thead>
            <tr className="bg-emerald-50">
              <th className="border border-slate-400 px-2 py-1 text-center w-9">No</th>
              <th className="border border-slate-400 px-2 py-1 text-left">Aspek Sikap</th>
              <th className="border border-slate-400 px-2 py-1 text-center w-40">Predikat</th>
            </tr>
          </thead>
          <tbody>
            {ATTITUDE_ROWS.map((item, idx) => (
              <tr key={item.key}>
                <td className="border border-slate-400 px-2 py-1 text-center tabular-nums">
                  {idx + 1}
                </td>
                <td className="border border-slate-400 px-2 py-1">{item.label}</td>
                <td className="border border-slate-400 px-2 py-1 text-center font-semibold">
                  {record ? record.attitude[item.key] : 'Baik'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* C. EKSTRAKURIKULER & D. KETIDAKHADIRAN */}
      <section className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <h4 className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-950">
            C. Ekstrakurikuler
          </h4>
          <table className="w-full border-collapse border border-slate-400 text-[11px]">
            <thead>
              <tr className="bg-emerald-50">
                <th className="border border-slate-400 px-2 py-1 text-left">Kegiatan</th>
                <th className="border border-slate-400 px-2 py-1 text-center w-24">Predikat</th>
              </tr>
            </thead>
            <tbody>
              {record && record.extracurriculars.length > 0 ? (
                record.extracurriculars.map((ex) => (
                  <tr key={ex.id}>
                    <td className="border border-slate-400 px-2 py-1">{ex.nama || '-'}</td>
                    <td className="border border-slate-400 px-2 py-1 text-center font-medium">
                      {ex.predikat}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={2}
                    className="border border-slate-400 px-2 py-1.5 text-center text-slate-500"
                  >
                    -
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div>
          <h4 className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-950">
            D. Ketidakhadiran
          </h4>
          <table className="w-full border-collapse border border-slate-400 text-[11px]">
            <tbody>
              <tr>
                <td className="border border-slate-400 px-2 py-1">Sakit</td>
                <td className="border border-slate-400 px-2 py-1 text-right font-mono tabular-nums w-24">
                  {record?.attendance.sakit ?? 0} hari
                </td>
              </tr>
              <tr>
                <td className="border border-slate-400 px-2 py-1">Izin</td>
                <td className="border border-slate-400 px-2 py-1 text-right font-mono tabular-nums">
                  {record?.attendance.izin ?? 0} hari
                </td>
              </tr>
              <tr>
                <td className="border border-slate-400 px-2 py-1">Tanpa Keterangan</td>
                <td className="border border-slate-400 px-2 py-1 text-right font-mono tabular-nums">
                  {record?.attendance.alpha ?? 0} hari
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* E. CATATAN GURU PAI / WALI KELAS */}
      <section className="mt-3">
        <h4 className="mb-1 text-[11px] font-bold uppercase tracking-wide text-emerald-950">
          E. Catatan Guru PAI &amp; Wali Kelas
        </h4>
        <div className="min-h-[42px] rounded-sm border border-slate-400 px-2.5 py-1.5 text-[11px] leading-snug">
          {record?.teacherNote?.trim() ||
            'Terus tingkatkan semangat belajar dan akhlak mulia.'}
        </div>
      </section>

      {/* PENGESAHAN & TANDA TANGAN */}
      <footer className="mt-4 text-[11px]">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="flex flex-col justify-between">
            <div>
              <p className="text-slate-600">&nbsp;</p>
              <p className="font-medium">Orang Tua / Wali Murid</p>
            </div>
            <div className="mt-10">
              <p className="mx-auto w-36 border-b border-slate-800 pb-0.5">&nbsp;</p>
            </div>
          </div>

          <div className="flex flex-col justify-between">
            <div>
              <p className="text-slate-600">&nbsp;</p>
              <p className="font-medium">Guru PAI &amp; Budi Pekerti</p>
            </div>
            <div className="mt-10">
              <p className="font-bold underline">{settings.namaGuruPai}</p>
              <p className="font-mono text-[10px] text-slate-700 tabular-nums">
                NIP. {settings.nipGuruPai || '-'}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between">
            <div>
              <p>
                {settings.kota}, {settings.tanggalRaport}
              </p>
              <p className="font-medium">
                Wali Kelas {settings.tingkatKelas}
                {settings.rombel}
              </p>
            </div>
            <div className="mt-10">
              <p className="font-bold underline">{waliKelas.nama || settings.namaWaliKelas}</p>
              <p className="font-mono text-[10px] text-slate-700 tabular-nums">
                NIP. {waliKelas.nip || settings.nipWaliKelas || '-'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 text-center">
          <p className="text-slate-700">Mengetahui,</p>
          <p className="font-medium">Kepala Sekolah {settings.namaSekolah}</p>
          <div className="mt-10">
            <p className="font-bold underline">{settings.namaKepalaSekolah}</p>
            <p className="font-mono text-[10px] text-slate-700 tabular-nums">
              NIP. {settings.nipKepalaSekolah || '-'}
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}

interface RaportCoverBodyProps {
  student: Student;
  settings: SchoolSettings;
}

function RaportCoverBody({ student, settings }: RaportCoverBodyProps) {
  return (
    <div className="flex h-full min-h-[1150px] flex-col border-[3px] border-emerald-900 bg-white p-1.5">
      <div className="flex flex-1 flex-col border border-amber-600/90 p-1.5">
        <div className="relative flex flex-1 flex-col justify-between border-[1.5px] border-emerald-800 px-10 py-10 text-center">
          {/* Aksen Sudut Resmi Emas */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-2 top-2 h-6 w-6 border-l-[3px] border-t-[3px] border-amber-600"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-2 h-6 w-6 border-r-[3px] border-t-[3px] border-amber-600"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 h-6 w-6 border-b-[3px] border-l-[3px] border-amber-600"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2 h-6 w-6 border-b-[3px] border-r-[3px] border-amber-600"
          />

          {/* BAGIAN ATAS: IDENTITAS INSTANSI & LOGO */}
          <div className="space-y-4 pt-2">
            <div className="space-y-1">
              <p className="text-[11px] font-bold tracking-[0.24em] text-emerald-900 uppercase">
                Kurikulum Merdeka · Sekolah Dasar
              </p>
              <h1 className="text-2xl font-extrabold uppercase tracking-wide text-slate-950">
                {settings.namaSekolah}
              </h1>
              <p className="text-xs font-medium tracking-wider text-slate-600">
                NPSN: {settings.npsn || '-'}
              </p>
            </div>

            {/* Ornamen Garis Emas & Bintang Delapan */}
            <div className="mx-auto flex max-w-md items-center gap-3">
              <div className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-amber-600 to-emerald-800" />
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 text-amber-600"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 1l2.4 5.6L20 9l-5.6 2.4L12 17l-2.4-5.6L4 9l5.6-2.4L12 1z" />
              </svg>
              <div className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-amber-600 to-emerald-800" />
            </div>

            {/* Lambang Sekolah */}
            <div className="flex justify-center pt-4">
              <div className="flex h-32 w-32 items-center justify-center rounded-2xl border-2 border-emerald-800/30 bg-emerald-50/40 p-3 shadow-xs">
                {settings.logoSekolah ? (
                  <img
                    src={settings.logoSekolah}
                    alt={`Logo ${settings.namaSekolah}`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <svg
                    viewBox="0 0 64 64"
                    className="h-24 w-24 text-emerald-800"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <polygon
                      points="32,6 39,20 54,22 43,33 46,48 32,41 18,48 21,33 10,22 25,20"
                      stroke="#065f46"
                      fill="#ecfdf5"
                    />
                    <circle cx="32" cy="29" r="7" stroke="#b45309" strokeWidth="2" />
                    <path d="M18 54H46" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                )}
              </div>
            </div>
          </div>

          {/* BAGIAN TENGAH: JUDUL RESMI RAPORT & IDENTITAS PESERTA DIDIK */}
          <div className="my-auto space-y-8 py-6">
            <div className="space-y-2.5">
              <p className="text-xs font-bold tracking-[0.22em] text-amber-800 uppercase">
                Laporan Hasil Belajar Peserta Didik
              </p>
              <h2 className="text-3xl font-extrabold uppercase tracking-wider text-emerald-950">
                RAPORT PAI &amp; BUDI PEKERTI
              </h2>
              <p className="mx-auto max-w-lg text-sm font-semibold tracking-wide text-slate-700 uppercase">
                Mata Pelajaran Pendidikan Agama Islam dan Budi Pekerti
              </p>
            </div>

            {/* Plakat Nama Peserta Didik */}
            <div className="mx-auto max-w-lg space-y-3">
              <p className="text-[11px] font-bold tracking-[0.2em] text-slate-600 uppercase">
                Nama Peserta Didik :
              </p>
              <div className="border-2 border-emerald-900 bg-emerald-50/45 px-6 py-4 shadow-xs">
                <p className="text-xl font-extrabold uppercase tracking-wide text-slate-950">
                  {student.namaLengkap}
                </p>
              </div>
              <div className="pt-1 font-mono text-sm font-semibold text-slate-800 tabular-nums">
                NISN : {student.nisn} &nbsp;|&nbsp; NIS : {student.nis}
              </div>
            </div>

            {/* Ringkasan Kelas & Tahun Ajaran */}
            <div className="mx-auto grid max-w-md grid-cols-3 divide-x divide-emerald-800/25 rounded-md border border-emerald-800/30 bg-slate-50/70 py-3 text-xs">
              <div className="px-2">
                <p className="text-[10px] font-semibold text-slate-500 uppercase">Kelas / Rombel</p>
                <p className="mt-0.5 font-bold text-emerald-950">
                  Kelas {settings.tingkatKelas}
                  {settings.rombel}
                </p>
              </div>
              <div className="px-2">
                <p className="text-[10px] font-semibold text-slate-500 uppercase">Semester</p>
                <p className="mt-0.5 font-bold text-emerald-950">{settings.semester}</p>
              </div>
              <div className="px-2">
                <p className="text-[10px] font-semibold text-slate-500 uppercase">Tahun Ajaran</p>
                <p className="mt-0.5 font-bold text-emerald-950 tabular-nums">
                  {settings.tahunAjaran}
                </p>
              </div>
            </div>
          </div>

          {/* BAGIAN BAWAH: ALAMAT SEKOLAH RESMI */}
          <div className="space-y-3 pb-2">
            <div className="mx-auto flex max-w-md items-center gap-3">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-amber-600 to-emerald-800" />
              <span className="text-[10px] font-bold tracking-[0.2em] text-amber-800 uppercase">
                F4 Resmi
              </span>
              <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-amber-600 to-emerald-800" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold uppercase tracking-wide text-emerald-950">
                {settings.namaSekolah}
              </p>
              <p className="mx-auto max-w-lg text-xs text-slate-700 leading-relaxed">
                {settings.alamatSekolah}
              </p>
              <p className="text-xs font-semibold text-slate-800">
                {settings.kota} · Tahun Ajaran {settings.tahunAjaran}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

type ReportDocMode = 'isi' | 'jilid' | 'lengkap';

export function ReportView({
  data,
  selectedStudentId,
  onChangeClass,
  onSelectStudentId,
  onNavigate,
  onShowToast,
}: ReportViewProps) {
  const [printAllMode, setPrintAllMode] = useState(false);
  const [docMode, setDocMode] = useState<ReportDocMode>('isi');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(100);
  const sheetsContainerRef = useRef<HTMLDivElement | null>(null);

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
  const students = useMemo(
    () => data.students.filter((s) => s.kelas === grade && s.rombel === rombel),
    [data.students, grade, rombel]
  );

  const activeWali: WaliKelasInfo = data.settings.waliKelasPerGrade?.[grade] ?? {
    nama: data.settings.namaWaliKelas,
    nip: data.settings.nipWaliKelas,
  };

  const currentIndex = students.findIndex((s) => s.id === selectedStudentId);
  const activeStudent = currentIndex >= 0 ? students[currentIndex] : students[0];

  if (students.length === 0 || !activeStudent) {
    return (
      <div className="space-y-6">
        <ClassSelectorBar
          tingkatKelas={grade}
          rombel={rombel}
          studentCount={students.length}
          waliKelasPerGrade={data.settings.waliKelasPerGrade}
          onChangeClass={onChangeClass}
        />
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Users className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-800">
              Belum Ada Raport di Kelas {grade}
              {rombel}
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-600">
              Silakan tambahkan siswa atau muat 5 siswa contoh untuk Kelas {grade}
              {rombel} di menu Data Siswa.
            </p>
            <Button className="mt-5" onClick={() => onNavigate('students')}>
              Buka Data Siswa
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const studentsToRender: Student[] = printAllMode ? students : [activeStudent];

  const handleOpenPreview = () => {
    setPreviewZoom(95);
    setIsPreviewOpen(true);
  };

  const handlePrint = () => {
    window.print();
    if (window.self !== window.top) {
      onShowToast(
        'Perintah cetak dijalankan. Jika dialog printer diblokir jendela pratinjau, gunakan tombol Download PDF.'
      );
    }
  };

  const handleDownloadPdf = async () => {
    if (!sheetsContainerRef.current) return;
    const sheetElements = Array.from(
      sheetsContainerRef.current.querySelectorAll<HTMLElement>('.raport-sheet')
    );
    if (sheetElements.length === 0) return;

    setIsGeneratingPdf(true);
    try {
      const safeName = activeStudent.namaLengkap
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const prefix =
        docMode === 'jilid'
          ? 'Jilid-Raport-PAI'
          : docMode === 'lengkap'
            ? 'Raport-Lengkap-PAI'
            : 'Raport-PAI';
      const filename = printAllMode
        ? `${prefix}-Kelas-${grade}${rombel}-F4.pdf`
        : `${prefix}-${safeName || 'siswa'}-Kelas-${grade}${rombel}-F4.pdf`;

      await exportElementsToPdf(sheetElements, filename, 'f4');
      onShowToast(
        printAllMode
          ? `PDF F4 (${sheetElements.length} lembar) Kelas ${grade}${rombel} berhasil diunduh.`
          : `PDF F4 ${docMode === 'jilid' ? 'Jilid Raport' : docMode === 'lengkap' ? 'Jilid & Isi Raport' : 'Raport'} ${activeStudent.namaLengkap} berhasil diunduh.`
      );
    } catch {
      onShowToast('Gagal membuat file PDF. Silakan coba kembali.', 'error');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <ClassSelectorBar
          tingkatKelas={grade}
          rombel={rombel}
          studentCount={students.length}
          waliKelasPerGrade={data.settings.waliKelasPerGrade}
          onChangeClass={onChangeClass}
        />
      </div>

      {/* Toolbar Pratinjau & Unduh PDF (tersembunyi saat print) */}
      <Card className="no-print">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() =>
                    currentIndex > 0 && onSelectStudentId(students[currentIndex - 1].id)
                  }
                  disabled={printAllMode || currentIndex <= 0}
                  aria-label="Siswa sebelumnya"
                  title="Siswa sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="min-w-[240px] sm:w-72">
                  <Select
                    aria-label="Pilih siswa untuk dicetak"
                    value={activeStudent.id}
                    disabled={printAllMode}
                    onChange={(e) => onSelectStudentId(e.target.value)}
                  >
                    {students.map((s, idx) => (
                      <option key={s.id} value={s.id}>
                        {idx + 1}. {s.namaLengkap}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() =>
                    currentIndex < students.length - 1 &&
                    onSelectStudentId(students[currentIndex + 1].id)
                  }
                  disabled={printAllMode || currentIndex >= students.length - 1}
                  aria-label="Siswa berikutnya"
                  title="Siswa berikutnya"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setDocMode('isi')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    docMode === 'isi'
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Isi Raport
                </button>
                <button
                  type="button"
                  onClick={() => setDocMode('jilid')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    docMode === 'jilid'
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Jilid Raport (F4)
                </button>
                <button
                  type="button"
                  onClick={() => setDocMode('lengkap')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    docMode === 'lengkap'
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Jilid + Isi
                </button>
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setPrintAllMode(false)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    !printAllMode
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  1 Siswa
                </button>
                <button
                  type="button"
                  onClick={() => setPrintAllMode(true)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    printAllMode
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua ({students.length})
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button onClick={handleOpenPreview} disabled={isGeneratingPdf}>
                <Eye className="h-4 w-4" />
                {printAllMode ? `Pratinjau (${students.length} Siswa)` : 'Pratinjau'}
              </Button>
              <Button variant="gold" onClick={handleDownloadPdf} disabled={isGeneratingPdf}>
                {isGeneratingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                {isGeneratingPdf ? 'Membuat PDF...' : 'Download PDF'}
              </Button>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Format kertas otomatis <strong>F4 (215 × 330 mm) · 1 Lembar Utuh per Halaman</strong>. Pilih{' '}
            <strong>Jilid Raport (F4)</strong> untuk sampul resmi, atau <strong>Jilid + Isi</strong> untuk mencetak lengkap.
          </p>
        </CardContent>
      </Card>

      {/* Dokumen Raport Resmi & Jilid Raport (Ukuran F4) */}
      <div ref={sheetsContainerRef} className="space-y-8 overflow-x-auto pb-2">
        {studentsToRender.map((student) => (
          <React.Fragment key={student.id}>
            {(docMode === 'jilid' || docMode === 'lengkap') && (
              <article className="raport-sheet raport-cover-sheet print-page-break mx-auto min-h-[1220px] w-[800px] rounded-xl border border-slate-300 bg-white p-7 text-slate-900 shadow-xs">
                <RaportCoverBody student={student} settings={data.settings} />
              </article>
            )}
            {(docMode === 'isi' || docMode === 'lengkap') && (
              <article className="raport-sheet print-page-break mx-auto w-[800px] rounded-xl border border-slate-300 bg-white p-7 text-slate-900 shadow-xs">
                <RaportSheetBody
                  student={student}
                  record={data.records[student.id]}
                  settings={data.settings}
                  waliKelas={activeWali}
                />
              </article>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Modal Pratinjau Kertas F4 (no-print) */}
      {isPreviewOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-slate-900/85 backdrop-blur-xs no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Cetak Raport F4"
        >
          {/* Bar Kontrol Pratinjau */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 bg-slate-900 px-4 py-3 text-white sm:px-6">
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">
                Pratinjau {docMode === 'jilid' ? 'Jilid Raport' : docMode === 'lengkap' ? 'Jilid & Isi Raport' : 'Raport'} F4 (215 × 330 mm) —{' '}
                {printAllMode
                  ? `Semua Siswa (${studentsToRender.length} Siswa)`
                  : activeStudent.namaLengkap}
              </p>
              <p className="text-xs text-slate-300">
                Kelas {grade}
                {rombel} · Semester {data.settings.semester} ({data.settings.tahunAjaran}) · Ukuran F4 (215 × 330 mm)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => setPreviewZoom((z) => Math.max(55, z - 15))}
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
                  onClick={() => setPreviewZoom((z) => Math.min(130, z + 15))}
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
                disabled={isGeneratingPdf}
                className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700 hover:text-white"
              >
                <Printer className="h-4 w-4" />
                Cetak
              </Button>

              <Button
                size="sm"
                variant="gold"
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf}
              >
                {isGeneratingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                {isGeneratingPdf ? 'Membuat PDF...' : 'Download PDF'}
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

          {/* Kanvas Kertas F4 Pratinjau */}
          <div className="flex-1 overflow-auto p-4 sm:p-8">
            <div
              className="mx-auto flex flex-col items-center gap-8 origin-top transition-transform duration-150"
              style={{
                transform: `scale(${previewZoom / 100})`,
                width: 'fit-content',
              }}
            >
              {studentsToRender.map((student, studentIdx) => (
                <React.Fragment key={`preview-${student.id}`}>
                  {(docMode === 'jilid' || docMode === 'lengkap') && (
                    <div className="w-[800px] space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-300 px-1">
                        <span>
                          Jilid Raport {studentIdx + 1} · {student.namaLengkap}
                        </span>
                        <span>Ukuran F4 (215 × 330 mm) · Sampul Resmi</span>
                      </div>

                      <div className="min-h-[1220px] rounded-sm bg-white p-8 text-slate-900 shadow-2xl">
                        <RaportCoverBody student={student} settings={data.settings} />
                      </div>
                    </div>
                  )}

                  {(docMode === 'isi' || docMode === 'lengkap') && (
                    <div className="w-[800px] space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-300 px-1">
                        <span>
                          Isi Raport {studentIdx + 1} · {student.namaLengkap}
                        </span>
                        <span>Ukuran F4 (215 × 330 mm) · 1 Lembar Utuh</span>
                      </div>

                      <div className="min-h-[1220px] rounded-sm bg-white p-8 text-slate-900 shadow-2xl">
                        <RaportSheetBody
                          student={student}
                          record={data.records[student.id]}
                          settings={data.settings}
                          waliKelas={activeWali}
                        />
                      </div>
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
