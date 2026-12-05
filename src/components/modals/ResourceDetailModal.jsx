import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  MapPin,
  Clock,
  Package,
  ShieldAlert,
  Thermometer,
  Sparkles,
  X,
  ArrowUpRight,
  CalendarClock,
} from 'lucide-react';
import UrgencyBadge from '../common/UrgencyBadge';
import { SafeImage } from '../motion/MotionPrimitives';
import { estimateResourceImpact, formatINR } from '../../utils/formatters';

export default function ResourceDetailModal({ resource, onClose, onRequest }) {
  if (!resource) return null;

  const impact = estimateResourceImpact(resource.category, resource.quantity);
  const fee = resource.collectionFee || 200;
  const rate = resource.commissionRate || 20;
  const platformFee = Math.round((fee * rate) / 100);
  const collectorFee = fee - platformFee;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className="surface-card w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl relative"
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 p-2 rounded-full bg-forest-950/80 border border-ivory/15 text-ivory hover:border-amber transition"
            aria-label="Close resource details"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-5 relative min-h-[240px] md:min-h-full">
              <SafeImage
                src={resource.image}
                alt={resource.title}
                fallbackLabel={resource.category}
                className="w-full h-full object-cover min-h-[240px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                <UrgencyBadge level={resource.urgency} />
                <span className="px-2.5 py-1 rounded-full bg-forest-950/85 border border-ivory/15 text-[11px] font-mono text-ivory">
                  {resource.distanceKm} km away
                </span>
              </div>
            </div>

            <div className="md:col-span-7 p-6 md:p-7 space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-amber mb-1.5">
                  <span>{resource.category}</span>
                  <span>•</span>
                  <span>{resource.id}</span>
                </div>
                <h3 className="font-display text-2xl text-ivory leading-snug">
                  {resource.title}
                </h3>
                <p className="text-sm text-ivory-muted mt-1">
                  Listed by <span className="text-ivory font-medium">{resource.businessName}</span> ({resource.businessType})
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-forest-900/90 border border-ivory/10">
                  <span className="text-ivory-dim flex items-center gap-1.5 mb-1">
                    <Package className="w-3.5 h-3.5 text-amber" /> Quantity
                  </span>
                  <span className="text-sm font-semibold text-ivory">
                    {resource.quantity} {resource.unit}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-forest-900/90 border border-ivory/10">
                  <span className="text-ivory-dim flex items-center gap-1.5 mb-1">
                    <Clock className="w-3.5 h-3.5 text-sage" /> Pickup Window
                  </span>
                  <span className="text-sm font-semibold text-ivory">
                    {resource.pickupWindow}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-forest-900/90 border border-ivory/10 col-span-2">
                  <span className="text-ivory-dim flex items-center gap-1.5 mb-1">
                    <MapPin className="w-3.5 h-3.5 text-terracotta-soft" /> Location & Bay
                  </span>
                  <span className="text-ivory">{resource.address}</span>
                </div>
              </div>

              <div className="space-y-2 text-xs text-ivory-muted bg-forest-950/60 p-4 rounded-xl border border-ivory/10">
                <p><strong className="text-ivory">Condition:</strong> {resource.condition}</p>
                <p className="flex items-start gap-1.5">
                  <Thermometer className="w-3.5 h-3.5 text-mutedblue shrink-0 mt-0.5" />
                  <span><strong className="text-ivory">Storage:</strong> {resource.storageCondition}</span>
                </p>
                <p className="flex items-start gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber shrink-0 mt-0.5" />
                  <span><strong className="text-ivory">Use-by / Expiry:</strong> {resource.expiryInfo}</span>
                </p>
                <p className="flex items-start gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-sage shrink-0 mt-0.5" />
                  <span><strong className="text-ivory">Frequency:</strong> {resource.recurring || 'One-time'}</span>
                </p>
                <p><strong className="text-ivory">Instructions:</strong> {resource.instructions}</p>
              </div>

              {/* Resource Impact Estimator Preview */}
              <div className="p-3.5 rounded-xl bg-sage/10 border border-sage/25">
                <div className="flex items-center justify-between text-xs font-mono text-sage mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> RESOURCE IMPACT ESTIMATOR (DEMO)
                  </span>
                  <span>{impact.primaryLabel}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-forest-950/60 rounded-lg py-2">
                    <p className="font-mono text-ivory font-semibold">{impact.wasteKg} kg</p>
                    <p className="text-[10px] text-ivory-muted">Waste Diverted</p>
                  </div>
                  <div className="bg-forest-950/60 rounded-lg py-2">
                    <p className="font-mono text-sage font-semibold">{impact.co2Kg} kg</p>
                    <p className="text-[10px] text-ivory-muted">CO₂e Prevented</p>
                  </div>
                  <div className="bg-forest-950/60 rounded-lg py-2">
                    <p className="font-mono text-mutedblue font-semibold">{impact.waterLiters} L</p>
                    <p className="text-[10px] text-ivory-muted">Water Preserved</p>
                  </div>
                </div>
              </div>

              {/* Transparent Fee Breakdown */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-ivory/10">
                <div className="text-xs">
                  <p className="text-ivory-muted">
                    Business Logistics Fee: <strong className="text-ivory font-mono">{formatINR(fee)}</strong>
                  </p>
                  <p className="text-[11px] text-ivory-dim">
                    Collector receives {formatINR(collectorFee)} • Platform {formatINR(platformFee)} ({rate}%) • NGO pays ₹0
                  </p>
                </div>
                <button
                  onClick={() => {
                    onRequest(resource);
                    onClose();
                  }}
                  disabled={resource.status !== 'Available'}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition ${
                    resource.status === 'Available'
                      ? 'bg-amber text-forest-950 hover:bg-amber-soft'
                      : 'bg-forest-700 text-ivory-muted cursor-not-allowed'
                  }`}
                >
                  {resource.status === 'Available' ? 'Request Collection' : `Status: ${resource.status}`}
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
