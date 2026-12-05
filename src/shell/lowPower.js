// Low-power mode: weak devices or reduced-motion users get the static background and no card tilt.
export const LOW_POWER =
  typeof navigator !== 'undefined' &&
  ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
    (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
