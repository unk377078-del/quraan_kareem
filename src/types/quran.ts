export type ReadingUnit = 'surah' | 'page' | 'juz';

export type ReadingTheme = 'offwhite' | 'white' | 'night';

export type QuranFont = 'amiri' | 'scheherazade' | 'noto';

export type ReviewStatus = 'none' | 'needs_review' | 'mastered';

export type KhatmahGoalType = 'juz' | 'pages';

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan' | string;
}

export interface AyahItem {
  number: number;
  numberInSurah: number;
  text: string;
  juz: number;
  page: number;
  hizbQuarter: number;
  sajda: boolean | Record<string, unknown>;
  surahNumber: number;
  surahName: string;
  tafsir?: string;
}

export interface ReadingContent {
  unit: ReadingUnit;
  identifier: number;
  title: string;
  subtitle: string;
  ayahs: AyahItem[];
  fromCache?: boolean;
}

export interface LastReadPosition {
  mode: ReadingUnit;
  surah: number;
  page: number;
  juz: number;
  ayahInSurah: number;
  globalAyah: number;
  surahName: string;
  updatedAt: string;
}

export interface KhatmahState {
  goalType: KhatmahGoalType;
  dailyTarget: number;
  completedSurahs: number[];
  completedJuzs: number[];
  completedPages: number[];
  surahReview: Record<number, ReviewStatus>;
  lastRead: LastReadPosition;
  khatmahStartDate: string;
  dailyLog: Record<string, number>;
  khatmahCount: number;
}

export interface AppSettings {
  theme: ReadingTheme;
  fontFamily: QuranFont;
  fontSize: number;
  lineHeight: number;
  reciterId: string;
  tafsirId: string;
  showTafsirInline: boolean;
  autoAdvanceAudio: boolean;
  repeatAyahCount: 1 | 2 | 3 | 5;
  waqfDedication: string;
}

export interface ReciterOption {
  id: string;
  name: string;
  style: string;
  bitrate: 128 | 192;
  everyAyahFolder: string;
}

export interface TafsirOption {
  id: string;
  name: string;
  description: string;
}
