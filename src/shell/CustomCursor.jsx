import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

const INTERACTIVE = 'a,button,input,select,textarea,label,summary,[role="button"],.card-spot';

// A small lime point with a calm, delayed halo. It disappears outside the page
// and only mounts for a real mouse, so touch and reduced-pointer devices stay clean.
export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState(false);
  const [down, setDown] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 175, damping: 24, mass: 0.55 });
  const ry = useSpring(y, { stiffness: 175, damping: 24, mass: 0.55 });

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const move = (e) => {
      if (!fine) return;
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const h = !!e.target.closest?.(INTERACTIVE);
      setHover((prev) => (prev === h ? prev : h));
    };
    const leave = () => setVisible(false);
    window.addEventListener('pointermove', move, { passive: true });
    if (!fine) return () => window.removeEventListener('pointermove', move);
    setEnabled(true);
    document.body.classList.add('has-cursor');
    const dn = () => setDown(true);
    const up = () => setDown(false);
    document.documentElement.addEventListener('mouseleave', leave);
    window.addEventListener('pointerdown', dn);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('mouseleave', leave);
      window.removeEventListener('pointerdown', dn);
      window.removeEventListener('pointerup', up);
      document.body.classList.remove('has-cursor');
    };
  }, [x, y]);

  if (!enabled) return null;
  return (
    <>
      <motion.div aria-hidden className="fixed top-0 left-0 z-[9999] pointer-events-none rounded-full bg-pop"
        style={{ x, y, width: 7, height: 7, marginLeft: -3.5, marginTop: -3.5, willChange: 'transform, opacity' }}
        animate={{ opacity: visible ? 1 : 0, scale: down ? 0.7 : hover ? 0.82 : 1 }} transition={{ duration: 0.14 }} />
      <motion.div aria-hidden className="fixed top-0 left-0 z-[9998] pointer-events-none rounded-full border border-pop"
        style={{ x: rx, y: ry, width: 34, height: 34, marginLeft: -17, marginTop: -17, willChange: 'transform, opacity' }}
        animate={{ opacity: visible ? (hover ? 0.9 : 0.55) : 0, scale: hover ? 1.45 : down ? 0.78 : 1, backgroundColor: hover ? 'rgba(200,255,46,0.1)' : 'rgba(200,255,46,0)' }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }} />
    </>
  );
}
