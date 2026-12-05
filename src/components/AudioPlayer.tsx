import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Repeat,
  Square,
  Volume2,
} from 'lucide-react';
import { RECITERS } from '../data/quranConstants';
import { useApp } from '../context/AppContext';
import { getAyahAudioSources } from '../services/quranApi';
import type { AyahItem } from '../types/quran';

interface AudioPlayerProps {
  ayahs: AyahItem[];
  activeIndex: number | null;
  isPlaying: boolean;
  onChangeIndex: (index: number | null) => void;
  onPlayingChange: (playing: boolean) => void;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  ayahs,
  activeIndex,
  isPlaying,
  onChangeIndex,
  onPlayingChange,
}) => {
  const { settings, updateSettings } = useApp();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [usedFallback, setUsedFallback] = useState(false);
  const [repeatDone, setRepeatDone] = useState(1);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isBuffering, setIsBuffering] = useState(false);

  const currentAyah = activeIndex !== null ? ayahs[activeIndex] ?? null : ayahs[0] ?? null;
  const activeReciter = RECITERS.find((r) => r.id === settings.reciterId) ?? RECITERS[0];

  // Reset fallback flag when ayah or reciter changes
  useEffect(() => {
    setUsedFallback(false);
    setAudioError(null);
  }, [currentAyah?.number, settings.reciterId]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !currentAyah) return;

    const sources = getAyahAudioSources(
      currentAyah.number,
      currentAyah.surahNumber,
      currentAyah.numberInSurah,
      settings.reciterId
    );
    const src = usedFallback ? sources.fallback : sources.primary;

    if (el.src !== src) {
      el.src = src;
    }

    if (isPlaying) {
      setIsBuffering(true);
      const playPromise = el.play();
      if (playPromise) {
        playPromise
          .then(() => {
            setIsBuffering(false);
            setAudioError(null);
          })
          .catch(() => {
            setIsBuffering(false);
          });
      }
    } else {
      el.pause();
    }
  }, [currentAyah, isPlaying, settings.reciterId, usedFallback]);

  const handleTogglePlay = () => {
    if (ayahs.length === 0) return;
    if (activeIndex === null) {
      onChangeIndex(0);
      setRepeatDone(1);
      onPlayingChange(true);
      return;
    }
    onPlayingChange(!isPlaying);
  };

  const handleStop = () => {
    onPlayingChange(false);
    onChangeIndex(null);
    setRepeatDone(1);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  const handlePrev = () => {
    if (ayahs.length === 0) return;
    const nextIdx = activeIndex === null ? 0 : Math.max(0, activeIndex - 1);
    setRepeatDone(1);
    onChangeIndex(nextIdx);
    onPlayingChange(true);
  };

  const handleNext = () => {
    if (ayahs.length === 0) return;
    const nextIdx = activeIndex === null ? 0 : Math.min(ayahs.length - 1, activeIndex + 1);
    setRepeatDone(1);
    onChangeIndex(nextIdx);
    onPlayingChange(true);
  };

  const handleEnded = () => {
    if (activeIndex === null) return;
    if (repeatDone < settings.repeatAyahCount) {
      setRepeatDone((c) => c + 1);
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        void audioRef.current.play();
      }
      return;
    }

    setRepeatDone(1);
    if (settings.autoAdvanceAudio && activeIndex + 1 < ayahs.length) {
      onChangeIndex(activeIndex + 1);
    } else {
      onPlayingChange(false);
    }
  };

  const handleError = () => {
    if (!usedFallback) {
      setUsedFallback(true);
      return;
    }
    setIsBuffering(false);
    onPlayingChange(false);
    setAudioError('تعذر تشغيل التلاوة الصوتية حالياً. تحقق من الاتصال أو جرّب قارئاً آخر.');
  };

  const cycleRepeat = () => {
    const order: Array<1 | 2 | 3 | 5> = [1, 2, 3, 5];
    const idx = order.indexOf(settings.repeatAyahCount);
    const next = order[(idx + 1) % order.length];
    updateSettings({ repeatAyahCount: next });
  };

  if (ayahs.length === 0) return null;

  return (
    <section className="audio-dock" aria-label="المشغل الصوتي للتلاوة">
      <audio
        ref={audioRef}
        preload="none"
        onEnded={handleEnded}
        onError={handleError}
        onCanPlay={() => setIsBuffering(false)}
      />

      <div className="audio-row">
        <div className="audio-controls">
          <button
            type="button"
            className="audio-icon-btn"
            onClick={handlePrev}
            title="الآية السابقة"
            aria-label="الآية السابقة"
          >
            <ChevronRight size={17} />
          </button>

          <button
            type="button"
            className="audio-play-btn"
            onClick={handleTogglePlay}
            title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
          >
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}
          </button>

          <button
            type="button"
            className="audio-icon-btn"
            onClick={handleNext}
            title="الآية التالية"
            aria-label="الآية التالية"
          >
            <ChevronLeft size={17} />
          </button>

          {activeIndex !== null && (
            <button
              type="button"
              className="audio-icon-btn"
              onClick={handleStop}
              title="إيقاف التلاوة"
              aria-label="إيقاف التلاوة"
            >
              <Square size={14} />
            </button>
          )}
        </div>

        <div className="audio-meta">
          <div className="audio-title">
            {currentAyah
              ? `${currentAyah.surahName} — آية ${currentAyah.numberInSurah}`
              : 'اختر آية أو اضغط تشغيل'}
            {isBuffering ? ' (جاري التحميل...)' : ''}
          </div>
          <div className="audio-subtitle">
            <Volume2 size={12} style={{ verticalAlign: 'middle', marginLeft: 4 }} aria-hidden="true" />
            {activeReciter.name}
            {settings.repeatAyahCount > 1
              ? ` • تكرار ${repeatDone}/${settings.repeatAyahCount}`
              : ''}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={cycleRepeat}
            title="تكرار الآية للحفظ والمراجعة"
          >
            <Repeat size={14} aria-hidden="true" />
            <span>{settings.repeatAyahCount}×</span>
          </button>

          <select
            className="select-input"
            aria-label="اختيار القارئ"
            value={settings.reciterId}
            onChange={(e) => updateSettings({ reciterId: e.target.value })}
            style={{ maxWidth: 165, padding: '6px 10px', fontSize: '0.82rem' }}
          >
            {RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {audioError && (
        <div style={{ fontSize: '0.8rem', color: 'var(--danger)' }} role="alert">
          {audioError}
        </div>
      )}
    </section>
  );
};
