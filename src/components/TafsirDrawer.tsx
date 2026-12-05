import React from 'react';
import { BookOpenCheck, Copy, Film, Play, Share2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TAFSIR_EDITIONS } from '../data/quranConstants';
import { useApp } from '../context/AppContext';
import type { AyahItem } from '../types/quran';

interface TafsirDrawerProps {
  ayah: AyahItem | null;
  onClose: () => void;
  onPlayAyah: (ayah: AyahItem) => void;
  onNotify: (message: string) => void;
}

export const TafsirDrawer: React.FC<TafsirDrawerProps> = ({
  ayah,
  onClose,
  onPlayAyah,
  onNotify,
}) => {
  const { settings, updateSettings } = useApp();

  if (!ayah) return null;

  const currentTafsir = TAFSIR_EDITIONS.find((t) => t.id === settings.tafsirId) ?? TAFSIR_EDITIONS[0];

  const copyText = async (withTafsir: boolean) => {
    const body = withTafsir
      ? `﴿${ayah.text}﴾\n[${ayah.surahName}: ${ayah.numberInSurah}]\n\n${currentTafsir.name}:\n${ayah.tafsir || 'غير متوفر حالياً'}`
      : `﴿${ayah.text}﴾ [${ayah.surahName}: ${ayah.numberInSurah}]`;

    try {
      await navigator.clipboard.writeText(body);
      onNotify(withTafsir ? 'تم نسخ الآية مع التفسير' : 'تم نسخ الآية');
    } catch {
      onNotify('تعذر النسخ التلقائي، يمكنك تحديد النص ونسخه يدوياً');
    }
  };

  const shareAyah = async () => {
    const shareText = `﴿${ayah.text}﴾\n[${ayah.surahName}: ${ayah.numberInSurah}]\n\n${currentTafsir.name}:\n${ayah.tafsir || ''}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${ayah.surahName} — آية ${ayah.numberInSurah}`,
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or share unsupported -> fallback to copy
      }
    }
    await copyText(true);
  };

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="تفسير الآية">
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
              {ayah.surahName} — آية {ayah.numberInSurah}
            </h2>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              الجزء {ayah.juz} • صفحة {ayah.page}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="إغلاق نافذة التفسير"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-ayah-box">
          {ayah.text} <span className="ayah-marker">﴿{ayah.numberInSurah}﴾</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onPlayAyah(ayah)}>
            <Play size={14} aria-hidden="true" />
            تلاوة الآية
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void copyText(false)}>
            <Copy size={14} aria-hidden="true" />
            نسخ الآية
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void copyText(true)}>
            <BookOpenCheck size={14} aria-hidden="true" />
            نسخ مع التفسير
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void shareAyah()}>
            <Share2 size={14} aria-hidden="true" />
            مشاركة
          </button>
          <Link
            to={`/video?surah=${ayah.surahNumber}&from=${ayah.numberInSurah}&to=${ayah.numberInSurah}`}
            className="btn btn-secondary btn-sm"
          >
            <Film size={14} aria-hidden="true" />
            إنشاء فيديو
          </Link>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label htmlFor="drawer-tafsir-select" style={{ fontSize: '0.85rem', fontWeight: 600 }}>
            مصدر التفسير
          </label>
          <select
            id="drawer-tafsir-select"
            className="select-input"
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

        <div
          style={{
            backgroundColor: 'var(--bg-canvas)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            padding: 16,
            lineHeight: 1.85,
            fontSize: '0.98rem',
          }}
        >
          <div style={{ fontWeight: 700, color: 'var(--accent)', marginBottom: 6 }}>
            {currentTafsir.name}
          </div>
          <p style={{ margin: 0, color: 'var(--text-primary)' }}>
            {ayah.tafsir && ayah.tafsir.trim().length > 0
              ? ayah.tafsir
              : 'لم يتم تحميل التفسير لهذه الآية بعد. تأكد من اتصالك بالإنترنت لتحديث مصدر التفسير.'}
          </p>
        </div>
      </aside>
    </div>
  );
};
