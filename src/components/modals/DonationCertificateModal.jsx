import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Download, Printer, X, CheckCircle2 } from 'lucide-react';
import { ReSourceLogoMark } from '../motion/MotionPrimitives';
import { downloadTextReceipt } from '../../utils/formatters';

export default function DonationCertificateModal({ open, onClose, collection }) {
  if (!collection) return null;

  const certId = `CERT-${collection.id}-2026`;

  const handleDownload = () => {
    const text = [
      '======================================================',
      '        RESOURCE — DIGITAL DONATION CERTIFICATE       ',
      '        (Simulated Frontend Demo Certificate)         ',
      '======================================================',
      `Certificate ID   : ${certId}`,
      `Donor Business   : ${collection.businessName}`,
      `Recipient NGO    : ${collection.ngoName}`,
      `Resource Donated : ${collection.resourceTitle}`,
      `Quantity         : ${collection.quantityLabel}`,
      `Logistics Partner: ${collection.collectorName}`,
      `Collection Fee   : INR ${collection.collectionFee}`,
      `Verified Status  : ${collection.status}`,
      '======================================================',
    ].join('\n');
    downloadTextReceipt(`${certId}.txt`, text);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-[#0F1713] border border-amber/35 p-6 md:p-8 shadow-2xl relative"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-lg border border-ivory/10 text-ivory-muted hover:text-ivory"
              aria-label="Close certificate"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="border border-amber/25 rounded-xl p-6 md:p-8 bg-gradient-to-br from-[#16211B] via-[#0F1713] to-[#131C18] relative overflow-hidden">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <ReSourceLogoMark size={38} />
                  <div>
                    <p className="font-display text-lg text-ivory">ReSource</p>
                    <p className="text-[10px] font-mono uppercase tracking-widest text-sage">
                      Circular Recovery Network
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber/15 border border-amber/30 text-amber text-[11px] font-mono">
                  <Award className="w-3.5 h-3.5" />
                  DEMO CERTIFICATE
                </span>
              </div>

              <p className="text-xs font-mono uppercase tracking-[0.2em] text-ivory-muted mb-2">
                Certificate of Surplus Recovery
              </p>
              <h3 className="font-display text-2xl md:text-3xl text-ivory mb-4">
                Awarded to <span className="text-amber italic">{collection.businessName}</span>
              </h3>
              <p className="text-sm text-ivory-muted leading-relaxed mb-6">
                In recognition of responsibly diverting usable surplus resources from disposal and
                delivering them free of resource cost to <strong className="text-ivory">{collection.ngoName}</strong>.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-ivory/10 text-xs">
                <div>
                  <span className="text-ivory-dim block font-mono uppercase">Resource</span>
                  <span className="text-ivory font-medium mt-0.5 block">
                    {collection.resourceTitle}
                  </span>
                </div>
                <div>
                  <span className="text-ivory-dim block font-mono uppercase">Quantity</span>
                  <span className="text-sage-soft font-mono mt-0.5 block">
                    {collection.quantityLabel}
                  </span>
                </div>
                <div>
                  <span className="text-ivory-dim block font-mono uppercase">Certificate ID</span>
                  <span className="text-amber font-mono mt-0.5 block">{certId}</span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-ivory-muted">
                <span className="inline-flex items-center gap-1.5 text-sage">
                  <CheckCircle2 className="w-4 h-4" />
                  Handover verified via simulated QR/OTP ({collection.collectorName})
                </span>
                <span className="font-mono text-[11px] text-ivory-dim">
                  Illustrative Demo Document
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-3">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-ivory/15 text-sm text-ivory hover:border-ivory/35 transition"
              >
                <Printer className="w-4 h-4" />
                Print View
              </button>
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-amber text-forest-950 font-semibold text-sm hover:bg-amber-soft transition"
              >
                <Download className="w-4 h-4" />
                Download Sample Certificate
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
