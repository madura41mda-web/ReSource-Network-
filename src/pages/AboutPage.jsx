import React, { useState } from 'react';
import { CheckCircle2, Globe2, HeartHandshake, Leaf, Send, Truck } from 'lucide-react';
import { RevealSection } from '../components/motion/MotionPrimitives';
import { useApp } from '../context/AppContext';

export default function AboutPage() {
  const { showToast } = useApp();
  const [form, setForm] = useState({ name: '', email: '', orgType: 'Business / Donor', message: '' });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = 'Please enter a valid email address.';
    if (form.message.trim().length < 10)
      next.message = 'Please enter a message of at least 10 characters.';

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setErrors({});
    setSubmitted(true);
    showToast('Demo inquiry recorded locally (no email server connected).', 'sage');
    setForm({ name: '', email: '', orgType: 'Business / Donor', message: '' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-12">
      {/* Editorial Story */}
      <RevealSection className="max-w-3xl space-y-4">
        <span className="text-xs font-mono uppercase tracking-[0.2em] text-amber">
          ABOUT RESOURCE
        </span>
        <h1 className="font-display text-3xl sm:text-5xl text-ivory leading-tight">
          Turning logistical friction into circular community value.
        </h1>
        <p className="text-base text-ivory-muted leading-relaxed">
          Every day, restaurants, bakeries, textile mills, and apparel retailers discard usable
          food, clean cotton offcuts, and unworn garments—not out of indifference, but because
          coordinating transport, sorting, and NGO drop-offs takes time and staff they cannot spare.
        </p>
      </RevealSection>

      {/* Problem / Solution / Mission / Network */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="surface-card rounded-2xl p-6 space-y-2.5">
          <span className="text-xs font-mono text-terracotta-soft">01 • THE PROBLEM</span>
          <h2 className="font-display text-2xl text-ivory">Why usable surplus gets discarded</h2>
          <p className="text-sm text-ivory-muted leading-relaxed">
            Businesses face labour constraints, unpredictable pickup schedules, and transport expenses
            when trying to donate. Meanwhile, nearby shelters and NGOs lack visibility into what is
            available just a few kilometres away.
          </p>
        </div>

        <div className="surface-card rounded-2xl p-6 space-y-2.5">
          <span className="text-xs font-mono text-sage">02 • OUR SOLUTION</span>
          <h2 className="font-display text-2xl text-ivory">Commission-powered recovery logistics</h2>
          <p className="text-sm text-ivory-muted leading-relaxed">
            ReSource matches surplus listings with verified NGO requirements and dispatches local
            collectors who earn 80% of a transparent pickup fee—keeping NGO resource costs at ₹0.
          </p>
        </div>

        <div className="surface-card rounded-2xl p-6 space-y-2.5">
          <span className="text-xs font-mono text-amber inline-flex items-center gap-1.5">
            <Leaf className="w-3.5 h-3.5" /> 03 • OUR MISSION
          </span>
          <h2 className="font-display text-2xl text-ivory">Zero usable waste by design</h2>
          <p className="text-sm text-ivory-muted leading-relaxed">
            Make surplus donation as effortless as calling a courier, with digital donation
            certificates, ESG diversion metrics, and verifiable handover records.
          </p>
        </div>

        <div className="surface-card rounded-2xl p-6 space-y-2.5">
          <span className="text-xs font-mono text-mutedblue inline-flex items-center gap-1.5">
            <Globe2 className="w-3.5 h-3.5" /> 04 • OUR NETWORK
          </span>
          <h2 className="font-display text-2xl text-ivory">Four interconnected stakeholders</h2>
          <p className="text-sm text-ivory-muted leading-relaxed">
            Donor businesses, EV logistics collectors, verified NGOs/orphanages, and platform ops
            administrators operate in one transparent loop.
          </p>
        </div>
      </div>

      {/* Why Businesses Should Participate + Contact Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 surface-card rounded-3xl p-6 sm:p-7 space-y-4">
          <span className="text-xs font-mono uppercase tracking-wider text-amber">
            WHY BUSINESSES PARTICIPATE
          </span>
          <h2 className="font-display text-2xl text-ivory">Built for busy operations teams</h2>
          <ul className="space-y-3 text-sm text-ivory-muted">
            <li className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-sage shrink-0 mt-1" />
              <span>On-demand or repeat scheduled pickups without assigning your own staff.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-amber shrink-0 mt-1" />
              <span>Instant digital donation certificates and measurable ESG waste-diversion logs.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <HeartHandshake className="w-4 h-4 text-terracotta-soft shrink-0 mt-1" />
              <span>Direct community goodwill with verified shelters, kitchens, and skill trusts.</span>
            </li>
          </ul>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 surface-card rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-ivory">Contact Demo Team</h2>
            <span className="text-[11px] font-mono text-ivory-dim">Frontend Validated Form</span>
          </div>

          {submitted && (
            <div className="p-4 rounded-xl bg-sage/15 border border-sage/35 text-xs text-sage flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Message captured in frontend demo mode. Thank you for exploring ReSource!</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ivory-muted mb-1">Full Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ananya Deshmukh"
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              />
              {errors.name && <p className="text-xs text-terracotta-soft mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs text-ivory-muted mb-1">Work Email *</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@organization.org"
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
              />
              {errors.email && <p className="text-xs text-terracotta-soft mt-1">{errors.email}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs text-ivory-muted mb-1">Participant Type</label>
            <select
              value={form.orgType}
              onChange={(e) => setForm({ ...form, orgType: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
            >
              <option>Business / Donor</option>
              <option>Logistics Collector</option>
              <option>NGO / Orphanage / Shelter</option>
              <option>CSR / Municipal Partner</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-ivory-muted mb-1">Message *</label>
            <textarea
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Tell us about your surplus streams, NGO needs, or logistics fleet..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory focus:outline-none focus:border-amber"
            />
            {errors.message && <p className="text-xs text-terracotta-soft mt-1">{errors.message}</p>}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber text-forest-950 font-semibold text-sm hover:bg-amber-soft transition"
          >
            <Send className="w-4 h-4" />
            Send Demo Message
          </button>
        </form>
      </div>
    </div>
  );
}
