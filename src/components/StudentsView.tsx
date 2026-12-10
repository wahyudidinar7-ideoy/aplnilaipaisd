import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { ClassSelectorBar } from '@/src/components/ClassSelectorBar';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Dialog } from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Select } from '@/src/components/ui/select';
import { parseStudentsCsv, triggerDownloadFile } from '@/src/lib/storage';
import type { GenderType, GradeLevel, RombelType, Student, WaliKelasMap } from '@/src/types/raport';

interface StudentsViewProps {
  students: Student[];
  gradeLevel: GradeLevel;
  rombel: RombelType;
  waliKelasPerGrade: WaliKelasMap;
  onChangeClass: (grade: GradeLevel, rombel: RombelType) => void;
  onAddStudent: (student: Omit<Student, 'id' | 'kelas' | 'rombel'>) => void;
  onUpdateStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onImportStudents: (students: Omit<Student, 'id'>[]) => void;
  onLoadSampleStudents: () => void;
  onResetAllStudents: () => void;
  onOpenReport: (studentId: string) => void;
  onShowToast: (message: string, type?: 'success' | 'error') => void;
}

const EMPTY_FORM: Omit<Student, 'id' | 'kelas' | 'rombel'> = {
  nisn: '',
  nis: '',
  namaLengkap: '',
  jenisKelamin: 'L',
  tempatTanggalLahir: '',
};

export function StudentsView({
  students,
  gradeLevel,
  rombel,
  waliKelasPerGrade,
  onChangeClass,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onImportStudents,
  onLoadSampleStudents,
  onResetAllStudents,
  onOpenReport,
  onShowToast,
}: StudentsViewProps) {
  const gradeLabel = `Kelas ${gradeLevel}${rombel}`;
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formState, setFormState] = useState<Omit<Student, 'id' | 'kelas' | 'rombel'>>(EMPTY_FORM);

  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const csvFileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.namaLengkap.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q)
    );
  }, [students, search]);

  const openAddDialog = () => {
    setEditingStudent(null);
    setFormState(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditDialog = (student: Student) => {
    setEditingStudent(student);
    setFormState({
      nisn: student.nisn,
      nis: student.nis,
      namaLengkap: student.namaLengkap,
      jenisKelamin: student.jenisKelamin,
      tempatTanggalLahir: student.tempatTanggalLahir,
    });
    setFormOpen(true);
  };

  const handleSaveStudentForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.namaLengkap.trim()) {
      onShowToast('Nama lengkap siswa wajib diisi.', 'error');
      return;
    }

    const payload: Omit<Student, 'id' | 'kelas' | 'rombel'> = {
      nisn: formState.nisn.trim() || '-',
      nis: formState.nis.trim() || '-',
      namaLengkap: formState.namaLengkap.trim(),
      jenisKelamin: formState.jenisKelamin,
      tempatTanggalLahir: formState.tempatTanggalLahir.trim() || '-',
    };

    if (editingStudent) {
      onUpdateStudent({
        ...payload,
        id: editingStudent.id,
        kelas: editingStudent.kelas,
        rombel: editingStudent.rombel,
      });
      onShowToast(`Data siswa "${payload.namaLengkap}" berhasil diperbarui.`);
    } else {
      onAddStudent(payload);
      onShowToast(`Siswa "${payload.namaLengkap}" berhasil ditambahkan ke ${gradeLabel}.`);
    }
    setFormOpen(false);
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setImportErrors([]);
    e.target.value = '';
  };

  const handleRunCsvImport = () => {
    const { students: parsed, errors } = parseStudentsCsv(csvText, gradeLevel, rombel);
    if (parsed.length === 0) {
      setImportErrors(
        errors.length > 0 ? errors : ['Tidak ada baris siswa valid yang dapat diimpor.']
      );
      return;
    }
    onImportStudents(parsed);
    setImportOpen(false);
    setCsvText('');
    setImportErrors([]);
    onShowToast(`${parsed.length} siswa berhasil diimpor ke ${gradeLabel} dari CSV.`);
  };

  const handleDownloadCsvTemplate = () => {
    const content = [
      'NISN,Nama,Jenis Kelamin,NIS,Tempat Tanggal Lahir',
      '0154829101,Ahmad Fauzan,L,240101,"Depok, 12 Maret 2015"',
      '0154829102,Siti Aisyah Nurhaliza,P,240102,"Jakarta, 24 Juli 2015"',
      '0154829103,Budi Santoso,L,240103,"Bogor, 05 November 2015"',
    ].join('\n');
    triggerDownloadFile('template-import-siswa.csv', '\uFEFF' + content, 'text/csv;charset=utf-8');
  };

  const studentToDelete = students.find((s) => s.id === confirmDeleteId);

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
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle>Daftar Siswa {gradeLabel}</CardTitle>
            <CardDescription>
              Kelola data induk siswa {gradeLabel} ({students.length} siswa terdaftar). Gunakan tombol contoh data atau import Excel CSV untuk pengisian cepat.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button onClick={openAddDialog}>
              <Plus className="h-4 w-4" />
              Tambah Siswa
            </Button>
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
              Import CSV
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                onLoadSampleStudents();
                onShowToast(`5 siswa contoh ${gradeLabel} beserta nilai PAI & BP berhasil dimuat.`);
              }}
            >
              <Sparkles className="h-4 w-4" />
              Isi 5 Siswa Contoh
            </Button>
            <Button
              variant="outline"
              onClick={() => setConfirmResetOpen(true)}
              disabled={students.length === 0}
              className="text-red-700 border-red-200 hover:bg-red-50 hover:text-red-800"
            >
              <RotateCcw className="h-4 w-4" />
              Reset {gradeLabel}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Pencarian */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama siswa, NISN, atau NIS..."
                className="pl-10"
              />
            </div>
            <p className="text-sm text-slate-600 tabular-nums">
              Menampilkan {filteredStudents.length} dari {students.length} siswa
            </p>
          </div>

          {/* Tabel Data Siswa */}
          {filteredStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-14 px-4 text-center">
              <Users className="h-10 w-10 text-slate-400" />
              <h4 className="mt-3 text-base font-semibold text-slate-800">
                {students.length === 0
                  ? 'Belum Ada Data Siswa'
                  : 'Siswa Tidak Ditemukan'}
              </h4>
              <p className="mt-1 max-w-md text-sm text-slate-600">
                {students.length === 0
                  ? 'Mulai dengan menambahkan siswa satu per satu, mengimpor file CSV dari Excel, atau memuat 5 siswa contoh.'
                  : `Tidak ada siswa dengan kata kunci "${search}".`}
              </p>
              {students.length === 0 && (
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Button onClick={openAddDialog}>
                    <Plus className="h-4 w-4" />
                    Tambah Siswa Pertama
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      onLoadSampleStudents();
                      onShowToast('5 siswa contoh berhasil dimuat.');
                    }}
                  >
                    Isi 5 Siswa Contoh
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                  <tr>
                    <th className="px-4 py-3.5 w-12">No</th>
                    <th className="px-4 py-3.5">NISN</th>
                    <th className="px-4 py-3.5">NIS</th>
                    <th className="px-4 py-3.5">Nama Lengkap</th>
                    <th className="px-4 py-3.5 w-16 text-center">L/P</th>
                    <th className="px-4 py-3.5">Tempat, Tanggal Lahir</th>
                    <th className="px-4 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredStudents.map((student, index) => (
                    <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 text-slate-500 tabular-nums">{index + 1}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                        {student.nisn}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                        {student.nis}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {student.namaLengkap}
                      </td>
                      <td className="px-4 py-3 text-center font-medium text-slate-700">
                        {student.jenisKelamin}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{student.tempatTanggalLahir}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenReport(student.id)}
                          >
                            <FileText className="h-3.5 w-3.5 text-emerald-700" />
                            Raport
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(student)}
                            aria-label={`Edit ${student.namaLengkap}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteId(student.id)}
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                            aria-label={`Hapus ${student.namaLengkap}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog Tambah / Edit Siswa */}
      <Dialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editingStudent ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
        description="Lengkapi identitas siswa sesuai buku induk sekolah atau Dapodik."
      >
        <form onSubmit={handleSaveStudentForm} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="nisn">NISN</Label>
              <Input
                id="nisn"
                value={formState.nisn}
                onChange={(e) => setFormState((p) => ({ ...p, nisn: e.target.value }))}
                placeholder="Contoh: 0154829106"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nis">NIS</Label>
              <Input
                id="nis"
                value={formState.nis}
                onChange={(e) => setFormState((p) => ({ ...p, nis: e.target.value }))}
                placeholder="Contoh: 240106"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="namaLengkap">Nama Lengkap Siswa</Label>
            <Input
              id="namaLengkap"
              value={formState.namaLengkap}
              onChange={(e) => setFormState((p) => ({ ...p, namaLengkap: e.target.value }))}
              placeholder="Contoh: Fatimah Az-Zahra"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="jenisKelamin">Jenis Kelamin</Label>
              <Select
                id="jenisKelamin"
                value={formState.jenisKelamin}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, jenisKelamin: e.target.value as GenderType }))
                }
              >
                <option value="L">L (Laki-laki)</option>
                <option value="P">P (Perempuan)</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ttl">Tempat, Tanggal Lahir</Label>
              <Input
                id="ttl"
                value={formState.tempatTanggalLahir}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, tempatTanggalLahir: e.target.value }))
                }
                placeholder="Contoh: Depok, 15 Mei 2015"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit">
              {editingStudent ? 'Simpan Perubahan' : 'Tambahkan Siswa'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Dialog Import CSV */}
      <Dialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Import Data Siswa dari Excel (CSV)"
        description="Gunakan file CSV berformat: NISN,Nama,Jenis Kelamin (opsional: NIS,Tempat Tanggal Lahir)."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-slate-800">Contoh Format CSV:</p>
              <Button variant="outline" size="sm" onClick={handleDownloadCsvTemplate}>
                <Download className="h-3.5 w-3.5" />
                Unduh Template CSV
              </Button>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-md border border-slate-200 bg-white p-3 font-mono text-xs text-slate-700">
{`NISN,Nama,Jenis Kelamin
0154829101,Ahmad Fauzan,L
0154829102,Siti Aisyah Nurhaliza,P
0154829103,Budi Santoso,L`}
            </pre>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={csvFileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleCsvFileChange}
            />
            <Button variant="secondary" onClick={() => csvFileInputRef.current?.click()}>
              <Upload className="h-4 w-4" />
              Pilih File .CSV dari Komputer
            </Button>
            <span className="text-xs text-slate-500">
              Atau tempel (paste) teks CSV langsung di kotak bawah ini.
            </span>
          </div>

          <div className="space-y-2">
            <Label htmlFor="csvText">Isi Data CSV</Label>
            <textarea
              id="csvText"
              rows={6}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setImportErrors([]);
              }}
              placeholder="NISN,Nama,Jenis Kelamin&#10;0154829101,Ahmad Fauzan,L"
              className="w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />
          </div>

          {importErrors.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {importErrors.map((err, i) => (
                <p key={i}>{err}</p>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleRunCsvImport} disabled={!csvText.trim()}>
              Proses Import Siswa
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Dialog Konfirmasi Hapus 1 Siswa */}
      <Dialog
        open={Boolean(confirmDeleteId)}
        onOpenChange={(open) => !open && setConfirmDeleteId(null)}
        title="Hapus Data Siswa?"
        description="Nilai dan catatan raport milik siswa ini juga akan ikut terhapus."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-700">
            Anda yakin ingin menghapus siswa{' '}
            <span className="font-semibold text-slate-900">
              {studentToDelete?.namaLengkap}
            </span>
            ?
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (confirmDeleteId) {
                  onDeleteStudent(confirmDeleteId);
                  onShowToast('Data siswa telah dihapus.');
                  setConfirmDeleteId(null);
                }
              }}
            >
              Ya, Hapus Siswa
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Dialog Konfirmasi Reset Semua */}
      <Dialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Reset Semua Data Siswa?"
        description="Seluruh daftar siswa beserta nilai dan catatan mereka di kelas ini akan dihapus."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-700">
            Pastikan Anda sudah mengunduh file Backup JSON jika masih memerlukan data sebelumnya.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setConfirmResetOpen(false)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                onResetAllStudents();
                setConfirmResetOpen(false);
                onShowToast('Seluruh data siswa telah direset.');
              }}
            >
              Ya, Reset Semua
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
