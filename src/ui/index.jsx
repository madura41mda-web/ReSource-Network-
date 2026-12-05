// Shared UI kit. Every dashboard imports from here so the look stays one system.
import React, { useEffect, useRef, useState } from 'react';
import { LOW_POWER } from '../shell/lowPower';
import { animate, motion } from 'motion/react';
import { STATUS_LABEL, TIMELINE } from '../store/engine';
import Tracker from './Tracker';

export const cx = (...a) => a.filter(Boolean).join(' ');
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const clock = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
export const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };

// Card with a cursor-following spotlight and optional 3D tilt.
// No springs: one rAF-throttled style write per frame, CSS transition eases the tilt.
export function Card({ children, className = '', tilt: tiltProp = false, ...rest }) {
  const tilt = tiltProp && !LOW_POWER;
  const ref = useRef(null);
  const raf = useRef(0);
  const last = useRef(null);
  const apply = () => {
    raf.current = 0;
    const el = ref.current; const e = last.current;
    if (!el || !e) return;
    const r = el.getBoundingClientRect();
    const px = e.clientX - r.left; const py = e.clientY - r.top;
    el.style.setProperty('--sx', `${px}px`);
    el.style.setProperty('--sy', `${py}px`);
    if (tilt) el.style.transform = `perspective(900px) rotateX(${-(py / r.height - 0.5) * 8}deg) rotateY(${(px / r.width - 0.5) * 8}deg)`;
  };
  const move = (e) => { last.current = { clientX: e.clientX, clientY: e.clientY }; if (!raf.current) raf.current = requestAnimationFrame(apply); };
  const leave = () => {
    last.current = null;
    if (raf.current) { cancelAnimationFrame(raf.current); raf.current = 0; }
    if (tilt && ref.current) ref.current.style.transform = '';
  };
  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current); }, []);
  return (
    <motion.div ref={ref} onMouseMove={move} onMouseLeave={leave}
      style={tilt ? { transition: 'transform .25s ease-out', willChange: 'transform' } : undefined}
      className={cx('card card-spot', className)} {...rest}>
      {children}
    </motion.div>
  );
}

// Button that is pulled toward the cursor. Direct transform write, rAF throttled.
export function Magnetic({ children, className = '', variant = 'pop', onClick, disabled, type = 'button', ...rest }) {
  const ref = useRef(null);
  const raf = useRef(0);
  const move = (e) => {
    const cx0 = e.clientX; const cy0 = e.clientY;
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      const el = ref.current; if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.translate = `${(cx0 - (r.left + r.width / 2)) * 0.25}px ${(cy0 - (r.top + r.height / 2)) * 0.25}px`;
    });
  };
  const leave = () => { if (raf.current) { cancelAnimationFrame(raf.current); raf.current = 0; } if (ref.current) ref.current.style.translate = ''; };
  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current); }, []);
  const base = variant === 'pop' ? 'btn-pop' : variant === 'danger' ? 'bg-coral text-ink font-bold rounded-full' : 'btn-ghost';
  return (
    <motion.button ref={ref} type={type} disabled={disabled} onClick={onClick} onMouseMove={move} onMouseLeave={leave}
      whileTap={{ scale: 0.95 }} style={{ transition: 'translate .2s ease-out' }}
      className={cx(base, 'px-5 py-2.5 text-sm inline-flex items-center justify-center gap-2 transition-opacity', disabled && 'opacity-40 pointer-events-none', className)} {...rest}>
      {children}
    </motion.button>
  );
}

// Number that counts up when it changes. Writes to the DOM node, no React re-render per frame.
export function Counter({ value, prefix = '', suffix = '', decimals = 0, className = '' }) {
  const el = useRef(null);
  const prev = useRef(0);
  const fmt = (n) => `${prefix}${n.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
  useEffect(() => {
    const c = animate(prev.current, Number(value) || 0, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: (n) => { if (el.current) el.current.textContent = fmt(n); } });
    prev.current = Number(value) || 0;
    return () => c.stop();
  }, [value, prefix, suffix, decimals]);
  return <span ref={el} className={className}>{fmt(0)}</span>;
}

export function Stat({ label, value, prefix, suffix, decimals, hint, accent = 'pop' }) {
  const col = { pop: 'text-pop', coral: 'text-coral', sky: 'text-sky', bone: 'text-bone' }[accent];
  return (
    <Card tilt className="p-5">
      <div className="label">{label}</div>
      <div className={cx('font-display text-4xl font-semibold tracking-tight', col)}>
        <Counter value={value} prefix={prefix} suffix={suffix} decimals={decimals} />
      </div>
      {hint && <div className="text-xs text-bone-dim mt-1">{hint}</div>}
    </Card>
  );
}

const TONE = {
  POSTED: 'bg-bone/10 text-bone', MATCHED: 'bg-sky/15 text-sky', ACCEPTED: 'bg-sky/15 text-sky', ESCALATED: 'bg-coral/20 text-coral',
  PICKED_UP: 'bg-pop/15 text-pop', DELIVERED: 'bg-pop/15 text-pop', VERIFIED: 'bg-pop/20 text-pop', PAID: 'bg-pop text-ink',
  EXPIRED: 'bg-bone/10 text-bone-dim', CANCELLED: 'bg-bone/10 text-bone-dim', DISPUTED: 'bg-coral text-ink',
};
export function StatusBadge({ status }) {
  return <span className={cx('text-[11px] font-semibold px-2.5 py-1 rounded-full uppercase tracking-wider', TONE[status])}>{STATUS_LABEL[status] || status}</span>;
}

export function Tag({ children, tone = 'bone' }) {
  const t = { bone: 'bg-bone/10 text-bone-muted', pop: 'bg-pop/15 text-pop', coral: 'bg-coral/15 text-coral', sky: 'bg-sky/15 text-sky' }[tone];
  return <span className={cx('text-[11px] px-2 py-0.5 rounded-full', t)}>{children}</span>;
}

// Live countdown to an epoch ms. `now` comes from useStore().
export function Countdown({ to, now, className = '' }) {
  const s = Math.max(0, Math.round((to - now) / 1000));
  const m = Math.floor(s / 60);
  return <span className={cx('font-mono tabular-nums', s < 30 && 'text-coral', className)}>{String(m).padStart(2, '0')}:{String(s % 60).padStart(2, '0')}</span>;
}

// Horizontal status timeline: Posted > Matched > Accepted > Picked up > Delivered > Paid
export function StatusTimeline({ status, compact, times }) {
  return <Tracker status={status} compact={compact} times={times} />;
}

// Big OTP display.
export function OtpDisplay({ code, label }) {
  return (
    <div className="text-center">
      <div className="label">{label}</div>
      <div className="flex justify-center gap-2">
        {String(code).split('').map((d, i) => (
          <motion.div key={i} initial={{ rotateX: -90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ delay: i * 0.08, type: 'spring' }}
            className="w-14 h-16 rounded-xl bg-pop text-ink font-display text-4xl font-bold grid place-items-center">{d}</motion.div>
        ))}
      </div>
    </div>
  );
}

export function Field({ label, error, children }) {
  return <label className="block"><span className="label">{label}</span>{children}{error && <span className="text-coral text-xs mt-1 block">{error}</span>}</label>;
}

export function Empty({ title, body }) {
  return <div className="text-center py-10 text-bone-dim"><div className="font-display text-lg text-bone-muted">{title}</div><div className="text-sm">{body}</div></div>;
}

export function SectionTitle({ children, right }) {
  return <div className="flex items-end justify-between mb-4"><h2 className="font-display text-2xl">{children}</h2>{right}</div>;
}

// Read a file input into a data URL (photo proof).
export function readPhoto(file) {
  return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
}

export function PhotoInput({ value, onChange, label = 'Photo' }) {
  return (
    <div>
      <span className="label">{label}</span>
      <label className="flex items-center gap-3 input cursor-pointer">
        {value ? <img src={value} alt="" className="w-12 h-12 object-cover rounded-lg" /> : <span className="w-12 h-12 rounded-lg bg-bone/5 grid place-items-center text-bone-dim">+</span>}
        <span className="text-sm text-bone-muted">{value ? 'Retake photo' : 'Take or upload photo'}</span>
        <input type="file" accept="image/*" capture="environment" hidden onChange={async (e) => e.target.files[0] && onChange(await readPhoto(e.target.files[0]))} />
      </label>
    </div>
  );
}

// Right-hand live event feed (listing.created, offer.sent ...).
export function EventFeed({ events, filter, limit = 8 }) {
  const list = events.filter(filter || (() => true)).slice(0, limit);
  return (
    <div className="space-y-1.5">
      {list.map((e) => (
        <motion.div key={e.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2 text-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-pop" /><span className="font-mono text-pop/90">{e.type}</span>
          <span className="text-bone-dim ml-auto">{clock(e.at)}</span>
        </motion.div>
      ))}
      {!list.length && <div className="text-xs text-bone-dim">No events yet.</div>}
    </div>
  );
}
