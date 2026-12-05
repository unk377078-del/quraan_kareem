import React, { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getTodayKey } from '../context/AppContext';
import {
  ADHKAR_PRESETS,
  getDhikrOfTheDay,
  type DhikrCategory,
  type DhikrItem,
} from '../data/adhkarData';

const CUSTOM_ADHKAR_KEY = 'khatmah_custom_adhkar_v1';
const ADHKAR_COUNTS_KEY = 'khatmah_adhkar_counts_v1';

type CategoryFilter = 'all' | DhikrCategory;

export const AdhkarPage: React.FC = () => {
  const dailyDhikr = useMemo(() => getDhikrOfTheDay(), []);
  const todayKey = getTodayKey();

  const [customAdhkar, setCustomAdhkar] = useState<DhikrItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_ADHKAR_KEY);
      return raw ? (JSON.parse(raw) as DhikrItem[]) : [];
    } catch {
      return [];
    }
  });

  const [counts, setCounts] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(ADHKAR_COUNTS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as { date?: string; map?: Record<string, number> };
      return parsed.date === todayKey && parsed.map ? parsed.map : {};
    } catch {
      return {};
    }
  });

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newText, setNewText] = useState('');
  const [newCount, setNewCount] = useState(33);
  const [newFadl, setNewFadl] = useState('');
  const [printTarget, setPrintTarget] = useState<DhikrItem>(dailyDhikr);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_ADHKAR_KEY, JSON.stringify(customAdhkar));
    } catch {
      // Ignore
    }
  }, [customAdhkar]);

  useEffect(() => {
    try {
      localStorage.setItem(
        ADHKAR_COUNTS_KEY,
        JSON.stringify({ date: todayKey, map: counts })
      );
    } catch {
      // Ignore
    }
  }, [counts, todayKey]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((p) => (p === msg ? null : p)), 2300);
  };

  const allAdhkar = useMemo(() => {
    const merged = [...customAdhkar, ...ADHKAR_PRESETS];
    if (category === 'all') return merged;
    return merged.filter((item) => item.category === category);
  }, [customAdhkar, category]);

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    const item: DhikrItem = {
      id: `custom-${Date.now()}`,
      category: 'custom',
      title: newTitle.trim() || 'ذكر خاص',
      text: newText.trim(),
      count: Math.max(1, newCount),
      source: 'أذكاري الخاصة',
      fadl: newFadl.trim() || undefined,
    };
    setCustomAdhkar((prev) => [item, ...prev]);
    setNewTitle('');
    setNewText('');
    setNewCount(33);
    setNewFadl('');
    setShowCreateForm(false);
    showToast('تمت إضافة الذكر وحفظه على جهازك');
  };

  const handleDeleteCustom = (id: string) => {
    setCustomAdhkar((prev) => prev.filter((item) => item.id !== id));
    showToast('تم حذف الذكر');
  };

  const incrementCount = (item: DhikrItem) => {
    setCounts((prev) => {
      const current = prev[item.id] ?? 0;
      const next = current >= item.count ? item.count : current + 1;
      return { ...prev, [item.id]: next };
    });
  };

  const resetCount = (id: string) => {
    setCounts((prev) => ({ ...prev, [id]: 0 }));
  };

  const copyDhikr = async (item: DhikrItem) => {
    const body = `${item.title ? `${item.title}\n` : ''}${item.text}\n(${item.source})${
      item.fadl ? `\n${item.fadl}` : ''
    }\n— عبر موقع ختمة ومراجعة`;
    try {
      await navigator.clipboard.writeText(body);
      showToast('تم نسخ الذكر لمشاركته');
    } catch {
      showToast('تعذر النسخ التلقائي');
    }
  };

  const shareDhikr = async (item: DhikrItem) => {
    const body = `${item.title ? `${item.title}\n` : ''}${item.text}\n(${item.source})`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: item.title || 'ذكر اليوم — ختمة ومراجعة',
          text: body,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await copyDhikr(item);
  };

  const printDhikr = (item: DhikrItem) => {
    setPrintTarget(item);
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const formattedToday = new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  return (
    <div className="tracker-stack">
      {toast && (
        <div className="toast-pill" role="status">
          {toast}
        </div>
      )}

      {/* Printable area (used cleanly on window.print()) */}
      <section className="print-only-card" aria-hidden="true">
        <div className="print-frame">
          <div className="print-header">ختمة ومراجعة — بطاقة ذكر اليوم</div>
          <div className="print-date">{formattedToday}</div>
          {printTarget.title && <h2 className="print-title">{printTarget.title}</h2>}
          <p className="print-body">{printTarget.text}</p>
          {printTarget.fadl && <p className="print-fadl">{printTarget.fadl}</p>}
          <div className="print-footer">
            <span>{printTarget.source}</span>
            <span>التكرار: {printTarget.count}</span>
          </div>
        </div>
      </section>

      {/* Dhikr of the Day Hero */}
      <section className="surface-card no-print" aria-label="ذكر اليوم">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <span className="badge badge-gold">
            <Sparkles size={14} aria-hidden="true" />
            ذكر اليوم • {formattedToday}
          </span>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            يتجدد تلقائياً كل يوم
          </span>
        </div>

        <h1 style={{ margin: '0 0 10px', fontSize: '1.25rem', color: 'var(--accent)' }}>
          {dailyDhikr.title || 'ذكر اليوم'}
        </h1>

        <p
          style={{
            margin: '0 0 12px',
            fontFamily: 'var(--quran-font-family)',
            fontSize: 'clamp(1.35rem, 2.5vw, 1.75rem)',
            lineHeight: 1.9,
            color: 'var(--text-primary)',
          }}
        >
          {dailyDhikr.text}
        </p>

        {dailyDhikr.fadl && (
          <p style={{ margin: '0 0 14px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            <strong>الفضل:</strong> {dailyDhikr.fadl} ({dailyDhikr.source})
          </p>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => printDhikr(dailyDhikr)}
          >
            <Printer size={15} aria-hidden="true" />
            طباعة ذكر اليوم
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void shareDhikr(dailyDhikr)}
          >
            <Share2 size={15} aria-hidden="true" />
            نشر / مشاركة
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void copyDhikr(dailyDhikr)}
          >
            <Copy size={15} aria-hidden="true" />
            نسخ
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowCreateForm((v) => !v)}
          >
            <Plus size={15} aria-hidden="true" />
            إنشاء ذكر جديد
          </button>
        </div>
      </section>

      {/* Create Custom Dhikr Form */}
      {showCreateForm && (
        <form
          onSubmit={handleAddCustom}
          className="surface-card no-print"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>إضافة ذكر أو دعاء خاص</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
            <input
              type="text"
              className="text-input"
              placeholder="عنوان الذكر (اختياري)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
            <input
              type="number"
              min={1}
              max={1000}
              className="text-input"
              placeholder="عدد التكرار"
              value={newCount}
              onChange={(e) => setNewCount(Math.max(1, Number(e.target.value) || 1))}
            />
          </div>
          <textarea
            rows={3}
            required
            className="text-input"
            placeholder="اكتب نص الذكر أو الدعاء هنا..."
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
          />
          <input
            type="text"
            className="text-input"
            placeholder="ملاحظة أو فضل الذكر (اختياري)"
            value={newFadl}
            onChange={(e) => setNewFadl(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary btn-sm">
              حفظ الذكر
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowCreateForm(false)}
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {/* Category Filter */}
      <div className="segmented-control no-print" style={{ flexWrap: 'wrap' }}>
        {(
          [
            { id: 'all', label: 'الكل' },
            { id: 'custom', label: `أذكاري (${customAdhkar.length})` },
            { id: 'morning', label: 'الصباح' },
            { id: 'evening', label: 'المساء' },
            { id: 'prayer', label: 'بعد الصلاة' },
            { id: 'sleep', label: 'النوم' },
          ] as Array<{ id: CategoryFilter; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`segmented-btn ${category === tab.id ? 'active' : ''}`}
            onClick={() => setCategory(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Adhkar Cards */}
      <section className="surah-tracker-grid no-print" aria-label="قائمة الأذكار">
        {allAdhkar.map((item) => {
          const done = counts[item.id] ?? 0;
          const isCompleted = done >= item.count;

          return (
            <article
              key={item.id}
              className={`surah-tracker-card ${isCompleted ? 'completed' : ''}`}
              style={{ justifyContent: 'space-between' }}
            >
              <div>
                {item.title && (
                  <strong style={{ display: 'block', marginBottom: 6, color: 'var(--accent)' }}>
                    {item.title}
                  </strong>
                )}
                <p
                  style={{
                    margin: '0 0 8px',
                    fontFamily: 'var(--quran-font-family)',
                    fontSize: '1.35rem',
                    lineHeight: 1.85,
                  }}
                >
                  {item.text}
                </p>
                {item.fadl && (
                  <p style={{ margin: '0 0 6px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {item.fadl}
                  </p>
                )}
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {item.source}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border)',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${isCompleted ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => incrementCount(item)}
                  >
                    تسبيح ({done} / {item.count})
                  </button>
                  {done > 0 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => resetCount(item.id)}
                      title="تصفير العداد"
                      aria-label="تصفير العداد"
                    >
                      <RotateCcw size={13} />
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => printDhikr(item)}
                    title="طباعة"
                    aria-label="طباعة الذكر"
                  >
                    <Printer size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => void shareDhikr(item)}
                    title="مشاركة"
                    aria-label="مشاركة الذكر"
                  >
                    <Share2 size={14} />
                  </button>
                  {item.category === 'custom' && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDeleteCustom(item.id)}
                      title="حذف"
                      aria-label="حذف الذكر"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
