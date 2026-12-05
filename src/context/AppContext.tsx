import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TOTAL_JUZS, TOTAL_PAGES, TOTAL_SURAHS } from '../data/quranConstants';
import { fetchSurahList, mapApiErrorToArabic } from '../services/quranApi';
import type {
  AppSettings,
  KhatmahGoalType,
  KhatmahState,
  LastReadPosition,
  QuranFont,
  ReviewStatus,
  SurahMeta,
} from '../types/quran';

const SETTINGS_KEY = 'khatmah_settings_v1';
const STATE_KEY = 'khatmah_state_v1';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'offwhite',
  fontFamily: 'amiri',
  fontSize: 28,
  lineHeight: 2.15,
  reciterId: 'ar.alafasy',
  tafsirId: 'ar.muyassar',
  showTafsirInline: false,
  autoAdvanceAudio: true,
  repeatAyahCount: 1,
  waqfDedication:
    'اللهم اجعل هذا العمل خالصاً لوجهك الكريم، وصدقة جارية لي ولوالدي ولجميع المسلمين.',
};

export const DEFAULT_KHATMAH_STATE: KhatmahState = {
  goalType: 'pages',
  dailyTarget: 20, // ~ 1 Juz per day
  completedSurahs: [],
  completedJuzs: [],
  completedPages: [],
  surahReview: {},
  lastRead: {
    mode: 'surah',
    surah: 1,
    page: 1,
    juz: 1,
    ayahInSurah: 1,
    globalAyah: 1,
    surahName: 'سُورَةُ ٱلْفَاتِحَةِ',
    updatedAt: new Date().toISOString(),
  },
  khatmahStartDate: getTodayKey(),
  dailyLog: {},
  khatmahCount: 0,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function getFontCss(font: QuranFont): string {
  switch (font) {
    case 'scheherazade':
      return "'Scheherazade New', 'Amiri', serif";
    case 'noto':
      return "'Noto Naskh Arabic', 'Amiri', serif";
    case 'amiri':
    default:
      return "'Amiri', 'Scheherazade New', serif";
  }
}

interface ComputedMetrics {
  progressPercent: number;
  estimatedDaysLeft: number;
  todayPagesRead: number;
  dailyGoalPagesEquivalent: number;
  dailyProgressPercent: number;
  needsReviewSurahIds: number[];
  masteredSurahIds: number[];
}

interface AppContextValue {
  settings: AppSettings;
  khatmah: KhatmahState;
  surahs: SurahMeta[];
  surahsLoading: boolean;
  surahsError: string | null;
  isOnline: boolean;
  metrics: ComputedMetrics;
  reloadSurahs: () => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => void;
  setGoal: (goalType: KhatmahGoalType, dailyTarget: number) => void;
  toggleSurahCompleted: (surahNumber: number) => void;
  toggleJuzCompleted: (juzNumber: number) => void;
  markPageCompleted: (pageNumber: number) => void;
  togglePageCompleted: (pageNumber: number) => void;
  setSurahReviewStatus: (surahNumber: number, status: ReviewStatus) => void;
  updateLastRead: (pos: Omit<LastReadPosition, 'updatedAt'>) => void;
  resetKhatmah: (countAsCompleted?: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadJson<AppSettings>(SETTINGS_KEY, DEFAULT_SETTINGS)
  );
  const [khatmah, setKhatmah] = useState<KhatmahState>(() =>
    loadJson<KhatmahState>(STATE_KEY, DEFAULT_KHATMAH_STATE)
  );
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [surahsLoading, setSurahsLoading] = useState<boolean>(true);
  const [surahsError, setSurahsError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Sync online/offline state
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Apply theme & typography tokens to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme);
    root.style.setProperty('--quran-font-family', getFontCss(settings.fontFamily));
    root.style.setProperty('--quran-font-size', `${settings.fontSize}px`);
    root.style.setProperty('--quran-line-height', String(settings.lineHeight));

    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings]);

  // Persist khatmah state
  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(khatmah));
    } catch {
      // Ignore storage quota issues
    }
  }, [khatmah]);

  const reloadSurahs = useCallback(async () => {
    setSurahsLoading(true);
    setSurahsError(null);
    try {
      const list = await fetchSurahList();
      setSurahs(list);
    } catch (err) {
      setSurahsError(mapApiErrorToArabic(err));
    } finally {
      setSurahsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadSurahs();
  }, [reloadSurahs]);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const setGoal = useCallback((goalType: KhatmahGoalType, dailyTarget: number) => {
    const safeTarget = Math.max(1, Math.round(dailyTarget));
    setKhatmah((prev) => ({ ...prev, goalType, dailyTarget: safeTarget }));
  }, []);

  const toggleSurahCompleted = useCallback((surahNumber: number) => {
    setKhatmah((prev) => {
      const exists = prev.completedSurahs.includes(surahNumber);
      const completedSurahs = exists
        ? prev.completedSurahs.filter((n) => n !== surahNumber)
        : [...prev.completedSurahs, surahNumber].sort((a, b) => a - b);
      return { ...prev, completedSurahs };
    });
  }, []);

  const toggleJuzCompleted = useCallback((juzNumber: number) => {
    setKhatmah((prev) => {
      const exists = prev.completedJuzs.includes(juzNumber);
      const completedJuzs = exists
        ? prev.completedJuzs.filter((n) => n !== juzNumber)
        : [...prev.completedJuzs, juzNumber].sort((a, b) => a - b);
      return { ...prev, completedJuzs };
    });
  }, []);

  const markPageCompleted = useCallback((pageNumber: number) => {
    if (pageNumber < 1 || pageNumber > TOTAL_PAGES) return;
    const today = getTodayKey();
    setKhatmah((prev) => {
      const already = prev.completedPages.includes(pageNumber);
      const completedPages = already
        ? prev.completedPages
        : [...prev.completedPages, pageNumber].sort((a, b) => a - b);
      const dailyLog = already
        ? prev.dailyLog
        : { ...prev.dailyLog, [today]: (prev.dailyLog[today] ?? 0) + 1 };
      return { ...prev, completedPages, dailyLog };
    });
  }, []);

  const togglePageCompleted = useCallback((pageNumber: number) => {
    if (pageNumber < 1 || pageNumber > TOTAL_PAGES) return;
    const today = getTodayKey();
    setKhatmah((prev) => {
      const exists = prev.completedPages.includes(pageNumber);
      const completedPages = exists
        ? prev.completedPages.filter((n) => n !== pageNumber)
        : [...prev.completedPages, pageNumber].sort((a, b) => a - b);
      const currentToday = prev.dailyLog[today] ?? 0;
      const dailyLog = {
        ...prev.dailyLog,
        [today]: exists ? Math.max(0, currentToday - 1) : currentToday + 1,
      };
      return { ...prev, completedPages, dailyLog };
    });
  }, []);

  const setSurahReviewStatus = useCallback((surahNumber: number, status: ReviewStatus) => {
    setKhatmah((prev) => {
      const nextReview = { ...prev.surahReview };
      if (status === 'none') {
        delete nextReview[surahNumber];
      } else {
        nextReview[surahNumber] = status;
      }
      return { ...prev, surahReview: nextReview };
    });
  }, []);

  const updateLastRead = useCallback((pos: Omit<LastReadPosition, 'updatedAt'>) => {
    setKhatmah((prev) => ({
      ...prev,
      lastRead: {
        ...pos,
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const resetKhatmah = useCallback((countAsCompleted = false) => {
    setKhatmah((prev) => ({
      ...DEFAULT_KHATMAH_STATE,
      goalType: prev.goalType,
      dailyTarget: prev.dailyTarget,
      surahReview: prev.surahReview, // Preserve memorization revision status across khatmahs
      khatmahStartDate: getTodayKey(),
      khatmahCount: countAsCompleted ? prev.khatmahCount + 1 : prev.khatmahCount,
    }));
  }, []);

  const metrics = useMemo<ComputedMetrics>(() => {
    const pagesRatio = khatmah.completedPages.length / TOTAL_PAGES;
    const juzsRatio = khatmah.completedJuzs.length / TOTAL_JUZS;
    const surahsRatio = khatmah.completedSurahs.length / TOTAL_SURAHS;

    const primaryRatio =
      khatmah.goalType === 'juz'
        ? juzsRatio > 0
          ? juzsRatio
          : Math.max(pagesRatio, surahsRatio)
        : pagesRatio > 0
          ? pagesRatio
          : Math.max(juzsRatio, surahsRatio);

    const progressPercent = Math.min(100, Math.round(primaryRatio * 100));

    let estimatedDaysLeft = 0;
    if (khatmah.goalType === 'juz') {
      const doneJuz = juzsRatio > 0 ? khatmah.completedJuzs.length : pagesRatio * TOTAL_JUZS;
      estimatedDaysLeft = Math.max(
        0,
        Math.ceil((TOTAL_JUZS - doneJuz) / Math.max(1, khatmah.dailyTarget))
      );
    } else {
      const donePages =
        pagesRatio > 0 ? khatmah.completedPages.length : juzsRatio * TOTAL_PAGES;
      estimatedDaysLeft = Math.max(
        0,
        Math.ceil((TOTAL_PAGES - donePages) / Math.max(1, khatmah.dailyTarget))
      );
    }

    const todayPagesRead = khatmah.dailyLog[getTodayKey()] ?? 0;
    const dailyGoalPagesEquivalent =
      khatmah.goalType === 'juz' ? khatmah.dailyTarget * 20 : khatmah.dailyTarget;
    const dailyProgressPercent = Math.min(
      100,
      Math.round((todayPagesRead / Math.max(1, dailyGoalPagesEquivalent)) * 100)
    );

    const needsReviewSurahIds: number[] = [];
    const masteredSurahIds: number[] = [];
    for (const [key, val] of Object.entries(khatmah.surahReview)) {
      const id = Number(key);
      if (val === 'needs_review') needsReviewSurahIds.push(id);
      if (val === 'mastered') masteredSurahIds.push(id);
    }
    needsReviewSurahIds.sort((a, b) => a - b);
    masteredSurahIds.sort((a, b) => a - b);

    return {
      progressPercent,
      estimatedDaysLeft,
      todayPagesRead,
      dailyGoalPagesEquivalent,
      dailyProgressPercent,
      needsReviewSurahIds,
      masteredSurahIds,
    };
  }, [khatmah]);

  const value: AppContextValue = {
    settings,
    khatmah,
    surahs,
    surahsLoading,
    surahsError,
    isOnline,
    metrics,
    reloadSurahs,
    updateSettings,
    setGoal,
    toggleSurahCompleted,
    toggleJuzCompleted,
    markPageCompleted,
    togglePageCompleted,
    setSurahReviewStatus,
    updateLastRead,
    resetKhatmah,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
