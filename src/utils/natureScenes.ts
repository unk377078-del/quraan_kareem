export type NatureSceneId =
  | 'mountains_lake'
  | 'dawn_mist'
  | 'green_forest'
  | 'starry_peaks'
  | 'custom';

export type VideoAspect = '9:16' | '16:9' | '1:1';

export interface NatureSceneOption {
  id: NatureSceneId;
  name: string;
  imageUrl?: string;
  fallbackTop: string;
  fallbackBottom: string;
}

export const FIXED_OVERLAY_OPACITY = 0.8; // 80% black overlay

export const NATURE_SCENES: NatureSceneOption[] = [
  {
    id: 'mountains_lake',
    name: 'جبال وبحيرة هادئة',
    imageUrl:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1280&q=80',
    fallbackTop: '#162936',
    fallbackBottom: '#1c2b27',
  },
  {
    id: 'dawn_mist',
    name: 'ضباب الفجر والجبال',
    imageUrl:
      'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1280&q=80',
    fallbackTop: '#243b4a',
    fallbackBottom: '#1a2824',
  },
  {
    id: 'green_forest',
    name: 'غابة خضراء وأشعة الشمس',
    imageUrl:
      'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1280&q=80',
    fallbackTop: '#132a1c',
    fallbackBottom: '#0b1811',
  },
  {
    id: 'starry_peaks',
    name: 'سماء الليل والنجوم',
    imageUrl:
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1280&q=80',
    fallbackTop: '#08101c',
    fallbackBottom: '#131d29',
  },
  {
    id: 'custom',
    name: 'صورة أو فيديو من جهازك',
    fallbackTop: '#0f1613',
    fallbackBottom: '#182420',
  },
];

export function getCanvasDimensions(aspect: VideoAspect): { width: number; height: number } {
  switch (aspect) {
    case '16:9':
      return { width: 1280, height: 720 };
    case '1:1':
      return { width: 960, height: 960 };
    case '9:16':
    default:
      return { width: 720, height: 1280 };
  }
}

function drawCoverWithMotion(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLVideoElement,
  canvasW: number,
  canvasH: number,
  timeSec: number,
  animateKenBurns: boolean
): void {
  const mediaW =
    media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth || canvasW;
  const mediaH =
    media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight || canvasH;
  if (!mediaW || !mediaH) return;

  // Smooth, slow natural motion
  const zoom = animateKenBurns ? 1.03 + 0.025 * Math.sin(timeSec * 0.06) : 1;
  const scale = Math.max(canvasW / mediaW, canvasH / mediaH) * zoom;
  const drawW = mediaW * scale;
  const drawH = mediaH * scale;
  const panX = animateKenBurns ? Math.sin(timeSec * 0.04) * ((drawW - canvasW) * 0.16) : 0;
  const dx = (canvasW - drawW) / 2 + panX;
  const dy = (canvasH - drawH) / 2;
  ctx.drawImage(media, dx, dy, drawW, drawH);
}

function wrapArabicLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Pre-renders the 80% black overlay + vignette once for fast 30fps compositing */
export function createOverlayCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  ctx.fillStyle = `rgba(0, 0, 0, ${FIXED_OVERLAY_OPACITY})`;
  ctx.fillRect(0, 0, w, h);

  const vig = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.25,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.72
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  return c;
}

/** Pre-renders a single Ayah's typography onto a transparent canvas for zero-lag export */
export function createAyahTextCanvas(
  w: number,
  h: number,
  opts: {
    fontFamily: string;
    surahName: string;
    ayahText: string;
    ayahNumber: number;
    showWatermark: boolean;
  }
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const paddingX = Math.round(w * 0.1);
  const maxTextW = w - paddingX * 2;
  const baseFontSize = Math.round(Math.min(w, h) * 0.056);
  const fullAyah = `${opts.ayahText} ﴿${opts.ayahNumber}﴾`;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let fontSize = baseFontSize;
  ctx.font = `700 ${fontSize}px ${opts.fontFamily}`;
  let lines = wrapArabicLines(ctx, fullAyah, maxTextW);

  while (lines.length > 7 && fontSize > 22) {
    fontSize -= 3;
    ctx.font = `700 ${fontSize}px ${opts.fontFamily}`;
    lines = wrapArabicLines(ctx, fullAyah, maxTextW);
  }

  const lineHeight = Math.round(fontSize * 1.75);
  const totalTextHeight = lines.length * lineHeight;
  const startY = h / 2 - totalTextHeight / 2 + lineHeight / 2;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#FBF8F1';

  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, startY + idx * lineHeight);
  });

  ctx.shadowBlur = 6;
  ctx.font = `600 ${Math.round(fontSize * 0.5)}px 'IBM Plex Sans Arabic', sans-serif`;
  ctx.fillStyle = '#E5C675';
  ctx.fillText(
    `${opts.surahName} • آية ${opts.ayahNumber}`,
    w / 2,
    Math.max(66, startY - lineHeight * 0.9)
  );

  if (opts.showWatermark) {
    ctx.shadowBlur = 4;
    ctx.font = `500 ${Math.round(Math.min(w, h) * 0.025)}px 'IBM Plex Sans Arabic', sans-serif`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillText('ختمة ومراجعة • صدقة جارية', w / 2, h - 44);
  }

  ctx.restore();
  return c;
}

export function drawBackgroundFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: NatureSceneId,
  timeSec: number,
  sceneImage: HTMLImageElement | null,
  customImage: HTMLImageElement | null,
  customVideo: HTMLVideoElement | null
): void {
  const meta = NATURE_SCENES.find((s) => s.id === scene) ?? NATURE_SCENES[0];

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, meta.fallbackTop);
  grad.addColorStop(1, meta.fallbackBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (scene === 'custom') {
    if (customVideo && customVideo.readyState >= 2) {
      drawCoverWithMotion(ctx, customVideo, w, h, timeSec, false);
    } else if (customImage && customImage.complete && customImage.naturalWidth > 0) {
      drawCoverWithMotion(ctx, customImage, w, h, timeSec, true);
    }
  } else if (sceneImage && sceneImage.complete && sceneImage.naturalWidth > 0) {
    drawCoverWithMotion(ctx, sceneImage, w, h, timeSec, true);
  }
}

export interface VideoFrameOptions {
  scene: NatureSceneId;
  fontFamily: string;
  surahName: string;
  ayahText: string;
  ayahNumber: number;
  showWatermark: boolean;
  timeSec: number;
  sceneImage: HTMLImageElement | null;
  customImage: HTMLImageElement | null;
  customVideo: HTMLVideoElement | null;
}

export function renderQuranVideoFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: VideoFrameOptions
): void {
  drawBackgroundFrame(
    ctx,
    w,
    h,
    opts.scene,
    opts.timeSec,
    opts.sceneImage,
    opts.customImage,
    opts.customVideo
  );
  const overlay = createOverlayCanvas(w, h);
  ctx.drawImage(overlay, 0, 0);
  const textLayer = createAyahTextCanvas(w, h, opts);
  ctx.drawImage(textLayer, 0, 0);
}
