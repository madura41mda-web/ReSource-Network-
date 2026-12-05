import React, { useState } from 'react';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  ImagePlus,
  Leaf,
  PackagePlus,
  Truck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LOCATIONS, SUSTAINABILITY_LEADERBOARD } from '../../data/mockData';
import { formatINR } from '../../utils/formatters';
import UrgencyBadge from '../common/UrgencyBadge';
import DonationCertificateModal from '../modals/DonationCertificateModal';

const PRESET_IMAGES = [
  {
    label: 'Meals',
    url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Textiles',
    url: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Garments',
    url: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&q=80',
  },
];

export default function BusinessDashboard({ activeSection }) {
  const { resources, collections, schedules, addResource, toggleSchedule } = useApp();
  const [certCollection, setCertCollection] = useState(null);

  const [form, setForm] = useState({
    title: '',
    category: 'Surplus Food',
    description: '',
    quantity: '',
    unit: 'meal boxes',
    location: 'Indiranagar',
    address: '100 Feet Road, Indiranagar, Bengaluru',
    pickupTime: 'Today, 9:00 PM – 10:30 PM',
    expiryInfo: 'Best consumed within 4 hours',
    storageCondition: 'Insulated steel containers at 65°C',
    instructions: 'Use rear kitchen service bay.',
    collectionFee: 200,
    urgency: 'Urgent',
    recurring: 'One-time',
    imagePreview: PRESET_IMAGES[0].url,
  });
  const [errors, setErrors] = useState({});

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, imagePreview: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Resource name is required.';
    if (!form.description.trim()) nextErrors.description = 'Description is required.';
    if (!form.quantity || Number(form.quantity) <= 0)
      nextErrors.quantity = 'Enter a valid quantity.';
    if (!form.address.trim()) nextErrors.address = 'Pickup address is required.';
    if (!form.pickupTime.trim()) nextErrors.pickupTime = 'Pickup time is required.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    addResource(form);
    setErrors({});
    setForm((prev) => ({ ...prev, title: '', description: '', quantity: '' }));
  };

  const myListings = resources.slice(0, 6);
  const completedCount = collections.filter((c) => c.status === 'Verified').length;

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-mono uppercase text-ivory-dim">Uploaded Listings</p>
          <p className="font-display text-3xl text-ivory mt-1">{resources.length}</p>
          <p className="text-xs text-sage mt-1">Active in marketplace</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-mono uppercase text-ivory-dim">Collection Requests</p>
          <p className="font-display text-3xl text-amber mt-1">{collections.length}</p>
          <p className="text-xs text-ivory-muted mt-1">{completedCount} verified handovers</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-mono uppercase text-ivory-dim">Avg Logistics Fee</p>
          <p className="font-mono text-3xl text-ivory mt-1">₹200</p>
          <p className="text-xs text-ivory-muted mt-1">80% collector • 20% fee</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-mono uppercase text-ivory-dim">Impact Summary (Demo)</p>
          <p className="font-display text-3xl text-sage mt-1">3,190 kg</p>
          <p className="text-xs text-ivory-muted mt-1">8,932 kg CO₂e prevented</p>
        </div>
      </div>

      {/* Add Surplus Resource Form */}
      {(activeSection === 'overview' || activeSection === 'add') && (
        <form onSubmit={handleSubmit} className="surface-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-amber inline-flex items-center gap-1.5">
                <PackagePlus className="w-3.5 h-3.5" /> ADD SURPLUS RESOURCE (FRONTEND DEMO)
              </span>
              <h2 className="font-display text-2xl text-ivory mt-1">List New Surplus Batch</h2>
            </div>
            <span className="text-xs font-mono text-ivory-muted">
              Saves locally & appears in Marketplace
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs text-ivory-muted mb-1">Resource Name *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Fresh Vegetable Biryani & Dal (25 Boxes)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              />
              {errors.title && <p className="text-xs text-terracotta-soft mt-1">{errors.title}</p>}
            </div>

            <div>
              <label className="block text-xs text-ivory-muted mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              >
                <option>Surplus Food</option>
                <option>Fabric & Textile</option>
                <option>Rejected Garments</option>
                <option>Reusable Resources</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs text-ivory-muted mb-1">Description & Condition *</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe freshness, packaging, material grade, or quality status..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              />
              {errors.description && (
                <p className="text-xs text-terracotta-soft mt-1">{errors.description}</p>
              )}
            </div>

            <div>
              <label className="block text-xs text-ivory-muted mb-1">Quantity *</label>
              <input
                type="number"
                min="1"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                placeholder="30"
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              />
              {errors.quantity && (
                <p className="text-xs text-terracotta-soft mt-1">{errors.quantity}</p>
              )}
            </div>

            <div>
              <label className="block text-xs text-ivory-muted mb-1">Unit</label>
              <input
                type="text"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="meal boxes / kg / garments"
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              />
            </div>

            <div>
              <label className="block text-xs text-ivory-muted mb-1">Area / Location</label>
              <select
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              >
                {LOCATIONS.filter((l) => l !== 'All Locations').map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs text-ivory-muted mb-1">Pickup Address *</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              />
              {errors.address && (
                <p className="text-xs text-terracotta-soft mt-1">{errors.address}</p>
              )}
            </div>

            <div>
              <label className="block text-xs text-ivory-muted mb-1">Available Pickup Time *</label>
              <input
                type="text"
                value={form.pickupTime}
                onChange={(e) => setForm({ ...form, pickupTime: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              />
            </div>

            <div>
              <label className="block text-xs text-ivory-muted mb-1">Expiry / Use-by Info</label>
              <input
                type="text"
                value={form.expiryInfo}
                onChange={(e) => setForm({ ...form, expiryInfo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              />
            </div>

            <div>
              <label className="block text-xs text-ivory-muted mb-1">
                Storage Conditions (Food / Material)
              </label>
              <input
                type="text"
                value={form.storageCondition}
                onChange={(e) => setForm({ ...form, storageCondition: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              />
            </div>

            <div>
              <label className="block text-xs text-ivory-muted mb-1">Repeat Collection Schedule</label>
              <select
                value={form.recurring}
                onChange={(e) => setForm({ ...form, recurring: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              >
                <option>One-time</option>
                <option>Daily • 9:30 PM</option>
                <option>Mon, Wed, Fri • 8:00 PM</option>
                <option>Weekly • Tuesday 11:00 AM</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs text-ivory-muted mb-1">
                Special Collection Instructions
              </label>
              <input
                type="text"
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              />
            </div>

            <div>
              <label className="block text-xs text-ivory-muted mb-1">
                Collection Fee (INR ₹) — 20% fee
              </label>
              <input
                type="number"
                min="100"
                step="10"
                value={form.collectionFee}
                onChange={(e) => setForm({ ...form, collectionFee: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm font-mono text-ivory focus:outline-none focus:border-amber"
              />
            </div>
          </div>

          {/* Image Upload Preview */}
          <div className="p-4 rounded-xl bg-forest-950/70 border border-ivory/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={form.imagePreview}
                alt="Surplus preview"
                className="w-16 h-16 rounded-xl object-cover border border-ivory/15"
              />
              <div>
                <p className="text-xs font-medium text-ivory">Image Preview</p>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber/35 text-xs text-amber hover:bg-amber/10 transition">
                    <ImagePlus className="w-3.5 h-3.5" />
                    Upload Photo
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                  {PRESET_IMAGES.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setForm({ ...form, imagePreview: p.url })}
                      className="px-2.5 py-1.5 rounded-lg border border-ivory/10 text-[11px] text-ivory-muted hover:text-ivory"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-amber text-forest-950 font-semibold text-sm hover:bg-amber-soft transition"
            >
              Publish Surplus Listing
            </button>
          </div>
        </form>
      )}

      {/* Active Requests, Collector Info & Digital Certificates */}
      {(activeSection === 'overview' || activeSection === 'collections') && (
        <div className="surface-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-xl text-ivory">
            Active Requests, History & Digital Certificates
          </h3>
          <div className="space-y-3">
            {collections.map((col) => (
              <div
                key={col.id}
                className="p-4 rounded-xl bg-forest-950/80 border border-ivory/10 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-amber">{col.id}</span>
                    <span className="text-ivory-dim">•</span>
                    <span className="text-sage">{col.status}</span>
                  </div>
                  <p className="text-sm font-semibold text-ivory">{col.resourceTitle}</p>
                  <p className="text-xs text-ivory-muted flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-sage" />
                    Assigned Collector: <strong className="text-ivory">{col.collectorName}</strong> →{' '}
                    {col.ngoName}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="text-right text-xs">
                    <p className="font-mono text-ivory">{formatINR(col.collectionFee)} fee</p>
                    <p className="text-[11px] text-ivory-dim">
                      {formatINR(col.collectorPayout)} collector • {formatINR(col.platformCommission)} comm.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCertCollection(col)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber/35 text-xs text-amber hover:bg-amber/10 transition"
                  >
                    <Award className="w-3.5 h-3.5" />
                    Certificate
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Uploaded Listings & Repeat Schedules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-xl text-ivory">Your Surplus Listings</h3>
          <div className="space-y-2.5">
            {myListings.map((res) => (
              <div
                key={res.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-forest-950/75 border border-ivory/10"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ivory truncate">{res.title}</p>
                  <p className="text-xs text-ivory-muted">
                    {res.quantity} {res.unit} • {res.pickupWindow}
                  </p>
                </div>
                <UrgencyBadge level={res.urgency} />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Repeat Collection Schedules */}
          <div className="surface-card rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl text-ivory flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-sage" />
              Repeat Collection Schedules
            </h3>
            {schedules.map((sch) => (
              <div
                key={sch.id}
                className="p-3 rounded-xl bg-forest-950/75 border border-ivory/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ivory truncate">{sch.resourceTitle}</p>
                  <p className="text-[11px] font-mono text-ivory-muted">{sch.frequency}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSchedule(sch.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
                    sch.active
                      ? 'bg-sage/15 border-sage/35 text-sage'
                      : 'bg-forest-900 border-ivory/15 text-ivory-dim'
                  }`}
                >
                  {sch.active ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>

          {/* Mini Leaderboard */}
          <div className="surface-card rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-lg text-ivory flex items-center gap-2">
              <Leaf className="w-4 h-4 text-amber" /> Sustainability Rank (Sample)
            </h3>
            {SUSTAINABILITY_LEADERBOARD.slice(0, 3).map((item) => (
              <div key={item.rank} className="flex items-center justify-between text-xs">
                <span className="text-ivory-muted">
                  <strong className="text-amber font-mono">#{item.rank}</strong> {item.name}
                </span>
                <span className="font-mono text-sage inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> {item.recoveredKg} kg
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DonationCertificateModal
        open={Boolean(certCollection)}
        onClose={() => setCertCollection(null)}
        collection={certCollection}
      />
    </div>
  );
}
