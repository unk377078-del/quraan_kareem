import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Film,
  List,
  Minus,
  Play,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { AudioPlayer } from '../components/AudioPlayer';
import { TafsirDrawer } from '../components/TafsirDrawer';
import { useApp } from '../context/AppContext';
import { JUZ_LIST, TOTAL_JUZS, TOTAL_PAGES, TOTAL_SURAHS, toArabicIndic } from '../data/quranConstants';
import {
  fetchJuzContent,
  fetchPageContent,
  fetchSurahContent,
  mapApiErrorToArabic,
} from '../services/quranApi';
import type { AyahItem, ReadingContent, ReadingUnit } from '../types/quran';

const BISMILLAH_DISPLAY = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

export const ReaderPage: React.FC = () => {
  const {
    settings,
    khatmah,
    surahs,
    updateSettings,
    updateLastRead,
    markPageCompleted,
    toggleSurahCompleted,
    toggleJuzCompleted,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();

  const modeParam = (searchParams.get('mode') as ReadingUnit | null) ?? khatmah.lastRead.mode ?? 'surah';
  const mode: ReadingUnit = modeParam === 'page' || modeParam === 'juz' ? modeParam : 'surah';

  const defaultId =
    mode === 'surah'
      ? khatmah.lastRead.surah
      : mode === 'page'
        ? khatmah.lastRead.page
        : khatmah.lastRead.juz;

  const rawId = Number(searchParams.get('id') || defaultId || 1);
  const maxId = mode === 'surah' ? TOTAL_SURAHS : mode === 'page' ? TOTAL_PAGES : TOTAL_JUZS;
  const currentId = Number.isFinite(rawId) ? Math.min(maxId, Math.max(1, rawId)) : 1;
  const targetAyahParam = Number(searchParams.get('ayah') || 0);

  const [content, setContent] = useState<ReadingContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedAyah, setSelectedAyah] = useState<AyahItem | null>(null);
  const [drawerAyah, setDrawerAyah] = useState<AyahItem | null>(null);
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const [jumpPageInput, setJumpPageInput] = useState('');
  const [jumpAyahInput, setJumpAyahInput] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const ayahRefs = useRef<Map<number, HTMLElement>>(new Map());

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const navigateReader = useCallback(
    (nextMode: ReadingUnit, nextId: number, ayahNum?: number) => {
      const limit =
        nextMode === 'surah' ? TOTAL_SURAHS : nextMode === 'page' ? TOTAL_PAGES : TOTAL_JUZS;
      const clamped = Math.min(limit, Math.max(1, nextId));
      const params: Record<string, string> = { mode: nextMode, id: String(clamped) };
      if (ayahNum && ayahNum > 0) params.ayah = String(ayahNum);
      setSearchParams(params);
      setIsPlaying(false);
      setPlayingIndex(null);
      setSelectedAyah(null);
      setDrawerAyah(null);
    },
    [setSearchParams]
  );

  const loadContent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let result: ReadingContent;
      if (mode === 'surah') {
        result = await fetchSurahContent(currentId, settings.tafsirId);
      } else if (mode === 'page') {
        result = await fetchPageContent(currentId, settings.tafsirId);
      } else {
        result = await fetchJuzContent(currentId, settings.tafsirId);
      }
      setContent(result);

      const first = result.ayahs[0];
      if (first) {
        updateLastRead({
          mode,
          surah: first.surahNumber,
          page: first.page,
          juz: first.juz,
          ayahInSurah: targetAyahParam > 0 ? targetAyahParam : first.numberInSurah,
          globalAyah: first.number,
          surahName: first.surahName,
        });
      }
    } catch (err) {
      setError(mapApiErrorToArabic(err));
    } finally {
      setLoading(false);
    }
  }, [mode, currentId, settings.tafsirId, targetAyahParam, updateLastRead]);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  // Keep drawer ayah synced when tafsir source changes
  useEffect(() => {
    if (!drawerAyah || !content) return;
    const updated = content.ayahs.find((a) => a.number === drawerAyah.number);
    if (updated) setDrawerAyah(updated);
  }, [content, drawerAyah]);

  // Scroll to target ayah from query param or active audio ayah
  useEffect(() => {
    if (!content || content.ayahs.length === 0) return;
    if (targetAyahParam > 0) {
      const found = content.ayahs.find((a) => a.numberInSurah === targetAyahParam);
      if (found) {
        setSelectedAyah(found);
        window.setTimeout(() => {
          ayahRefs.current.get(found.number)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      }
    }
  }, [content, targetAyahParam]);

  const activePlayingGlobalAyah =
    playingIndex !== null && content ? content.ayahs[playingIndex]?.number ?? null : null;

  useEffect(() => {
    if (activePlayingGlobalAyah) {
      ayahRefs.current
        .get(activePlayingGlobalAyah)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activePlayingGlobalAyah]);

  const handleSelectAyah = (ayah: AyahItem) => {
    setSelectedAyah(ayah);
    updateLastRead({
      mode,
      surah: ayah.surahNumber,
      page: ayah.page,
      juz: ayah.juz,
      ayahInSurah: ayah.numberInSurah,
      globalAyah: ayah.number,
      surahName: ayah.surahName,
    });
  };

  const handlePlayFromAyah = (ayah: AyahItem) => {
    if (!content) return;
    const idx = content.ayahs.findIndex((a) => a.number === ayah.number);
    if (idx !== -1) {
      setPlayingIndex(idx);
      setIsPlaying(true);
    }
  };

  const handleQuickPageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(jumpPageInput.trim());
    if (num >= 1 && num <= TOTAL_PAGES) {
      navigateReader('page', num);
      setJumpPageInput('');
    }
  };

  const handleQuickAyahJump = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content) return;
    const num = Number(jumpAyahInput.trim());
    const found = content.ayahs.find((a) => a.numberInSurah === num);
    if (found) {
      setSelectedAyah(found);
      ayahRefs.current.get(found.number)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setJumpAyahInput('');
    } else {
      showToast('رقم الآية غير موجود في العرض الحالي');
    }
  };

  const handleMarkDone = () => {
    if (!content) return;
    if (mode === 'page') {
      markPageCompleted(currentId);
      showToast(`تم تسجيل إتمام صفحة ${currentId} في وردك`);
    } else if (mode === 'surah') {
      toggleSurahCompleted(currentId);
      const uniquePages = Array.from(new Set(content.ayahs.map((a) => a.page)));
      if (!khatmah.completedSurahs.includes(currentId)) {
        uniquePages.forEach((p) => markPageCompleted(p));
        showToast('تم تعليم السورة وصفحاتها كمكتملة');
      } else {
        showToast('تم إزالة السورة من المكتمل');
      }
    } else {
      toggleJuzCompleted(currentId);
      showToast('تم تحديث حالة الجزء في متتبع الختمة');
    }
  };

  const isUnitMarkedDone = useMemo(() => {
    if (mode === 'page') return khatmah.completedPages.includes(currentId);
    if (mode === 'surah') return khatmah.completedSurahs.includes(currentId);
    return khatmah.completedJuzs.includes(currentId);
  }, [mode, currentId, khatmah.completedPages, khatmah.completedSurahs, khatmah.completedJuzs]);

  const copySelectedAyah = async (ayah: AyahItem) => {
    try {
      await navigator.clipboard.writeText(`﴿${ayah.text}﴾ [${ayah.surahName}: ${ayah.numberInSurah}]`);
      showToast('تم نسخ الآية');
    } catch {
      showToast('تعذر النسخ التلقائي');
    }
  };

  return (
    <div className="reader-container">
      {toast && (
        <div className="toast-pill" role="status">
          {toast}
        </div>
      )}

      {/* Top Reader Toolbar */}
      <section className="reader-toolbar" aria-label="أدوات التنقل في المصحف">
        <div className="toolbar-row">
          <div className="segmented-control" role="tablist" aria-label="طريقة التصفح">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'surah'}
              className={`segmented-btn ${mode === 'surah' ? 'active' : ''}`}
              onClick={() => navigateReader('surah', khatmah.lastRead.surah || 1)}
            >
              بالسورة
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'page'}
              className={`segmented-btn ${mode === 'page' ? 'active' : ''}`}
              onClick={() => navigateReader('page', khatmah.lastRead.page || 1)}
            >
              بالصفحة
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'juz'}
              className={`segmented-btn ${mode === 'juz' ? 'active' : ''}`}
              onClick={() => navigateReader('juz', khatmah.lastRead.juz || 1)}
            >
              بالجزء
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {mode === 'surah' && (
              <select
                className="select-input"
                aria-label="اختر السورة"
                value={currentId}
                onChange={(e) => navigateReader('surah', Number(e.target.value))}
              >
                {surahs.length > 0
                  ? surahs.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.name}
                      </option>
                    ))
                  : Array.from({ length: TOTAL_SURAHS }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        سورة {n}
                      </option>
                    ))}
              </select>
            )}

            {mode === 'juz' && (
              <select
                className="select-input"
                aria-label="اختر الجزء"
                value={currentId}
                onChange={(e) => navigateReader('juz', Number(e.target.value))}
              >
                {JUZ_LIST.map((j) => (
                  <option key={j.number} value={j.number}>
                    {j.name}
                  </option>
                ))}
              </select>
            )}

            {mode === 'page' && (
              <select
                className="select-input"
                aria-label="اختر الصفحة"
                value={currentId}
                onChange={(e) => navigateReader('page', Number(e.target.value))}
              >
                {Array.from({ length: TOTAL_PAGES }, (_, i) => i + 1).map((p) => (
                  <option key={p} value={p}>
                    صفحة {p}
                  </option>
                ))}
              </select>
            )}

            <div style={{ display: 'inline-flex', gap: 4 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentId <= 1}
                onClick={() => navigateReader(mode, currentId - 1)}
                title="السابق"
              >
                <ChevronRight size={15} />
                السابق
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentId >= maxId}
                onClick={() => navigateReader(mode, currentId + 1)}
                title="التالي"
              >
                التالي
                <ChevronLeft size={15} />
              </button>
            </div>
          </div>
        </div>

        <div className="toolbar-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <form onSubmit={handleQuickPageJump} style={{ display: 'inline-flex', gap: 4 }}>
              <input
                type="number"
                min={1}
                max={TOTAL_PAGES}
                placeholder="صفحة 1-604"
                value={jumpPageInput}
                onChange={(e) => setJumpPageInput(e.target.value)}
                className="text-input"
                style={{ width: 110, padding: '6px 10px', fontSize: '0.84rem' }}
                aria-label="الانتقال إلى رقم صفحة"
              />
              <button type="submit" className="btn btn-secondary btn-sm">
                انتقال
              </button>
            </form>

            <form onSubmit={handleQuickAyahJump} style={{ display: 'inline-flex', gap: 4 }}>
              <input
                type="number"
                min={1}
                placeholder="رقم آية"
                value={jumpAyahInput}
                onChange={(e) => setJumpAyahInput(e.target.value)}
                className="text-input"
                style={{ width: 92, padding: '6px 10px', fontSize: '0.84rem' }}
                aria-label="الانتقال إلى آية"
              />
              <button type="submit" className="btn btn-secondary btn-sm">
                بحث
              </button>
            </form>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                updateSettings({ fontSize: Math.max(20, settings.fontSize - 2) })
              }
              aria-label="تصغير الخط"
              title="تصغير الخط"
            >
              <Minus size={14} />
            </button>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {settings.fontSize}px
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                updateSettings({ fontSize: Math.min(42, settings.fontSize + 2) })
              }
              aria-label="تكبير الخط"
              title="تكبير الخط"
            >
              <Plus size={14} />
            </button>

            <button
              type="button"
              className={`btn btn-sm ${
                settings.showTafsirInline ? 'btn-primary' : 'btn-secondary'
              }`}
              onClick={() =>
                updateSettings({ showTafsirInline: !settings.showTafsirInline })
              }
            >
              <List size={14} aria-hidden="true" />
              {settings.showTafsirInline ? 'عرض المصحف المتصل' : 'عرض مع التفسير'}
            </button>
          </div>
        </div>
      </section>

      {/* Selected Ayah Quick Bar */}
      {selectedAyah && (
        <div
          className="surface-card"
          style={{
            padding: '10px 14px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
            المحدد: {selectedAyah.surahName} — آية {selectedAyah.numberInSurah} (ص {selectedAyah.page})
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handlePlayFromAyah(selectedAyah)}
            >
              <Play size={14} aria-hidden="true" />
              تلاوة من هنا
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setDrawerAyah(selectedAyah)}
            >
              <BookOpen size={14} aria-hidden="true" />
              التفسير والمشاركة
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void copySelectedAyah(selectedAyah)}
            >
              <Copy size={14} aria-hidden="true" />
              نسخ
            </button>
            <Link
              to={`/video?surah=${selectedAyah.surahNumber}&from=${selectedAyah.numberInSurah}&to=${selectedAyah.numberInSurah}`}
              className="btn btn-secondary btn-sm"
            >
              <Film size={14} aria-hidden="true" />
              فيديو
            </Link>
          </div>
        </div>
      )}

      {/* Main Reading Sheet */}
      <article className="mushaf-sheet" aria-label="نص القرآن الكريم">
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-busy="true">
            <div className="skeleton-box" style={{ height: 68 }} />
            <div className="skeleton-box" style={{ height: 28, width: '92%' }} />
            <div className="skeleton-box" style={{ height: 28, width: '100%' }} />
            <div className="skeleton-box" style={{ height: 28, width: '85%' }} />
            <div className="skeleton-box" style={{ height: 28, width: '95%' }} />
          </div>
        ) : error ? (
          <div className="error-box" role="alert">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
              <AlertTriangle size={18} aria-hidden="true" />
              تعذر تحميل النص القرآني
            </div>
            <p style={{ margin: 0 }}>{error}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => void loadContent()}>
              <RefreshCw size={14} aria-hidden="true" />
              إعادة المحاولة
            </button>
          </div>
        ) : content ? (
          <>
            <header className="surah-ornament-header">
              <h1 className="surah-ornament-title">{content.title}</h1>
              <p className="surah-ornament-meta">
                {content.subtitle}
                {content.fromCache ? ' • محفوظ محلياً' : ''}
              </p>
            </header>

            {mode === 'surah' && currentId !== 1 && currentId !== 9 && (
              <p className="bismillah-line">{BISMILLAH_DISPLAY}</p>
            )}

            {settings.showTafsirInline ? (
              <div className="ayah-list-stack">
                {content.ayahs.map((ayah, idx) => {
                  const prev = content.ayahs[idx - 1];
                  const showSurahBanner =
                    mode !== 'surah' && (!prev || prev.surahNumber !== ayah.surahNumber);
                  const isActivePlay = activePlayingGlobalAyah === ayah.number;
                  const isSel = selectedAyah?.number === ayah.number;

                  return (
                    <React.Fragment key={ayah.number}>
                      {showSurahBanner && (
                        <>
                          <div className="inline-surah-divider">{ayah.surahName}</div>
                          {ayah.numberInSurah === 1 &&
                            ayah.surahNumber !== 1 &&
                            ayah.surahNumber !== 9 && (
                              <p className="bismillah-line">{BISMILLAH_DISPLAY}</p>
                            )}
                        </>
                      )}

                      <div
                        ref={(el) => {
                          if (el) ayahRefs.current.set(ayah.number, el);
                        }}
                        className={`ayah-row-card ${isSel ? 'selected' : ''} ${
                          isActivePlay ? 'playing' : ''
                        }`}
                        onClick={() => handleSelectAyah(ayah)}
                      >
                        <p className="ayah-row-text">
                          {ayah.text}{' '}
                          <span className="ayah-marker">﴿{toArabicIndic(ayah.numberInSurah)}﴾</span>
                        </p>
                        {ayah.tafsir && (
                          <div className="ayah-row-tafsir">{ayah.tafsir}</div>
                        )}
                        <div className="ayah-row-actions">
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {ayah.surahName} • صفحة {ayah.page}
                          </span>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePlayFromAyah(ayah);
                              }}
                            >
                              <Play size={13} aria-hidden="true" />
                              استماع
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDrawerAyah(ayah);
                              }}
                            >
                              مشاركة / نسخ
                            </button>
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            ) : (
              <div className="mushaf-flow">
                {content.ayahs.map((ayah, idx) => {
                  const prev = content.ayahs[idx - 1];
                  const showSurahBanner =
                    mode !== 'surah' && (!prev || prev.surahNumber !== ayah.surahNumber);
                  const isActivePlay = activePlayingGlobalAyah === ayah.number;
                  const isSel = selectedAyah?.number === ayah.number;

                  return (
                    <React.Fragment key={ayah.number}>
                      {showSurahBanner && (
                        <>
                          <div className="inline-surah-divider">{ayah.surahName}</div>
                          {ayah.numberInSurah === 1 &&
                            ayah.surahNumber !== 1 &&
                            ayah.surahNumber !== 9 && (
                              <p className="bismillah-line">{BISMILLAH_DISPLAY}</p>
                            )}
                        </>
                      )}
                      <span
                        ref={(el) => {
                          if (el) ayahRefs.current.set(ayah.number, el);
                        }}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          handleSelectAyah(ayah);
                          setDrawerAyah(ayah);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectAyah(ayah);
                            setDrawerAyah(ayah);
                          }
                        }}
                        className={`ayah-span ${isSel ? 'selected' : ''} ${
                          isActivePlay ? 'playing' : ''
                        }`}
                      >
                        {ayah.text}
                        <span className="ayah-marker">﴿{toArabicIndic(ayah.numberInSurah)}﴾</span>
                      </span>{' '}
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Footer Actions inside Sheet */}
            <div
              style={{
                marginTop: 28,
                paddingTop: 18,
                borderTop: '1px solid var(--border)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <button
                type="button"
                className={`btn ${isUnitMarkedDone ? 'btn-secondary' : 'btn-primary'}`}
                onClick={handleMarkDone}
              >
                <Check size={17} aria-hidden="true" />
                {mode === 'page'
                  ? isUnitMarkedDone
                    ? 'تم تسجيل هذه الصفحة في الختمة'
                    : 'تعليم هذه الصفحة كمقروءة'
                  : mode === 'surah'
                    ? isUnitMarkedDone
                      ? 'السورة مكتملة في الختمة'
                      : 'تعليم السورة كمكتملة'
                    : isUnitMarkedDone
                      ? 'الجزء مكتمل في الختمة'
                      : 'تعليم الجزء كمكتمل'}
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={currentId <= 1}
                  onClick={() => navigateReader(mode, currentId - 1)}
                >
                  <ChevronRight size={15} />
                  السابق
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={currentId >= maxId}
                  onClick={() => navigateReader(mode, currentId + 1)}
                >
                  التالي
                  <ChevronLeft size={15} />
                </button>
              </div>
            </div>
          </>
        ) : null}
      </article>

      <AudioPlayer
        ayahs={content?.ayahs ?? []}
        activeIndex={playingIndex}
        isPlaying={isPlaying}
        onChangeIndex={setPlayingIndex}
        onPlayingChange={setIsPlaying}
      />

      <TafsirDrawer
        ayah={drawerAyah}
        onClose={() => setDrawerAyah(null)}
        onPlayAyah={(a) => handlePlayFromAyah(a)}
        onNotify={showToast}
      />
    </div>
  );
};
