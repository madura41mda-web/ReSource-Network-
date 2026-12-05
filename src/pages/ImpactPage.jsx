import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Award, Droplets, Leaf, Recycle, Sparkles, Utensils } from 'lucide-react';
import { AnimatedCounter, RevealSection } from '../components/motion/MotionPrimitives';
import { MONTHLY_ANALYTICS, SUSTAINABILITY_LEADERBOARD } from '../data/mockData';
import { estimateResourceImpact } from '../utils/formatters';

const CATEGORY_BREAKDOWN = [
  { name: 'Surplus Food', value: 46, color: '#F0B43C' },
  { name: 'Fabric & Textile', value: 29, color: '#8FB996' },
  { name: 'Rejected Garments', value: 16, color: '#E0653A' },
  { name: 'Reusable Packaging', value: 9, color: '#7FA6B5' },
];

export default function ImpactPage() {
  const [estCategory, setEstCategory] = useState('Surplus Food');
  const [estQty, setEstQty] = useState(50);

  const estimated = estimateResourceImpact(estCategory, estQty);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10">
      <div>
        <span className="text-xs font-mono uppercase tracking-[0.2em] text-sage">
          ENVIRONMENTAL IMPACT DASHBOARD • SAMPLE DATA
        </span>
        <h1 className="font-display text-3xl sm:text-5xl text-ivory mt-2">
          Measuring every kilogram kept out of landfill.
        </h1>
        <p className="text-sm text-ivory-muted mt-2 max-w-2xl">
          All environmental recovery statistics, CO₂e estimates, and rankings below are
          illustrative frontend demo metrics.
        </p>
      </div>

      {/* 6 Core Impact Counters */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="surface-card rounded-2xl p-4">
          <Utensils className="w-4 h-4 text-amber mb-2" />
          <p className="font-display text-2xl text-ivory">
            <AnimatedCounter value={6420} suffix=" kg" />
          </p>
          <p className="text-xs text-ivory-muted mt-1">Food Recovered</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <Recycle className="w-4 h-4 text-sage mb-2" />
          <p className="font-display text-2xl text-sage">
            <AnimatedCounter value={4820} suffix=" kg" />
          </p>
          <p className="text-xs text-ivory-muted mt-1">Fabric & Textiles</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <Sparkles className="w-4 h-4 text-terracotta-soft mb-2" />
          <p className="font-display text-2xl text-ivory">
            <AnimatedCounter value={2180} />
          </p>
          <p className="text-xs text-ivory-muted mt-1">Garments Shared</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <Award className="w-4 h-4 text-amber mb-2" />
          <p className="font-display text-2xl text-amber">
            <AnimatedCounter value={1284} />
          </p>
          <p className="text-xs text-ivory-muted mt-1">Successful Donations</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <Leaf className="w-4 h-4 text-sage mb-2" />
          <p className="font-display text-2xl text-ivory">
            <AnimatedCounter value={54} />
          </p>
          <p className="text-xs text-ivory-muted mt-1">NGOs Supported</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <Droplets className="w-4 h-4 text-mutedblue mb-2" />
          <p className="font-display text-2xl text-mutedblue">
            <AnimatedCounter value={14820} suffix=" kg" />
          </p>
          <p className="text-xs text-ivory-muted mt-1">Waste Diverted</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 surface-card rounded-3xl p-6">
          <h2 className="font-display text-2xl text-ivory mb-1">
            Monthly Resource Recovery Trajectory (kg • Demo)
          </h2>
          <p className="text-xs text-ivory-muted mb-5">
            Combined food, textile offcuts, and garment redistribution volume
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_ANALYTICS}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(239,232,216,0.08)" />
                <XAxis dataKey="month" stroke="#B5AE9E" fontSize={12} />
                <YAxis stroke="#B5AE9E" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111815',
                    border: '1px solid rgba(239,232,216,0.15)',
                    borderRadius: '12px',
                    color: '#EFE8D8',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="foodKg"
                  name="Food Recovered (kg)"
                  stroke="#F0B43C"
                  fill="#F0B43C"
                  fillOpacity={0.2}
                />
                <Area
                  type="monotone"
                  dataKey="textileKg"
                  name="Textiles Saved (kg)"
                  stroke="#8FB996"
                  fill="#8FB996"
                  fillOpacity={0.22}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 surface-card rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-2xl text-ivory mb-1">Category Split</h2>
            <p className="text-xs text-ivory-muted mb-3">Share of diverted surplus by stream</p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={CATEGORY_BREAKDOWN}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {CATEGORY_BREAKDOWN.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111815',
                    border: '1px solid rgba(239,232,216,0.15)',
                    borderRadius: '12px',
                    color: '#EFE8D8',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 text-xs">
            {CATEGORY_BREAKDOWN.map((c) => (
              <div key={c.name} className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-ivory-muted">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.name}
                </span>
                <span className="font-mono text-ivory">{c.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Resource Impact Estimator + Sustainability Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <RevealSection className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-5">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-amber">
              RESOURCE IMPACT ESTIMATOR (DEMO)
            </span>
            <h3 className="font-display text-2xl text-ivory mt-1">
              Estimate Surplus Diversion Impact
            </h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-ivory-muted mb-1">Resource Category</label>
              <select
                value={estCategory}
                onChange={(e) => setEstCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-forest-950 border border-ivory/15 text-sm text-ivory"
              >
                <option>Surplus Food</option>
                <option>Fabric & Textile</option>
                <option>Rejected Garments</option>
                <option>Reusable Resources</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-ivory-muted">Estimated Quantity</span>
                <span className="font-mono text-amber">{estQty} units/kg</span>
              </div>
              <input
                type="range"
                min="10"
                max="300"
                step="5"
                value={estQty}
                onChange={(e) => setEstQty(Number(e.target.value))}
                className="w-full accent-[#F0B43C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-forest-950/80 border border-ivory/10">
              <p className="font-mono text-lg text-ivory">{estimated.wasteKg} kg</p>
              <p className="text-[10px] text-ivory-muted">Waste Diverted</p>
            </div>
            <div className="p-3 rounded-xl bg-forest-950/80 border border-sage/30">
              <p className="font-mono text-lg text-sage">{estimated.co2Kg} kg</p>
              <p className="text-[10px] text-ivory-muted">CO₂e Saved</p>
            </div>
            <div className="p-3 rounded-xl bg-forest-950/80 border border-mutedblue/30">
              <p className="font-mono text-lg text-mutedblue">{estimated.waterLiters} L</p>
              <p className="text-[10px] text-ivory-muted">Water Saved</p>
            </div>
          </div>
          <p className="text-xs font-mono text-amber text-center">{estimated.primaryLabel}</p>
        </RevealSection>

        {/* Full Sustainability Leaderboard */}
        <RevealSection className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-sage">
              SUSTAINABILITY LEADERBOARD (SAMPLE)
            </span>
            <h3 className="font-display text-2xl text-ivory mt-1">
              Highest Impact Partner Businesses
            </h3>
          </div>

          <div className="space-y-2.5">
            {SUSTAINABILITY_LEADERBOARD.map((row) => (
              <div
                key={row.rank}
                className="p-3.5 rounded-xl bg-forest-950/75 border border-ivory/10 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-amber/15 border border-amber/30 text-amber font-mono text-xs flex items-center justify-center">
                    #{row.rank}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ivory">{row.name}</p>
                    <p className="text-xs text-ivory-muted">
                      {row.category} • {row.tier}
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono text-xs">
                  <p className="text-sage font-semibold">{row.recoveredKg.toLocaleString('en-IN')} kg diverted</p>
                  <p className="text-ivory-dim">{row.co2SavedKg.toLocaleString('en-IN')} kg CO₂e saved</p>
                </div>
              </div>
            ))}
          </div>
        </RevealSection>
      </div>
    </div>
  );
}
