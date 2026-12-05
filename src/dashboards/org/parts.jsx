import React, { useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import { cx } from '../../ui';

export function Chip({ active, onClick, children, tone = 'pop' }) {
  const on = tone === 'coral' ? 'bg-coral text-ink border-coral' : 'bg-pop text-ink border-pop';
  return (
    <motion.button type="button" whileTap={{ scale: 0.93 }} onClick={onClick}
      className={cx('text-xs px-3 py-1.5 rounded-full border transition-colors', active ? on : 'border-bone/15 text-bone-muted hover:border-bone/40')}>
      {children}
    </motion.button>
  );
}

export function Toggle({ on, onChange, label }) {
  return (
    <button type="button" onClick={() => onChange(!on)} aria-pressed={on} aria-label={label}
      className={cx('w-12 h-7 rounded-full p-1 transition-colors flex', on ? 'bg-pop justify-end' : 'bg-bone/15 justify-start')}>
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={cx('w-5 h-5 rounded-full', on ? 'bg-ink' : 'bg-bone')} />
    </button>
  );
}

export function OtpInput({ value, onChange, length = 4 }) {
  const refs = useRef([]);
  const chars = Array.from({ length }, (_, i) => value[i] || '');
  const set = (i, ch) => { const arr = [...chars]; arr[i] = ch; onChange(arr.join('')); };
  return (
    <div className="flex gap-2">
      {chars.map((c, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} inputMode="numeric" maxLength={1} value={c} aria-label={`OTP digit ${i + 1}`}
          onChange={(e) => { const ch = e.target.value.replace(/\D/g, '').slice(-1); set(i, ch); if (ch && i < length - 1) refs.current[i + 1]?.focus(); }}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !chars[i] && i > 0) refs.current[i - 1]?.focus(); }}
          onPaste={(e) => { const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length); if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(t.length, length - 1)]?.focus(); } }}
          className="w-14 h-16 text-center text-3xl font-display rounded-xl bg-ink-800 border border-bone/15 focus:border-pop focus:shadow-[0_0_0_3px_rgba(200,255,46,.18)] outline-none text-pop" />
      ))}
    </div>
  );
}

const COLORS = ['#C8FF2E', '#FF5B3A', '#4FE0F0', '#F2F0EA'];
export function Confetti() {
  const pieces = useMemo(() => Array.from({ length: 44 }, (_, i) => ({
    id: i, x: (Math.random() - 0.5) * 560, y: -(80 + Math.random() * 220), r: Math.random() * 720 - 360,
    c: COLORS[i % 4], s: 6 + Math.random() * 8, d: Math.random() * 0.25,
  })), []);
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      {pieces.map((p) => (
        <motion.span key={p.id} initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 380], opacity: [1, 1, 0], rotate: p.r, scale: 1 }}
          transition={{ duration: 1.9, delay: p.d, ease: 'easeOut' }}
          style={{ background: p.c, width: p.s, height: p.s * 0.5 }} className="absolute rounded-[2px]" />
      ))}
    </div>
  );
}

export function Stars({ value, onChange }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <motion.button key={n} type="button" whileHover={{ scale: 1.25, rotate: 8 }} whileTap={{ scale: 0.85 }} onClick={() => onChange(n)}
          aria-label={`${n} star`} className={cx('text-2xl leading-none', n <= value ? 'text-pop' : 'text-bone/20')}>★</motion.button>
      ))}
    </div>
  );
}

export function ProgressBar({ pct, tone = 'pop' }) {
  return (
    <div className="h-2.5 rounded-full bg-bone/10 overflow-hidden">
      <motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, pct))}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        className={cx('h-full rounded-full', tone === 'coral' ? 'bg-coral' : 'bg-pop shadow-[0_0_16px_rgba(200,255,46,.5)]')} />
    </div>
  );
}

export function csvEscape(v) { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }
export function toCsv(rows) { return rows.map((r) => r.map(csvEscape).join(',')).join('\n'); }
export function download(filename, text, mime = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtDate = (t) => new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
