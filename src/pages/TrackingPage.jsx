import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  MapPin,
  Navigation,
  QrCode,
  ShieldCheck,
  Truck,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import QRVerificationModal from '../components/modals/QRVerificationModal';

const TIMELINE_STEPS = [
  'Request Created',
  'Collector Assigned',
  'Picked Up',
  'In Transit',
  'Delivered',
  'Verified',
];

export default function TrackingPage() {
  const { collections, updateCollectorStep, verifyCollectionDelivery } = useApp();
  const [activeId, setActiveId] = useState(collections[0]?.id || '');
  const [qrOpen, setQrOpen] = useState(false);

  const selected = collections.find((c) => c.id === activeId) || collections[0];
  const currentStepIndex = Math.max(0, TIMELINE_STEPS.indexOf(selected?.status));
  const progressPct = Math.round(((currentStepIndex + 1) / TIMELINE_STEPS.length) * 100);

  const advanceDemoStage = () => {
    if (!selected) return;
    if (selected.status === 'Request Created') updateCollectorStep(selected.id, 'Accepted');
    else if (selected.status === 'Collector Assigned') updateCollectorStep(selected.id, 'Picked Up');
    else if (selected.status === 'Picked Up' || selected.status === 'In Transit')
      updateCollectorStep(selected.id, 'Delivered');
    else if (selected.status === 'Delivered') setQrOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-[0.2em] text-amber">
            SIMULATED COLLECTION TRACKING • FRONTEND DEMO ONLY
          </span>
          <h1 className="font-display text-3xl sm:text-5xl text-ivory mt-2">
            End-to-End Handover Timeline
          </h1>
          <p className="text-sm text-ivory-muted mt-2 max-w-2xl">
            All route distances, live steps, and QR/OTP confirmations shown below use simulated
            sample data—no real GPS or backend tracking is connected.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left List of Collections */}
        <div className="lg:col-span-4 space-y-3">
          {collections.map((col) => {
            const active = selected?.id === col.id;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => setActiveId(col.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-all ${
                  active
                    ? 'bg-forest-800 border-amber/60 shadow-glow-amber'
                    : 'surface-card hover:border-ivory/25'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                  <span className="text-amber">{col.id}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full ${
                      col.status === 'Verified'
                        ? 'bg-sage/20 text-sage'
                        : 'bg-amber/15 text-amber-soft'
                    }`}
                  >
                    {col.status}
                  </span>
                </div>
                <p className="font-medium text-sm text-ivory">{col.resourceTitle}</p>
                <p className="text-xs text-ivory-muted mt-1">
                  {col.pickupLocation} → {col.deliveryLocation}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right Tracking Canvas */}
        {selected && (
          <div className="lg:col-span-8 surface-card rounded-3xl p-6 md:p-8 space-y-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-sage">
                  <span>{selected.id}</span>
                  <span>•</span>
                  <span>Updated {selected.updatedAt}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl text-ivory mt-1">
                  {selected.resourceTitle}
                </h2>
                <p className="text-xs text-ivory-muted mt-1">
                  Quantity: <strong className="text-ivory">{selected.quantityLabel}</strong>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {selected.status !== 'Verified' && (
                  <button
                    type="button"
                    onClick={advanceDemoStage}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-amber/40 text-amber text-xs font-medium hover:bg-amber/10 transition"
                  >
                    Advance Demo Step <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setQrOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sage text-forest-950 font-semibold text-xs hover:bg-sage-soft transition"
                >
                  <QrCode className="w-4 h-4" />
                  {selected.status === 'Verified' ? 'View Verified QR' : 'QR / OTP Verify'}
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-ivory-muted">Simulated Route Progress</span>
                <span className="font-mono text-amber">{progressPct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-forest-950 overflow-hidden border border-ivory/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full bg-gradient-to-r from-amber via-sage to-sage-soft"
                />
              </div>
            </div>

            {/* 6-Step Visual Timeline */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {TIMELINE_STEPS.map((step, i) => {
                const done = i <= currentStepIndex;
                const current = i === currentStepIndex;
                return (
                  <div
                    key={step}
                    className={`p-3 rounded-xl border text-center transition ${
                      current
                        ? 'bg-amber/15 border-amber/50'
                        : done
                        ? 'bg-sage/10 border-sage/30'
                        : 'bg-forest-950/60 border-ivory/10 opacity-55'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 mx-auto mb-1.5 ${
                        current ? 'text-amber' : done ? 'text-sage' : 'text-ivory-dim'
                      }`}
                    />
                    <p className="text-[11px] font-medium text-ivory leading-tight">{step}</p>
                  </div>
                );
              })}
            </div>

            {/* Pickup / Collector / NGO Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-forest-950/75 border border-ivory/10 space-y-1.5">
                <span className="text-[10px] font-mono uppercase text-amber flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Business Pickup
                </span>
                <p className="text-sm font-semibold text-ivory">{selected.businessName}</p>
                <p className="text-xs text-ivory-muted">{selected.pickupLocation}</p>
                <p className="text-[11px] font-mono text-sage pt-1">
                  Pickup Confirmation: Ready
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-forest-950/75 border border-ivory/10 space-y-1.5">
                <span className="text-[10px] font-mono uppercase text-sage flex items-center gap-1">
                  <Truck className="w-3 h-3" /> Collector Info
                </span>
                <p className="text-sm font-semibold text-ivory">{selected.collectorName}</p>
                <p className="text-xs text-ivory-muted">{selected.collectorVehicle}</p>
                <p className="text-[11px] font-mono text-ivory-dim pt-1">
                  Sample Distance: {selected.distanceKm} km
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-forest-950/75 border border-ivory/10 space-y-1.5">
                <span className="text-[10px] font-mono uppercase text-terracotta-soft flex items-center gap-1">
                  <Navigation className="w-3 h-3" /> NGO Delivery
                </span>
                <p className="text-sm font-semibold text-ivory">{selected.ngoName}</p>
                <p className="text-xs text-ivory-muted">{selected.deliveryLocation}</p>
                <p className="text-[11px] font-mono text-amber pt-1 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  {selected.status === 'Verified'
                    ? 'Delivery Confirmed'
                    : `Demo OTP: ${selected.otpCode}`}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <QRVerificationModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        collection={selected}
        onVerify={verifyCollectionDelivery}
      />
    </div>
  );
}
