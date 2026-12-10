export type SemesterType = 'Ganjil' | 'Genap';
export type GenderType = 'L' | 'P';
export type GradeLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type RombelType = 'A' | 'B' | 'C';
export type AttitudePredicate = 'Sangat Baik' | 'Baik' | 'Cukup' | 'Perlu Bimbingan';

export type ElementKey = 'quranHadis' | 'aqidah' | 'akhlak' | 'fikih' | 'ski';
export type AssessmentComponentKey = 'sumatif1' | 'sumatif2' | 'sts' | 'sas' | 'tugas';

export interface WaliKelasInfo {
  nama: string;
  nip: string;
}

export type WaliKelasMap = Record<GradeLevel, WaliKelasInfo>;

export interface SchoolSettings {
  namaSekolah: string;
  npsn: string;
  alamatSekolah: string;
  logoSekolah?: string;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
  namaGuruPai: string;
  nipGuruPai: string;
  namaWaliKelas: string;
  nipWaliKelas: string;
  waliKelasPerGrade: WaliKelasMap;
  tahunAjaran: string;
  semester: SemesterType;
  kota: string;
  tanggalRaport: string;
  tingkatKelas: GradeLevel;
  rombel: RombelType;
  kktp: number;
}

export interface Student {
  id: string;
  nisn: string;
  nis: string;
  namaLengkap: string;
  jenisKelamin: GenderType;
  tempatTanggalLahir: string;
  kelas: GradeLevel;
  rombel: RombelType;
}

export interface ElementScores {
  sumatif1: number | null;
  sumatif2: number | null;
  sts: number | null;
  sas: number | null;
  tugas: number | null;
}

export type StudentElementsMap = Record<ElementKey, ElementScores>;

export interface StudentDescriptions {
  deskripsiUmum: string;
  deskripsiTertinggi: string;
  deskripsiPerluDitingkatkan: string;
}

export interface AttitudeScores {
  disiplin: AttitudePredicate;
  jujur: AttitudePredicate;
  tanggungJawab: AttitudePredicate;
  sopanSantun: AttitudePredicate;
  peduli: AttitudePredicate;
}

export interface AttendanceRecord {
  sakit: number;
  izin: number;
  alpha: number;
}

export interface ExtracurricularItem {
  id: string;
  nama: string;
  predikat: AttitudePredicate;
}

export interface StudentAcademicRecord {
  studentId: string;
  elements: StudentElementsMap;
  descriptions: StudentDescriptions;
  attitude: AttitudeScores;
  attendance: AttendanceRecord;
  extracurriculars: ExtracurricularItem[];
  teacherNote: string;
}

export interface RaportAppData {
  settings: SchoolSettings;
  students: Student[];
  records: Record<string, StudentAcademicRecord>;
}

export type NavSection =
  | 'dashboard'
  | 'students'
  | 'grades'
  | 'recap'
  | 'report'
  | 'settings';
