import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Film,
  Loader2,
  Play,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { RECITERS, TOTAL_SURAHS } from '../data/quranConstants';
import { fetchSurahContent, getAyahAudioSources, mapApiErrorToArabic } from '../services/quranApi';
import type { AyahItem, QuranFont } from '../types/quran';
import {
  NATURE_SCENES,
  createAyahTextCanvas,
  createOverlayCanvas,
  drawBackgroundFrame,
  getCanvasDimensions,
  type NatureSceneId,
  type VideoAspect,
} from '../utils/natureScenes';

function getFontStack(font: QuranFont): string {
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

function pickSupportedMimeType(): { mimeType: string; ext: 'mp4' | 'webm' } {
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export const VideoCreatorPage: React.FC = () => {
  const { settings, surahs } = useApp();
  const [searchParams] = useSearchParams();

  const initialSurah = Math.min(
    TOTAL_SURAHS,
    Math.max(1, Number(searchParams.get('surah') || 1))
  );
  const initialFrom = Math.max(1, Number(searchParams.get('from') || 1));
  const initialTo = Math.max(
    initialFrom,
    Number(searchParams.get('to') || Math.min(3, initialFrom + 2))
  );

  const [surahNum, setSurahNum] = useState(initialSurah);
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [surahName, setSurahName] = useState('سُورَةُ ٱلْفَاتِحَةِ');
  const [selectedAyahNumbers, setSelectedAyahNumbers] = useState<number[]>(() => {
    const arr: number[] = [];
    for (let i = initialFrom; i <= initialTo; i += 1) arr.push(i);
    return arr;
  });
  const [rangeFrom, setRangeFrom] = useState(initialFrom);
  const [rangeTo, setRangeTo] = useState(initialTo);

  const [loadingSurah, setLoadingSurah] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Simplified Studio controls (Overlay is always 60%)
  const [scene, setScene] = useState<NatureSceneId>('mountains_lake');
  const [aspect, setAspect] = useState<VideoAspect>('9:16');
  const [fontFamily, setFontFamily] = useState<QuranFont>(settings.fontFamily);
  const [reciterId, setReciterId] = useState(settings.reciterId);
  const [includeAudio, setIncludeAudio] = useState(true);
  const [showWatermark, setShowWatermark] = useState(true);
  const [secondsPerAyah, setSecondsPerAyah] = useState(5);

  // Loaded CORS-enabled nature image + custom user media
  const sceneImageRef = useRef<HTMLImageElement | null>(null);
  const customImageRef = useRef<HTMLImageElement | null>(null);
  const customVideoRef = useRef<HTMLVideoElement | null>(null);
  const [customMediaName, setCustomMediaName] = useState<string | null>(null);

  // Preview & export state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewAyahIndex, setPreviewAyahIndex] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  const [exportedExt, setExportedExt] = useState<'mp4' | 'webm'>('webm');
  const cancelExportRef = useRef(false);

  // Preload selected Unsplash nature image with crossOrigin="anonymous"
  useEffect(() => {
    const meta = NATURE_SCENES.find((s) => s.id === scene);
    if (!meta?.imageUrl) {
      sceneImageRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = meta.imageUrl;
    img.onload = () => {
      sceneImageRef.current = img;
    };
    img.onerror = () => {
      sceneImageRef.current = null;
    };
  }, [scene]);

  // Load Surah ayahs
  useEffect(() => {
    let active = true;
    setLoadingSurah(true);
    setLoadError(null);
    fetchSurahContent(surahNum, settings.tafsirId)
      .then((res) => {
        if (!active) return;
        setAyahs(res.ayahs);
        setSurahName(res.title);
        const maxA = res.ayahs.length;
        setSelectedAyahNumbers((prev) => {
          const valid = prev.filter((n) => n >= 1 && n <= maxA);
          return valid.length > 0 ? valid : [1];
        });
        setRangeFrom((prev) => Math.min(prev, maxA));
        setRangeTo((prev) => Math.min(Math.max(prev, 1), maxA));
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(mapApiErrorToArabic(err));
      })
      .finally(() => {
        if (active) setLoadingSurah(false);
      });
    return () => {
      active = false;
    };
  }, [surahNum, settings.tafsirId]);

  const selectedAyahs = useMemo(() => {
    const set = new Set(selectedAyahNumbers);
    return ayahs.filter((a) => set.has(a.numberInSurah)).slice(0, 10);
  }, [ayahs, selectedAyahNumbers]);

  useEffect(() => {
    if (previewAyahIndex >= selectedAyahs.length) {
      setPreviewAyahIndex(0);
    }
  }, [selectedAyahs.length, previewAyahIndex]);

  const toggleAyahSelection = (numInSurah: number) => {
    setSelectedAyahNumbers((prev) => {
      if (prev.includes(numInSurah)) {
        if (prev.length === 1) return prev; // Keep at least 1 ayah selected
        return prev.filter((n) => n !== numInSurah);
      }
      if (prev.length >= 10) return prev;
      return [...prev, numInSurah].sort((a, b) => a - b);
    });
  };

  const applyAyahRange = () => {
    const start = Math.max(1, Math.min(rangeFrom, ayahs.length || 1));
    const end = Math.min(ayahs.length || start, Math.max(start, rangeTo), start + 9);
    const next: number[] = [];
    for (let i = start; i <= end; i += 1) next.push(i);
    setSelectedAyahNumbers(next);
  };

  // Live animated preview loop
  useEffect(() => {
    if (isExporting) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = getCanvasDimensions(aspect);
    canvas.width = width;
    canvas.height = height;

    const overlayCanvas = createOverlayCanvas(width, height);
    let rafId = 0;
    const startMs = performance.now();

    const draw = (now: number) => {
      const current = selectedAyahs[previewAyahIndex] ?? selectedAyahs[0];
      drawBackgroundFrame(
        ctx,
        width,
        height,
        scene,
        (now - startMs) / 1000,
        sceneImageRef.current,
        customImageRef.current,
        customVideoRef.current
      );
      ctx.drawImage(overlayCanvas, 0, 0);
      const textLayer = createAyahTextCanvas(width, height, {
        fontFamily: getFontStack(fontFamily),
        surahName,
        ayahText: current?.text ?? 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
        ayahNumber: current?.numberInSurah ?? 1,
        showWatermark,
      });
      ctx.drawImage(textLayer, 0, 0);
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [
    isExporting,
    aspect,
    scene,
    fontFamily,
    surahName,
    selectedAyahs,
    previewAyahIndex,
    showWatermark,
  ]);

  useEffect(() => {
    return () => {
      if (exportedUrl) URL.revokeObjectURL(exportedUrl);
    };
  }, [exportedUrl]);

  const handleUploadBackground = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomMediaName(file.name);
    setScene('custom');

    if (file.type.startsWith('video/')) {
      const vid = document.createElement('video');
      vid.src = url;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      void vid.play();
      customVideoRef.current = vid;
      customImageRef.current = null;
    } else {
      const img = new Image();
      img.src = url;
      customImageRef.current = img;
      customVideoRef.current = null;
    }
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || selectedAyahs.length === 0) return;

    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setExportError('متصفحك لا يدعم تصدير الفيديو المباشر. جرّب Chrome أو Edge الحديث.');
      return;
    }

    cancelExportRef.current = false;
    setIsExporting(true);
    setExportError(null);
    if (exportedUrl) {
      URL.revokeObjectURL(exportedUrl);
      setExportedUrl(null);
    }

    const { width, height } = getCanvasDimensions(aspect);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsExporting(false);
      return;
    }

    let audioCtx: AudioContext | null = null;
    const audioBuffers: Array<AudioBuffer | null> = [];

    try {
      if (includeAudio) {
        setExportStatus('جاري تحميل الصوت ومزامنة الآيات...');
        audioCtx = new AudioContext();
        for (let i = 0; i < selectedAyahs.length; i += 1) {
          if (cancelExportRef.current) throw new Error('CANCELLED');
          const a = selectedAyahs[i];
          const { fallback } = getAyahAudioSources(a.number, a.surahNumber, a.numberInSurah, reciterId);
          try {
            const resp = await fetch(fallback);
            if (!resp.ok) throw new Error('AUDIO_FETCH_FAIL');
            const buf = await resp.arrayBuffer();
            const decoded = await audioCtx.decodeAudioData(buf);
            audioBuffers.push(decoded);
          } catch {
            audioBuffers.push(null);
          }
        }
      } else {
        selectedAyahs.forEach(() => audioBuffers.push(null));
      }

      if (cancelExportRef.current) throw new Error('CANCELLED');

      // Pre-render overlay and each ayah's text layer once so 30fps compositing has zero lag
      const overlayCanvas = createOverlayCanvas(width, height);
      let cursorSec = 0;
      const segments = selectedAyahs.map((ayah, idx) => {
        const buffer = audioBuffers[idx];
        const durationSec = buffer ? buffer.duration : secondsPerAyah;
        const textCanvas = createAyahTextCanvas(width, height, {
          fontFamily: getFontStack(fontFamily),
          surahName,
          ayahText: ayah.text,
          ayahNumber: ayah.numberInSurah,
          showWatermark,
        });
        const seg = {
          ayah,
          buffer,
          textCanvas,
          startSec: cursorSec,
          endSec: cursorSec + durationSec,
        };
        cursorSec += durationSec;
        return seg;
      });
      const totalDurationSec = cursorSec;

      const stream = canvas.captureStream(30);
      let audioDest: MediaStreamAudioDestinationNode | null = null;

      if (audioCtx && audioBuffers.some(Boolean)) {
        if (audioCtx.state === 'suspended') await audioCtx.resume();
        audioDest = audioCtx.createMediaStreamDestination();
        audioDest.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
      }

      const { mimeType, ext } = pickSupportedMimeType();
      setExportedExt(ext);

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000 })
        : new MediaRecorder(stream);

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const recordingDone = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
        };
      });

      // Draw frame 0 BEFORE starting MediaRecorder so video starts cleanly with the first ayah
      const drawAtElapsed = (elapsedSec: number) => {
        const seg =
          segments.find((s) => elapsedSec >= s.startSec && elapsedSec < s.endSec) ??
          segments[segments.length - 1];
        drawBackgroundFrame(
          ctx,
          width,
          height,
          scene,
          elapsedSec,
          sceneImageRef.current,
          customImageRef.current,
          customVideoRef.current
        );
        ctx.drawImage(overlayCanvas, 0, 0);
        if (seg) {
          ctx.drawImage(seg.textCanvas, 0, 0);
        }
        return seg;
      };

      drawAtElapsed(0);
      recorder.start(100);

      // Schedule all audio buffers on the exact Web Audio hardware clock
      const useAudioClock = Boolean(audioCtx && audioDest && audioBuffers.some(Boolean));
      const audioStartSec = audioCtx ? audioCtx.currentTime + 0.05 : 0;
      const perfStartMs = performance.now();

      if (audioCtx && audioDest) {
        for (const seg of segments) {
          if (seg.buffer) {
            const srcNode = audioCtx.createBufferSource();
            srcNode.buffer = seg.buffer;
            srcNode.connect(audioDest);
            srcNode.start(audioStartSec + seg.startSec);
          }
        }
      }

      let lastReportedIdx = -1;
      await new Promise<void>((resolve) => {
        const timer = window.setInterval(() => {
          const elapsedSec =
            useAudioClock && audioCtx
              ? Math.max(0, audioCtx.currentTime - audioStartSec)
              : (performance.now() - perfStartMs) / 1000;

          const activeSeg = drawAtElapsed(elapsedSec);
          if (activeSeg) {
            const segIdx = segments.indexOf(activeSeg);
            if (segIdx !== lastReportedIdx) {
              lastReportedIdx = segIdx;
              setExportStatus(
                `جاري تسجيل الآية ${segIdx + 1} من ${segments.length} (المدة الكلية ${Math.round(
                  totalDurationSec
                )} ث)...`
              );
            }
          }

          if (cancelExportRef.current || elapsedSec >= totalDurationSec) {
            window.clearInterval(timer);
            resolve();
          }
        }, 33);
      });

      recorder.stop();
      const blob = await recordingDone;

      if (!cancelExportRef.current) {
        const url = URL.createObjectURL(blob);
        setExportedUrl(url);
        setExportStatus(
          `تم تجهيز الفيديو بنجاح (${segments.length} آيات — ${Math.round(
            totalDurationSec
          )} ثانية) — جاهز للتحميل`
        );
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'CANCELLED') {
        setExportStatus('تم إلغاء التصدير');
      } else {
        setExportError('حدث خطأ أثناء إنشاء الفيديو. تأكد من اتصال الإنترنت وحاول مرة أخرى.');
      }
    } finally {
      if (audioCtx) {
        void audioCtx.close();
      }
      setIsExporting(false);
    }
  };

  return (
    <div className="tracker-stack">
      <section className="surface-card">
        <h1 style={{ margin: '0 0 4px', fontSize: '1.32rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Film size={21} aria-hidden="true" />
          استوديو فيديو الآيات القرآنية
        </h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          اختر السورة وحدد الآيات المطلوبة فقط، مع خلفية طبيعية حقيقية وتعتيم ثابت 80% لوضوح النص، ثم حمّل الفيديو مباشرة.
        </p>
      </section>

      <div className="two-col-grid" style={{ alignItems: 'start' }}>
        {/* Controls Column */}
        <section className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label htmlFor="video-surah-select" style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}>
              1. اختر السورة
            </label>
            <select
              id="video-surah-select"
              className="select-input"
              style={{ width: '100%' }}
              value={surahNum}
              disabled={isExporting}
              onChange={(e) => {
                setSurahNum(Number(e.target.value));
                setSelectedAyahNumbers([1, 2, 3]);
                setRangeFrom(1);
                setRangeTo(3);
              }}
            >
              {surahs.length > 0
                ? surahs.map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.number}. {s.name} ({s.numberOfAyahs} آية)
                    </option>
                  ))
                : Array.from({ length: TOTAL_SURAHS }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      سورة {n}
                    </option>
                  ))}
            </select>
          </div>

          {/* Ayah Range + Individual Pick */}
          <div
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <strong style={{ fontSize: '0.86rem' }}>
              2. حدد الآيات ({selectedAyahs.length} مختارة — بحد أقصى 10 آيات)
            </strong>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="number"
                min={1}
                max={Math.max(1, ayahs.length)}
                value={rangeFrom}
                onChange={(e) => setRangeFrom(Math.max(1, Number(e.target.value) || 1))}
                className="text-input"
                style={{ width: 76, padding: '6px 8px' }}
                aria-label="من آية"
                disabled={isExporting || loadingSurah}
              />
              <span>إلى</span>
              <input
                type="number"
                min={rangeFrom}
                max={Math.max(1, ayahs.length)}
                value={rangeTo}
                onChange={(e) => setRangeTo(Math.max(rangeFrom, Number(e.target.value) || rangeFrom))}
                className="text-input"
                style={{ width: 76, padding: '6px 8px' }}
                aria-label="إلى آية"
                disabled={isExporting || loadingSurah}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={applyAyahRange}
                disabled={isExporting || loadingSurah}
              >
                تطبيق النطاق
              </button>
            </div>

            {!loadingSurah && ayahs.length > 0 && (
              <div
                style={{
                  maxHeight: 120,
                  overflowY: 'auto',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 6,
                  paddingTop: 4,
                }}
              >
                {ayahs.map((a) => {
                  const active = selectedAyahNumbers.includes(a.numberInSurah);
                  return (
                    <button
                      key={a.number}
                      type="button"
                      disabled={isExporting}
                      onClick={() => toggleAyahSelection(a.numberInSurah)}
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                      title={a.text}
                    >
                      {active && <Check size={12} aria-hidden="true" />}
                      آية {a.numberInSurah}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Visible preview of the exact selected verses */}
            {!loadingSurah && selectedAyahs.length > 0 && (
              <div
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: 10,
                  maxHeight: 165,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)' }}>
                  الآيات التي ستظهر في الفيديو:
                </span>
                {selectedAyahs.map((a, idx) => (
                  <button
                    key={a.number}
                    type="button"
                    onClick={() => setPreviewAyahIndex(idx)}
                    style={{
                      textAlign: 'right',
                      border: 'none',
                      background:
                        previewAyahIndex === idx ? 'var(--accent-soft)' : 'transparent',
                      borderRadius: 6,
                      padding: '5px 8px',
                      fontFamily: 'var(--quran-font-family)',
                      fontSize: '1.08rem',
                      lineHeight: 1.7,
                    }}
                  >
                    {a.text}{' '}
                    <span className="ayah-marker">﴿{a.numberInSurah}﴾</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {loadError && <div className="error-box">{loadError}</div>}

          <div>
            <label htmlFor="nature-scene-select" style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}>
              3. منظر طبيعي للخلفية (التعتيم 80% تلقائياً)
            </label>
            <select
              id="nature-scene-select"
              className="select-input"
              style={{ width: '100%' }}
              disabled={isExporting}
              value={scene}
              onChange={(e) => setScene(e.target.value as NatureSceneId)}
            >
              {NATURE_SCENES.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="upload-bg-input"
              className="btn btn-secondary btn-sm"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              <Upload size={15} aria-hidden="true" />
              {customMediaName ? `تم اختيار: ${customMediaName}` : 'أو ارفع صورة / فيديو طبيعة من جهازك'}
            </label>
            <input
              id="upload-bg-input"
              type="file"
              accept="image/*,video/*"
              onChange={handleUploadBackground}
              disabled={isExporting}
              style={{ display: 'none' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label htmlFor="aspect-select" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 5 }}>
                أبعاد الفيديو
              </label>
              <select
                id="aspect-select"
                className="select-input"
                style={{ width: '100%' }}
                disabled={isExporting}
                value={aspect}
                onChange={(e) => setAspect(e.target.value as VideoAspect)}
              >
                <option value="9:16">عمودي 9:16 (ريلز / حالة)</option>
                <option value="16:9">أفقي 16:9 (يوتيوب)</option>
                <option value="1:1">مربع 1:1 (منشور)</option>
              </select>
            </div>

            <div>
              <label htmlFor="video-font-select" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 5 }}>
                خط الآيات
              </label>
              <select
                id="video-font-select"
                className="select-input"
                style={{ width: '100%' }}
                disabled={isExporting}
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value as QuranFont)}
              >
                <option value="amiri">أميري (Amiri)</option>
                <option value="scheherazade">شهرزاد (Scheherazade)</option>
                <option value="noto">نوتو نسخ (Noto Naskh)</option>
              </select>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={includeAudio}
              disabled={isExporting}
              onChange={(e) => setIncludeAudio(e.target.checked)}
            />
            <Volume2 size={15} aria-hidden="true" />
            <span style={{ fontSize: '0.9rem' }}>تضمين صوت التلاوة ومزامنة كل آية تلقائياً</span>
          </label>

          {includeAudio ? (
            <div>
              <label htmlFor="video-reciter-select" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 5 }}>
                القارئ
              </label>
              <select
                id="video-reciter-select"
                className="select-input"
                style={{ width: '100%' }}
                disabled={isExporting}
                value={reciterId}
                onChange={(e) => setReciterId(e.target.value)}
              >
                {RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor="sec-per-ayah" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 5 }}>
                مدة عرض كل آية (بالثواني)
              </label>
              <input
                id="sec-per-ayah"
                type="number"
                min={2}
                max={20}
                className="text-input"
                style={{ width: '100%' }}
                disabled={isExporting}
                value={secondsPerAyah}
                onChange={(e) => setSecondsPerAyah(Math.max(2, Number(e.target.value) || 5))}
              />
            </div>
          )}

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showWatermark}
              disabled={isExporting}
              onChange={(e) => setShowWatermark(e.target.checked)}
            />
            <span style={{ fontSize: '0.9rem' }}>إظهار عبارة «ختمة ومراجعة • صدقة جارية»</span>
          </label>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 6 }}>
            {!isExporting ? (
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={loadingSurah || selectedAyahs.length === 0}
                onClick={() => void handleExportVideo()}
              >
                <Play size={16} aria-hidden="true" />
                إنشاء وتصدير الفيديو ({selectedAyahs.length} آيات)
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-danger"
                style={{ flex: 1 }}
                onClick={() => {
                  cancelExportRef.current = true;
                }}
              >
                <Square size={15} aria-hidden="true" />
                إلغاء التصدير
              </button>
            )}
          </div>

          {exportStatus && (
            <div className="badge badge-accent" style={{ padding: '8px 12px', justifyContent: 'center' }}>
              {isExporting && <Loader2 size={14} className="spin-icon" aria-hidden="true" />}
              <span>{exportStatus}</span>
            </div>
          )}

          {exportError && <div className="error-box">{exportError}</div>}
        </section>

        {/* Preview & Download Column */}
        <section className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '0.96rem' }}>معاينة حية</strong>
            {selectedAyahs.length > 1 && !isExporting && (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    setPreviewAyahIndex((i) => (i - 1 + selectedAyahs.length) % selectedAyahs.length)
                  }
                >
                  السابقة
                </button>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {previewAyahIndex + 1}/{selectedAyahs.length}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPreviewAyahIndex((i) => (i + 1) % selectedAyahs.length)}
                >
                  التالية
                </button>
              </div>
            )}
          </div>

          <canvas
            ref={canvasRef}
            style={{
              maxWidth: '100%',
              maxHeight: aspect === '9:16' ? 480 : 360,
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-strong)',
              backgroundColor: '#000',
            }}
          />

          {exportedUrl && (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
              <strong style={{ fontSize: '0.95rem' }}>الفيديو الجاهز للتحميل:</strong>
              <video
                controls
                src={exportedUrl}
                style={{ width: '100%', maxHeight: 340, borderRadius: 'var(--radius-md)', backgroundColor: '#000' }}
              />
              <a
                href={exportedUrl}
                download={`khatmah-surah-${surahNum}.${exportedExt}`}
                className="btn btn-primary"
                style={{ width: '100%' }}
              >
                <Download size={17} aria-hidden="true" />
                تحميل الفيديو ({exportedExt.toUpperCase()})
              </a>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
