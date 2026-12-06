// Delivery tracker: icon nodes on a rail, progress fill, pulsing current step.
import React from 'react';
import { motion } from 'motion/react';
import { Check, CircleCheck, ClipboardList, Handshake, ThumbsUp, PackageCheck, Truck, OctagonAlert } from 'lucide-react';
import { STATUS_LABEL, TIMELINE } from '../store/engine';

const ICONS = { POSTED: ClipboardList, MATCHED: Handshake, ACCEPTED: ThumbsUp, PICKED_UP: Truck, DELIVERED: PackageCheck };
const MAP = { ESCALATED: 'MATCHED', VERIFIED: 'DELIVERED', PAID: 'DELIVERED' };
const COMPLETE = ['DELIVERED', 'VERIFIED', 'PAID'];
const DEAD = ['EXPIRED', 'CANCELLED', 'DISPUTED'];
const join = (...a) => a.filter(Boolean).join(' ');

export default function Tracker({ status, compact = false, times = {} }) {
  const dead = DEAD.includes(status);
  const idx = TIMELINE.indexOf(MAP[status] || status);
  const last = TIMELINE.length - 1;
  const pct = dead || idx < 0 ? 0 : (idx / last) * 100;
  const size = compact ? 'w-7 h-7' : 'w-9 h-9';
  const icon = compact ? 13 : 16;
  const inset = `${50 / TIMELINE.length}%`;

  return (
    <div className="w-full">
      <div className="relative">
        <div className="absolute h-[3px] rounded-full bg-bone/10" style={{ left: inset, right: inset, top: compact ? 12 : 16 }}>
          <motion.div className={join('h-full rounded-full', status === 'ESCALATED' ? 'bg-coral' : 'bg-pop')}
            initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
        </div>
        <div className="relative grid" style={{ gridTemplateColumns: `repeat(${TIMELINE.length}, minmax(0, 1fr))` }}>
          {TIMELINE.map((s, i) => {
            const done = !dead && idx >= 0 && i < idx;
            const current = !dead && i === idx;
            const finished = current && COMPLETE.includes(status);
            const Icon = ICONS[s];
            const warn = current && status === 'ESCALATED';
            return (
              <div key={s} className="flex flex-col items-center min-w-0 px-0.5">
                <div className="relative">
                  {current && !finished && (
                    <motion.span className={join('absolute inset-0 rounded-full', warn ? 'bg-coral/40' : 'bg-pop/40')}
                      animate={{ scale: [1, 1.7], opacity: [0.6, 0] }} transition={{ repeat: Infinity, duration: 1.8, ease: 'easeOut' }} />
                  )}
                  <motion.div initial={false} animate={{ scale: current ? 1.08 : 1 }}
                    className={join(size, 'relative rounded-full grid place-items-center border',
                      done || finished ? 'bg-pop border-pop text-ink'
                        : current ? (warn ? 'bg-coral border-coral text-ink' : 'bg-ink border-pop text-pop')
                          : 'bg-ink border-bone/15 text-bone-dim')}>
                    {done || finished ? <Check size={icon} strokeWidth={3} /> : <Icon size={icon} />}
                  </motion.div>
                </div>
                <span className={join('mt-1.5 text-center leading-tight', compact ? 'text-[9px]' : 'text-[11px]',
                  current ? 'text-bone font-semibold' : done ? 'text-bone-muted' : 'text-bone-dim')}>
                  {STATUS_LABEL[s]}
                </span>
                {!compact && times[s] && <span className="text-[10px] font-mono text-bone-dim">{times[s]}</span>}
              </div>
            );
          })}
        </div>
      </div>
      {COMPLETE.includes(status) && (
        <div className="mt-3 flex items-center gap-2 text-xs text-pop bg-pop/10 rounded-lg px-3 py-1.5">
          <CircleCheck size={14} /> Delivery done
        </div>
      )}
      {dead && (
        <div className="mt-3 flex items-center gap-2 text-xs text-coral bg-coral/10 rounded-lg px-3 py-1.5">
          <OctagonAlert size={14} /> {STATUS_LABEL[status]}
        </div>
      )}
    </div>
  );
}
