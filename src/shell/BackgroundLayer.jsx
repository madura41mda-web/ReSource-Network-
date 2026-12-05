import React, { Suspense, lazy, useEffect, useState } from 'react';
import ErrorBoundary from './ErrorBoundary';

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
  useEffect(() => {
    setGl(hasWebGL());
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);
  return (
    <div aria-hidden className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-ink">
      <div className="absolute inset-0 bg-grid" />
      <div className="absolute inset-0 bg-spot" />
      <div className="absolute -top-40 -left-32 w-[36rem] h-[36rem] rounded-full blur-[120px] opacity-[0.10] bg-pop" />
      <div className="absolute -bottom-52 -right-32 w-[32rem] h-[32rem] rounded-full blur-[120px] opacity-[0.08] bg-coral" />
      {gl && (
        <div className="absolute inset-0 opacity-80">
          <ErrorBoundary silent>
            <Suspense fallback={null}><Background3D still={still} /></Suspense>
          </ErrorBoundary>
        </div>
      )}
      <div className="absolute inset-0 grain" />
    </div>
  );
}
