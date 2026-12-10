import React from 'react';
import { GraduationCap } from 'lucide-react';
import { Select } from '@/src/components/ui/select';
import type { GradeLevel, RombelType, WaliKelasMap } from '@/src/types/raport';

interface ClassSelectorBarProps {
  tingkatKelas: GradeLevel;
  rombel: RombelType;
  studentCount: number;
  waliKelasPerGrade: WaliKelasMap;
  onChangeClass: (grade: GradeLevel, rombel: RombelType) => void;
}

export function ClassSelectorBar({
  tingkatKelas,
  rombel,
  studentCount,
  waliKelasPerGrade,
  onChangeClass,
}: ClassSelectorBarProps) {
  const activeWali = waliKelasPerGrade[tingkatKelas];

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between no-print">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-slate-900 truncate">
            Kelas Aktif: Kelas {tingkatKelas}
            {rombel}
          </p>
          <p className="text-xs text-slate-600 truncate">
            Wali Kelas {tingkatKelas}: {activeWali?.nama || '-'} · {studentCount} siswa terdaftar
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div className="w-36">
          <Select
            aria-label="Pilih Tingkat Kelas"
            value={String(tingkatKelas)}
            onChange={(e) => onChangeClass(Number(e.target.value) as GradeLevel, rombel)}
          >
            {[1, 2, 3, 4, 5, 6].map((g) => (
              <option key={g} value={g}>
                Kelas {g} SD
              </option>
            ))}
          </Select>
        </div>
        <div className="w-28">
          <Select
            aria-label="Pilih Rombel"
            value={rombel}
            onChange={(e) => onChangeClass(tingkatKelas, e.target.value as RombelType)}
          >
            <option value="A">Rombel A</option>
            <option value="B">Rombel B</option>
            <option value="C">Rombel C</option>
          </Select>
        </div>
      </div>
    </div>
  );
}
