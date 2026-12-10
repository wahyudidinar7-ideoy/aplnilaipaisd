import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ImagePlus, Info, Save, Trash2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Select } from '@/src/components/ui/select';
import type { GradeLevel, RombelType, SchoolSettings, SemesterType } from '@/src/types/raport';

interface SchoolSettingsViewProps {
  settings: SchoolSettings;
  onSaveSettings: (nextSettings: SchoolSettings) => void;
  onShowToast: (message: string, type?: 'success' | 'error') => void;
}

function resizeLogoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const maxDim = 280;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height / width) * maxDim);
            width = maxDim;
          } else {
            width = Math.round((width / height) * maxDim);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia di browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function SchoolSettingsView({
  settings,
  onSaveSettings,
  onShowToast,
}: SchoolSettingsViewProps) {
  const [form, setForm] = useState<SchoolSettings>(settings);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleChange = <K extends keyof SchoolSettings>(key: K, value: SchoolSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onShowToast('Pilih file gambar (PNG, JPG, WebP, atau SVG).', 'error');
      e.target.value = '';
      return;
    }

    try {
      const dataUrl = await resizeLogoToDataUrl(file);
      const nextForm = { ...form, logoSekolah: dataUrl };
      setForm(nextForm);
      onSaveSettings(nextForm);
      onShowToast('Logo sekolah berhasil diunggah dan langsung diterapkan ke raport.');
    } catch {
      onShowToast('Gagal memproses file logo sekolah. Coba gambar PNG atau JPG lain.', 'error');
    }
    e.target.value = '';
  };

  const handleRemoveLogo = () => {
    const nextForm = { ...form, logoSekolah: '' };
    setForm(nextForm);
    onSaveSettings(nextForm);
    onShowToast('Logo sekolah dihapus, kembali ke lambang bawaan.');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaSekolah.trim()) {
      onShowToast('Nama Sekolah wajib diisi.', 'error');
      return;
    }
    const kktpNum = Number(form.kktp);
    if (!Number.isFinite(kktpNum) || kktpNum < 0 || kktpNum > 100) {
      onShowToast('Nilai KKTP harus antara 0 sampai 100.', 'error');
      return;
    }
    onSaveSettings({ ...form, kktp: Math.round(kktpNum) });
    onShowToast('Pengaturan sekolah dan kelas berhasil disimpan ke browser.');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Identitas Sekolah &amp; Rombongan Belajar</CardTitle>
          <CardDescription>
            Data di bawah ini akan otomatis tampil pada header aplikasi dan kop resmi seluruh raport siswa.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Upload Logo Sekolah dari PC */}
          <div className="md:col-span-2 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-300 bg-white p-1.5">
                {form.logoSekolah ? (
                  <img
                    src={form.logoSekolah}
                    alt="Preview Logo Sekolah"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <ImagePlus className="h-7 w-7 text-slate-400" />
                )}
              </div>
              <div>
                <Label className="text-sm font-semibold text-slate-900">
                  Logo Sekolah (Kop Raport)
                </Label>
                <p className="mt-0.5 text-xs text-slate-600">
                  Unggah gambar logo sekolah dari komputer Anda (PNG/JPG/WebP). Logo otomatis tampil di kop raport saat dicetak atau diunduh PDF.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={handleLogoUpload}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => logoInputRef.current?.click()}
              >
                <ImagePlus className="h-4 w-4 text-emerald-700" />
                {form.logoSekolah ? 'Ganti Logo' : 'Pilih Logo dari PC'}
              </Button>
              {form.logoSekolah && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleRemoveLogo}
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                  Hapus Logo
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="namaSekolah">Nama Sekolah</Label>
            <Input
              id="namaSekolah"
              value={form.namaSekolah}
              onChange={(e) => handleChange('namaSekolah', e.target.value)}
              placeholder="Contoh: SD Negeri Harapan Bangsa 01"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="npsn">NPSN</Label>
            <Input
              id="npsn"
              value={form.npsn}
              onChange={(e) => handleChange('npsn', e.target.value)}
              placeholder="Contoh: 20104512"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="alamatSekolah">Alamat Lengkap Sekolah</Label>
            <Input
              id="alamatSekolah"
              value={form.alamatSekolah}
              onChange={(e) => handleChange('alamatSekolah', e.target.value)}
              placeholder="Contoh: Jl. Pendidikan No. 45, Kec. Sukmajaya, Kota Depok"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tingkatKelas">Tingkat Kelas (SD 1–6)</Label>
            <Select
              id="tingkatKelas"
              value={String(form.tingkatKelas)}
              onChange={(e) => handleChange('tingkatKelas', Number(e.target.value) as GradeLevel)}
            >
              {[1, 2, 3, 4, 5, 6].map((level) => (
                <option key={level} value={level}>
                  Kelas {level} SD
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="rombel">Rombel / Kelas Paralel</Label>
            <Select
              id="rombel"
              value={form.rombel}
              onChange={(e) => handleChange('rombel', e.target.value as RombelType)}
            >
              <option value="A">Rombel A (Kelas {form.tingkatKelas}A)</option>
              <option value="B">Rombel B (Kelas {form.tingkatKelas}B)</option>
              <option value="C">Rombel C (Kelas {form.tingkatKelas}C)</option>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="tahunAjaran">Tahun Ajaran</Label>
            <Input
              id="tahunAjaran"
              value={form.tahunAjaran}
              onChange={(e) => handleChange('tahunAjaran', e.target.value)}
              placeholder="Contoh: 2025/2026"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="semester">Semester</Label>
            <Select
              id="semester"
              value={form.semester}
              onChange={(e) => handleChange('semester', e.target.value as SemesterType)}
            >
              <option value="Ganjil">Ganjil (Semester 1)</option>
              <option value="Genap">Genap (Semester 2)</option>
            </Select>
          </div>

          <div className="md:col-span-2 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-950">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">
                {form.tingkatKelas <= 2
                  ? 'Mode Kelas 1–2 Aktif (Tanpa Elemen SKI)'
                  : 'Mode Kelas 3–6 Aktif (Semua Elemen Termasuk SKI)'}
              </p>
              <p className="mt-0.5 text-slate-700">
                {form.tingkatKelas <= 2
                  ? 'Untuk Kelas 1 dan 2, elemen Sejarah Kebudayaan Islam (SKI) otomatis disembunyikan dari perhitungan nilai dan ditampilkan "-" pada raport.'
                  : 'Untuk Kelas 3 sampai 6, seluruh elemen Kurikulum Merdeka (Al-Qur\'an Hadis, Aqidah, Akhlak, Fikih, dan SKI) aktif dinilai.'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pejabat Penandatangan &amp; Tanggal Raport</CardTitle>
          <CardDescription>
            Nama dan NIP Kepala Sekolah, Guru PAI, serta Wali Kelas 1 sampai Kelas 6 untuk pengesahan raport masing-masing kelas.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="namaKepalaSekolah">Nama Kepala Sekolah</Label>
              <Input
                id="namaKepalaSekolah"
                value={form.namaKepalaSekolah}
                onChange={(e) => handleChange('namaKepalaSekolah', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nipKepalaSekolah">NIP Kepala Sekolah</Label>
              <Input
                id="nipKepalaSekolah"
                value={form.nipKepalaSekolah}
                onChange={(e) => handleChange('nipKepalaSekolah', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="namaGuruPai">Nama Guru PAI &amp; BP</Label>
              <Input
                id="namaGuruPai"
                value={form.namaGuruPai}
                onChange={(e) => handleChange('namaGuruPai', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nipGuruPai">NIP Guru PAI &amp; BP</Label>
              <Input
                id="nipGuruPai"
                value={form.nipGuruPai}
                onChange={(e) => handleChange('nipGuruPai', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="kota">Kota / Kabupaten Penetapan</Label>
              <Input
                id="kota"
                value={form.kota}
                onChange={(e) => handleChange('kota', e.target.value)}
                placeholder="Contoh: Depok"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tanggalRaport">Tanggal Raport</Label>
              <Input
                id="tanggalRaport"
                value={form.tanggalRaport}
                onChange={(e) => handleChange('tanggalRaport', e.target.value)}
                placeholder="Contoh: 20 Desember 2025"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="kktpInput">
                KKTP PAI &amp; BP (Kriteria Ketuntasan Tujuan Pembelajaran)
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  id="kktpInput"
                  type="number"
                  min={0}
                  max={100}
                  value={form.kktp}
                  onChange={(e) => {
                    const val = e.target.value === '' ? 0 : Math.max(0, Math.min(100, Number(e.target.value)));
                    handleChange('kktp', val);
                  }}
                  className="sm:w-36 font-mono font-semibold tabular-nums"
                />
                <p className="text-xs text-slate-600">
                  Batas nilai minimal ketuntasan PAI &amp; BP yang ditentukan Guru PAI (skala 0–100, bawaan: 75).
                </p>
              </div>
            </div>
          </div>

          {/* Input Sekaligus Guru Wali Kelas 1 s.d. Kelas 6 */}
          <div className="space-y-3 border-t border-slate-100 pt-5">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Daftar Guru Wali Kelas (Kelas 1 sampai Kelas 6)
              </h4>
              <p className="text-xs text-slate-600">
                Isi nama dan NIP wali kelas untuk setiap jenjang kelas sekaligus. Raport akan otomatis memakai nama wali kelas sesuai kelas siswa.
              </p>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                  <tr>
                    <th className="px-4 py-3 w-28">Kelas</th>
                    <th className="px-4 py-3">Nama Guru Wali Kelas</th>
                    <th className="px-4 py-3">NIP Wali Kelas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {([1, 2, 3, 4, 5, 6] as GradeLevel[]).map((gradeNum) => {
                    const waliInfo = form.waliKelasPerGrade[gradeNum] ?? { nama: '', nip: '' };
                    const isCurrentGrade = form.tingkatKelas === gradeNum;
                    return (
                      <tr
                        key={gradeNum}
                        className={isCurrentGrade ? 'bg-emerald-50/40' : undefined}
                      >
                        <td className="px-4 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                          Wali Kelas {gradeNum}
                        </td>
                        <td className="px-4 py-2">
                          <Input
                            aria-label={`Nama Wali Kelas ${gradeNum}`}
                            value={waliInfo.nama}
                            onChange={(e) => {
                              const nextNama = e.target.value;
                              setForm((prev) => {
                                const nextMap = {
                                  ...prev.waliKelasPerGrade,
                                  [gradeNum]: { ...waliInfo, nama: nextNama },
                                };
                                return {
                                  ...prev,
                                  waliKelasPerGrade: nextMap,
                                  namaWaliKelas:
                                    prev.tingkatKelas === gradeNum ? nextNama : prev.namaWaliKelas,
                                };
                              });
                            }}
                            placeholder={`Nama Wali Kelas ${gradeNum}`}
                          />
                        </td>
                        <td className="px-4 py-2">
                          <Input
                            aria-label={`NIP Wali Kelas ${gradeNum}`}
                            value={waliInfo.nip}
                            onChange={(e) => {
                              const nextNip = e.target.value;
                              setForm((prev) => {
                                const nextMap = {
                                  ...prev.waliKelasPerGrade,
                                  [gradeNum]: { ...waliInfo, nip: nextNip },
                                };
                                return {
                                  ...prev,
                                  waliKelasPerGrade: nextMap,
                                  nipWaliKelas:
                                    prev.tingkatKelas === gradeNum ? nextNip : prev.nipWaliKelas,
                                };
                              });
                            }}
                            placeholder="NIP / -"
                            className="font-mono text-xs tabular-nums"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>Perubahan langsung tersimpan permanen di browser (LocalStorage).</span>
        </div>
        <Button type="submit" size="lg">
          <Save className="h-4 w-4" />
          Simpan Pengaturan Sekolah
        </Button>
      </div>
    </form>
  );
}
