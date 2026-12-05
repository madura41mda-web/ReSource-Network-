import React, { useState } from 'react';
import {
  CheckCircle2,
  HeartHandshake,
  Plus,
  QrCode,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import UrgencyBadge from '../common/UrgencyBadge';
import QRVerificationModal from '../modals/QRVerificationModal';

export default function NgoDashboard() {
  const {
    currentUser,
    resources,
    collections,
    ngoRequirements,
    requestCollection,
    verifyCollectionDelivery,
    addNgoRequirement,
    toggleRequirement,
    addReview,
  } = useApp();

  const [qrCol, setQrCol] = useState(null);
  const [reqForm, setReqForm] = useState({
    category: 'Surplus Food',
    neededItem: '',
    quantityNeeded: '',
    urgency: 'Urgent',
  });
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);

  const availableDonations = resources.filter((r) => r.status === 'Available');

  const handlePublishRequirement = (e) => {
    e.preventDefault();
    if (!reqForm.neededItem.trim() || !reqForm.quantityNeeded.trim()) return;
    addNgoRequirement(reqForm);
    setReqForm({ category: 'Surplus Food', neededItem: '', quantityNeeded: '', urgency: 'Urgent' });
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    addReview({
      author: currentUser.orgName,
      role: 'NGO Receiver',
      target: 'Raghavendra Rao (Collector)',
      rating: reviewRating,
      comment: reviewText.trim(),
    });
    setReviewText('');
  };

  return (
    <div className="space-y-6">
      {/* Organization Profile & Verification Status */}
      <div className="surface-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-terracotta/20 border border-terracotta/40 flex items-center justify-center font-display text-2xl text-terracotta-soft">
            {currentUser.avatarInitials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl text-ivory">{currentUser.orgName}</h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sage/15 border border-sage/35 text-sage text-[11px] font-mono">
                <ShieldCheck className="w-3.5 h-3.5" /> Verified NGO (Demo)
              </span>
            </div>
            <p className="text-xs text-ivory-muted mt-1">
              {currentUser.subtitle} • {currentUser.location} • Serving ~420 community members
            </p>
          </div>
        </div>

        <div className="flex gap-6 text-xs">
          <div>
            <span className="text-ivory-dim font-mono block">RESOURCE COST</span>
            <span className="font-mono text-xl text-sage font-semibold">₹0 Always</span>
          </div>
          <div>
            <span className="text-ivory-dim font-mono block">DONATIONS RECEIVED</span>
            <span className="font-mono text-xl text-ivory font-semibold">
              {collections.length + 38}
            </span>
          </div>
        </div>
      </div>

      {/* Resource Requirements & Available Donations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-xl text-ivory flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-terracotta-soft" />
            NGO Resource Requirements
          </h3>

          <form onSubmit={handlePublishRequirement} className="space-y-2.5 p-3.5 rounded-xl bg-forest-950/75 border border-ivory/10">
            <select
              value={reqForm.category}
              onChange={(e) => setReqForm({ ...reqForm, category: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-forest-900 border border-ivory/10 text-xs text-ivory"
            >
              <option>Surplus Food</option>
              <option>Fabric & Textile</option>
              <option>Rejected Garments</option>
              <option>Reusable Resources</option>
            </select>
            <input
              type="text"
              value={reqForm.neededItem}
              onChange={(e) => setReqForm({ ...reqForm, neededItem: e.target.value })}
              placeholder="Requirement title (e.g., Dinner meals for shelter)"
              className="w-full px-3 py-2 rounded-lg bg-forest-900 border border-ivory/10 text-xs text-ivory"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={reqForm.quantityNeeded}
                onChange={(e) => setReqForm({ ...reqForm, quantityNeeded: e.target.value })}
                placeholder="Qty (e.g., 40 boxes)"
                className="flex-1 px-3 py-2 rounded-lg bg-forest-900 border border-ivory/10 text-xs text-ivory"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-amber text-forest-950 font-semibold text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {ngoRequirements.map((req) => (
              <div
                key={req.id}
                className="p-3 rounded-xl bg-forest-950/75 border border-ivory/10 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-semibold text-ivory">{req.neededItem}</p>
                  <p className="text-[11px] text-ivory-muted">
                    {req.category} • {req.quantityNeeded}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleRequirement(req.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono border ${
                    req.active
                      ? 'bg-sage/15 border-sage/35 text-sage'
                      : 'bg-forest-900 border-ivory/15 text-ivory-dim'
                  }`}
                >
                  {req.active ? 'Active' : 'Fulfilled'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Available Donations to Request */}
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-xl text-ivory">
            Available Surplus Donations (₹0 Cost to NGO)
          </h3>
          <div className="space-y-3">
            {availableDonations.map((res) => (
              <div
                key={res.id}
                className="p-4 rounded-xl bg-forest-950/80 border border-ivory/10 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <UrgencyBadge level={res.urgency} />
                    <span className="text-xs font-mono text-amber">{res.category}</span>
                  </div>
                  <p className="text-sm font-semibold text-ivory">{res.title}</p>
                  <p className="text-xs text-ivory-muted">
                    {res.businessName} • {res.quantity} {res.unit} • {res.location}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => requestCollection(res, currentUser.orgName)}
                  className="px-4 py-2 rounded-xl bg-sage text-forest-950 font-semibold text-xs hover:bg-sage-soft transition"
                >
                  Request Resources
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Incoming Deliveries & Confirmation + Feedback */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-xl text-ivory">
            Incoming Deliveries & Donation History
          </h3>
          <div className="space-y-3">
            {collections.map((col) => (
              <div
                key={col.id}
                className="p-4 rounded-xl bg-forest-950/80 border border-ivory/10 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-mono text-amber">
                    {col.id} • {col.status}
                  </p>
                  <p className="text-sm font-semibold text-ivory">{col.resourceTitle}</p>
                  <p className="text-xs text-ivory-muted">
                    From {col.businessName} via {col.collectorName}
                  </p>
                </div>

                {col.status === 'Verified' ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-sage">
                    <CheckCircle2 className="w-4 h-4" /> Confirmed Received
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setQrCol(col)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber text-forest-950 font-semibold text-xs"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    Confirm Delivery
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleReviewSubmit} className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-3">
          <h3 className="font-display text-xl text-ivory flex items-center gap-2">
            <Star className="w-5 h-5 text-amber" /> Rate Collector / Delivery
          </h3>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setReviewRating(num)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-mono ${
                  reviewRating >= num
                    ? 'bg-amber/20 border-amber text-amber'
                    : 'border-ivory/15 text-ivory-dim'
                }`}
              >
                {num}★
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder="Share feedback on packaging hygiene and delivery punctuality..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-xs text-ivory"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-amber text-forest-950 font-semibold text-xs"
          >
            Submit Demo Review
          </button>
        </form>
      </div>

      <QRVerificationModal
        open={Boolean(qrCol)}
        onClose={() => setQrCol(null)}
        collection={qrCol}
        onVerify={verifyCollectionDelivery}
      />
    </div>
  );
}
