import React from 'react';

const URGENCY_STYLES = {
  Urgent: {
    bg: 'bg-terracotta/15 border-terracotta/40 text-[#FF9B7A]',
    dot: 'bg-terracotta animate-pulse',
  },
  Moderate: {
    bg: 'bg-amber/15 border-amber/35 text-amber-soft',
    dot: 'bg-amber',
  },
  Available: {
    bg: 'bg-sage/15 border-sage/35 text-sage-soft',
    dot: 'bg-sage',
  },
};

export default function UrgencyBadge({ level = 'Available' }) {
  const style = URGENCY_STYLES[level] || URGENCY_STYLES.Available;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border ${style.bg}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      {level}
    </span>
  );
}
