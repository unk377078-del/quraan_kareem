import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  RotateCcw,
  Search,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { JUZ_LIST, TOTAL_JUZS, TOTAL_PAGES, TOTAL_SURAHS } from '../data/quranConstants';
import type { ReviewStatus } from '../types/quran';

type TrackerTab = 'surahs' | 'juzs' | 'pages';
type SurahFilter = 'all' | 'completed' | 'remaining' | 'needs_review' | 'mastered';

export const TrackerPage: React.FC = () => {
  const {
    khatmah,
    surahs,
    surahsLoading,
    metrics,
    setGoal,
    toggleSurahCompleted,
    toggleJuzCompleted,
    togglePageCompleted,
    setSurahReviewStatus,
    resetKhatmah,
  } = useApp();

  const [tab, setTab] = useState<TrackerTab>('surahs');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<SurahFilter>('all');
  const [pageRangeStart, setPageRangeStart] = useState(1);
  const [showResetBox, setShowResetBox] = useState(false);

  const filteredSurahs = useMemo(() => {
    const q = search.trim();
    return surahs.filter((s) => {
      if (q) {
        const matchNum = String(s.number) === q;
        const matchName = s.name.includes(q) || s.englishName.toLowerCase().includes(q.toLowerCase());
        if (!matchNum && !matchName) return false;
      }

      const isDone = khatmah.completedSurahs.includes(s.number);
      const rev = khatmah.surahReview[s.number] ?? 'none';

      if (filter === 'completed') return isDone;
      if (filter === 'remaining') return !isDone;
      if (filter === 'needs_review') return rev === 'needs_review';
      if (filter === 'mastered') return rev === 'mastered';
      return true;
    });
  }, [surahs, search, filter, khatmah.completedSurahs, khatmah.surahReview]);

  const pageSlice = useMemo(() => {
    const end = Math.min(TOTAL_PAGES, pageRangeStart + 99);
    const arr: number[] = [];
    for (let p = pageRangeStart; p <= end; p += 1) arr.push(p);
    return arr;
  }, [pageRangeStart]);

  return (
    <div className="tracker-stack">
      {/* Goal & Progress Card */}
      <section className="surface-card" aria-label="إعداد هدف الختمة">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h1 style={{ margin: '0 0 4px', fontSize: '1.35rem' }}>متتبع الختمة والمراجعة</h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              نسبة الإنجاز الحالية: <strong>{metrics.progressPercent}%</strong> • المتبقي تقريباً{' '}
              <strong>{metrics.estimatedDaysLeft} يوماً</strong>
            </p>
          </div>

          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setShowResetBox((v) => !v)}
          >
            <RotateCcw size={15} aria-hidden="true" />
            بدء ختمة جديدة / إعادة ضبط
          </button>
        </div>

        {showResetBox && (
          <div
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-md)',
              padding: 16,
              marginBottom: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <strong style={{ fontSize: '0.95rem' }}>
              اختر طريقة إعادة ضبط الختمة (تبقى علامات المراجعة والتثبيت محفوظة):
            </strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  resetKhatmah(true);
                  setShowResetBox(false);
                }}
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                إتمام الختمة (+1) وبدء ختمة جديدة
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  resetKhatmah(false);
                  setShowResetBox(false);
                }}
              >
                تصفير العداد الحالي فقط
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowResetBox(false)}
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: 14,
            alignItems: 'end',
          }}
        >
          <div>
            <label
              htmlFor="goal-type-select"
              style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}
            >
              <Target size={14} style={{ verticalAlign: 'middle', marginLeft: 5 }} aria-hidden="true" />
              نوع الهدف اليومي
            </label>
            <select
              id="goal-type-select"
              className="select-input"
              style={{ width: '100%' }}
              value={khatmah.goalType}
              onChange={(e) =>
                setGoal(
                  e.target.value === 'juz' ? 'juz' : 'pages',
                  e.target.value === 'juz' ? 1 : 20
                )
              }
            >
              <option value="pages">عدد صفحات يومياً</option>
              <option value="juz">عدد أجزاء يومياً</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="goal-target-input"
              style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}
            >
              المقدار اليومي ({khatmah.goalType === 'juz' ? 'بالأجزاء' : 'بالصفحات'})
            </label>
            <input
              id="goal-target-input"
              type="number"
              min={1}
              max={khatmah.goalType === 'juz' ? 10 : 100}
              className="text-input"
              style={{ width: '100%' }}
              value={khatmah.dailyTarget}
              onChange={(e) => setGoal(khatmah.goalType, Number(e.target.value) || 1)}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setGoal('pages', 20)}
            >
              جزء يومياً (20 ص)
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setGoal('pages', 10)}
            >
              نصف جزء (10 ص)
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setGoal('pages', 4)}
            >
              4 صفحات يومياً
            </button>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div className="segmented-control" role="tablist" aria-label="عرض التتبع">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'surahs'}
            className={`segmented-btn ${tab === 'surahs' ? 'active' : ''}`}
            onClick={() => setTab('surahs')}
          >
            السور والمراجعة ({khatmah.completedSurahs.length}/{TOTAL_SURAHS})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'juzs'}
            className={`segmented-btn ${tab === 'juzs' ? 'active' : ''}`}
            onClick={() => setTab('juzs')}
          >
            الأجزاء ({khatmah.completedJuzs.length}/{TOTAL_JUZS})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pages'}
            className={`segmented-btn ${tab === 'pages' ? 'active' : ''}`}
            onClick={() => setTab('pages')}
          >
            الصفحات ({khatmah.completedPages.length}/{TOTAL_PAGES})
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge badge-warning">
            يحتاج مراجعة: {metrics.needsReviewSurahIds.length}
          </span>
          <span className="badge badge-accent">
            متقن: {metrics.masteredSurahIds.length}
          </span>
        </div>
      </div>

      {/* Tab 1: Surahs & Review */}
      {tab === 'surahs' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search
                size={16}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="search"
                className="text-input"
                style={{ width: '100%', paddingRight: 36 }}
                placeholder="ابحث باسم السورة أو رقمها..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="البحث عن سورة"
              />
            </div>

            <select
              className="select-input"
              aria-label="تصفية السور"
              value={filter}
              onChange={(e) => setFilter(e.target.value as SurahFilter)}
            >
              <option value="all">جميع السور (114)</option>
              <option value="completed">المكتملة في الختمة</option>
              <option value="remaining">المتبقية في الختمة</option>
              <option value="needs_review">تحتاج مراجعة</option>
              <option value="mastered">متقنة التثبيت</option>
            </select>
          </div>

          {surahsLoading && surahs.length === 0 ? (
            <div className="surface-card">جاري تحميل قائمة السور...</div>
          ) : (
            <div className="surah-tracker-grid">
              {filteredSurahs.map((surah) => {
                const isDone = khatmah.completedSurahs.includes(surah.number);
                const reviewStatus = khatmah.surahReview[surah.number] ?? 'none';

                return (
                  <div
                    key={surah.number}
                    className={`surah-tracker-card ${isDone ? 'completed' : ''}`}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '1.02rem' }}>
                          {surah.number}. {surah.name}
                        </strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          {surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} •{' '}
                          {surah.numberOfAyahs} آية
                        </div>
                      </div>

                      <Link
                        to={`/reader?mode=surah&id=${surah.number}`}
                        className="btn btn-ghost btn-sm"
                        title="فتح السورة في المصحف"
                      >
                        <BookOpen size={14} aria-hidden="true" />
                        قراءة
                      </Link>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${isDone ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => toggleSurahCompleted(surah.number)}
                      >
                        <Check size={14} aria-hidden="true" />
                        {isDone ? 'مكتملة' : 'تعليم كمكتملة'}
                      </button>

                      <select
                        className="select-input"
                        aria-label={`حالة مراجعة ${surah.name}`}
                        value={reviewStatus}
                        onChange={(e) =>
                          setSurahReviewStatus(surah.number, e.target.value as ReviewStatus)
                        }
                        style={{ flex: 1, minWidth: 120, padding: '6px 8px', fontSize: '0.82rem' }}
                      >
                        <option value="none">حالة الحفظ: عادي</option>
                        <option value="needs_review">يحتاج مراجعة</option>
                        <option value="mastered">متقن ومثبت</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Tab 2: Juzs */}
      {tab === 'juzs' && (
        <section className="surah-tracker-grid" aria-label="تتبع الأجزاء">
          {JUZ_LIST.map((juz) => {
            const isDone = khatmah.completedJuzs.includes(juz.number);
            return (
              <div
                key={juz.number}
                className={`surah-tracker-card ${isDone ? 'completed' : ''}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <div>
                    <strong>{juz.name}</strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      يبدأ من سورة {juz.startSurah} (ص {juz.startPage})
                    </div>
                  </div>
                  <Link to={`/reader?mode=juz&id=${juz.number}`} className="btn btn-ghost btn-sm">
                    <BookOpen size={14} aria-hidden="true" />
                    قراءة
                  </Link>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${isDone ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => toggleJuzCompleted(juz.number)}
                >
                  <ShieldCheck size={14} aria-hidden="true" />
                  {isDone ? 'الجزء مكتمل' : 'تعليم الجزء كمكتمل'}
                </button>
              </div>
            );
          })}
        </section>
      )}

      {/* Tab 3: Pages */}
      {tab === 'pages' && (
        <section className="surface-card" aria-label="تتبع الصفحات">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 14,
            }}
          >
            <strong style={{ fontSize: '0.96rem' }}>اضغط على رقم الصفحة لتسجيلها أو إلغائها</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[1, 101, 201, 301, 401, 501, 601].map((start) => (
                <button
                  key={start}
                  type="button"
                  className={`btn btn-sm ${
                    pageRangeStart === start ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => setPageRangeStart(start)}
                >
                  {start}-{Math.min(TOTAL_PAGES, start + 99)}
                </button>
              ))}
            </div>
          </div>

          <div className="pages-grid">
            {pageSlice.map((p) => {
              const isDone = khatmah.completedPages.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  className={`page-cell ${isDone ? 'done' : ''}`}
                  onClick={() => togglePageCompleted(p)}
                  aria-pressed={isDone}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
