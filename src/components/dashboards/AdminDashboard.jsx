import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { AlertTriangle, Check, ShieldCheck, Users, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MONTHLY_ANALYTICS } from '../../data/mockData';
import { formatINR } from '../../utils/formatters';

const DEMO_DIRECTORY = [
  { id: 'U-101', name: 'Spice & Hearth Bistro', role: 'Business', city: 'Indiranagar', status: 'Active' },
  { id: 'U-102', name: 'Kaveri Looms & Textiles', role: 'Business', city: 'Peenya', status: 'Active' },
  { id: 'U-201', name: 'Raghavendra Rao (EV Fleet)', role: 'Collector', city: 'Koramangala', status: 'Active' },
  { id: 'U-301', name: 'Asha Kiran Foundation', role: 'NGO', city: 'HSR Layout', status: 'Active' },
  { id: 'U-302', name: 'Sneha Sadan Home', role: 'NGO', city: 'BTM Layout', status: 'Active' },
];

export default function AdminDashboard() {
  const {
    collections,
    transactions,
    verifications,
    disputes,
    handleVerificationDecision,
    resolveDispute,
  } = useApp();

  const [users, setUsers] = useState(DEMO_DIRECTORY);
  const [roleFilter, setRoleFilter] = useState('All');

  const commissionTotal = transactions.reduce((s, t) => s + t.platformCommission, 0);
  const activeCollections = collections.filter((c) => c.status !== 'Verified').length;
  const completedCollections = collections.filter((c) => c.status === 'Verified').length;

  const filteredUsers = users.filter((u) => roleFilter === 'All' || u.role === roleFilter);

  const toggleUserStatus = (id) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id ? { ...u, status: u.status === 'Active' ? 'Paused (Demo)' : 'Active' } : u
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* 6 Required Admin KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[10px] font-mono uppercase text-ivory-dim">Businesses</p>
          <p className="font-display text-2xl text-ivory mt-1">42</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[10px] font-mono uppercase text-ivory-dim">Collectors</p>
          <p className="font-display text-2xl text-sage mt-1">64</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[10px] font-mono uppercase text-ivory-dim">Registered NGOs</p>
          <p className="font-display text-2xl text-terracotta-soft mt-1">54</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[10px] font-mono uppercase text-ivory-dim">Active Runs</p>
          <p className="font-display text-2xl text-amber mt-1">{activeCollections}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[10px] font-mono uppercase text-ivory-dim">Completed</p>
          <p className="font-display text-2xl text-ivory mt-1">{completedCollections + 1283}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[10px] font-mono uppercase text-ivory-dim">Commission Rev</p>
          <p className="font-mono text-2xl text-amber mt-1">{formatINR(commissionTotal + 198000)}</p>
        </div>
      </div>

      {/* Analytics Chart */}
      <div className="surface-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-sage">
              PLATFORM RECOVERY & COMMISSION ANALYTICS (DEMO)
            </span>
            <h2 className="font-display text-2xl text-ivory mt-1">
              6-Month Commission Revenue Trend (INR ₹)
            </h2>
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={MONTHLY_ANALYTICS}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F0B43C" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#F0B43C" stopOpacity={0} />
                </linearGradient>
              </defs>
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
                dataKey="revenue"
                name="Platform Commission (₹)"
                stroke="#F0B43C"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#revGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pending Verification Requests + Dispute Management */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 surface-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-xl text-ivory flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-sage" /> Pending Verification Requests
          </h3>
          <div className="space-y-3">
            {verifications.map((ver) => (
              <div
                key={ver.id}
                className="p-4 rounded-xl bg-forest-950/75 border border-ivory/10 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-mono text-amber">
                    {ver.id} • {ver.role} • {ver.submitted}
                  </p>
                  <p className="text-sm font-semibold text-ivory">{ver.orgName}</p>
                  <p className="text-xs text-ivory-muted">{ver.docs}</p>
                </div>
                {ver.status === 'Pending' ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleVerificationDecision(ver.id, 'Approved')}
                      className="p-2 rounded-lg bg-sage text-forest-950 hover:bg-sage-soft transition"
                      title="Approve"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerificationDecision(ver.id, 'Rejected')}
                      className="p-2 rounded-lg border border-terracotta/40 text-terracotta-soft hover:bg-terracotta/15 transition"
                      title="Reject"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <span className="text-xs font-mono text-sage">{ver.status}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Dispute Management */}
        <div className="lg:col-span-6 surface-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-xl text-ivory flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-terracotta-soft" /> Dispute Management
          </h3>
          <div className="space-y-3">
            {disputes.map((dsp) => (
              <div
                key={dsp.id}
                className="p-4 rounded-xl bg-forest-950/75 border border-ivory/10 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-amber">
                    {dsp.id} ({dsp.collectionId})
                  </span>
                  <span className="text-terracotta-soft">{dsp.status}</span>
                </div>
                <p className="text-sm font-medium text-ivory">{dsp.parties}</p>
                <p className="text-xs text-ivory-muted">{dsp.issue}</p>
                {dsp.status !== 'Resolved (Demo)' && (
                  <button
                    type="button"
                    onClick={() => resolveDispute(dsp.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-sage/15 border border-sage/35 text-sage text-xs font-mono hover:bg-sage/25 transition"
                  >
                    Mark Resolved (Demo)
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* User Management & Collection Management */}
      <div className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-xl text-ivory flex items-center gap-2">
            <Users className="w-5 h-5 text-mutedblue" /> User & Network Management (Demo)
          </h3>
          <div className="flex gap-1.5">
            {['All', 'Business', 'Collector', 'NGO'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1 rounded-lg text-xs font-mono ${
                  roleFilter === r
                    ? 'bg-amber text-forest-950 font-semibold'
                    : 'bg-forest-950 text-ivory-muted border border-ivory/10'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-ivory/10 text-ivory-dim font-mono uppercase">
                <th className="py-2.5 pr-4">ID</th>
                <th className="py-2.5 pr-4">Organization</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Hub</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory/10">
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-mono text-amber">{u.id}</td>
                  <td className="py-3 pr-4 text-ivory font-medium">{u.name}</td>
                  <td className="py-3 pr-4 text-ivory-muted">{u.role}</td>
                  <td className="py-3 pr-4 text-ivory-muted">{u.city}</td>
                  <td className="py-3 pr-4 font-mono text-sage">{u.status}</td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleUserStatus(u.id)}
                      className="px-3 py-1 rounded-lg border border-ivory/15 text-ivory-muted hover:text-ivory"
                    >
                      Toggle Status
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
