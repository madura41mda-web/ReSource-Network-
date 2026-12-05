// Shared UI kit. Every dashboard imports from here so the look stays one system.
import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useSpring } from 'motion/react';
import { STATUS_LABEL, TIMELINE } from '../store/engine';

export const cx = (...a) => a.filter(Boolean).join(' ');
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const clock = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
export const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };

// Card with a cursor-following spotlight and optional 3D tilt.
export function Card({ children, className = '', tilt = false, ...rest }) {
  const ref = useRef(null);
  const rx = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });
  const ry = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--sx', `${e.clientX - r.left}px`);
    ref.current.style.setProperty('--sy', `${e.clientY - r.top}px`);
    if (tilt) { ry.set(((e.clientX - r.left) / r.width - 0.5) * 8); rx.set(-((e.clientY - r.top) / r.height - 0.5) * 8); }
  };
  const leave = () => { rx.set(0); ry.set(0); };
  return (
    <motion.div ref={ref} onMouseMove={move} onMouseLeave={leave}
      style={tilt ? { rotateX: rx, rotateY: ry, transformPerspective: 900 } : undefined}
      className={cx('card card-spot', className)} {...rest}>
      {children}
    </motion.div>
  );
}

// Button that is pulled toward the cursor.
export function Magnetic({ children, className = '', variant = 'pop', onClick, disabled, type = 'button', ...rest }) {
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 15 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 15 });
  const ref = useRef(null);
  const move = (e) => { const r = ref.current.getBoundingClientRect(); x.set((e.clientX - (r.left + r.width / 2)) * 0.25); y.set((e.clientY - (r.top + r.height / 2)) * 0.25); };
  const base = variant === 'pop' ? 'btn-pop' : variant === 'danger' ? 'bg-coral text-ink font-bold rounded-full' : 'btn-ghost';
  return (
    <motion.button ref={ref} type={type} disabled={disabled} onClick={onClick} onMouseMove={move} onMouseLeave={() => { x.set(0); y.set(0); }}
      whileTap={{ scale: 0.95 }} style={{ x, y }}
      className={cx(base, 'px-5 py-2.5 text-sm inline-flex items-center justify-center gap-2 transition-opacity', disabled && 'opacity-40 pointer-events-none', className)} {...rest}>
      {children}
    </motion.button>
  );
}

// Number that counts up when it changes.
export function Counter({ value, prefix = '', suffix = '', decimals = 0, className = '' }) {
  const [v, setV] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const c = animate(prev.current, Number(value) || 0, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: (n) => setV(n) });
    prev.current = Number(value) || 0;
    return () => c.stop();
  }, [value]);
  return <span className={className}>{prefix}{v.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</span>;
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
export function StatusTimeline({ status }) {
  const map = { ESCALATED: 'MATCHED', VERIFIED: 'DELIVERED' };
  const idx = TIMELINE.indexOf(map[status] || status);
  const dead = ['EXPIRED', 'CANCELLED', 'DISPUTED'].includes(status);
  return (
    <div className="flex items-center w-full">
      {TIMELINE.map((s, i) => {
        const done = !dead && i <= idx;
        return (
          <React.Fragment key={s}>
            <div className="flex flex-col items-center gap-1 min-w-0">
              <motion.div animate={{ scale: i === idx && !dead ? [1, 1.25, 1] : 1 }} transition={{ repeat: i === idx && !dead && status !== 'PAID' ? Infinity : 0, duration: 1.6 }}
                className={cx('w-3 h-3 rounded-full', done ? 'bg-pop shadow-[0_0_14px_rgba(200,255,46,.7)]' : 'bg-bone/15')} />
              <span className={cx('text-[10px] truncate', done ? 'text-bone' : 'text-bone-dim')}>{STATUS_LABEL[s]}</span>
            </div>
            {i < TIMELINE.length - 1 && <div className="flex-1 h-px mx-1 mb-4 bg-bone/10 relative"><motion.div className="absolute inset-y-0 left-0 bg-pop" initial={false} animate={{ width: !dead && i < idx ? '100%' : '0%' }} transition={{ duration: 0.6 }} /></div>}
          </React.Fragment>
        );
      })}
    </div>
  );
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
