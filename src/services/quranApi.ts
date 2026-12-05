import { JUZ_LIST, RECITERS } from '../data/quranConstants';
import type { AyahItem, ReadingContent, SurahMeta } from '../types/quran';
import { getCached, setCached } from './cache';

const API_BASE = 'https://api.alquran.cloud/v1';
const BISMILLAH_UTHMANI = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

interface RawApiAyah {
  number: number;
  numberInSurah: number;
  text: string;
  juz: number;
  page: number;
  hizbQuarter: number;
  sajda: boolean | Record<string, unknown>;
  surah?: {
    number: number;
    name: string;
  };
}

interface RawSurahEdition {
  number: number;
  name: string;
  englishName: string;
  revelationType: string;
  numberOfAyahs: number;
  ayahs: RawApiAyah[];
  edition: {
    identifier: string;
  };
}

function cleanLeadingBismillah(text: string, surahNumber: number, numberInSurah: number): string {
  const cleaned = text.replace(/^\uFEFF/, '').trim();
  // Surah 1 (Al-Fatihah) keeps Bismillah as Ayah 1; Surah 9 (At-Tawbah) has no Bismillah.
  if (surahNumber !== 1 && surahNumber !== 9 && numberInSurah === 1) {
    if (cleaned.startsWith(BISMILLAH_UTHMANI)) {
      const rest = cleaned.slice(BISMILLAH_UTHMANI.length).trim();
      return rest.length > 0 ? rest : cleaned;
    }
  }
  return cleaned;
}

async function fetchJson<T>(url: string, timeoutMs = 12000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`);
    }
    const json = (await res.json()) as { code?: number; status?: string; data: T };
    if (json.code && json.code !== 200) {
      throw new Error(`API_${json.code}`);
    }
    return json.data;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('TIMEOUT');
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export function mapApiErrorToArabic(err: unknown): string {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'لا يوجد اتصال بالإنترنت حالياً. يمكنك تصفح السور أو الصفحات المحفوظة مسبقاً في الذاكرة المحلية.';
  }
  const msg = err instanceof Error ? err.message : '';
  if (msg === 'TIMEOUT') {
    return 'استغرق الخادم وقتاً أطول من المعتاد. يرجى التحقق من الشبكة والمحاولة مرة أخرى.';
  }
  if (msg.startsWith('HTTP_') || msg.startsWith('API_')) {
    return 'تعذر الوصول إلى مصدر البيانات مؤقتاً. حاول مجدداً بعد لحظات.';
  }
  return 'حدث خطأ أثناء تحميل النص القرآني. تأكد من اتصالك بالإنترنت وحاول مرة أخرى.';
}

export async function fetchSurahList(): Promise<SurahMeta[]> {
  const cacheKey = 'surah_list_v1';
  const cached = getCached<SurahMeta[]>(cacheKey);
  if (cached && cached.length === 114) {
    return cached;
  }

  const data = await fetchJson<SurahMeta[]>(`${API_BASE}/surah`);
  setCached(cacheKey, data, 1000 * 60 * 60 * 24 * 30);
  return data;
}

export async function fetchSurahContent(
  surahNumber: number,
  tafsirId: string
): Promise<ReadingContent> {
  const cacheKey = `surah:${surahNumber}:${tafsirId}`;
  const cached = getCached<ReadingContent>(cacheKey);
  if (cached) {
    return { ...cached, fromCache: true };
  }

  const editions = await fetchJson<RawSurahEdition[]>(
    `${API_BASE}/surah/${surahNumber}/editions/quran-uthmani,${encodeURIComponent(tafsirId)}`
  );

  const quranEdition = editions.find((e) => e.edition.identifier === 'quran-uthmani') ?? editions[0];
  const tafsirEdition = editions.find((e) => e.edition.identifier === tafsirId) ?? editions[1];

  const tafsirMap = new Map<number, string>();
  for (const t of tafsirEdition?.ayahs ?? []) {
    tafsirMap.set(t.numberInSurah, t.text);
  }

  const ayahs: AyahItem[] = quranEdition.ayahs.map((a) => ({
    number: a.number,
    numberInSurah: a.numberInSurah,
    text: cleanLeadingBismillah(a.text, quranEdition.number, a.numberInSurah),
    juz: a.juz,
    page: a.page,
    hizbQuarter: a.hizbQuarter,
    sajda: a.sajda,
    surahNumber: quranEdition.number,
    surahName: quranEdition.name,
    tafsir: tafsirMap.get(a.numberInSurah) ?? '',
  }));

  const revLabel = quranEdition.revelationType === 'Meccan' ? 'مكية' : 'مدنية';
  const content: ReadingContent = {
    unit: 'surah',
    identifier: surahNumber,
    title: quranEdition.name,
    subtitle: `${revLabel} • ${quranEdition.numberOfAyahs} آية • صفحة ${ayahs[0]?.page ?? 1}`,
    ayahs,
  };

  setCached(cacheKey, content);
  return { ...content, fromCache: false };
}

interface RawCollectionData {
  number: number;
  ayahs: RawApiAyah[];
}

export async function fetchPageContent(
  pageNumber: number,
  tafsirId: string
): Promise<ReadingContent> {
  const cacheKey = `page:${pageNumber}:${tafsirId}`;
  const cached = getCached<ReadingContent>(cacheKey);
  if (cached) {
    return { ...cached, fromCache: true };
  }

  const [quranData, tafsirData] = await Promise.all([
    fetchJson<RawCollectionData>(`${API_BASE}/page/${pageNumber}/quran-uthmani`),
    fetchJson<RawCollectionData>(`${API_BASE}/page/${pageNumber}/${encodeURIComponent(tafsirId)}`).catch(
      () => null
    ),
  ]);

  const tafsirMap = new Map<number, string>();
  for (const t of tafsirData?.ayahs ?? []) {
    tafsirMap.set(t.number, t.text);
  }

  const ayahs: AyahItem[] = quranData.ayahs.map((a) => {
    const sNum = a.surah?.number ?? 1;
    return {
      number: a.number,
      numberInSurah: a.numberInSurah,
      text: cleanLeadingBismillah(a.text, sNum, a.numberInSurah),
      juz: a.juz,
      page: a.page,
      hizbQuarter: a.hizbQuarter,
      sajda: a.sajda,
      surahNumber: sNum,
      surahName: a.surah?.name ?? '',
      tafsir: tafsirMap.get(a.number) ?? '',
    };
  });

  const first = ayahs[0];
  const uniqueSurahs = Array.from(new Set(ayahs.map((a) => a.surahName))).filter(Boolean);
  const content: ReadingContent = {
    unit: 'page',
    identifier: pageNumber,
    title: `صفحة ${pageNumber}`,
    subtitle: `${uniqueSurahs.join(' — ')} • الجزء ${first?.juz ?? 1}`,
    ayahs,
  };

  setCached(cacheKey, content);
  return { ...content, fromCache: false };
}

export async function fetchJuzContent(
  juzNumber: number,
  tafsirId: string
): Promise<ReadingContent> {
  const cacheKey = `juz:${juzNumber}:${tafsirId}`;
  const cached = getCached<ReadingContent>(cacheKey);
  if (cached) {
    return { ...cached, fromCache: true };
  }

  const [quranData, tafsirData] = await Promise.all([
    fetchJson<RawCollectionData>(`${API_BASE}/juz/${juzNumber}/quran-uthmani`),
    fetchJson<RawCollectionData>(`${API_BASE}/juz/${juzNumber}/${encodeURIComponent(tafsirId)}`).catch(
      () => null
    ),
  ]);

  const tafsirMap = new Map<number, string>();
  for (const t of tafsirData?.ayahs ?? []) {
    tafsirMap.set(t.number, t.text);
  }

  const ayahs: AyahItem[] = quranData.ayahs.map((a) => {
    const sNum = a.surah?.number ?? 1;
    return {
      number: a.number,
      numberInSurah: a.numberInSurah,
      text: cleanLeadingBismillah(a.text, sNum, a.numberInSurah),
      juz: a.juz,
      page: a.page,
      hizbQuarter: a.hizbQuarter,
      sajda: a.sajda,
      surahNumber: sNum,
      surahName: a.surah?.name ?? '',
      tafsir: tafsirMap.get(a.number) ?? '',
    };
  });

  const juzMeta = JUZ_LIST.find((j) => j.number === juzNumber);
  const content: ReadingContent = {
    unit: 'juz',
    identifier: juzNumber,
    title: juzMeta?.name ?? `الجزء ${juzNumber}`,
    subtitle: `${ayahs.length} آية • يبدأ من صفحة ${ayahs[0]?.page ?? juzMeta?.startPage ?? 1}`,
    ayahs,
  };

  setCached(cacheKey, content);
  return { ...content, fromCache: false };
}

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

export function getAyahAudioSources(
  globalAyah: number,
  surahNumber: number,
  ayahInSurah: number,
  reciterId: string
): { primary: string; fallback: string } {
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  const primary = `https://cdn.islamic.network/quran/audio/${reciter.bitrate}/${reciter.id}/${globalAyah}.mp3`;
  const fallback = `https://everyayah.com/data/${reciter.everyAyahFolder}/${pad3(surahNumber)}${pad3(ayahInSurah)}.mp3`;
  return { primary, fallback };
}
