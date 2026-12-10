import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  Eye,
  LayoutDashboard,
  Menu,
  Printer,
  Settings,
  Table2,
  Users,
  X,
} from 'lucide-react';
import { DashboardView } from '@/src/components/DashboardView';
import { GradesView } from '@/src/components/GradesView';
import { RecapView } from '@/src/components/RecapView';
import { ReportView } from '@/src/components/ReportView';
import { SchoolSettingsView } from '@/src/components/SchoolSettingsView';
import { StudentsView } from '@/src/components/StudentsView';
import { Button } from '@/src/components/ui/button';
import { generateAutoDescriptions } from '@/src/lib/raport-calc';
import {
  createDefaultStudentRecord,
  createSampleForClass,
} from '@/src/lib/sample-data';
import {
  loadAppData,
  saveAppData,
  validateAndParseBackupJson,
} from '@/src/lib/storage';
import type {
  GradeLevel,
  NavSection,
  RaportAppData,
  RombelType,
  SchoolSettings,
  Student,
  StudentAcademicRecord,
} from '@/src/types/raport';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Data Siswa', icon: Users },
  { id: 'grades', label: 'Input Nilai', icon: BookOpenCheck },
  { id: 'recap', label: 'Rekap Nilai', icon: Table2 },
  { id: 'report', label: 'Raport', icon: Printer },
  { id: 'settings', label: 'Pengaturan Sekolah', icon: Settings },
];

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard Utama',
  students: 'Data Siswa',
  grades: 'Input Nilai, Deskripsi & Sikap',
  recap: 'Rekapitulasi Nilai Kelas',
  report: 'Pratinjau & Cetak Raport Siswa',
  settings: 'Pengaturan Sekolah & Kelas',
};

export default function App() {
  const [data, setData] = useState<RaportAppData>(() => loadAppData());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(() => {
    const initial = loadAppData();
    return (
      initial.students.find(
        (s) =>
          s.kelas === initial.settings.tingkatKelas &&
          s.rombel === initial.settings.rombel
      )?.id ?? ''
    );
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const activeGrade = data.settings.tingkatKelas;
  const activeRombel = data.settings.rombel;

  const classStudents = useMemo(
    () =>
      data.students.filter(
        (s) => s.kelas === activeGrade && s.rombel === activeRombel
      ),
    [data.students, activeGrade, activeRombel]
  );

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    if (classStudents.length === 0) {
      if (selectedStudentId !== '') {
        setSelectedStudentId('');
      }
      return;
    }
    if (!classStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(classStudents[0].id);
    }
  }, [classStudents, selectedStudentId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  };

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const handleChangeClass = (grade: GradeLevel, rombel: RombelType) => {
    setData((prev) => {
      const wali = prev.settings.waliKelasPerGrade?.[grade];
      return {
        ...prev,
        settings: {
          ...prev.settings,
          tingkatKelas: grade,
          rombel,
          namaWaliKelas: wali?.nama ?? prev.settings.namaWaliKelas,
          nipWaliKelas: wali?.nip ?? prev.settings.nipWaliKelas,
        },
      };
    });
    const firstInClass = data.students.find(
      (s) => s.kelas === grade && s.rombel === rombel
    );
    setSelectedStudentId(firstInClass?.id ?? '');
  };

  const handleSaveSettings = (nextSettings: SchoolSettings) => {
    const activeWali = nextSettings.waliKelasPerGrade?.[nextSettings.tingkatKelas];
    setData((prev) => ({
      ...prev,
      settings: {
        ...nextSettings,
        namaWaliKelas: activeWali?.nama ?? nextSettings.namaWaliKelas,
        nipWaliKelas: activeWali?.nip ?? nextSettings.nipWaliKelas,
      },
    }));
  };

  const handleChangeKktp = (nextKktp: number) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        kktp: nextKktp,
      },
    }));
  };

  const handleAddStudent = (studentInput: Omit<Student, 'id' | 'kelas' | 'rombel'>) => {
    const id = `siswa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newStudent: Student = {
      ...studentInput,
      id,
      kelas: activeGrade,
      rombel: activeRombel,
    };
    const newRecord = createDefaultStudentRecord(id);

    setData((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
      records: { ...prev.records, [id]: newRecord },
    }));
    setSelectedStudentId(id);
  };

  const handleUpdateStudent = (updated: Student) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === updated.id ? updated : s)),
    }));
  };

  const handleDeleteStudent = (studentId: string) => {
    setData((prev) => {
      const nextRecords = { ...prev.records };
      delete nextRecords[studentId];
      return {
        ...prev,
        students: prev.students.filter((s) => s.id !== studentId),
        records: nextRecords,
      };
    });
  };

  const handleImportStudents = (importedList: Omit<Student, 'id'>[]) => {
    const baseTime = Date.now();
    const newStudents: Student[] = importedList.map((item, idx) => ({
      ...item,
      id: `siswa-${baseTime}-${idx}`,
      kelas: item.kelas ?? activeGrade,
      rombel: item.rombel ?? activeRombel,
    }));

    setData((prev) => {
      const nextRecords = { ...prev.records };
      for (const st of newStudents) {
        nextRecords[st.id] = createDefaultStudentRecord(st.id);
      }
      return {
        ...prev,
        students: [...prev.students, ...newStudents],
        records: nextRecords,
      };
    });

    if (newStudents[0]) {
      setSelectedStudentId(newStudents[0].id);
    }
  };

  const handleLoadSampleStudents = () => {
    const { students: sampleStudents, records: sampleRecords } = createSampleForClass(
      activeGrade,
      activeRombel
    );
    setData((prev) => {
      const existingIds = new Set(prev.students.map((s) => s.id));
      const mergedStudents = [
        ...prev.students,
        ...sampleStudents.filter((s) => !existingIds.has(s.id)),
      ];
      return {
        ...prev,
        students: mergedStudents,
        records: { ...sampleRecords, ...prev.records },
      };
    });
    if (sampleStudents[0]) {
      setSelectedStudentId(sampleStudents[0].id);
    }
  };

  const handleResetAllStudents = () => {
    setData((prev) => {
      const removedIds = new Set(
        prev.students
          .filter((s) => s.kelas === activeGrade && s.rombel === activeRombel)
          .map((s) => s.id)
      );
      const nextRecords = { ...prev.records };
      for (const id of removedIds) {
        delete nextRecords[id];
      }
      return {
        ...prev,
        students: prev.students.filter(
          (s) => !(s.kelas === activeGrade && s.rombel === activeRombel)
        ),
        records: nextRecords,
      };
    });
    setSelectedStudentId('');
  };

  const handleUpdateRecord = (studentId: string, updated: StudentAcademicRecord) => {
    setData((prev) => ({
      ...prev,
      records: {
        ...prev.records,
        [studentId]: updated,
      },
    }));
  };

  const handleGenerateAllDescriptions = () => {
    setData((prev) => {
      const grade = prev.settings.tingkatKelas;
      const rombel = prev.settings.rombel;
      const nextRecords: Record<string, StudentAcademicRecord> = { ...prev.records };
      for (const student of prev.students) {
        if (student.kelas !== grade || student.rombel !== rombel) continue;
        const currentRec = nextRecords[student.id] ?? createDefaultStudentRecord(student.id);
        const generated = generateAutoDescriptions(student.namaLengkap, currentRec, grade);
        if (generated.deskripsiUmum) {
          nextRecords[student.id] = {
            ...currentRec,
            descriptions: generated,
          };
        }
      }
      return {
        ...prev,
        records: nextRecords,
      };
    });
  };

  const handleRestoreBackup = (jsonText: string) => {
    const parsed = validateAndParseBackupJson(jsonText);
    if (!parsed) {
      return {
        ok: false,
        message: 'File backup tidak valid. Pastikan file berasal dari fitur Backup JSON E-Raport.',
      };
    }
    setData(parsed);
    const firstInActiveClass = parsed.students.find(
      (s) =>
        s.kelas === parsed.settings.tingkatKelas &&
        s.rombel === parsed.settings.rombel
    );
    setSelectedStudentId(firstInActiveClass?.id ?? '');
    return {
      ok: true,
      message: `Data berhasil dipulihkan (${parsed.students.length} siswa).`,
    };
  };

  const handleOpenReportForStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    handleNavigate('report');
  };

  const handleOpenGradesForStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    handleNavigate('grades');
  };

  const gradeLabel = `Kelas ${activeGrade}${activeRombel}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Overlay mobile sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR KIRI */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 border-r border-slate-200 bg-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-white font-bold">
              <BookOpenCheck className="h-5 w-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-slate-950 truncate">
                E-RAPORT PAI &amp; BP
              </p>
              <p className="text-xs font-medium text-emerald-700 truncate">
                SD Kurikulum Merdeka
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Menu Navigasi */}
        <nav className="flex-1 space-y-1.5 px-3 py-4" aria-label="Menu Utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-left text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
                }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${
                    isActive ? 'text-amber-300' : 'text-slate-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Info Ringkas Kelas Aktif di Bawah Sidebar */}
        <div className="border-t border-slate-100 p-4 text-xs text-slate-600 space-y-1">
          <p className="font-semibold text-slate-900 truncate">
            {gradeLabel} · {data.settings.semester}
          </p>
          <p className="truncate">
            {classStudents.length} siswa di {gradeLabel}
          </p>
          <p className="text-[11px] text-slate-500">Total sekolah: {data.students.length} siswa</p>
        </div>
      </aside>

      {/* KONTEN UTAMA KANAN */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* TOP HEADER */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 py-3.5 sm:px-6 lg:px-8 no-print">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-slate-950 truncate">
                  {SECTION_TITLES[activeSection]}
                </h1>
                <p className="text-xs text-slate-600 truncate">
                  {data.settings.namaSekolah} · {gradeLabel} · TA {data.settings.tahunAjaran} · Semester{' '}
                  {data.settings.semester}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {activeSection !== 'report' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleNavigate('report')}
                  className="hidden sm:inline-flex"
                >
                  <Eye className="h-4 w-4 text-emerald-700" />
                  Pratinjau Raport
                </Button>
              )}
              {activeSection !== 'grades' && (
                <Button size="sm" onClick={() => handleNavigate('grades')}>
                  <BookOpenCheck className="h-4 w-4" />
                  Input Nilai
                </Button>
              )}
            </div>
          </div>
        </header>

        {/* TOAST FEEDBACK */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 max-w-md no-print" role="status">
            <div
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
                toast.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : 'border-emerald-200 bg-emerald-900 text-white'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
              ) : (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-amber-300" />
              )}
              <span>{toast.message}</span>
            </div>
          </div>
        )}

        {/* VIEWPORT UTAMA */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            {activeSection === 'dashboard' && (
              <DashboardView
                data={data}
                onChangeClass={handleChangeClass}
                onNavigate={handleNavigate}
                onOpenReportForStudent={handleOpenReportForStudent}
                onRestoreBackup={handleRestoreBackup}
                onShowToast={showToast}
              />
            )}

            {activeSection === 'students' && (
              <StudentsView
                students={classStudents}
                gradeLevel={activeGrade}
                rombel={activeRombel}
                waliKelasPerGrade={data.settings.waliKelasPerGrade}
                onChangeClass={handleChangeClass}
                onAddStudent={handleAddStudent}
                onUpdateStudent={handleUpdateStudent}
                onDeleteStudent={handleDeleteStudent}
                onImportStudents={handleImportStudents}
                onLoadSampleStudents={handleLoadSampleStudents}
                onResetAllStudents={handleResetAllStudents}
                onOpenReport={handleOpenReportForStudent}
                onShowToast={showToast}
              />
            )}

            {activeSection === 'grades' && (
              <GradesView
                students={classStudents}
                records={data.records}
                gradeLevel={activeGrade}
                rombel={activeRombel}
                kktp={data.settings.kktp}
                waliKelasPerGrade={data.settings.waliKelasPerGrade}
                onChangeClass={handleChangeClass}
                onChangeKktp={handleChangeKktp}
                selectedStudentId={selectedStudentId}
                onSelectStudentId={setSelectedStudentId}
                onUpdateRecord={handleUpdateRecord}
                onGenerateAllDescriptions={handleGenerateAllDescriptions}
                onOpenReport={handleOpenReportForStudent}
                onNavigate={handleNavigate}
                onShowToast={showToast}
              />
            )}

            {activeSection === 'recap' && (
              <RecapView
                data={data}
                onChangeClass={handleChangeClass}
                onOpenReport={handleOpenReportForStudent}
                onOpenGrades={handleOpenGradesForStudent}
                onRestoreBackup={handleRestoreBackup}
                onShowToast={showToast}
              />
            )}

            {activeSection === 'report' && (
              <ReportView
                data={data}
                selectedStudentId={selectedStudentId}
                onChangeClass={handleChangeClass}
                onSelectStudentId={setSelectedStudentId}
                onNavigate={handleNavigate}
                onShowToast={showToast}
              />
            )}

            {activeSection === 'settings' && (
              <SchoolSettingsView
                settings={data.settings}
                onSaveSettings={handleSaveSettings}
                onShowToast={showToast}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
