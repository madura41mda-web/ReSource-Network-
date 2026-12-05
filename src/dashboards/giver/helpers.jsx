import React, { useEffect, useState } from 'react';
import { cx } from '../../ui';

// Listing states a giver still needs to watch on the live board.
export const ACTIVE = ['POSTED', 'MATCHED', 'ACCEPTED', 'ESCALATED', 'PICKED_UP', 'DELIVERED', 'VERIFIED', 'DISPUTED'];
export const CANCELLABLE = ['POSTED', 'MATCHED', 'ESCALATED', 'ACCEPTED'];

// <input type="datetime-local"> wants local time, not UTC.
export function toLocalInput(ms) {
  const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}

// useState backed by localStorage. Remount (change `key`) when the storage key changes.
export function useLocal(key, initial) {
  const [v, setV] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* quota */ }
  }, [key, v]);
  return [v, setV];
}

export function toCsv(rows) {
  return rows
    .map((r) => r.map((c) => {
      const s = String(c ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(','))
    .join('\n');
}

export function download(name, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fmtDate = (t) => new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
export const fmtDateTime = (t) => `${fmtDate(t)} ${new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;

// One donation record per completed delivery (spec 2.5 / 3.7).
export function buildRecords(state, giverId) {
  const giver = state.givers.find((g) => g.id === giverId);
  return state.tasks
    .filter((t) => t.giverId === giverId && t.deliveredAt && !t.cancelled)
    .map((t) => {
      const l = state.listings.find((x) => x.id === t.listingId) || {};
      const org = state.orgs.find((o) => o.id === t.orgId);
      const col = state.collectors.find((c) => c.id === t.collectorId);
      const pay = state.payouts.find((p) => p.taskId === t.id);
      return {
        id: t.id,
        at: t.deliveredAt,
        donor: giver?.name,
        recipient: org?.name,
        collector: col?.name,
        item: l.description,
        qty: t.deliveredQty,
        unit: l.unit,
        diet: l.diet,
        people: t.peopleServed || 0,
        status: l.status,
        reward: pay?.status === 'PAID' ? pay.giverReward : 0,
      };
    })
    .sort((a, b) => b.at - a.at);
}

export function Chip({ active, onClick, children, disabled, tone = 'pop' }) {
  const on = tone === 'coral' ? 'bg-coral text-ink border-coral' : 'bg-pop text-ink border-pop';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'px-3 py-1.5 rounded-full text-xs border transition-colors',
        active ? `${on} font-semibold` : 'border-bone/15 text-bone-muted hover:border-pop/60 hover:text-bone',
        disabled && 'opacity-35 cursor-not-allowed hover:border-bone/15'
      )}
    >
      {children}
    </button>
  );
}

export function Toggle({ on, onChange, label }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex items-center justify-between w-full py-2 text-sm text-bone-muted hover:text-bone">
      <span>{label}</span>
      <span className={cx('w-10 h-6 rounded-full p-0.5 transition-colors', on ? 'bg-pop' : 'bg-bone/15')}>
        <span className={cx('block w-5 h-5 rounded-full bg-ink transition-transform', on ? 'translate-x-4' : 'translate-x-0')} />
      </span>
    </button>
  );
}
