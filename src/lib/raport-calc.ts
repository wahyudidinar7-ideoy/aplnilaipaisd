import type {
  AssessmentComponentKey,
  ElementKey,
  ElementScores,
  GradeLevel,
  StudentAcademicRecord,
  StudentDescriptions,
  StudentElementsMap,
} from '@/src/types/raport';

export interface ElementMeta {
  key: ElementKey;
  label: string;
  shortLabel: string;
  descriptionFocus: string;
  minGrade: GradeLevel;
}

export const PAI_ELEMENTS: ElementMeta[] = [
  {
    key: 'quranHadis',
    label: "Al-Qur'an Hadis",
    shortLabel: "Al-Qur'an Hadis",
    descriptionFocus: "membaca, menghafal, dan memahami pesan pokok surah-surah pendek Al-Qur'an serta hadis pilihan",
    minGrade: 1,
  },
  {
    key: 'aqidah',
    label: 'Aqidah',
    shortLabel: 'Aqidah',
    descriptionFocus: 'memahami rukun iman, keyakinan kepada Allah SWT, serta mengenal Asmaulhusna secara mendalam',
    minGrade: 1,
  },
  {
    key: 'akhlak',
    label: 'Akhlak',
    shortLabel: 'Akhlak',
    descriptionFocus: 'membiasakan perilaku terpuji, sopan santun, jujur, dan adab islami dalam kehidupan sehari-hari',
    minGrade: 1,
  },
  {
    key: 'fikih',
    label: 'Fikih',
    shortLabel: 'Fikih',
    descriptionFocus: 'memahami dan mempraktikkan tata cara bersuci, salat, serta ibadah wajib dan sunah dengan tertib',
    minGrade: 1,
  },
  {
    key: 'ski',
    label: 'Sejarah Kebudayaan Islam (SKI)',
    shortLabel: 'SKI',
    descriptionFocus: 'mengambil hikmah dan keteladanan dari kisah para nabi, rasul, dan sejarah dakwah Islam',
    minGrade: 3,
  },
];

export const ASSESSMENT_COMPONENTS: {
  key: AssessmentComponentKey;
  label: string;
  shortLabel: string;
}[] = [
  { key: 'sumatif1', label: 'Sumatif 1', shortLabel: 'Sum 1' },
  { key: 'sumatif2', label: 'Sumatif 2', shortLabel: 'Sum 2' },
  { key: 'sts', label: 'Sumatif Tengah Semester (STS)', shortLabel: 'STS' },
  { key: 'sas', label: 'Sumatif Akhir Semester (SAS)', shortLabel: 'SAS' },
  { key: 'tugas', label: 'Tugas / Proyek / Praktik', shortLabel: 'Tugas' },
];

export const KKTP_THRESHOLD = 75;

export function isElementActiveForGrade(elementKey: ElementKey, grade: GradeLevel): boolean {
  if (elementKey === 'ski') {
    return grade >= 3;
  }
  return true;
}

export function getActiveElements(grade: GradeLevel): ElementMeta[] {
  return PAI_ELEMENTS.filter((el) => isElementActiveForGrade(el.key, grade));
}

export function calculateElementAverage(scores: ElementScores): number | null {
  const values = [
    scores.sumatif1,
    scores.sumatif2,
    scores.sts,
    scores.sas,
    scores.tugas,
  ].filter((val): val is number => val !== null && typeof val === 'number' && !Number.isNaN(val));

  if (values.length === 0) {
    return null;
  }

  const total = values.reduce((acc, cur) => acc + cur, 0);
  return Math.round((total / values.length) * 10) / 10;
}

export function calculateFinalScore(
  elements: StudentElementsMap,
  grade: GradeLevel
): number | null {
  const active = getActiveElements(grade);
  const averages = active
    .map((el) => calculateElementAverage(elements[el.key]))
    .filter((avg): avg is number => avg !== null);

  if (averages.length === 0) {
    return null;
  }

  const sum = averages.reduce((acc, cur) => acc + cur, 0);
  return Math.round(sum / averages.length);
}

export function formatScore(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return '-';
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export interface PredicateInfo {
  letter: 'A' | 'B' | 'C' | 'D' | '-';
  label: string;
}

export function getPredicate(score: number | null): PredicateInfo {
  if (score === null) {
    return { letter: '-', label: 'Belum Dinilai' };
  }
  if (score >= 90) {
    return { letter: 'A', label: 'Sangat Baik' };
  }
  if (score >= 80) {
    return { letter: 'B', label: 'Baik' };
  }
  if (score >= 70) {
    return { letter: 'C', label: 'Cukup' };
  }
  return { letter: 'D', label: 'Perlu Bimbingan' };
}

export function getMasteryStatus(
  score: number | null,
  kktp: number = KKTP_THRESHOLD
): 'Tuntas' | 'Belum Tuntas' | 'Belum Dinilai' {
  if (score === null) return 'Belum Dinilai';
  return score >= kktp ? 'Tuntas' : 'Belum Tuntas';
}

export function generateAutoDescriptions(
  studentName: string,
  record: StudentAcademicRecord,
  grade: GradeLevel
): StudentDescriptions {
  const finalScore = calculateFinalScore(record.elements, grade);
  const activeElements = getActiveElements(grade);

  const elementAverages = activeElements
    .map((el) => ({
      meta: el,
      avg: calculateElementAverage(record.elements[el.key]),
    }))
    .filter((item): item is { meta: ElementMeta; avg: number } => item.avg !== null);

  if (finalScore === null || elementAverages.length === 0) {
    return {
      deskripsiUmum: '',
      deskripsiTertinggi: '',
      deskripsiPerluDitingkatkan: '',
    };
  }

  const sortedDesc = [...elementAverages].sort((a, b) => b.avg - a.avg);
  const highest = sortedDesc[0];
  const lowest = sortedDesc[sortedDesc.length - 1];
  const firstName = studentName.trim().split(' ')[0] || 'Ananda';

  let deskripsiUmum = '';
  if (finalScore >= 90) {
    deskripsiUmum =
      'Ananda menunjukkan penguasaan materi Pendidikan Agama Islam dan Budi Pekerti dengan sangat baik. Ananda mampu menghafal, memahami, dan mengamalkan materi Al-Qur\'an Hadis, Aqidah Akhlak, dan Fikih dengan percaya diri. Pertahankan akhlak mulia ini.';
  } else if (finalScore >= 80) {
    deskripsiUmum =
      'Ananda menunjukkan penguasaan materi dengan baik. Ananda mampu memahami dan menerapkan sebagian besar materi dengan cukup baik. Perlu meningkatkan ketelitian dan konsistensi dalam menghafal dan mengamalkan ajaran Islam.';
  } else if (finalScore >= 70) {
    deskripsiUmum =
      'Ananda menunjukkan penguasaan materi yang cukup. Ananda masih perlu bimbingan dalam memahami dan mengamalkan materi, terutama dalam hafalan dan praktik ibadah. Tingkatkan belajar di rumah.';
  } else {
    deskripsiUmum =
      'Ananda masih perlu banyak bimbingan dalam memahami materi PAI & BP. Perlu pendampingan khusus dalam hafalan, pemahaman aqidah, dan praktik ibadah. Mari bekerja sama dengan orang tua untuk meningkatkan belajar Ananda.';
  }

  let deskripsiTertinggi = '';
  if (finalScore >= 90) {
    deskripsiTertinggi = `${firstName} menunjukkan capaian sangat baik terutama pada elemen ${highest.meta.label} (rata-rata ${formatScore(highest.avg)}) dalam ${highest.meta.descriptionFocus}. ${deskripsiUmum}`;
  } else if (finalScore >= 80) {
    deskripsiTertinggi = `${firstName} menunjukkan penguasaan yang baik pada elemen ${highest.meta.label} (rata-rata ${formatScore(highest.avg)}) dalam ${highest.meta.descriptionFocus}.`;
  } else if (finalScore >= 70) {
    deskripsiTertinggi = `${firstName} mulai menunjukkan kemampuan yang cukup baik pada elemen ${highest.meta.label} (rata-rata ${formatScore(highest.avg)}) terutama dalam ${highest.meta.descriptionFocus}.`;
  } else {
    deskripsiTertinggi = `${firstName} memiliki potensi pada elemen ${highest.meta.label} (rata-rata ${formatScore(highest.avg)}) dan perlu terus didorong untuk ${highest.meta.descriptionFocus}.`;
  }

  let deskripsiPerluDitingkatkan = '';
  if (finalScore >= 90) {
    deskripsiPerluDitingkatkan =
      elementAverages.length > 1 && lowest.avg < highest.avg
        ? `Pertahankan semangat belajar dan konsistensi dalam memperdalam materi ${lowest.meta.label} serta terus membiasakan akhlak mulia dalam kehidupan sehari-hari.`
        : 'Pertahankan prestasi belajar yang sangat baik ini dan terus tingkatkan pembiasaan ibadah serta akhlak mulia baik di sekolah maupun di rumah.';
  } else if (finalScore >= 80) {
    deskripsiPerluDitingkatkan = `Perlu meningkatkan ketelitian dan konsistensi pada elemen ${lowest.meta.label} (rata-rata ${formatScore(lowest.avg)}), khususnya dalam menghafal dan mengamalkan ajaran Islam.`;
  } else if (finalScore >= 70) {
    deskripsiPerluDitingkatkan = `Masih perlu bimbingan pada elemen ${lowest.meta.label} (rata-rata ${formatScore(lowest.avg)}) dalam ${lowest.meta.descriptionFocus}. Tingkatkan latihan hafalan dan belajar di rumah.`;
  } else {
    deskripsiPerluDitingkatkan = `Memerlukan pendampingan khusus pada elemen ${lowest.meta.label} (rata-rata ${formatScore(lowest.avg)}) serta pembiasaan hafalan, pemahaman aqidah, dan praktik ibadah bersama orang tua di rumah.`;
  }

  return {
    deskripsiUmum,
    deskripsiTertinggi,
    deskripsiPerluDitingkatkan,
  };
}
