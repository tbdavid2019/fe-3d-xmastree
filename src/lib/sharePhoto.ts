// Photo-share MVP: composite the WebGL tree onto a branded card and share it.
//
// Brand strings live here so a sibling build (e.g. the GLSOFT tree) only has
// to swap this block for the share card; the on-screen HUD brand in App.tsx /
// ControlPanel.tsx is separate and must be swapped there too.
export const SHARE_BRAND = {
  name: 'David888.com',
  greeting: 'Merry Christmas',
  filePrefix: 'david888-xmastree',
  shareTitle: 'Merry Christmas｜David888.com 手勢聖誕樹',
  shareText: 'Merry Christmas 🎄 David888.com 手勢聖誕樹',
} as const;

export type SharePhotoOutcome = 'shared' | 'downloaded' | 'cancelled';

export interface SharePhotoResult {
  outcome: SharePhotoOutcome;
  /** True only when the camera feed was actually composited in. */
  cameraIncluded: boolean;
}

export class SharePhotoError extends Error {
  constructor(public code: 'blank' | 'encode') {
    super(code);
    this.name = 'SharePhotoError';
  }
}

const MAX_WIDTH = 1440;
const MAX_HEIGHT = 1920;
const MIN_WIDTH = 1080;

/**
 * Guard against the classic black/transparent WebGL capture: sample the
 * captured frame and refuse to share an (almost) empty image. The caller
 * forces a fresh render right before capture (see CaptureBridge in
 * Scene.tsx), so this should never trigger in practice — it exists so a
 * failure is a bilingual message instead of a black photo in someone's LINE.
 */
function assertFrameNotBlank(frame: HTMLCanvasElement) {
  const ctx = frame.getContext('2d');
  if (!ctx) throw new SharePhotoError('blank');
  const { data, width, height } = ctx.getImageData(0, 0, frame.width, frame.height);
  const step = 7; // sample every 7th pixel; the tree/stars/grid are bright
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      if (data[i + 3] > 10 && Math.max(data[i], data[i + 1], data[i + 2]) > 70) return;
    }
  }
  throw new SharePhotoError('blank');
}

function drawVideoCover(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  width: number,
  height: number,
) {
  const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
  const sw = width / scale;
  const sh = height / scale;
  const sx = (video.videoWidth - sw) / 2;
  const sy = (video.videoHeight - sh) / 2;
  ctx.save();
  ctx.globalAlpha = 0.55;
  // Mirror to match the on-screen preview (-scale-x-100 in App.tsx).
  ctx.translate(width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
  ctx.restore();
  // Dark veil so the tree keeps its contrast over a bright room.
  ctx.fillStyle = 'rgba(2, 10, 6, 0.35)';
  ctx.fillRect(0, 0, width, height);
}

function composeCard(source: HTMLCanvasElement, video: HTMLVideoElement | null, now: Date) {
  // Copy the WebGL frame first: this both freezes it and lets us blank-check
  // the tree alone (a bright camera feed must not mask a black capture).
  const frame = document.createElement('canvas');
  frame.width = source.width;
  frame.height = source.height;
  const frameCtx = frame.getContext('2d');
  if (!frameCtx) throw new SharePhotoError('blank');
  frameCtx.drawImage(source, 0, 0);
  assertFrameNotBlank(frame);

  // Keep the exact framing the user sees; only rescale. Upscale small phone
  // captures toward 1080 wide (capped by height) so shared text stays crisp.
  let scale = Math.min(MAX_WIDTH / source.width, MAX_HEIGHT / source.height);
  if (source.width * scale < MIN_WIDTH) {
    scale = Math.min(MIN_WIDTH / source.width, MAX_HEIGHT / source.height);
  }
  const imgW = Math.round(source.width * scale);
  const imgH = Math.round(source.height * scale);
  const barH = Math.round(Math.min(190, Math.max(110, imgW * 0.16)));

  const card = document.createElement('canvas');
  card.width = imgW;
  card.height = imgH + barH;
  const ctx = card.getContext('2d');
  if (!ctx) throw new SharePhotoError('encode');

  // Deep-green backdrop (the WebGL canvas is transparent where nothing is
  // drawn, so without this the card would be see-through / white in apps).
  const bg = ctx.createRadialGradient(
    imgW / 2, imgH * 0.42, imgW * 0.1,
    imgW / 2, imgH * 0.5, Math.max(imgW, imgH) * 0.75,
  );
  bg.addColorStop(0, '#0a2a1a');
  bg.addColorStop(1, '#020604');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, card.width, card.height);

  const cameraIncluded = !!video && video.readyState >= 2 && video.videoWidth > 0;
  if (cameraIncluded) drawVideoCover(ctx, video, imgW, imgH);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(frame, 0, 0, imgW, imgH);

  // Gold frame.
  const inset = Math.max(8, imgW * 0.012);
  ctx.strokeStyle = 'rgba(242, 193, 78, 0.55)';
  ctx.lineWidth = Math.max(2, imgW * 0.003);
  ctx.strokeRect(inset, inset, card.width - inset * 2, card.height - inset * 2);

  // Brand bar.
  const barTop = imgH;
  ctx.fillStyle = 'rgba(242, 193, 78, 0.5)';
  ctx.fillRect(inset * 2, barTop, card.width - inset * 4, Math.max(1, imgW * 0.002));

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f6ead2';
  ctx.font = `700 ${Math.round(barH * 0.34)}px Georgia, 'Times New Roman', serif`;
  ctx.fillText(SHARE_BRAND.greeting, imgW / 2, barTop + barH * 0.38);

  const date = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('.');
  ctx.fillStyle = '#f2c14e';
  ctx.font = `700 ${Math.round(barH * 0.19)}px 'JetBrains Mono', monospace`;
  // letterSpacing is supported in Chromium / Safari 17+; harmless elsewhere.
  try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '3px'; } catch { /* noop */ }
  ctx.fillText(`${SHARE_BRAND.name}  ·  ${date}`, imgW / 2, barTop + barH * 0.74);
  try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px'; } catch { /* noop */ }

  return { card, cameraIncluded };
}

function canvasToFile(card: HTMLCanvasElement, now: Date): File {
  // Synchronous encode on purpose: navigator.share() must stay inside the
  // click's user activation, which an async toBlob callback can lose on iOS.
  let dataUrl = card.toDataURL('image/jpeg', 0.92);
  let ext = 'jpg';
  if (!dataUrl.startsWith('data:image/jpeg')) {
    dataUrl = card.toDataURL('image/png');
    ext = 'png';
  }
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    '-',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
  ].join('');
  return new File([bytes], `${SHARE_BRAND.filePrefix}-${stamp}.${ext}`, {
    type: ext === 'jpg' ? 'image/jpeg' : 'image/png',
  });
}

function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Compose and share one photo. `source` must be the WebGL canvas captured
 * synchronously after a forced render (CaptureBridge does this). The camera
 * feed is included only when the caller passes a video element — the App
 * defaults that toggle off, so faces are never in the photo by default.
 */
export async function shareTreePhoto(
  source: HTMLCanvasElement,
  video: HTMLVideoElement | null,
): Promise<SharePhotoResult> {
  const now = new Date();
  const { card, cameraIncluded } = composeCard(source, video, now);
  const file = canvasToFile(card, now);

  if (typeof navigator.share === 'function' &&
      (typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] }))) {
    try {
      await navigator.share({
        files: [file],
        title: SHARE_BRAND.shareTitle,
        text: SHARE_BRAND.shareText,
      });
      return { outcome: 'shared', cameraIncluded };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { outcome: 'cancelled', cameraIncluded };
      }
      // Share sheet unavailable / activation lost: fall through to download.
    }
  }

  downloadFile(file);
  return { outcome: 'downloaded', cameraIncluded };
}
