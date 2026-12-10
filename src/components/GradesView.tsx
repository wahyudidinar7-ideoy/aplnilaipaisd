import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Wand2,
} from 'lucide-react';
import { ClassSelectorBar } from '@/src/components/ClassSelectorBar';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Select } from '@/src/components/ui/select';
import { Textarea } from '@/src/components/ui/textarea';
import {
  ASSESSMENT_COMPONENTS,
  calculateElementAverage,
  calculateFinalScore,
  formatScore,
  generateAutoDescriptions,
  getMasteryStatus,
  getPredicate,
  isElementActiveForGrade,
  PAI_ELEMENTS,
} from '@/src/lib/raport-calc';
import type {
  AssessmentComponentKey,
  AttitudePredicate,
  AttitudeScores,
  ElementKey,
  GradeLevel,
  NavSection,
  RombelType,
  Student,
  StudentAcademicRecord,
  WaliKelasMap,
} from '@/src/types/raport';

interface GradesViewProps {
  students: Student[];
  records: Record<string, StudentAcademicRecord>;
  gradeLevel: GradeLevel;
  rombel: RombelType;
  kktp: number;
  waliKelasPerGrade: WaliKelasMap;
  onChangeClass: (grade: GradeLevel, rombel: RombelType) => void;
  onChangeKktp: (kktp: number) => void;
  selectedStudentId: string;
  onSelectStudentId: (studentId: string) => void;
  onUpdateRecord: (studentId: string, updated: StudentAcademicRecord) => void;
  onGenerateAllDescriptions: () => void;
  onOpenReport: (studentId: string) => void;
  onNavigate: (section: NavSection) => void;
  onShowToast: (message: string, type?: 'success' | 'error') => void;
}

type GradesTab = 'nilai' | 'deskripsi' | 'sikap';

const ATTITUDE_ASPECTS: { key: keyof AttitudeScores; label: string }[] = [
  { key: 'disiplin', label: 'Disiplin' },
  { key: 'jujur', label: 'Jujur' },
  { key: 'tanggungJawab', label: 'Tanggung Jawab' },
  { key: 'sopanSantun', label: 'Sopan Santun' },
  { key: 'peduli', label: 'Peduli' },
];

const ATTITUDE_OPTIONS: AttitudePredicate[] = [
  'Sangat Baik',
  'Baik',
  'Cukup',
  'Perlu Bimbingan',
];

export function GradesView({
  students,
  records,
  gradeLevel,
  rombel,
  kktp,
  waliKelasPerGrade,
  onChangeClass,
  onChangeKktp,
  selectedStudentId,
  onSelectStudentId,
  onUpdateRecord,
  onGenerateAllDescriptions,
  onOpenReport,
  onNavigate,
  onShowToast,
}: GradesViewProps) {
  const [activeTab, setActiveTab] = useState<GradesTab>('nilai');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});

  const currentIndex = students.findIndex((s) => s.id === selectedStudentId);
  const activeStudent = currentIndex >= 0 ? students[currentIndex] : students[0];
  const activeRecord = activeStudent ? records[activeStudent.id] : undefined;

  useEffect(() => {
    setFieldErrors({});
    setDraftValues({});
  }, [activeStudent?.id]);

  if (!activeStudent || !activeRecord) {
    return (
      <div className="space-y-6">
        <ClassSelectorBar
          tingkatKelas={gradeLevel}
          rombel={rombel}
          studentCount={students.length}
          waliKelasPerGrade={waliKelasPerGrade}
          onChangeClass={onChangeClass}
        />
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Users className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-800">
              Belum Ada Siswa di Kelas {gradeLevel}
              {rombel}
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-600">
              Tambahkan data siswa untuk Kelas {gradeLevel}
              {rombel} di menu Data Siswa atau muat 5 siswa contoh.
            </p>
            <Button className="mt-5" onClick={() => onNavigate('students')}>
              Buka Menu Data Siswa
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const finalScore = calculateFinalScore(activeRecord.elements, gradeLevel);
  const predicate = getPredicate(finalScore);
  const mastery = getMasteryStatus(finalScore, kktp);

  const handlePrevStudent = () => {
    if (currentIndex > 0) {
      onSelectStudentId(students[currentIndex - 1].id);
    }
  };

  const handleNextStudent = () => {
    if (currentIndex >= 0 && currentIndex < students.length - 1) {
      onSelectStudentId(students[currentIndex + 1].id);
    }
  };

  const handleScoreChange = (
    elementKey: ElementKey,
    compKey: AssessmentComponentKey,
    rawValue: string
  ) => {
    const fieldId = `${elementKey}.${compKey}`;
    setDraftValues((prev) => ({ ...prev, [fieldId]: rawValue }));

    if (rawValue.trim() === '') {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
      const nextElements = {
        ...activeRecord.elements,
        [elementKey]: {
          ...activeRecord.elements[elementKey],
          [compKey]: null,
        },
      };
      onUpdateRecord(activeStudent.id, { ...activeRecord, elements: nextElements });
      return;
    }

    const num = Number(rawValue);
    if (Number.isNaN(num) || num < 0 || num > 100) {
      setFieldErrors((prev) => ({
        ...prev,
        [fieldId]: 'Nilai harus antara 0 - 100',
      }));
      return;
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });

    const nextElements = {
      ...activeRecord.elements,
      [elementKey]: {
        ...activeRecord.elements[elementKey],
        [compKey]: num,
      },
    };
    onUpdateRecord(activeStudent.id, { ...activeRecord, elements: nextElements });
  };

  const handleGenerateSingleDescription = () => {
    const generated = generateAutoDescriptions(
      activeStudent.namaLengkap,
      activeRecord,
      gradeLevel
    );
    if (!generated.deskripsiUmum) {
      onShowToast(
        'Isi minimal satu nilai elemen siswa ini terlebih dahulu sebelum membuat deskripsi.',
        'error'
      );
      return;
    }
    onUpdateRecord(activeStudent.id, {
      ...activeRecord,
      descriptions: generated,
    });
    onShowToast(`Deskripsi otomatis untuk ${activeStudent.namaLengkap} berhasil dibuat.`);
  };

  const handleAddExtracurricular = (presetName = '') => {
    if (presetName) {
      const normalizedTarget = presetName.toLowerCase();
      const alreadyExists = activeRecord.extracurriculars.some((item) => {
        const current = item.nama.trim().toLowerCase();
        return current === normalizedTarget || (normalizedTarget.includes('btq') && current.includes('btq'));
      });
      if (alreadyExists) {
        onShowToast(`Ekstrakurikuler ${presetName} sudah ada dalam daftar siswa ini.`, 'error');
        return;
      }
    }

    const nextItem = {
      id: `ekskul-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      nama: presetName,
      predikat: 'Baik' as AttitudePredicate,
    };
    onUpdateRecord(activeStudent.id, {
      ...activeRecord,
      extracurriculars: [...activeRecord.extracurriculars, nextItem],
    });
  };

  const handleRemoveExtracurricular = (id: string) => {
    onUpdateRecord(activeStudent.id, {
      ...activeRecord,
      extracurriculars: activeRecord.extracurriculars.filter((item) => item.id !== id),
    });
  };

  const hasAnyError = Object.keys(fieldErrors).length > 0;

  return (
    <div className="space-y-6">
      <ClassSelectorBar
        tingkatKelas={gradeLevel}
        rombel={rombel}
        studentCount={students.length}
        waliKelasPerGrade={waliKelasPerGrade}
        onChangeClass={onChangeClass}
      />

      {/* Bar Pilih Siswa & Aksi Global */}
      <Card>
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handlePrevStudent}
                  disabled={currentIndex <= 0}
                  aria-label="Siswa sebelumnya"
                  title="Siswa sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="min-w-[240px] flex-1 sm:w-72">
                  <Select
                    aria-label="Pilih Siswa"
                    value={activeStudent.id}
                    onChange={(e) => onSelectStudentId(e.target.value)}
                  >
                    {students.map((s, idx) => (
                      <option key={s.id} value={s.id}>
                        {idx + 1}. {s.namaLengkap} ({s.nisn})
                      </option>
                    ))}
                  </Select>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleNextStudent}
                  disabled={currentIndex >= students.length - 1}
                  aria-label="Siswa berikutnya"
                  title="Siswa berikutnya"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700">
                <span>
                  Nilai Akhir:{' '}
                  <strong className="font-mono text-base text-slate-950 tabular-nums">
                    {formatScore(finalScore)}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>
                  Predikat:{' '}
                  <strong className="text-slate-950">
                    {predicate.letter} ({predicate.label})
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span
                  className={
                    mastery === 'Tuntas'
                      ? 'font-semibold text-emerald-700'
                      : mastery === 'Belum Tuntas'
                        ? 'font-semibold text-amber-700'
                        : 'text-slate-500'
                  }
                >
                  {mastery}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="font-medium">KKTP:</span>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    aria-label="Nilai KKTP PAI & BP"
                    value={kktp}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      if (!Number.isFinite(raw)) return;
                      onChangeKktp(Math.max(0, Math.min(100, Math.round(raw))));
                    }}
                    className="h-8 w-16 px-2 text-center font-mono text-xs font-bold tabular-nums"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="gold"
                onClick={() => {
                  onGenerateAllDescriptions();
                  onShowToast('Deskripsi otomatis seluruh siswa berhasil diperbarui.');
                }}
              >
                <Sparkles className="h-4 w-4" />
                Buat Deskripsi Otomatis Semua Siswa
              </Button>
              <Button variant="outline" onClick={() => onOpenReport(activeStudent.id)}>
                <FileText className="h-4 w-4 text-emerald-700" />
                Lihat Raport
              </Button>
            </div>
          </div>

          {/* Segmented Tabs Input Nilai / Deskripsi / Sikap & Kehadiran */}
          <div className="mt-5 flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('nilai')}
              className={`flex-1 min-w-[160px] rounded-md px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'nilai'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1. Nilai Elemen PAI &amp; BP
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('deskripsi')}
              className={`flex-1 min-w-[160px] rounded-md px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'deskripsi'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2. Deskripsi Capaian
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sikap')}
              className={`flex-1 min-w-[160px] rounded-md px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'sikap'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3. Sikap, Kehadiran &amp; Catatan
            </button>
          </div>
        </CardContent>
      </Card>

      {hasAnyError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>
            Terdapat isian nilai di luar rentang 0–100. Perbaiki kolom yang bertanda merah agar nilai tersimpan dengan benar.
          </span>
        </div>
      )}

      {/* TAB 1: INPUT NILAI PER ELEMEN */}
      {activeTab === 'nilai' && (
        <div className="space-y-4">
          {PAI_ELEMENTS.map((element, idx) => {
            const isActive = isElementActiveForGrade(element.key, gradeLevel);
            const scores = activeRecord.elements[element.key];
            const elemAvg = isActive ? calculateElementAverage(scores) : null;

            return (
              <Card key={element.key} className={!isActive ? 'bg-slate-50/70' : undefined}>
                <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between py-4">
                  <div>
                    <CardTitle className="text-base">
                      {idx + 1}. {element.label}
                    </CardTitle>
                    <CardDescription>
                      {isActive
                        ? 'Rentang nilai 0–100. Kosongkan jika belum ada nilai (tidak dihitung 0).'
                        : `Otomatis nonaktif untuk Kelas ${gradeLevel} (SKI hanya untuk Kelas 3–6).`}
                    </CardDescription>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-xs font-medium text-slate-500 block">
                      Rata-rata Elemen
                    </span>
                    <span className="font-mono text-xl font-bold text-emerald-800 tabular-nums">
                      {isActive ? formatScore(elemAvg) : '-'}
                    </span>
                  </div>
                </CardHeader>

                {isActive && (
                  <CardContent className="pt-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                      {ASSESSMENT_COMPONENTS.map((comp) => {
                        const fieldId = `${element.key}.${comp.key}`;
                        const savedVal = scores[comp.key];
                        const displayVal =
                          draftValues[fieldId] !== undefined
                            ? draftValues[fieldId]
                            : savedVal === null
                              ? ''
                              : String(savedVal);
                        const errMsg = fieldErrors[fieldId];

                        return (
                          <div key={comp.key} className="space-y-1.5">
                            <Label htmlFor={`${activeStudent.id}-${fieldId}`} className="text-xs">
                              {comp.label}
                            </Label>
                            <Input
                              id={`${activeStudent.id}-${fieldId}`}
                              type="number"
                              min={0}
                              max={100}
                              step="1"
                              placeholder="-"
                              value={displayVal}
                              onChange={(e) =>
                                handleScoreChange(element.key, comp.key, e.target.value)
                              }
                              className={`font-mono tabular-nums ${
                                errMsg
                                  ? 'border-red-500 bg-red-50/50 text-red-900 focus-visible:ring-red-500'
                                  : ''
                              }`}
                            />
                            {errMsg && (
                              <p className="flex items-center gap-1 text-xs font-medium text-red-600">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                {errMsg}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* TAB 2: DESKRIPSI OTOMATIS & MANUAL */}
      {activeTab === 'deskripsi' && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Deskripsi Capaian Kompetensi — {activeStudent.namaLengkap}</CardTitle>
              <CardDescription>
                Deskripsi dibuat otomatis berdasarkan Nilai Akhir ({formatScore(finalScore)}) dan dapat disesuaikan oleh guru.
              </CardDescription>
            </div>
            <Button variant="secondary" onClick={handleGenerateSingleDescription}>
              <Wand2 className="h-4 w-4" />
              Buat Deskripsi Otomatis Siswa Ini
            </Button>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="desc-tertinggi">
                  1. Deskripsi Capaian Tertinggi (Kelebihan Siswa)
                </Label>
                <Textarea
                  id="desc-tertinggi"
                  rows={5}
                  value={activeRecord.descriptions.deskripsiTertinggi}
                  onChange={(e) =>
                    onUpdateRecord(activeStudent.id, {
                      ...activeRecord,
                      descriptions: {
                        ...activeRecord.descriptions,
                        deskripsiTertinggi: e.target.value,
                      },
                    })
                  }
                  placeholder="Klik tombol 'Buat Deskripsi Otomatis' atau tulis capaian terbaik siswa di sini..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="desc-ditingkatkan">
                  2. Deskripsi Yang Perlu Ditingkatkan
                </Label>
                <Textarea
                  id="desc-ditingkatkan"
                  rows={5}
                  value={activeRecord.descriptions.deskripsiPerluDitingkatkan}
                  onChange={(e) =>
                    onUpdateRecord(activeStudent.id, {
                      ...activeRecord,
                      descriptions: {
                        ...activeRecord.descriptions,
                        deskripsiPerluDitingkatkan: e.target.value,
                      },
                    })
                  }
                  placeholder="Klik tombol 'Buat Deskripsi Otomatis' atau tulis aspek yang perlu bimbingan..."
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="desc-umum">
                Ringkasan Deskripsi Utama Raport Kurikulum Merdeka
              </Label>
              <Textarea
                id="desc-umum"
                rows={4}
                value={activeRecord.descriptions.deskripsiUmum}
                onChange={(e) =>
                  onUpdateRecord(activeStudent.id, {
                    ...activeRecord,
                    descriptions: {
                      ...activeRecord.descriptions,
                      deskripsiUmum: e.target.value,
                    },
                  })
                }
                placeholder="Ringkasan capaian keseluruhan mata pelajaran PAI & BP..."
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: SIKAP, KEHADIRAN, EKSTRAKURIKULER & CATATAN */}
      {activeTab === 'sikap' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Sikap Spiritual & Sosial */}
          <Card>
            <CardHeader>
              <CardTitle>Sikap Spiritual &amp; Sosial</CardTitle>
              <CardDescription>
                Pilih predikat pembiasaan akhlak dan sikap peserta didik
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {ATTITUDE_ASPECTS.map((aspect) => (
                <div
                  key={aspect.key}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:items-center"
                >
                  <Label htmlFor={`att-${aspect.key}`}>{aspect.label}</Label>
                  <Select
                    id={`att-${aspect.key}`}
                    value={activeRecord.attitude[aspect.key]}
                    onChange={(e) =>
                      onUpdateRecord(activeStudent.id, {
                        ...activeRecord,
                        attitude: {
                          ...activeRecord.attitude,
                          [aspect.key]: e.target.value as AttitudePredicate,
                        },
                      })
                    }
                  >
                    {ATTITUDE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </Select>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Kehadiran & Ekstrakurikuler */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Kehadiran Siswa</CardTitle>
                <CardDescription>Jumlah hari ketidakhadiran dalam 1 semester</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="abs-sakit">Sakit (hari)</Label>
                  <Input
                    id="abs-sakit"
                    type="number"
                    min={0}
                    value={activeRecord.attendance.sakit}
                    onChange={(e) =>
                      onUpdateRecord(activeStudent.id, {
                        ...activeRecord,
                        attendance: {
                          ...activeRecord.attendance,
                          sakit: Math.max(0, Number(e.target.value) || 0),
                        },
                      })
                    }
                    className="font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="abs-izin">Izin (hari)</Label>
                  <Input
                    id="abs-izin"
                    type="number"
                    min={0}
                    value={activeRecord.attendance.izin}
                    onChange={(e) =>
                      onUpdateRecord(activeStudent.id, {
                        ...activeRecord,
                        attendance: {
                          ...activeRecord.attendance,
                          izin: Math.max(0, Number(e.target.value) || 0),
                        },
                      })
                    }
                    className="font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="abs-alpha">Tanpa Ket. (hari)</Label>
                  <Input
                    id="abs-alpha"
                    type="number"
                    min={0}
                    value={activeRecord.attendance.alpha}
                    onChange={(e) =>
                      onUpdateRecord(activeStudent.id, {
                        ...activeRecord,
                        attendance: {
                          ...activeRecord.attendance,
                          alpha: Math.max(0, Number(e.target.value) || 0),
                        },
                      })
                    }
                    className="font-mono tabular-nums"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>Ekstrakurikuler PAI</CardTitle>
                  <CardDescription>
                    Input nilai ekstrakurikuler keagamaan (Tahfidz, BTQ, atau lainnya)
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleAddExtracurricular('Tahfidz')}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Input Tahfidz
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleAddExtracurricular("BTQ (Baca Tulis Al-Qur'an)")}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Input BTQ
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleAddExtracurricular('')}>
                    <Plus className="h-3.5 w-3.5" />
                    Tambah Lainnya
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {activeRecord.extracurriculars.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Belum ada kegiatan ekstrakurikuler. Klik tombol Input Tahfidz, Input BTQ, atau Tambah Lainnya di atas.
                  </p>
                ) : (
                  activeRecord.extracurriculars.map((item) => (
                    <div key={item.id} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Input
                        value={item.nama}
                        onChange={(e) =>
                          onUpdateRecord(activeStudent.id, {
                            ...activeRecord,
                            extracurriculars: activeRecord.extracurriculars.map((ex) =>
                              ex.id === item.id ? { ...ex, nama: e.target.value } : ex
                            ),
                          })
                        }
                        placeholder="Nama Ekskul PAI (misal: Tahfidz, BTQ, Hadroh)"
                        className="flex-1"
                      />
                      <div className="flex items-center gap-2">
                        <Select
                          value={item.predikat}
                          onChange={(e) =>
                            onUpdateRecord(activeStudent.id, {
                              ...activeRecord,
                              extracurriculars: activeRecord.extracurriculars.map((ex) =>
                                ex.id === item.id
                                  ? { ...ex, predikat: e.target.value as AttitudePredicate }
                                  : ex
                              ),
                            })
                          }
                          className="w-40"
                        >
                          {ATTITUDE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </Select>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveExtracurricular(item.id)}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          aria-label="Hapus ekstrakurikuler"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Catatan Wali Kelas / Guru PAI */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Catatan Guru PAI / Wali Kelas</CardTitle>
              <CardDescription>
                Pesan motivasi atau arahan perkembangan belajar untuk siswa dan orang tua
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                rows={4}
                value={activeRecord.teacherNote}
                onChange={(e) =>
                  onUpdateRecord(activeStudent.id, {
                    ...activeRecord,
                    teacherNote: e.target.value,
                  })
                }
                placeholder="Tulis catatan untuk orang tua / wali peserta didik..."
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
