import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from 'motion/react';

/**
 * Custom animated ReSource circular-leaf / logistics loop emblem.
 */
export function ReSourceLogoMark({ size = 34, className = '' }) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      whileHover={prefersReduced ? undefined : { rotate: 12, scale: 1.05 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      aria-hidden="true"
    >
      <circle
        cx="20"
        cy="20"
        r="17.5"
        stroke="rgba(239, 232, 216, 0.16)"
        strokeWidth="1.2"
      />
      <motion.path
        d="M20 5.5C28.008 5.5 34.5 11.992 34.5 20C34.5 24.42 32.52 28.38 29.4 31.04"
        stroke="#F0B43C"
        strokeWidth="2.2"
        strokeLinecap="round"
        initial={prefersReduced ? false : { pathLength: 0.2, opacity: 0.6 }}
        animate={prefersReduced ? undefined : { pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d="M20 34.5C11.992 34.5 5.5 28.008 5.5 20C5.5 15.3 7.74 11.12 11.21 8.47"
        stroke="#8FB996"
        strokeWidth="2.2"
        strokeLinecap="round"
        initial={prefersReduced ? false : { pathLength: 0.2, opacity: 0.6 }}
        animate={prefersReduced ? undefined : { pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.4, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
      />
      <path
        d="M14.5 24.5C14.5 17.5 19.2 13.5 25.5 13.5C25.5 19.8 21.5 24.5 14.5 24.5Z"
        fill="rgba(143, 185, 150, 0.22)"
        stroke="#EFE8D8"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="20" r="2.2" fill="#F0B43C" />
    </motion.svg>
  );
}

/**
 * Magnetic CTA button inspired by Motion.dev interactive spring physics.
 */
export function MagneticButton({
  children,
  className = '',
  onClick,
  type = 'button',
  disabled = false,
  ...rest
}) {
  const ref = useRef(null);
  const prefersReduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 22 });
  const springY = useSpring(y, { stiffness: 320, damping: 22 });

  const handleMouseMove = (e) => {
    if (prefersReduced || disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const offsetX = e.clientX - (rect.left + rect.width / 2);
    const offsetY = e.clientY - (rect.top + rect.height / 2);
    x.set(offsetX * 0.16);
    y.set(offsetY * 0.16);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={prefersReduced ? undefined : { x: springX, y: springY }}
      whileTap={prefersReduced || disabled ? undefined : { scale: 0.97 }}
      className={className}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

/**
 * Scroll-triggered editorial reveal block.
 */
export function RevealSection({ children, className = '', delay = 0, yOffset = 24 }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({ children, className = '', stagger = 0.08 }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '' }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth count-up numeric display triggered when entering viewport.
 */
export function AnimatedCounter({ value, suffix = '', prefix = '', duration = 1.4 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    if (!inView) return;

    let start = null;
    let rafId;
    const target = Number(value) || 0;

    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / (duration * 1000), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value, duration, prefersReduced]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {new Intl.NumberFormat('en-IN').format(display)}
      {suffix}
    </span>
  );
}

/**
 * Image component with graceful fallback if offline or blocked.
 */
export function SafeImage({ src, alt, className = '', fallbackLabel = 'ReSource' }) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#18241E] via-[#121B17] to-[#0D1310] text-ivory-muted/70 text-xs font-mono tracking-wider uppercase p-4 ${className}`}
      >
        {fallbackLabel}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/**
 * Subtle desktop cursor spotlight that never interferes with readability or clicks.
 */
export function AmbientCursorGlow() {
  const prefersReduced = useReducedMotion();
  const mouseX = useMotionValue(-400);
  const mouseY = useMotionValue(-400);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 24 });

  useEffect(() => {
    if (prefersReduced) return;
    const onMove = (e) => {
      mouseX.set(e.clientX - 220);
      mouseY.set(e.clientY - 220);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [mouseX, mouseY, prefersReduced]);

  if (prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-10 hidden lg:block h-[440px] w-[440px] rounded-full opacity-40"
      style={{
        x: smoothX,
        y: smoothY,
        background:
          'radial-gradient(circle, rgba(240, 180, 60, 0.08) 0%, rgba(143, 185, 150, 0.04) 40%, transparent 70%)',
      }}
    />
  );
}
