import { MutableRefObject, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, Environment, Grid } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { Foliage } from './Foliage';
import { Ornaments } from './Ornaments';
import { TreeTopper } from './TreeTopper';
import { AppState } from '../types';
import { useIsMobile } from '../hooks/useIsMobile';

/** Forces one fresh frame, then returns the WebGL canvas for capture. */
export type CaptureFrame = () => HTMLCanvasElement;

interface SceneProps {
  state: AppState;
  captureRef?: MutableRefObject<CaptureFrame | null>;
}

/**
 * Registers the photo-capture function. advance() synchronously runs every
 * useFrame subscriber — including the EffectComposer (Bloom/Vignette) — so
 * the drawing buffer holds a complete frame when the caller immediately
 * drawImage()s it in the same task. That avoids preserveDrawingBuffer:true
 * and its steady-state compositing cost on mobile; the only cost is one
 * extra frame per photo.
 */
const CaptureBridge = ({ captureRef }: { captureRef: MutableRefObject<CaptureFrame | null> }) => {
  const advance = useThree((s) => s.advance);
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    captureRef.current = () => {
      advance(performance.now());
      return gl.domElement;
    };
    return () => {
      captureRef.current = null;
    };
  }, [advance, gl, captureRef]);

  return null;
};

export const Scene = ({ state, captureRef }: SceneProps) => {
  const isMobile = useIsMobile();

  return (
    <Canvas
      dpr={isMobile ? [1, 1.5] : [1, 2]}
      camera={{ position: [0, 0, 25], fov: 45 }}
      gl={{ alpha: true, antialias: !isMobile, powerPreference: 'high-performance' }}
      style={{ background: 'transparent' }}
    >
      {/* <color attach="background" args={['#050505']} /> */}
      
      {/* Lighting */}
      <ambientLight intensity={0.2} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <pointLight position={[-10, 10, -10]} intensity={0.5} />
      
      {/* Environment */}
      <Environment preset="lobby" />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      
      {/* Floor */}
      <Grid 
        position={[0, -8, 0]} 
        args={[30, 30]} 
        cellSize={1} 
        cellThickness={1} 
        cellColor="#2E7D32" 
        sectionSize={5} 
        sectionThickness={1.5} 
        sectionColor="#FFD700" 
        fadeDistance={20} 
        fadeStrength={1} 
      />

      {/* Content */}
      <group position={[0, 0, 0]}>
        <Foliage mode={state.mode} />
        <Ornaments mode={state.mode} />
        <TreeTopper mode={state.mode} />
      </group>

      {/* Post Processing */}
      {isMobile ? (
        <EffectComposer multisampling={0}>
          <Vignette eskil={false} offset={0.1} darkness={1.1} />
        </EffectComposer>
      ) : (
        <EffectComposer multisampling={4}>
          <Bloom luminanceThreshold={0.8} luminanceSmoothing={0.9} intensity={1.2} />
          <Vignette eskil={false} offset={0.1} darkness={1.1} />
        </EffectComposer>
      )}

      {captureRef && <CaptureBridge captureRef={captureRef} />}

      {/* Controls */}
      <OrbitControls 
        autoRotate={state.mode === 'FORMED' && !state.handDetected} 
        autoRotateSpeed={0.5}
        enablePan={false}
        maxPolarAngle={Math.PI / 2}
      />
    </Canvas>
  );
};
