import { useState, useEffect } from 'react';
import { Scene } from './components/Scene';
import { ControlPanel } from './components/ControlPanel';
import { useHandTracking } from './hooks/useHandTracking';
import { AppState, AppMode } from './types';

function App() {
  const [mode, setMode] = useState<AppMode>('FORMED');
  const [showGuide, setShowGuide] = useState(true);
  const { videoRef, canvasRef, gesture, handPos, results, cameraError } = useHandTracking(true);
  const toggleMode = () => setMode(m => m === 'FORMED' ? 'CHAOS' : 'FORMED');
  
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
        <Scene state={appState} />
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
