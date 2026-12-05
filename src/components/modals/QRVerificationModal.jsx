import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, QrCode, ShieldCheck, X } from 'lucide-react';

/**
 * Deterministic decorative SVG QR grid for demo verification UI.
 */
function DemoQRCode({ seed = 'RS' }) {
  const cells = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const isCorner =
        (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
      const hash = (seed.charCodeAt((r * 9 + c) % seed.length) + r * 7 + c * 13) % 3;
      if (isCorner || hash === 0) {
        cells.push(<rect key={`${r}-${c}`} x={c * 10 + 5} y={r * 10 + 5} width="8" height="8" rx="1.5" fill="#EFE8D8" />);
      }
    }
  }
  return (
    <svg viewBox="0 0 100 100" className="w-36 h-36 rounded-xl bg-forest-950 p-2 border border-ivory/15">
      {cells}
    </svg>
  );
}

export default function QRVerificationModal({ open, onClose, collection, onVerify }) {
  const [otpInput, setOtpInput] = useState('');
  const [error, setError] = useState('');

  if (!collection) return null;

  const handleConfirm = (e) => {
    e.preventDefault();
    const cleaned = otpInput.trim();
    if (cleaned && cleaned !== collection.otpCode) {
      setError(`Demo OTP mismatch — enter ${collection.otpCode} or click "Instant Demo Verify".`);
      return;
    }
    setError('');
    onVerify(collection.id);
    setOtpInput('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="surface-card w-full max-w-md rounded-2xl p-6 relative"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-lg border border-ivory/10 text-ivory-muted hover:text-ivory"
              aria-label="Close verification modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-sage mb-2">
              <QrCode className="w-4 h-4" />
              Simulated QR / OTP Handover
            </div>
            <h3 className="font-display text-2xl text-ivory mb-1">
              Verify {collection.id}
            </h3>
            <p className="text-xs text-ivory-muted mb-5">
              Frontend demo verification for <strong className="text-ivory">{collection.resourceTitle}</strong>.
            </p>

            <div className="flex flex-col items-center p-4 rounded-xl bg-forest-900/90 border border-ivory/10 mb-5">
              <DemoQRCode seed={collection.qrToken || collection.id} />
              <p className="mt-3 text-[11px] font-mono text-ivory-muted">
                Token: <span className="text-ivory">{collection.qrToken}</span>
              </p>
              <p className="mt-1 text-xs font-mono text-amber">
                Demo OTP Code: <span className="font-bold tracking-widest">{collection.otpCode}</span>
              </p>
            </div>

            <form onSubmit={handleConfirm} className="space-y-3">
              <div>
                <label className="block text-xs text-ivory-muted mb-1">
                  Enter 6-digit Handover OTP (or leave blank for instant demo confirm)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => {
                    setOtpInput(e.target.value);
                    setError('');
                  }}
                  placeholder={collection.otpCode}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-ivory font-mono tracking-widest text-sm focus:outline-none focus:border-amber"
                />
                {error && <p className="text-xs text-terracotta-soft mt-1.5">{error}</p>}
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-sage text-forest-950 font-semibold text-sm hover:bg-sage-soft transition"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Confirm Delivery (Demo)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onVerify(collection.id);
                    onClose();
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-amber/35 text-amber text-xs font-mono hover:bg-amber/10 transition inline-flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Instant
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
