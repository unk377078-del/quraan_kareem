import React from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Compass,
  PlayCircle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getDhikrOfTheDay } from '../data/adhkarData';
import { TOTAL_JUZS, TOTAL_PAGES, TOTAL_SURAHS } from '../data/quranConstants';
import { useApp } from '../context/AppContext';

const FEATURED_SURAH_IDS = [1, 18, 36, 55, 67, 112];

export const HomePage: React.FC = () => {
  const { khatmah, surahs, metrics } = useApp();
  const navigate = useNavigate();

  const lastReadId =
    khatmah.lastRead.mode === 'surah'
      ? khatmah.lastRead.surah
      : khatmah.lastRead.mode === 'juz'
        ? khatmah.lastRead.juz
        : khatmah.lastRead.page;

  const resumeUrl = `/reader?mode=${khatmah.lastRead.mode}&id=${lastReadId}&ayah=${khatmah.lastRead.ayahInSurah}`;

  const nextUnreadPage = (() => {
    for (let p = 1; p <= TOTAL_PAGES; p += 1) {
      if (!khatmah.completedPages.includes(p)) return p;
    }
    return 1;
  })();

  const reviewSurahs = surahs.filter((s) => metrics.needsReviewSurahIds.includes(s.number));
  const featuredSurahs = surahs.filter((s) => FEATURED_SURAH_IDS.includes(s.number));
  const dailyDhikr = getDhikrOfTheDay();

  return (
    <div className="dashboard-grid">
      {/* Hero Summary Card */}
      <section className="surface-card hero-card" aria-label="ملخص الختمة الحالية">
        <div>
          <span className="badge badge-accent" style={{ marginBottom: 10 }}>
            <Sparkles size={13} aria-hidden="true" />
            لوحة الورد اليومي
          </span>
          <h1 className="hero-title">
            {metrics.progressPercent === 100
              ? 'هنيئاً لك إتمام الختمة'
              : 'تابع وردك اليومي بخشوع ويسر'}
          </h1>
          <p className="hero-desc">
            آخر موضع توقفت عنده: <strong>{khatmah.lastRead.surahName}</strong> — آية{' '}
            {khatmah.lastRead.ayahInSurah} (صفحة {khatmah.lastRead.page}).
          </p>

          <div className="hero-actions">
            <Link to={resumeUrl} className="btn btn-primary">
              <PlayCircle size={18} aria-hidden="true" />
              استكمال القراءة
            </Link>
            <Link to={`/reader?mode=page&id=${nextUnreadPage}`} className="btn btn-secondary">
              <BookOpen size={18} aria-hidden="true" />
              بدء ورد اليوم (ص {nextUnreadPage})
            </Link>
            <Link to="/tracker" className="btn btn-ghost">
              <RotateCcw size={17} aria-hidden="true" />
              سجل المراجعة ({metrics.needsReviewSurahIds.length})
            </Link>
          </div>
        </div>

        <div className="progress-panel">
          <div className="progress-header">
            <span style={{ fontWeight: 700, fontSize: '0.96rem' }}>نسبة إنجاز الختمة</span>
            <span className="progress-percent">{metrics.progressPercent}%</span>
          </div>

          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={metrics.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="progress-fill"
              style={{ width: `${metrics.progressPercent}%` }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.84rem',
              color: 'var(--text-secondary)',
            }}
          >
            <span>
              الورد اليومي: {metrics.todayPagesRead} / {metrics.dailyGoalPagesEquivalent} صفحة
            </span>
            <span>متبقٍّ ~ {metrics.estimatedDaysLeft} يوم</span>
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <section className="stats-row" aria-label="إحصائيات التقدم">
        <div className="stat-tile">
          <span className="stat-label">
            <BookOpen size={15} aria-hidden="true" />
            الصفحات المنجزة
          </span>
          <span className="stat-value">
            {khatmah.completedPages.length} / {TOTAL_PAGES}
          </span>
          <span className="stat-hint">ورد اليوم: {metrics.dailyProgressPercent}% مكتمل</span>
        </div>

        <div className="stat-tile">
          <span className="stat-label">
            <CheckCircle2 size={15} aria-hidden="true" />
            السور والأجزاء
          </span>
          <span className="stat-value">
            {khatmah.completedSurahs.length} سورة • {khatmah.completedJuzs.length} جزء
          </span>
          <span className="stat-hint">من أصل {TOTAL_SURAHS} سورة و{TOTAL_JUZS} جزءاً</span>
        </div>

        <div className="stat-tile">
          <span className="stat-label">
            <AlertCircle size={15} aria-hidden="true" />
            مؤشر المراجعة
          </span>
          <span className="stat-value">{metrics.needsReviewSurahIds.length} سورة</span>
          <span className="stat-hint">
            متقن: {metrics.masteredSurahIds.length} سورة
          </span>
        </div>

        <div className="stat-tile">
          <span className="stat-label">
            <CalendarClock size={15} aria-hidden="true" />
            هدف الختمة
          </span>
          <span className="stat-value">
            {khatmah.dailyTarget} {khatmah.goalType === 'juz' ? 'جزء / يوم' : 'صفحة / يوم'}
          </span>
          <span className="stat-hint">
            الختمات السابقة المكتملة: {khatmah.khatmahCount}
          </span>
        </div>
      </section>

      {/* Dhikr of the Day Quick Card */}
      <section className="surface-card" aria-label="ذكر اليوم">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
          <span className="badge badge-gold">ذكر اليوم</span>
          <Link to="/adhkar" className="btn btn-ghost btn-sm">
            الأذكار والطباعة والنشر
          </Link>
        </div>
        <p style={{ margin: '0 0 6px', fontFamily: 'var(--quran-font-family)', fontSize: '1.3rem', lineHeight: 1.8 }}>
          {dailyDhikr.text}
        </p>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          {dailyDhikr.source}
        </span>
      </section>

      {/* Two Column: Review Surahs + Quick Access */}
      <section className="two-col-grid">
        <div className="surface-card">
          <h2 className="section-heading">
            <span>سور تحتاج مراجعة وتثبيت</span>
            <Link to="/tracker" className="btn btn-ghost btn-sm">
              إدارة الكل
            </Link>
          </h2>

          {reviewSurahs.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              <p style={{ margin: '0 0 12px' }}>
                لم تحدد سوراً للمراجعة بعد. يمكنك تصنيف السور التي تحفظها تحت حالة «يحتاج مراجعة» أو
                «متقن» من متتبع الختمة.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => navigate('/tracker')}
              >
                <Compass size={15} aria-hidden="true" />
                اختيار سور للمراجعة
              </button>
            </div>
          ) : (
            <div className="review-chip-list">
              {reviewSurahs.map((s) => (
                <Link
                  key={s.number}
                  to={`/reader?mode=surah&id=${s.number}`}
                  className="btn btn-secondary btn-sm"
                >
                  <span>{s.name}</span>
                  <span className="badge badge-warning">مراجعة</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="surface-card">
          <h2 className="section-heading">
            <span>وصول سريع للسور</span>
            <Link to="/reader" className="btn btn-ghost btn-sm">
              المصحف الكامل
            </Link>
          </h2>

          <div className="quick-surah-grid">
            {(featuredSurahs.length > 0
              ? featuredSurahs
              : [
                  { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', numberOfAyahs: 7 },
                  { number: 18, name: 'سُورَةُ ٱلْكَهْفِ', numberOfAyahs: 110 },
                  { number: 36, name: 'سُورَةُ يسٓ', numberOfAyahs: 83 },
                  { number: 55, name: 'سُورَةُ ٱلرَّحْمَٰن', numberOfAyahs: 78 },
                  { number: 67, name: 'سُورَةُ ٱلْمُلْكِ', numberOfAyahs: 30 },
                  { number: 112, name: 'سُورَةُ ٱلْإِخْلَاصِ', numberOfAyahs: 4 },
                ]
            ).map((item) => (
              <Link
                key={item.number}
                to={`/reader?mode=surah&id=${item.number}`}
                className="quick-surah-btn"
              >
                <strong style={{ fontSize: '0.96rem' }}>{item.name}</strong>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {item.numberOfAyahs} آية
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
