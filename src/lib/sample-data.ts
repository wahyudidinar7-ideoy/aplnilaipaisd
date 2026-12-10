import { generateAutoDescriptions } from '@/src/lib/raport-calc';
import type {
  GradeLevel,
  RaportAppData,
  RombelType,
  SchoolSettings,
  Student,
  StudentAcademicRecord,
  StudentElementsMap,
  WaliKelasMap,
} from '@/src/types/raport';

export const DEFAULT_WALI_KELAS_MAP: WaliKelasMap = {
  1: { nama: 'Siti Nurjanah, S.Pd.', nip: '198802142015032003' },
  2: { nama: 'Dewi Kartika, S.Pd.', nip: '198905192016032005' },
  3: { nama: 'Bambang Hermawan, S.Pd.', nip: '198511082014021001' },
  4: { nama: 'Ratna Sari Dewi, S.Pd.', nip: '199003212019032008' },
  5: { nama: 'Hendra Wijaya, S.Pd.', nip: '198707102015021004' },
  6: { nama: 'Nurul Hidayah, S.Pd., M.Pd.', nip: '198309252010012009' },
};

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  namaSekolah: 'SD Negeri Harapan Bangsa 01',
  npsn: '20104512',
  alamatSekolah: 'Jl. Pendidikan No. 45, Kec. Sukmajaya, Kota Depok',
  logoSekolah: '',
  namaKepalaSekolah: 'Hj. Siti Aminah, S.Pd., M.Pd.',
  nipKepalaSekolah: '197204151996032004',
  namaGuruPai: 'Ahmad Hidayat, S.Pd.I.',
  nipGuruPai: '198608122014021002',
  namaWaliKelas: DEFAULT_WALI_KELAS_MAP[4].nama,
  nipWaliKelas: DEFAULT_WALI_KELAS_MAP[4].nip,
  waliKelasPerGrade: DEFAULT_WALI_KELAS_MAP,
  tahunAjaran: '2025/2026',
  semester: 'Ganjil',
  kota: 'Depok',
  tanggalRaport: '20 Desember 2025',
  tingkatKelas: 4,
  rombel: 'A',
  kktp: 75,
};

export function createEmptyElements(): StudentElementsMap {
  return {
    quranHadis: { sumatif1: null, sumatif2: null, sts: null, sas: null, tugas: null },
    aqidah: { sumatif1: null, sumatif2: null, sts: null, sas: null, tugas: null },
    akhlak: { sumatif1: null, sumatif2: null, sts: null, sas: null, tugas: null },
    fikih: { sumatif1: null, sumatif2: null, sts: null, sas: null, tugas: null },
    ski: { sumatif1: null, sumatif2: null, sts: null, sas: null, tugas: null },
  };
}

export function createDefaultStudentRecord(studentId: string): StudentAcademicRecord {
  return {
    studentId,
    elements: createEmptyElements(),
    descriptions: {
      deskripsiUmum: '',
      deskripsiTertinggi: '',
      deskripsiPerluDitingkatkan: '',
    },
    attitude: {
      disiplin: 'Baik',
      jujur: 'Baik',
      tanggungJawab: 'Baik',
      sopanSantun: 'Baik',
      peduli: 'Baik',
    },
    attendance: {
      sakit: 0,
      izin: 0,
      alpha: 0,
    },
    extracurriculars: [
      { id: `${studentId}-ekskul-1`, nama: 'Tahfidz', predikat: 'Baik' },
      { id: `${studentId}-ekskul-2`, nama: "BTQ (Baca Tulis Al-Qur'an)", predikat: 'Baik' },
    ],
    teacherNote: 'Terus tingkatkan semangat belajar dan pembiasaan ibadah sehari-hari.',
  };
}

export const SAMPLE_STUDENTS_KELAS_4: Student[] = [
  {
    id: 'siswa-sample-1',
    nisn: '0154829101',
    nis: '240101',
    namaLengkap: 'Ahmad Fauzan',
    jenisKelamin: 'L',
    tempatTanggalLahir: 'Depok, 12 Maret 2015',
    kelas: 4,
    rombel: 'A',
  },
  {
    id: 'siswa-sample-2',
    nisn: '0154829102',
    nis: '240102',
    namaLengkap: 'Siti Aisyah Nurhaliza',
    jenisKelamin: 'P',
    tempatTanggalLahir: 'Jakarta, 24 Juli 2015',
    kelas: 4,
    rombel: 'A',
  },
  {
    id: 'siswa-sample-3',
    nisn: '0154829103',
    nis: '240103',
    namaLengkap: 'Budi Santoso',
    jenisKelamin: 'L',
    tempatTanggalLahir: 'Bogor, 05 November 2015',
    kelas: 4,
    rombel: 'A',
  },
  {
    id: 'siswa-sample-4',
    nisn: '0154829104',
    nis: '240104',
    namaLengkap: 'Zahra Putri Ramadhani',
    jenisKelamin: 'P',
    tempatTanggalLahir: 'Depok, 18 Agustus 2015',
    kelas: 4,
    rombel: 'A',
  },
  {
    id: 'siswa-sample-5',
    nisn: '0154829105',
    nis: '240105',
    namaLengkap: 'Muhammad Rizky Pratama',
    jenisKelamin: 'L',
    tempatTanggalLahir: 'Bekasi, 09 Januari 2016',
    kelas: 4,
    rombel: 'A',
  },
];

export function createSampleForClass(
  grade: GradeLevel,
  rombel: RombelType
): { students: Student[]; records: Record<string, StudentAcademicRecord> } {
  if (grade === 4 && rombel === 'A') {
    return {
      students: SAMPLE_STUDENTS_KELAS_4,
      records: createSampleRecords(4),
    };
  }

  const baseRecords = createSampleRecords(grade);
  const birthYear = 2025 - (grade + 6);
  const sampleStudents: Student[] = [];
  const sampleRecords: Record<string, StudentAcademicRecord> = {};

  SAMPLE_STUDENTS_KELAS_4.forEach((template, idx) => {
    const id = `siswa-sample-${grade}${rombel}-${idx + 1}`;
    const nisPrefix = `${grade}${rombel === 'A' ? '1' : rombel === 'B' ? '2' : '3'}`;
    const student: Student = {
      ...template,
      id,
      nisn: `01${birthYear % 100}829${grade}${idx + 1}`,
      nis: `24${nisPrefix}0${idx + 1}`,
      tempatTanggalLahir: template.tempatTanggalLahir.replace(/2015|2016/, String(birthYear)),
      kelas: grade,
      rombel,
    };
    const templateRecord = baseRecords[template.id];
    const clonedRecord: StudentAcademicRecord = {
      ...templateRecord,
      studentId: id,
    };
    sampleStudents.push(student);
    sampleRecords[id] = clonedRecord;
  });

  return { students: sampleStudents, records: sampleRecords };
}

export function createSampleRecords(grade: GradeLevel = 4): Record<string, StudentAcademicRecord> {
  const presets: Record<
    string,
    {
      elements: StudentElementsMap;
      attitude: StudentAcademicRecord['attitude'];
      attendance: StudentAcademicRecord['attendance'];
      extracurriculars: StudentAcademicRecord['extracurriculars'];
      teacherNote: string;
    }
  > = {
    'siswa-sample-1': {
      elements: {
        quranHadis: { sumatif1: 92, sumatif2: 94, sts: 90, sas: 93, tugas: 95 },
        aqidah: { sumatif1: 90, sumatif2: 92, sts: 89, sas: 91, tugas: 93 },
        akhlak: { sumatif1: 91, sumatif2: 93, sts: 90, sas: 92, tugas: 94 },
        fikih: { sumatif1: 88, sumatif2: 90, sts: 89, sas: 92, tugas: 91 },
        ski: { sumatif1: 91, sumatif2: 90, sts: 88, sas: 92, tugas: 94 },
      },
      attitude: {
        disiplin: 'Sangat Baik',
        jujur: 'Sangat Baik',
        tanggungJawab: 'Sangat Baik',
        sopanSantun: 'Sangat Baik',
        peduli: 'Baik',
      },
      attendance: { sakit: 1, izin: 0, alpha: 0 },
      extracurriculars: [
        { id: 'ex-1-1', nama: 'Tahfidz', predikat: 'Sangat Baik' },
        { id: 'ex-1-2', nama: "BTQ (Baca Tulis Al-Qur'an)", predikat: 'Sangat Baik' },
      ],
      teacherNote:
        'Ananda Ahmad Fauzan sangat tekun dalam menghafal surah pendek dan menjadi teladan disiplin di kelas. Pertahankan prestasi ini.',
    },
    'siswa-sample-2': {
      elements: {
        quranHadis: { sumatif1: 95, sumatif2: 96, sts: 94, sas: 95, tugas: 97 },
        aqidah: { sumatif1: 93, sumatif2: 95, sts: 92, sas: 94, tugas: 96 },
        akhlak: { sumatif1: 94, sumatif2: 96, sts: 93, sas: 95, tugas: 96 },
        fikih: { sumatif1: 92, sumatif2: 93, sts: 91, sas: 94, tugas: 95 },
        ski: { sumatif1: 90, sumatif2: 92, sts: 91, sas: 93, tugas: 94 },
      },
      attitude: {
        disiplin: 'Sangat Baik',
        jujur: 'Sangat Baik',
        tanggungJawab: 'Sangat Baik',
        sopanSantun: 'Sangat Baik',
        peduli: 'Sangat Baik',
      },
      attendance: { sakit: 0, izin: 0, alpha: 0 },
      extracurriculars: [
        { id: 'ex-2-1', nama: 'Tahfidz', predikat: 'Sangat Baik' },
        { id: 'ex-2-2', nama: "BTQ (Baca Tulis Al-Qur'an)", predikat: 'Sangat Baik' },
        { id: 'ex-2-3', nama: 'Hadroh / Marawis', predikat: 'Baik' },
      ],
      teacherNote:
        'Ananda Siti Aisyah aktif dalam diskusi pembelajaran PAI, sopan kepada guru dan teman, serta memiliki kehadiran penuh.',
    },
    'siswa-sample-3': {
      elements: {
        quranHadis: { sumatif1: 76, sumatif2: 78, sts: 74, sas: 75, tugas: 80 },
        aqidah: { sumatif1: 78, sumatif2: 80, sts: 76, sas: 77, tugas: 82 },
        akhlak: { sumatif1: 77, sumatif2: 79, sts: 75, sas: 78, tugas: 81 },
        fikih: { sumatif1: 72, sumatif2: 74, sts: 71, sas: 73, tugas: 78 },
        ski: { sumatif1: 75, sumatif2: 77, sts: 74, sas: 76, tugas: 79 },
      },
      attitude: {
        disiplin: 'Baik',
        jujur: 'Baik',
        tanggungJawab: 'Cukup',
        sopanSantun: 'Baik',
        peduli: 'Baik',
      },
      attendance: { sakit: 2, izin: 1, alpha: 0 },
      extracurriculars: [
        { id: 'ex-3-1', nama: 'Tahfidz', predikat: 'Baik' },
        { id: 'ex-3-2', nama: "BTQ (Baca Tulis Al-Qur'an)", predikat: 'Cukup' },
      ],
      teacherNote:
        'Ananda Budi menunjukkan perkembangan yang baik, namun perlu pendampingan rutin di rumah untuk melancarkan praktik gerakan dan bacaan salat.',
    },
    'siswa-sample-4': {
      elements: {
        quranHadis: { sumatif1: 86, sumatif2: 88, sts: 85, sas: 87, tugas: 90 },
        aqidah: { sumatif1: 84, sumatif2: 86, sts: 83, sas: 85, tugas: 88 },
        akhlak: { sumatif1: 85, sumatif2: 87, sts: 84, sas: 86, tugas: 89 },
        fikih: { sumatif1: 82, sumatif2: 84, sts: 81, sas: 83, tugas: 86 },
        ski: { sumatif1: 85, sumatif2: 87, sts: 84, sas: 86, tugas: 88 },
      },
      attitude: {
        disiplin: 'Sangat Baik',
        jujur: 'Sangat Baik',
        tanggungJawab: 'Baik',
        sopanSantun: 'Sangat Baik',
        peduli: 'Sangat Baik',
      },
      attendance: { sakit: 1, izin: 1, alpha: 0 },
      extracurriculars: [
        { id: 'ex-4-1', nama: 'Tahfidz', predikat: 'Sangat Baik' },
        { id: 'ex-4-2', nama: "BTQ (Baca Tulis Al-Qur'an)", predikat: 'Baik' },
      ],
      teacherNote:
        'Ananda Zahra memiliki kepedulian sosial yang tinggi terhadap teman sekelas dan cukup baik dalam penguasaan materi PAI & BP.',
    },
    'siswa-sample-5': {
      elements: {
        quranHadis: { sumatif1: 68, sumatif2: 70, sts: 65, sas: 67, tugas: 72 },
        aqidah: { sumatif1: 72, sumatif2: 71, sts: 68, sas: 70, tugas: 74 },
        akhlak: { sumatif1: 70, sumatif2: 72, sts: 69, sas: 71, tugas: 73 },
        fikih: { sumatif1: 64, sumatif2: 68, sts: 62, sas: 66, tugas: 70 },
        ski: { sumatif1: 66, sumatif2: 69, sts: 64, sas: 68, tugas: 72 },
      },
      attitude: {
        disiplin: 'Cukup',
        jujur: 'Baik',
        tanggungJawab: 'Cukup',
        sopanSantun: 'Baik',
        peduli: 'Baik',
      },
      attendance: { sakit: 3, izin: 2, alpha: 1 },
      extracurriculars: [
        { id: 'ex-5-1', nama: 'Tahfidz', predikat: 'Cukup' },
        { id: 'ex-5-2', nama: "BTQ (Baca Tulis Al-Qur'an)", predikat: 'Cukup' },
      ],
      teacherNote:
        'Ananda Muhammad Rizky masih membutuhkan bimbingan intensif dari guru dan orang tua dalam membaca Al-Qur\'an serta pembiasaan mengerjakan tugas tepat waktu.',
    },
  };

  const result: Record<string, StudentAcademicRecord> = {};
  for (const student of SAMPLE_STUDENTS_KELAS_4) {
    const preset = presets[student.id];
    const baseRecord: StudentAcademicRecord = {
      studentId: student.id,
      elements: preset.elements,
      descriptions: {
        deskripsiUmum: '',
        deskripsiTertinggi: '',
        deskripsiPerluDitingkatkan: '',
      },
      attitude: preset.attitude,
      attendance: preset.attendance,
      extracurriculars: preset.extracurriculars,
      teacherNote: preset.teacherNote,
    };
    baseRecord.descriptions = generateAutoDescriptions(student.namaLengkap, baseRecord, grade);
    result[student.id] = baseRecord;
  }

  return result;
}

export function createInitialAppData(): RaportAppData {
  return {
    settings: DEFAULT_SCHOOL_SETTINGS,
    students: SAMPLE_STUDENTS_KELAS_4,
    records: createSampleRecords(DEFAULT_SCHOOL_SETTINGS.tingkatKelas),
  };
}
