import React, { useState } from 'react';
import { MapPin, QrCode, Star, Truck, Wallet, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../utils/formatters';
import UrgencyBadge from '../common/UrgencyBadge';
import QRVerificationModal from '../modals/QRVerificationModal';

const COLLECTOR_STEPS = ['Available', 'Accepted', 'Picked Up', 'Delivered'];

export default function CollectorDashboard() {
  const {
    resources,
    collections,
    reviews,
    requestCollection,
    updateCollectorStep,
    verifyCollectionDelivery,
  } = useApp();
  const [qrTarget, setQrTarget] = useState(null);

  const availableOpportunities = resources.filter((r) => r.status === 'Available');
  const totalEarnings = collections.reduce((sum, c) => sum + c.collectorPayout, 0);
  const completedDeliveries = collections.filter(
    (c) => c.collectorStep === 'Delivered' || c.status === 'Verified'
  );

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-mono uppercase text-ivory-dim">Nearby Pickups</p>
          <p className="font-display text-3xl text-amber mt-1">{availableOpportunities.length}</p>
          <p className="text-xs text-ivory-muted mt-1">Within 12 km sample radius</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-mono uppercase text-ivory-dim">Collector Earnings (80%)</p>
          <p className="font-mono text-3xl text-sage mt-1">{formatINR(totalEarnings)}</p>
          <p className="text-xs text-ivory-muted mt-1">Demo payout wallet</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-mono uppercase text-ivory-dim">Completed Runs</p>
          <p className="font-display text-3xl text-ivory mt-1">{completedDeliveries.length + 146}</p>
          <p className="text-xs text-sage mt-1">99.1% on-time demo rate</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-mono uppercase text-ivory-dim">Collector Rating</p>
          <p className="font-mono text-3xl text-amber mt-1">4.92 ★</p>
          <p className="text-xs text-ivory-muted mt-1">{reviews.length} recent reviews</p>
        </div>
      </div>

      {/* Active Assigned Runs with Status Pipeline: Available -> Accepted -> Picked Up -> Delivered */}
      <div className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-sage">
              ACTIVE COLLECTION WORKFLOW
            </span>
            <h2 className="font-display text-2xl text-ivory mt-1">
              Update Status: Available → Accepted → Picked Up → Delivered
            </h2>
          </div>
        </div>

        <div className="space-y-4">
          {collections.map((col) => (
            <div
              key={col.id}
              className="p-4 sm:p-5 rounded-2xl bg-forest-950/80 border border-ivory/10 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-amber">{col.id}</span>
                    <span className="text-ivory-dim">•</span>
                    <span className="text-sage">{col.distanceKm} km route</span>
                    <span className="text-ivory-dim">•</span>
                    <span className="text-ivory-muted">{col.quantityLabel}</span>
                  </div>
                  <h3 className="font-display text-xl text-ivory">{col.resourceTitle}</h3>
                  <p className="text-xs text-ivory-muted">
                    Pickup: <strong className="text-ivory">{col.businessName}</strong> ({col.pickupLocation}) → Delivery:{' '}
                    <strong className="text-ivory">{col.ngoName}</strong> ({col.deliveryLocation})
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-mono text-lg text-sage font-semibold">
                    +{formatINR(col.collectorPayout)}
                  </p>
                  <p className="text-[11px] text-ivory-dim font-mono">
                    Fee {formatINR(col.collectionFee)} • {col.commissionRate}% platform
                  </p>
                </div>
              </div>

              {/* Interactive Status Stepper */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-ivory/10">
                <div className="flex flex-wrap gap-2">
                  {COLLECTOR_STEPS.map((step) => {
                    const active = col.collectorStep === step;
                    return (
                      <button
                        key={step}
                        type="button"
                        onClick={() => updateCollectorStep(col.id, step)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition ${
                          active
                            ? 'bg-sage text-forest-950 border-sage font-semibold'
                            : 'bg-forest-900 border-ivory/15 text-ivory-muted hover:text-ivory'
                        }`}
                      >
                        {step}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setQrTarget(col)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-amber/40 text-amber text-xs hover:bg-amber/10 transition"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  {col.status === 'Verified' ? 'Verified ✓' : 'QR / OTP Handover'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Nearby Available Opportunities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-xl text-ivory flex items-center gap-2">
            <Truck className="w-5 h-5 text-amber" /> Nearby Available Pickup Requests
          </h3>
          {availableOpportunities.length === 0 ? (
            <p className="text-sm text-ivory-muted">All sample listings currently have assigned runs.</p>
          ) : (
            <div className="space-y-3">
              {availableOpportunities.map((res) => {
                const payout = Math.round(res.collectionFee * 0.8);
                return (
                  <div
                    key={res.id}
                    className="p-4 rounded-xl bg-forest-950/75 border border-ivory/10 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <UrgencyBadge level={res.urgency} />
                        <span className="text-xs font-mono text-ivory-muted">
                          <MapPin className="w-3 h-3 inline mr-1 text-sage" />
                          {res.location} ({res.distanceKm} km)
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-ivory">{res.title}</p>
                      <p className="text-xs text-ivory-muted">
                        {res.businessName} • {res.quantity} {res.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-mono text-sm text-sage font-semibold">
                          Earn {formatINR(payout)}
                        </p>
                        <p className="text-[10px] font-mono text-ivory-dim">80% of {formatINR(res.collectionFee)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => requestCollection(res)}
                        className="px-4 py-2 rounded-xl bg-amber text-forest-950 font-semibold text-xs hover:bg-amber-soft transition"
                      >
                        Accept Collection
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Earnings Breakdown & Reviews */}
        <div className="lg:col-span-5 space-y-6">
          <div className="surface-card rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl text-ivory flex items-center gap-2">
              <Wallet className="w-5 h-5 text-sage" /> Commission Breakdown
            </h3>
            <p className="text-xs text-ivory-muted">
              Every completed pickup settles 80% directly to your collector ledger and 20% to ReSource platform verification.
            </p>
            <div className="p-3.5 rounded-xl bg-forest-950/80 border border-ivory/10 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ivory-muted">Gross Business Fees</span>
                <span className="font-mono text-ivory">
                  {formatINR(collections.reduce((s, c) => s + c.collectionFee, 0))}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ivory-muted">Platform Commission (20%)</span>
                <span className="font-mono text-amber">
                  -{formatINR(collections.reduce((s, c) => s + c.platformCommission, 0))}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-ivory/10 font-semibold">
                <span className="text-sage">Net Collector Earnings</span>
                <span className="font-mono text-sage">{formatINR(totalEarnings)}</span>
              </div>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl text-ivory flex items-center gap-2">
              <Star className="w-5 h-5 text-amber" /> Ratings & Reviews
            </h3>
            {reviews.slice(0, 3).map((rev) => (
              <div key={rev.id} className="p-3 rounded-xl bg-forest-950/70 border border-ivory/10 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="font-medium text-ivory">{rev.author}</span>
                  <span className="text-amber font-mono">{'★'.repeat(rev.rating)}</span>
                </div>
                <p className="text-ivory-muted">{rev.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <QRVerificationModal
        open={Boolean(qrTarget)}
        onClose={() => setQrTarget(null)}
        collection={qrTarget}
        onVerify={verifyCollectionDelivery}
      />
    </div>
  );
}
