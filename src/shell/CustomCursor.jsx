import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

const INTERACTIVE = 'a,button,input,select,textarea,label,summary,[role="button"],.card-spot';

// Lime dot + trailing ring. Grows over interactive elements. Also publishes --mx/--my for the grid spotlight.
export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [hover, setHover] = useState(false);
  const [down, setDown] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 140, damping: 18, mass: 0.6 });
  const ry = useSpring(y, { stiffness: 140, damping: 18, mass: 0.6 });

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let raf = 0;
    let mx = 0;
    let my = 0;
    const root = document.documentElement;
    const flush = () => {
      raf = 0;
      root.style.setProperty('--mx', `${mx}px`);
      root.style.setProperty('--my', `${my}px`);
    };
    const move = (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!raf) raf = requestAnimationFrame(flush);
      if (fine) {
        x.set(e.clientX);
        y.set(e.clientY);
        setHover(!!e.target.closest?.(INTERACTIVE));
      }
    };
    window.addEventListener('pointermove', move, { passive: true });
    if (!fine) return () => window.removeEventListener('pointermove', move);
    setEnabled(true);
    document.body.classList.add('has-cursor');
    const dn = () => setDown(true);
    const up = () => setDown(false);
    window.addEventListener('pointerdown', dn);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', dn);
      window.removeEventListener('pointerup', up);
      document.body.classList.remove('has-cursor');
      if (raf) cancelAnimationFrame(raf);
    };
  }, [x, y]);

  if (!enabled) return null;
  return (
    <>
      <motion.div aria-hidden className="fixed top-0 left-0 z-[9999] pointer-events-none rounded-full bg-pop"
        style={{ x, y, width: 8, height: 8, marginLeft: -4, marginTop: -4 }}
        animate={{ scale: hover ? 0.4 : down ? 1.8 : 1 }} transition={{ duration: 0.15 }} />
      <motion.div aria-hidden className="fixed top-0 left-0 z-[9998] pointer-events-none rounded-full border border-pop"
        style={{ x: rx, y: ry, width: 38, height: 38, marginLeft: -19, marginTop: -19 }}
        animate={{ scale: hover ? 1.9 : down ? 0.7 : 1, backgroundColor: hover ? 'rgba(200,255,46,0.14)' : 'rgba(200,255,46,0)' }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }} />
    </>
  );
}
