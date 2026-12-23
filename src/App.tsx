import { useState, useEffect, useRef } from 'react';
import { Scene, CaptureFrame } from './components/Scene';
import { ControlPanel } from './components/ControlPanel';
import { useHandTracking } from './hooks/useHandTracking';
import { shareTreePhoto, SharePhotoError } from './lib/sharePhoto';
import { AppState, AppMode } from './types';

interface PhotoStatus {
  zh: string;
  en: string;
}

function App() {
  const [mode, setMode] = useState<AppMode>('FORMED');
  const [showGuide, setShowGuide] = useState(true);
  const { videoRef, canvasRef, gesture, handPos, results, cameraError } = useHandTracking(true);
  const toggleMode = () => setMode(m => m === 'FORMED' ? 'CHAOS' : 'FORMED');

  // Photo share: camera feed is opt-in (default off = tree only, no face).
  const captureRef = useRef<CaptureFrame | null>(null);
  const [includeCamera, setIncludeCamera] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<PhotoStatus | null>(null);

  useEffect(() => {
    if (!photoStatus) return;
    const timer = setTimeout(() => setPhotoStatus(null), 4500);
    return () => clearTimeout(timer);
  }, [photoStatus]);

  const handlePhoto = async () => {
    if (photoBusy) return;
    const capture = captureRef.current;
    if (!capture) {
      setPhotoStatus({ zh: '場景尚未就緒，請稍候再試', en: 'Scene is not ready yet, please try again' });
      return;
    }
    setPhotoBusy(true);
    try {
      // capture() forces a fresh WebGL frame; shareTreePhoto composites and
      // encodes synchronously so navigator.share keeps the click activation.
      const result = await shareTreePhoto(
        capture(),
        includeCamera ? videoRef.current : null,
      );
      if (result.outcome === 'shared') {
        setPhotoStatus({ zh: '照片已送出分享', en: 'Photo shared' });
      } else if (result.outcome === 'downloaded') {
        setPhotoStatus({ zh: '照片已下載', en: 'Photo downloaded' });
      }
      if (includeCamera && !result.cameraIncluded && result.outcome !== 'cancelled') {
        setPhotoStatus({
          zh: '攝影機畫面不可用，照片只有聖誕樹',
          en: 'Camera feed unavailable; the photo shows the tree only',
        });
      }
    } catch (err) {
      if (err instanceof SharePhotoError && err.code === 'blank') {
        setPhotoStatus({ zh: '擷取到空白畫面，請再試一次', en: 'Captured a blank frame, please try again' });
      } else {
        setPhotoStatus({ zh: '拍照失敗，請再試一次', en: 'Photo failed, please try again' });
      }
    } finally {
      setPhotoBusy(false);
    }
  };
  
  // Stats (mock for now, or use drei Stats)
  const [stats, setStats] = useState({ fps: 60, particles: 2500, uptime: 0 });

  useEffect(() => {
    const interval = setInterval(() => {
      setStats(s => ({ ...s, uptime: s.uptime + 1, fps: Math.floor(55 + Math.random() * 5) }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Gesture Control
  useEffect(() => {
    if (gesture === 'OPEN') {
      setMode('CHAOS');
    } else if (gesture === 'PINCH' || gesture === 'FIST') {
      setMode('FORMED');
    }
  }, [gesture]);

  const appState: AppState = {
    mode,
    handDetected: !!results && results.multiHandLandmarks.length > 0,
    gesture,
    handPosition: handPos,
    stats,
    settings: {
      spin: 0.2,
      scale: 1.1,
      density: 4.298,
      distortion: 0.008,
      fieldRadius: 22.59,
      showSkeleton: true,
      handTrackingEnabled: true
    }
  };

  return (
    <div className="relative w-full h-dvh bg-black overflow-hidden">
      {/* Background Video Feed */}
      <div className="absolute inset-0 z-0 opacity-50 pointer-events-none">
        <video 
          ref={videoRef} 
          className="w-full h-full object-cover transform -scale-x-100" 
          playsInline 
          muted 
        />
      </div>

      {/* Skeleton Overlay */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <canvas 
          ref={canvasRef} 
          className="w-full h-full object-cover transform -scale-x-100" 
        />
      </div>

      {/* 3D Scene */}
      <div className="absolute inset-0 z-1">
        <Scene state={appState} captureRef={captureRef} />
      </div>

      {/* David888.com brand overlay */}
      <div
        className="absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none text-center select-none"
        style={{ top: 'calc(1rem + env(safe-area-inset-top))' }}
      >
        <div className="text-[#f6ead2] text-2xl sm:text-4xl font-bold tracking-wide" style={{ fontFamily: 'Georgia, serif', textShadow: '0 2px 12px rgba(0,0,0,0.55)' }}>Merry Christmas</div>
        <div className="text-[#f2c14e] text-sm sm:text-lg font-bold tracking-[0.35em] mt-1" style={{ textShadow: '0 2px 10px rgba(0,0,0,0.55)' }}>David888.com</div>
      </div>

      {/* Camera error / fallback */}
      {cameraError && (
        <div
          role="alert"
          className="absolute left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-xl bg-[#3a1414]/90 border border-[#d9534a]/70 rounded-lg backdrop-blur-md px-4 py-3 text-center text-[#f6ead2] shadow-2xl"
          style={{ top: 'calc(7.5rem + env(safe-area-inset-top))' }}
        >
          <div className="text-sm font-bold text-[#ffb3ab]">攝影機無法使用</div>
          <div className="text-[11px] uppercase tracking-[0.18em] opacity-90">Camera unavailable</div>
          <p className="text-xs sm:text-sm mt-2 leading-relaxed">
            請允許攝影機權限，並用 Safari 或 Chrome 直接開啟（LINE／FB 內建瀏覽器常擋攝影機）。也可以按 NEXT FORM 切換形態。
            <span className="block opacity-85 mt-1">
              Please allow camera access and open this page in Safari or Chrome (in-app browsers often block the camera). You can also use the NEXT FORM button.
            </span>
          </p>
        </div>
      )}

      {/* Photo share (right edge, clear of the tree and both HUD panels) */}
      <div className="absolute right-3 sm:right-5 top-[40%] -translate-y-1/2 z-30 flex flex-col items-stretch gap-2">
        <button
          onClick={handlePhoto}
          disabled={photoBusy}
          aria-label="拍照分享 Photo share"
          className="bg-[#f2c14e] border border-[#f2c14e] text-black font-bold rounded-2xl shadow-lg px-3 py-3 min-w-[4.25rem] min-h-[4.25rem] flex flex-col items-center justify-center gap-0.5 hover:bg-[#ffd76a] active:scale-95 transition disabled:opacity-60"
        >
          <span className="text-2xl leading-none" aria-hidden="true">📸</span>
          <span className="text-sm leading-tight">{photoBusy ? '處理中' : '拍照'}</span>
          <span className="text-[10px] uppercase tracking-[0.18em] leading-tight">
            {photoBusy ? 'Working' : 'Photo'}
          </span>
        </button>
        <button
          onClick={() => setIncludeCamera(v => !v)}
          aria-pressed={includeCamera}
          aria-label="攝影機入鏡 Include camera in photo"
          className={`rounded-2xl border backdrop-blur-md shadow-lg px-2 py-2 text-center transition active:scale-95 ${
            includeCamera
              ? 'bg-[#f2c14e] border-[#f2c14e] text-black'
              : 'bg-black/70 border-[#f2c14e]/60 text-[#f6ead2]'
          }`}
        >
          <span className="block text-xs font-bold leading-tight">入鏡 {includeCamera ? '開' : '關'}</span>
          <span className="block text-[9px] uppercase tracking-wide leading-tight opacity-85">
            Camera {includeCamera ? 'On' : 'Off'}
          </span>
        </button>
      </div>

      {/* Photo status toast */}
      {photoStatus && (
        <div
          role="status"
          className="absolute left-1/2 -translate-x-1/2 z-40 pointer-events-none w-[calc(100%-2rem)] max-w-md bg-black/85 border border-[#f2c14e]/60 rounded-lg backdrop-blur-md px-4 py-2.5 text-center text-[#f6ead2] shadow-2xl"
          style={{ top: `calc(${cameraError ? '17rem' : '7rem'} + env(safe-area-inset-top))` }}
        >
          <div className="text-sm font-bold">{photoStatus.zh}</div>
          <div className="text-[11px] uppercase tracking-[0.14em] opacity-85">{photoStatus.en}</div>
        </div>
      )}

      {/* Mobile NEXT FORM (always visible) */}
      <button
        onClick={toggleMode}
        className="absolute right-4 z-30 md:hidden bg-[#f2c14e] border border-[#f2c14e] text-black font-bold transition-colors px-3 py-2 text-xs tracking-widest uppercase rounded shadow-lg"
        style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
      >
        NEXT FORM ⚡
      </button>

      {/* Gesture guide */}
      {showGuide ? (
        <div className="absolute bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-xl bg-black/85 border border-[#f2c14e]/50 rounded-lg backdrop-blur-md px-4 py-3 sm:px-5 sm:py-4 text-[#f6ead2] shadow-2xl" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
          <button
            onClick={() => setShowGuide(false)}
            aria-label="關閉引導 Close guide"
            className="absolute top-2 right-3 text-[#f2c14e] hover:text-white text-lg leading-none"
          >
            ×
          </button>
          <div className="text-center pr-5">
            <div className="text-[#f2c14e] font-bold text-sm sm:text-base tracking-wide">用手控制聖誕樹</div>
            <div className="text-[11px] sm:text-xs tracking-[0.18em] uppercase opacity-90 mt-0.5">Control the tree with your hand</div>
            <p className="text-xs sm:text-sm mt-2 leading-relaxed">
              請允許攝影機，將一隻手放在鏡頭前。
              <span className="block opacity-85">Allow camera access and hold one hand in front of the camera.</span>
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3 mt-3 text-center">
            <div className="border border-[#f6ead2]/20 rounded px-1.5 py-2">
              <div className="text-xl sm:text-2xl" aria-hidden="true">✋</div>
              <div className="text-xs sm:text-sm font-bold mt-1">張開手掌</div>
              <div className="text-[10px] sm:text-[11px] uppercase tracking-wide opacity-85">Open palm</div>
              <div className="text-[11px] sm:text-xs mt-1 text-[#f2c14e]">粒子爆裂散開</div>
              <div className="text-[10px] sm:text-[11px] opacity-80">Particles burst</div>
            </div>
            <div className="border border-[#f6ead2]/20 rounded px-1.5 py-2">
              <div className="text-xl sm:text-2xl" aria-hidden="true">✊</div>
              <div className="text-xs sm:text-sm font-bold mt-1">握拳</div>
              <div className="text-[10px] sm:text-[11px] uppercase tracking-wide opacity-85">Make a fist</div>
              <div className="text-[11px] sm:text-xs mt-1 text-[#f2c14e]">收回聖誕樹</div>
              <div className="text-[10px] sm:text-[11px] opacity-80">Reform the tree</div>
            </div>
            <div className="border border-[#f6ead2]/20 rounded px-1.5 py-2">
              <div className="text-xl sm:text-2xl" aria-hidden="true">🤏</div>
              <div className="text-xs sm:text-sm font-bold mt-1">捏合手指</div>
              <div className="text-[10px] sm:text-[11px] uppercase tracking-wide opacity-85">Pinch</div>
              <div className="text-[11px] sm:text-xs mt-1 text-[#f2c14e]">收回聖誕樹</div>
              <div className="text-[10px] sm:text-[11px] opacity-80">Reform the tree</div>
            </div>
          </div>
          <p className="text-center text-[11px] sm:text-xs mt-3 text-[#f2c14e]">
            觸控：滑動旋轉 · 雙指縮放
            <span className="block opacity-85">Touch: drag to rotate · pinch to zoom</span>
          </p>
          <p className="text-center text-[11px] sm:text-xs opacity-80 mt-2">
            沒有攝影機也可按「NEXT FORM」切換 · No camera? Use the NEXT FORM button.
          </p>
        </div>
      ) : (
        <button
          onClick={() => setShowGuide(true)}
          className="absolute bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-30 bg-black/85 border border-[#f2c14e]/60 text-[#f6ead2] hover:bg-[#f2c14e] hover:text-black transition-colors rounded-full px-4 py-2 text-xs sm:text-sm backdrop-blur-md whitespace-nowrap" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          ✋ 手勢引導 · Gesture Guide
        </button>
      )}

      {/* HUD */}
      <ControlPanel 
        state={appState} 
        onToggleMode={toggleMode} 
      />
    </div>
  );
}

export default App;
