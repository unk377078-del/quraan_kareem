import React, { useState } from 'react';
import { Check, Database, HeartHandshake, Share2, Trash2, Volume2 } from 'lucide-react';
import { RECITERS, TAFSIR_EDITIONS } from '../data/quranConstants';
import { useApp } from '../context/AppContext';
import { clearApiCache, getApiCacheStats } from '../services/cache';
import type { QuranFont, ReadingTheme } from '../types/quran';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const [cacheStats, setCacheStats] = useState(() => getApiCacheStats());
  const [notice, setNotice] = useState<string | null>(null);

  const notify = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((p) => (p === msg ? null : p)), 2500);
  };

  const handleClearCache = () => {
    const removed = clearApiCache();
    setCacheStats(getApiCacheStats());
    notify(`تم مسح ${removed} عنصر من الذاكرة المؤقتة دون المساس بسجل ختمتك`);
  };

  const handleShareSite = async () => {
    const shareData = {
      title: 'ختمة ومراجعة — مصحف خيري',
      text: 'اقرأ وردك اليومي وتابع ختمتك ومراجعتك مجاناً وبدون إعلانات عبر موقع ختمة ومراجعة.',
      url: window.location.origin,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.origin);
      notify('تم نسخ رابط الموقع لمشاركته في الخير');
    } catch {
      notify('انسخ الرابط من شريط المتصفح للمشاركة');
    }
  };

  return (
    <div className="tracker-stack">
      {notice && (
        <div className="toast-pill" role="status">
          {notice}
        </div>
      )}

      <div className="two-col-grid">
        {/* Reading Appearance */}
        <section className="surface-card" aria-label="تخصيص القراءة والخط">
          <h1 style={{ margin: '0 0 14px', fontSize: '1.2rem' }}>إعدادات القراءة والخط</h1>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <span style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 8 }}>
                نمط الألوان
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {(
                  [
                    { id: 'offwhite', label: 'أوف وايت مريح للعين' },
                    { id: 'white', label: 'أبيض نقي' },
                    { id: 'night', label: 'الوضع الليلي' },
                  ] as Array<{ id: ReadingTheme; label: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`btn btn-sm ${settings.theme === t.id ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => updateSettings({ theme: t.id })}
                  >
                    {settings.theme === t.id && <Check size={14} aria-hidden="true" />}
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="font-family-select"
                style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}
              >
                نوع الخط القرآني
              </label>
              <select
                id="font-family-select"
                className="select-input"
                style={{ width: '100%' }}
                value={settings.fontFamily}
                onChange={(e) => updateSettings({ fontFamily: e.target.value as QuranFont })}
              >
                <option value="amiri">خط أميري (Amiri — كلاسيكي واضح)</option>
                <option value="scheherazade">خط شهرزاد (Scheherazade New — مصحفي)</option>
                <option value="noto">نوتو نسخ عربي (Noto Naskh Arabic)</option>
              </select>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 600 }}>
                <label htmlFor="font-size-range">حجم الخط القرآني</label>
                <span>{settings.fontSize} px</span>
              </div>
              <input
                id="font-size-range"
                type="range"
                min={20}
                max={42}
                step={1}
                value={settings.fontSize}
                onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 600 }}>
                <label htmlFor="line-height-range">تباعد الأسطر</label>
                <span>{settings.lineHeight.toFixed(2)}</span>
              </div>
              <input
                id="line-height-range"
                type="range"
                min={1.7}
                max={2.6}
                step={0.05}
                value={settings.lineHeight}
                onChange={(e) => updateSettings({ lineHeight: Number(e.target.value) })}
                style={{ width: '100%' }}
              />
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: 16,
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                معاينة الخط
              </div>
              <p
                style={{
                  margin: 0,
                  fontFamily: 'var(--quran-font-family)',
                  fontSize: 'var(--quran-font-size)',
                  lineHeight: 'var(--quran-line-height)',
                }}
              >
                ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ <span className="ayah-marker">﴿٢﴾</span>
              </p>
            </div>
          </div>
        </section>

        {/* Audio & Tafsir Defaults */}
        <section className="surface-card" aria-label="إعدادات التلاوة والتفسير">
          <h2 style={{ margin: '0 0 14px', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Volume2 size={18} aria-hidden="true" />
            التلاوة والتفسير والذاكرة
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label
                htmlFor="default-reciter"
                style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}
              >
                القارئ الافتراضي
              </label>
              <select
                id="default-reciter"
                className="select-input"
                style={{ width: '100%' }}
                value={settings.reciterId}
                onChange={(e) => updateSettings({ reciterId: e.target.value })}
              >
                {RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.style})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="default-tafsir"
                style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}
              >
                مصدر التفسير الافتراضي
              </label>
              <select
                id="default-tafsir"
                className="select-input"
                style={{ width: '100%' }}
                value={settings.tafsirId}
                onChange={(e) => updateSettings({ tafsirId: e.target.value })}
              >
                {TAFSIR_EDITIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.autoAdvanceAudio}
                onChange={(e) => updateSettings({ autoAdvanceAudio: e.target.checked })}
              />
              <span style={{ fontSize: '0.9rem' }}>تشغيل الآيات تلقائياً بشكل متواصل</span>
            </label>

            <div>
              <label
                htmlFor="repeat-count-select"
                style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}
              >
                تكرار الآية تلقائياً (مفيد للحفظ)
              </label>
              <select
                id="repeat-count-select"
                className="select-input"
                style={{ width: '100%' }}
                value={settings.repeatAyahCount}
                onChange={(e) =>
                  updateSettings({ repeatAyahCount: Number(e.target.value) as 1 | 2 | 3 | 5 })
                }
              >
                <option value={1}>مرة واحدة (بدون تكرار)</option>
                <option value={2}>مرتان (2×)</option>
                <option value={3}>ثلاث مرات (3×)</option>
                <option value={5}>خمس مرات (5×)</option>
              </select>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 14,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <Database size={14} style={{ verticalAlign: 'middle', marginLeft: 5 }} aria-hidden="true" />
                الذاكرة المؤقتة للنصوص: {cacheStats.entries} عنصر (~{cacheStats.approxKb} KB)
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleClearCache}>
                <Trash2 size={14} aria-hidden="true" />
                مسح الذاكرة المؤقتة
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Waqf & Charitable Mission */}
      <section className="surface-card" aria-label="الرسالة الخيرية والوقف">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <span className="badge badge-gold">
            <HeartHandshake size={14} aria-hidden="true" />
            وقف خيري وصدقة جارية
          </span>
        </div>

        <h2 style={{ margin: '0 0 8px', fontSize: '1.22rem' }}>رسالة موقع «ختمة ومراجعة»</h2>
        <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
          هذا الموقع صدقة جارية مفتوحة للجميع لوجه الله تعالى، خالٍ تماماً من الإعلانات المزعجة أو
          التتبع التجاري، ومصمم ليعين القارئ والحافظ على مداومة الورد اليومي وتثبيت حفظه بيسر
          وطمأنينة. تُحفظ جميع بياناتك محلياً على جهازك دون الحاجة لإنشاء حساب.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
          <label htmlFor="waqf-dedication-box" style={{ fontSize: '0.86rem', fontWeight: 600 }}>
            نية وإهداء ثواب الختمة (يُحفظ في جهازك)
          </label>
          <textarea
            id="waqf-dedication-box"
            rows={2}
            className="text-input"
            value={settings.waqfDedication}
            onChange={(e) => updateSettings({ waqfDedication: e.target.value })}
          />
        </div>

        <button type="button" className="btn btn-primary" onClick={() => void handleShareSite()}>
          <Share2 size={16} aria-hidden="true" />
          مشاركة الموقع في الخير
        </button>
      </section>
    </div>
  );
};
