import {
  calculateElementAverage,
  calculateFinalScore,
  formatScore,
  getMasteryStatus,
  getPredicate,
} from '@/src/lib/raport-calc';
import {
  createDefaultStudentRecord,
  createInitialAppData,
  DEFAULT_SCHOOL_SETTINGS,
  DEFAULT_WALI_KELAS_MAP,
} from '@/src/lib/sample-data';
import type {
  GenderType,
  GradeLevel,
  RaportAppData,
  RombelType,
  SchoolSettings,
  Student,
  StudentAcademicRecord,
  WaliKelasMap,
} from '@/src/types/raport';

const STORAGE_KEY = 'eraport_pai_sd_kurikulum_merdeka_v1';

function normalizeRecordElements(
  rawElements: Record<string, unknown> | undefined,
  fallbackElements: StudentAcademicRecord['elements']
): StudentAcademicRecord['elements'] {
  if (!rawElements) return fallbackElements;
  const legacyAqidahAkhlak = rawElements.aqidahAkhlak as
    | StudentAcademicRecord['elements']['aqidah']
    | undefined;

  return {
    quranHadis:
      (rawElements.quranHadis as StudentAcademicRecord['elements']['quranHadis']) ??
      fallbackElements.quranHadis,
    aqidah:
      (rawElements.aqidah as StudentAcademicRecord['elements']['aqidah']) ??
      legacyAqidahAkhlak ??
      fallbackElements.aqidah,
    akhlak:
      (rawElements.akhlak as StudentAcademicRecord['elements']['akhlak']) ??
      legacyAqidahAkhlak ??
      fallbackElements.akhlak,
    fikih:
      (rawElements.fikih as StudentAcademicRecord['elements']['fikih']) ??
      fallbackElements.fikih,
    ski:
      (rawElements.ski as StudentAcademicRecord['elements']['ski']) ??
      fallbackElements.ski,
  };
}

function normalizeExtracurriculars(
  items: StudentAcademicRecord['extracurriculars']
): StudentAcademicRecord['extracurriculars'] {
  const result: StudentAcademicRecord['extracurriculars'] = [];
  for (const item of items) {
    const lower = item.nama.trim().toLowerCase();
    if (lower === 'pramuka') {
      continue;
    }
    if (lower === 'tahfidz & btq' || lower === 'tahfidz dan btq') {
      result.push({
        id: `${item.id}-tahfidz`,
        nama: 'Tahfidz',
        predikat: item.predikat,
      });
      result.push({
        id: `${item.id}-btq`,
        nama: "BTQ (Baca Tulis Al-Qur'an)",
        predikat: item.predikat,
      });
      continue;
    }
    result.push(item);
  }
  return result;
}

function normalizeSettings(rawSettings: Partial<SchoolSettings> | undefined): SchoolSettings {
  const mergedBase = { ...DEFAULT_SCHOOL_SETTINGS, ...(rawSettings ?? {}) };
  const rawMap = rawSettings?.waliKelasPerGrade as Partial<WaliKelasMap> | undefined;
  const waliKelasPerGrade: WaliKelasMap = {
    1: { ...DEFAULT_WALI_KELAS_MAP[1], ...(rawMap?.[1] ?? {}) },
    2: { ...DEFAULT_WALI_KELAS_MAP[2], ...(rawMap?.[2] ?? {}) },
    3: { ...DEFAULT_WALI_KELAS_MAP[3], ...(rawMap?.[3] ?? {}) },
    4: { ...DEFAULT_WALI_KELAS_MAP[4], ...(rawMap?.[4] ?? {}) },
    5: { ...DEFAULT_WALI_KELAS_MAP[5], ...(rawMap?.[5] ?? {}) },
    6: { ...DEFAULT_WALI_KELAS_MAP[6], ...(rawMap?.[6] ?? {}) },
  };

  // Jika data lama belum punya waliKelasPerGrade, warisi namaWaliKelas/nipWaliKelas untuk tingkatKelas aktif
  if (!rawSettings?.waliKelasPerGrade && (rawSettings?.namaWaliKelas || rawSettings?.nipWaliKelas)) {
    const activeGrade = mergedBase.tingkatKelas;
    waliKelasPerGrade[activeGrade] = {
      nama: rawSettings.namaWaliKelas || waliKelasPerGrade[activeGrade].nama,
      nip: rawSettings.nipWaliKelas || waliKelasPerGrade[activeGrade].nip,
    };
  }

  const activeWali = waliKelasPerGrade[mergedBase.tingkatKelas];
  const rawKktp = Number(rawSettings?.kktp);
  const validKktp =
    Number.isFinite(rawKktp) && rawKktp >= 0 && rawKktp <= 100
      ? Math.round(rawKktp)
      : DEFAULT_SCHOOL_SETTINGS.kktp;

  return {
    ...mergedBase,
    kktp: validKktp,
    waliKelasPerGrade,
    namaWaliKelas: activeWali.nama,
    nipWaliKelas: activeWali.nip,
  };
}

function normalizeStudent(
  raw: Partial<Student>,
  fallbackGrade: GradeLevel,
  fallbackRombel: RombelType
): Student {
  const kelasNum = Number(raw.kelas);
  const validKelas: GradeLevel =
    kelasNum >= 1 && kelasNum <= 6 ? (kelasNum as GradeLevel) : fallbackGrade;
  const validRombel: RombelType =
    raw.rombel === 'A' || raw.rombel === 'B' || raw.rombel === 'C'
      ? raw.rombel
      : fallbackRombel;

  return {
    id: String(raw.id ?? ''),
    nisn: String(raw.nisn ?? '-'),
    nis: String(raw.nis ?? '-'),
    namaLengkap: String(raw.namaLengkap ?? ''),
    jenisKelamin: raw.jenisKelamin === 'P' ? 'P' : 'L',
    tempatTanggalLahir: String(raw.tempatTanggalLahir ?? '-'),
    kelas: validKelas,
    rombel: validRombel,
  };
}

export function loadAppData(): RaportAppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialAppData();
      saveAppData(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<RaportAppData>;
    const settings = normalizeSettings(parsed.settings);
    const students: Student[] = Array.isArray(parsed.students)
      ? (parsed.students as Partial<Student>[])
          .filter((s): s is Student => Boolean(s && s.id && s.namaLengkap))
          .map((s) => normalizeStudent(s, settings.tingkatKelas, settings.rombel))
      : [];
    const records: Record<string, StudentAcademicRecord> = {};

    for (const s of students) {
      const existing = parsed.records?.[s.id];
      const fallback = createDefaultStudentRecord(s.id);
      records[s.id] = existing
        ? {
            ...fallback,
            ...existing,
            elements: normalizeRecordElements(
              existing.elements as unknown as Record<string, unknown>,
              fallback.elements
            ),
            descriptions: { ...fallback.descriptions, ...(existing.descriptions ?? {}) },
            attitude: { ...fallback.attitude, ...(existing.attitude ?? {}) },
            attendance: { ...fallback.attendance, ...(existing.attendance ?? {}) },
            extracurriculars: Array.isArray(existing.extracurriculars)
              ? normalizeExtracurriculars(existing.extracurriculars)
              : fallback.extracurriculars,
          }
        : fallback;
    }

    return { settings, students, records };
  } catch {
    return createInitialAppData();
  }
}

export function saveAppData(data: RaportAppData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Gagal menyimpan data ke LocalStorage:', err);
  }
}

export function triggerDownloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportBackupJson(data: RaportAppData): void {
  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `backup-eraport-pai-kelas-${data.settings.tingkatKelas}${data.settings.rombel}-${dateTag}.json`;
  triggerDownloadFile(filename, JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
}

export function validateAndParseBackupJson(jsonText: string): RaportAppData | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<RaportAppData>;
    if (!parsed || typeof parsed !== 'object' || !parsed.settings || !Array.isArray(parsed.students)) {
      return null;
    }
    const settings = normalizeSettings(parsed.settings);
    const students: Student[] = (parsed.students as Partial<Student>[])
      .filter(
        (s): s is Student =>
          Boolean(s && typeof s.id === 'string' && typeof s.namaLengkap === 'string')
      )
      .map((s) => normalizeStudent(s, settings.tingkatKelas, settings.rombel));
    const records: Record<string, StudentAcademicRecord> = {};
    for (const st of students) {
      const rec = parsed.records?.[st.id];
      const fallback = createDefaultStudentRecord(st.id);
      records[st.id] = rec
        ? {
            ...fallback,
            ...rec,
            studentId: st.id,
            elements: normalizeRecordElements(
              rec.elements as unknown as Record<string, unknown>,
              fallback.elements
            ),
            extracurriculars: Array.isArray(rec.extracurriculars)
              ? normalizeExtracurriculars(rec.extracurriculars)
              : fallback.extracurriculars,
          }
        : fallback;
    }
    return { settings, students, records };
  } catch {
    return null;
  }
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseStudentsCsv(
  csvText: string,
  kelas: GradeLevel,
  rombel: RombelType
): {
  students: Omit<Student, 'id'>[];
  errors: string[];
} {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { students: [], errors: ['File CSV kosong.'] };
  }

  const firstLine = lines[0];
  const delimiter = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
  const headerCols = parseCsvLine(firstLine, delimiter).map((h) => h.toLowerCase());

  const looksLikeHeader =
    headerCols.some((h) => h.includes('nama')) ||
    headerCols.some((h) => h.includes('nisn')) ||
    headerCols.some((h) => h.includes('kelamin'));

  const startIdx = looksLikeHeader ? 1 : 0;
  const parsedStudents: Omit<Student, 'id'>[] = [];
  const errors: string[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i], delimiter);
    if (cols.length < 2) {
      errors.push(`Baris ${i + 1}: kolom kurang (minimal NISN, Nama, Jenis Kelamin).`);
      continue;
    }

    const nisn = (cols[0] ?? '').replace(/^'/, '').trim();
    const namaLengkap = (cols[1] ?? '').trim();
    const rawGender = (cols[2] ?? 'L').trim().toUpperCase();
    const jenisKelamin: GenderType =
      rawGender === 'P' || rawGender.startsWith('PEREMPUAN') || rawGender === 'W' ? 'P' : 'L';
    const nis = (cols[3] ?? '').trim() || nisn.slice(-6) || String(2400 + i);
    const tempatTanggalLahir = (cols[4] ?? '').trim() || '-';

    if (!namaLengkap) {
      errors.push(`Baris ${i + 1}: Nama siswa kosong.`);
      continue;
    }

    parsedStudents.push({
      nisn: nisn || '-',
      nis,
      namaLengkap,
      jenisKelamin,
      tempatTanggalLahir,
      kelas,
      rombel,
    });
  }

  return { students: parsedStudents, errors };
}

export function exportRecapCsv(data: RaportAppData): void {
  const grade = data.settings.tingkatKelas;
  const rombel = data.settings.rombel;
  const includeSki = grade >= 3;
  const classStudents = data.students.filter(
    (s) => s.kelas === grade && s.rombel === rombel
  );

  const headers = [
    'No',
    'NISN',
    'NIS',
    'Nama Lengkap',
    'L/P',
    "Al-Qur'an Hadis",
    'Aqidah',
    'Akhlak',
    'Fikih',
    ...(includeSki ? ['SKI'] : []),
    'Nilai Akhir',
    'Predikat',
    'Status Ketuntasan',
  ];

  const rows = classStudents.map((student, index) => {
    const rec = data.records[student.id];
    const qh = rec ? calculateElementAverage(rec.elements.quranHadis) : null;
    const aq = rec ? calculateElementAverage(rec.elements.aqidah) : null;
    const ak = rec ? calculateElementAverage(rec.elements.akhlak) : null;
    const fk = rec ? calculateElementAverage(rec.elements.fikih) : null;
    const ski = rec && includeSki ? calculateElementAverage(rec.elements.ski) : null;
    const finalScore = rec ? calculateFinalScore(rec.elements, grade) : null;
    const pred = getPredicate(finalScore);
    const status = getMasteryStatus(finalScore, data.settings.kktp);

    return [
      String(index + 1),
      student.nisn,
      student.nis,
      `"${student.namaLengkap.replace(/"/g, '""')}"`,
      student.jenisKelamin,
      formatScore(qh),
      formatScore(aq),
      formatScore(ak),
      formatScore(fk),
      ...(includeSki ? [formatScore(ski)] : []),
      formatScore(finalScore),
      pred.letter,
      status,
    ].join(',');
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const filename = `rekap-nilai-pai-kelas-${data.settings.tingkatKelas}${data.settings.rombel}-${data.settings.semester.toLowerCase()}.csv`;
  triggerDownloadFile(filename, csvContent, 'text/csv;charset=utf-8');
}
