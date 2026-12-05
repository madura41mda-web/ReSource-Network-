import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Building2,
  CheckCircle2,
  HeartHandshake,
  MapPin,
  Sparkles,
  Truck,
  X,
  ArrowRight,
} from 'lucide-react';
import { SMART_MATCHES } from '../data/mockData';
import { formatINR } from '../utils/formatters';
import { useApp } from '../context/AppContext';

export default function MatchingPage() {
  const { showToast } = useApp();
  const [selectedMatch, setSelectedMatch] = useState(SMART_MATCHES[0]);
  const [detailOpen, setDetailOpen] = useState(false);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-[0.2em] text-sage">
            SMART MATCHING EXPERIENCE • ILLUSTRATIVE DEMO DATA
          </span>
          <h1 className="font-display text-3xl sm:text-5xl text-ivory mt-2">
            Connecting surplus, NGOs, and collectors.
          </h1>
          <p className="text-sm text-ivory-muted mt-2 max-w-2xl">
            Select a sample surplus scenario below to inspect how compatibility scoring aligns
            available resources, NGO requirements, collector proximity, and vehicle capacity.
          </p>
        </div>
      </div>

      {/* Match Scenario Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SMART_MATCHES.map((m) => {
          const active = selectedMatch.id === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMatch(m)}
              className={`text-left p-5 rounded-2xl border transition-all ${
                active
                  ? 'bg-forest-800 border-amber/60 shadow-glow-amber'
                  : 'surface-card hover:border-ivory/25'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-mono text-ivory-dim">{m.id}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-sage/20 border border-sage/35 text-sage font-mono text-xs font-semibold">
                  {m.score}% Match (Demo)
                </span>
              </div>
              <h2 className="font-display text-lg text-ivory leading-snug">{m.resourceTitle}</h2>
              <p className="text-xs text-ivory-muted mt-1.5">
                {m.businessName} → {m.ngoName}
              </p>
              <div className="mt-4 pt-3 border-t border-ivory/10 flex items-center justify-between text-xs">
                <span className="text-amber font-mono">{m.pickupDistanceKm} km pickup</span>
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedMatch(m);
                    setDetailOpen(true);
                  }}
                  className="text-ivory hover:text-amber inline-flex items-center gap-1 font-medium"
                >
                  View Match <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Animated Network Visualization */}
      <div className="surface-card rounded-3xl p-6 md:p-8 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-amber inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> LIVE ANIMATED NETWORK TOPOLOGY (DEMO)
            </span>
            <h3 className="font-display text-2xl sm:text-3xl text-ivory mt-1">
              {selectedMatch.resourceTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setDetailOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-amber text-forest-950 font-semibold text-sm hover:bg-amber-soft transition"
          >
            View Match Breakdown ({selectedMatch.score}%)
          </button>
        </div>

        {/* Network Graph Canvas */}
        <div className="relative rounded-2xl bg-forest-950/90 border border-ivory/10 p-6 md:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center relative z-10">
            {/* Node 1: Business */}
            <motion.div
              key={`biz-${selectedMatch.id}`}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              className="p-5 rounded-2xl bg-[#131D18] border border-amber/35 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-lg bg-amber/15 text-amber">
                  <Building2 className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-mono uppercase text-amber">Surplus Source</span>
              </div>
              <p className="font-display text-xl text-ivory">{selectedMatch.businessName}</p>
              <p className="text-xs text-ivory-muted flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-amber" />
                {selectedMatch.businessLocation}
              </p>
              <p className="text-xs font-mono text-ivory pt-2 border-t border-ivory/10">
                Logistics Fee: {formatINR(selectedMatch.collectionFee)}
              </p>
            </motion.div>

            {/* Center Node: Smart Engine + Collector */}
            <motion.div
              key={`col-${selectedMatch.id}`}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-5 rounded-2xl bg-[#17241E] border border-sage/45 shadow-glow-sage space-y-3 text-center"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sage/20 text-sage font-mono text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                {selectedMatch.score}% Compatibility
              </div>
              <div className="flex items-center justify-center gap-2 text-ivory">
                <Truck className="w-5 h-5 text-sage" />
                <p className="font-display text-xl">{selectedMatch.collectorName}</p>
              </div>
              <p className="text-xs text-ivory-muted">{selectedMatch.collectorVehicle}</p>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-ivory/10 text-xs">
                <div>
                  <span className="text-ivory-dim block text-[10px] font-mono">ROUTE</span>
                  <span className="font-mono text-ivory">{selectedMatch.totalRouteKm} km</span>
                </div>
                <div>
                  <span className="text-ivory-dim block text-[10px] font-mono">COLLECTOR PAY</span>
                  <span className="font-mono text-sage">{formatINR(selectedMatch.collectorPayout)}</span>
                </div>
              </div>
            </motion.div>

            {/* Node 3: NGO */}
            <motion.div
              key={`ngo-${selectedMatch.id}`}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              className="p-5 rounded-2xl bg-[#131D18] border border-terracotta/35 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-lg bg-terracotta/15 text-terracotta-soft">
                  <HeartHandshake className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-mono uppercase text-terracotta-soft">
                  Verified NGO
                </span>
              </div>
              <p className="font-display text-xl text-ivory">{selectedMatch.ngoName}</p>
              <p className="text-xs text-ivory-muted">{selectedMatch.ngoRequirement}</p>
              <p className="text-xs font-mono text-sage pt-2 border-t border-ivory/10">
                Resource Cost: ₹0 • ETA {selectedMatch.etaMinutes} mins
              </p>
            </motion.div>
          </div>

          {/* Animated SVG Flow Indicator Strip */}
          <div className="mt-6">
            <svg viewBox="0 0 800 32" className="w-full h-8">
              <line
                x1="30"
                y1="16"
                x2="770"
                y2="16"
                stroke="rgba(239,232,216,0.12)"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
              <motion.line
                x1="30"
                y1="16"
                x2="770"
                y2="16"
                stroke="#8FB996"
                strokeWidth="2.5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 0.8 }}
              />
              <circle cx="30" cy="16" r="5" fill="#F0B43C" />
              <circle cx="400" cy="16" r="6" fill="#8FB996" />
              <circle cx="770" cy="16" r="5" fill="#E0653A" />
            </svg>
          </div>
        </div>
      </div>

      {/* View Match Details Modal */}
      <AnimatePresence>
        {detailOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setDetailOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="surface-card w-full max-w-xl rounded-2xl p-6 md:p-7 relative space-y-5"
            >
              <button
                type="button"
                onClick={() => setDetailOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-lg border border-ivory/10 text-ivory-muted hover:text-ivory"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <span className="text-xs font-mono text-sage uppercase tracking-wider">
                  Match Score Breakdown • Illustrative Demo
                </span>
                <h3 className="font-display text-2xl text-ivory mt-1">
                  {selectedMatch.score}% Match — {selectedMatch.ngoName}
                </h3>
                <p className="text-xs text-ivory-muted mt-1">{selectedMatch.resourceTitle}</p>
              </div>

              <div className="space-y-3">
                {selectedMatch.reasons.map((r) => (
                  <div key={r.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-ivory">{r.label}</span>
                      <span className="font-mono text-sage">{r.score}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-forest-950 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${r.score}%` }}
                        transition={{ duration: 0.6 }}
                        className="h-full bg-gradient-to-r from-amber to-sage"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-forest-950/70 border border-ivory/10 text-xs space-y-1">
                <p className="text-ivory">
                  <strong>Recommended Collector:</strong> {selectedMatch.collectorName} ({selectedMatch.collectorVehicle})
                </p>
                <p className="text-ivory-muted">
                  Fee Split: {formatINR(selectedMatch.collectionFee)} total → {formatINR(selectedMatch.collectorPayout)} collector + {formatINR(selectedMatch.platformCommission)} platform (20%)
                </p>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDetailOpen(false)}
                  className="px-4 py-2 rounded-xl border border-ivory/15 text-xs text-ivory"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDetailOpen(false);
                    showToast(`Simulated dispatch assigned to ${selectedMatch.collectorName}`, 'sage');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sage text-forest-950 font-semibold text-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm Demo Match
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
