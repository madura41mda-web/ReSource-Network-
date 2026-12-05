import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import ErrorBoundary from './ErrorBoundary';
import { LOW_POWER } from './lowPower';

const Background3D = lazy(() => import('./Background3D'));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

// Fixed, behind everything: cursor-reactive grid + spotlight + the 3D network (when WebGL works).
export default function BackgroundLayer() {
  const [gl, setGl] = useState(false);
  const [still, setStill] = useState(false);
  const spot = useRef(null);
  useEffect(() => {
    setGl(!LOW_POWER && hasWebGL());
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);
  // One cheap transform per frame; no layout, no document-wide style recalc.
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    let raf = 0;
    let x = 0;
    let y = 0;
    const flush = () => {
      raf = 0;
      if (spot.current) spot.current.style.transform = `translate3d(${x - 320}px, ${y - 320}px, 0)`;
    };
    const move = (e) => {
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(flush);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div aria-hidden className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-ink">
      <div className="absolute inset-0 bg-grid" />
      <div className="absolute -top-40 -left-32 w-[36rem] h-[36rem] bg-glow-pop" />
      <div className="absolute -bottom-52 -right-32 w-[32rem] h-[32rem] bg-glow-coral" />
      <div ref={spot} className="bg-spot absolute top-0 left-0 w-[640px] h-[640px]" />
      {gl && (
        <div className="absolute inset-0 opacity-60">
          <ErrorBoundary silent>
            <Suspense fallback={null}><Background3D still={still} /></Suspense>
          </ErrorBoundary>
        </div>
      )}
    </div>
  );
}
