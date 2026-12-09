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
    onSaveSettings(form);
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
                  ? 'Mode Kelas 1–2 Aktif (3 Elemen PAI & BP)'
                  : 'Mode Kelas 3–6 Aktif (4 Elemen Lengkap PAI & BP)'}
              </p>
              <p className="mt-0.5 text-slate-700">
                {form.tingkatKelas <= 2
                  ? 'Untuk Kelas 1 dan 2, elemen Sejarah Kebudayaan Islam (SKI) otomatis disembunyikan dari perhitungan nilai dan ditampilkan "-" pada raport.'
                  : 'Untuk Kelas 3 sampai 6, seluruh 4 elemen Kurikulum Merdeka (Al-Qur\'an Hadis, Aqidah Akhlak, Fikih, dan SKI) aktif dinilai.'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pejabat Penandatangan &amp; Tanggal Raport</CardTitle>
          <CardDescription>
            Nama dan NIP berikut digunakan pada bagian pengesahan raport di akhir halaman cetak.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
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
            <Label htmlFor="namaWaliKelas">Nama Wali Kelas</Label>
            <Input
              id="namaWaliKelas"
              value={form.namaWaliKelas}
              onChange={(e) => handleChange('namaWaliKelas', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nipWaliKelas">NIP Wali Kelas</Label>
            <Input
              id="nipWaliKelas"
              value={form.nipWaliKelas}
              onChange={(e) => handleChange('nipWaliKelas', e.target.value)}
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
