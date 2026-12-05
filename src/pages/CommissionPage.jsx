import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Download, HeartHandshake, IndianRupee, Percent, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MONTHLY_ANALYTICS } from '../data/mockData';
import { buildReceiptText, downloadTextReceipt, formatINR } from '../utils/formatters';

export default function CommissionPage() {
  const { transactions, showToast } = useApp();
  const [collectionFee, setCollectionFee] = useState(200);
  const [commissionRate, setCommissionRate] = useState(20);

  const platformCommission = Math.round((collectionFee * commissionRate) / 100);
  const collectorPayment = collectionFee - platformCommission;
  const collectorSharePct = 100 - commissionRate;

  const totalCollectorPayouts = transactions.reduce((acc, t) => acc + t.collectorPayout, 0);
  const totalPlatformRev = transactions.reduce((acc, t) => acc + t.platformCommission, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10">
      <div>
        <span className="text-xs font-mono uppercase tracking-[0.2em] text-amber">
          TRANSPARENT COMMISSION MODEL • DEMO CALCULATOR
        </span>
        <h1 className="font-display text-3xl sm:text-5xl text-ivory mt-2">
          Incentivized logistics. Free for communities.
        </h1>
        <p className="text-sm text-ivory-muted mt-2 max-w-2xl">
          Businesses cover a small pickup fee in INR (₹). Collectors earn the majority payout,
          ReSource retains a transparent commission to run verification, and{' '}
          <strong className="text-ivory">NGOs receive all donated resources at ₹0 cost.</strong>
        </p>
      </div>

      {/* Interactive Commission Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 surface-card rounded-3xl p-6 md:p-8 space-y-6">
          <h2 className="font-display text-2xl text-ivory">Interactive Fee Calculator</h2>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <label htmlFor="fee-range" className="text-ivory-muted">
                  Business Collection Fee (INR)
                </label>
                <span className="font-mono text-amber font-semibold">
                  {formatINR(collectionFee)}
                </span>
              </div>
              <input
                id="fee-range"
                type="range"
                min="100"
                max="1000"
                step="10"
                value={collectionFee}
                onChange={(e) => setCollectionFee(Number(e.target.value))}
                className="w-full accent-[#F0B43C]"
              />
              <div className="flex justify-between text-[11px] font-mono text-ivory-dim mt-1">
                <span>₹100</span>
                <span>Default ₹200</span>
                <span>₹1,000</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <label htmlFor="rate-range" className="text-ivory-muted">
                  Platform Commission Rate (%)
                </label>
                <span className="font-mono text-sage font-semibold">{commissionRate}%</span>
              </div>
              <input
                id="rate-range"
                type="range"
                min="5"
                max="35"
                step="1"
                value={commissionRate}
                onChange={(e) => setCommissionRate(Number(e.target.value))}
                className="w-full accent-[#8FB996]"
              />
              <div className="flex justify-between text-[11px] font-mono text-ivory-dim mt-1">
                <span>5%</span>
                <span>Standard 20%</span>
                <span>35%</span>
              </div>
            </div>
          </div>

          {/* Animated Breakdown Bar */}
          <div className="space-y-2 pt-2">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-sage">Collector {collectorSharePct}%</span>
              <span className="text-amber">Platform {commissionRate}%</span>
            </div>
            <div className="h-4 rounded-full bg-forest-950 overflow-hidden flex border border-ivory/10">
              <motion.div
                animate={{ width: `${collectorSharePct}%` }}
                transition={{ type: 'spring', stiffness: 200, damping: 25 }}
                className="h-full bg-sage"
              />
              <motion.div
                animate={{ width: `${commissionRate}%` }}
                transition={{ type: 'spring', stiffness: 200, damping: 25 }}
                className="h-full bg-amber"
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-sage/10 border border-sage/25 flex items-start gap-3 text-xs text-ivory-muted">
            <HeartHandshake className="w-5 h-5 text-sage shrink-0 mt-0.5" />
            <p>
              <strong className="text-ivory">Zero Financial Burden on NGOs:</strong> Verified
              orphanages, shelters, and food banks never pay for surplus food, textiles, or delivery.
            </p>
          </div>
        </div>

        {/* Live Output Cards */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="surface-card rounded-2xl p-5 flex flex-col justify-between">
            <span className="text-xs font-mono text-ivory-muted flex items-center gap-1.5">
              <IndianRupee className="w-3.5 h-3.5 text-ivory" /> Business Collection Fee
            </span>
            <p className="font-mono text-4xl text-ivory my-3">{formatINR(collectionFee)}</p>
            <span className="text-xs text-ivory-dim">Paid per pickup run</span>
          </div>

          <div className="surface-card rounded-2xl p-5 border-sage/30 flex flex-col justify-between">
            <span className="text-xs font-mono text-sage flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" /> Collector Payment ({collectorSharePct}%)
            </span>
            <p className="font-mono text-4xl text-sage my-3">{formatINR(collectorPayment)}</p>
            <span className="text-xs text-ivory-dim">Instant demo payout on handover</span>
          </div>

          <div className="surface-card rounded-2xl p-5 border-amber/30 flex flex-col justify-between">
            <span className="text-xs font-mono text-amber flex items-center gap-1.5">
              <Percent className="w-3.5 h-3.5" /> Platform Commission ({commissionRate}%)
            </span>
            <p className="font-mono text-4xl text-amber my-3">{formatINR(platformCommission)}</p>
            <span className="text-xs text-ivory-dim">Supports matching & verification</span>
          </div>

          <div className="surface-card rounded-2xl p-5 flex flex-col justify-between">
            <span className="text-xs font-mono text-mutedblue">NGO Resource Cost</span>
            <p className="font-mono text-4xl text-mutedblue my-3">₹0</p>
            <span className="text-xs text-ivory-dim">100% donated to communities</span>
          </div>
        </div>
      </div>

      {/* Monthly Commission Analytics Chart */}
      <div className="surface-card rounded-3xl p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-sage">
              MONTHLY COMMISSION ANALYTICS (SAMPLE DATA)
            </span>
            <h2 className="font-display text-2xl text-ivory mt-1">
              Collector Payouts vs. Platform Commission (INR ₹)
            </h2>
          </div>
          <div className="flex gap-4 text-xs font-mono">
            <span className="text-sage">Demo Payouts: {formatINR(totalCollectorPayouts)}</span>
            <span className="text-amber">Demo Revenue: {formatINR(totalPlatformRev)}</span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={MONTHLY_ANALYTICS}>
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
              <Bar dataKey="payouts" name="Collector Payouts (₹)" fill="#8FB996" radius={[6, 6, 0, 0]} />
              <Bar dataKey="revenue" name="Platform Commission (₹)" fill="#F0B43C" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Transaction History & Downloadable Receipts */}
      <div className="surface-card rounded-3xl p-6 md:p-8">
        <h2 className="font-display text-2xl text-ivory mb-4">
          Sample Collection Transaction History
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-ivory/10 text-ivory-dim font-mono uppercase">
                <th className="py-3 pr-4">TX ID</th>
                <th className="py-3 pr-4">Resource & Donor</th>
                <th className="py-3 pr-4">Collector</th>
                <th className="py-3 pr-4">Fee</th>
                <th className="py-3 pr-4">Collector (80%)</th>
                <th className="py-3 pr-4">Platform (20%)</th>
                <th className="py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory/10">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-forest-850/60">
                  <td className="py-3.5 pr-4 font-mono text-amber">{tx.id}</td>
                  <td className="py-3.5 pr-4">
                    <p className="text-ivory font-medium">{tx.resourceTitle}</p>
                    <p className="text-ivory-muted">{tx.businessName} → {tx.ngoName}</p>
                  </td>
                  <td className="py-3.5 pr-4 text-ivory-muted">{tx.collectorName}</td>
                  <td className="py-3.5 pr-4 font-mono text-ivory">{formatINR(tx.collectionFee)}</td>
                  <td className="py-3.5 pr-4 font-mono text-sage">{formatINR(tx.collectorPayout)}</td>
                  <td className="py-3.5 pr-4 font-mono text-amber">{formatINR(tx.platformCommission)}</td>
                  <td className="py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        downloadTextReceipt(`${tx.id}-receipt.txt`, buildReceiptText(tx));
                        showToast(`Downloaded sample receipt for ${tx.id}`);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-ivory/15 text-ivory hover:border-amber transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
