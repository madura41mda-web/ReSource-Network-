import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Building2,
  HeartHandshake,
  Menu,
  ShieldCheck,
  Truck,
  X,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import BusinessDashboard from '../components/dashboards/BusinessDashboard';
import CollectorDashboard from '../components/dashboards/CollectorDashboard';
import NgoDashboard from '../components/dashboards/NgoDashboard';
import AdminDashboard from '../components/dashboards/AdminDashboard';

const ROLES = [
  { id: 'business', label: 'Business / Donor', icon: Building2 },
  { id: 'collector', label: 'Collector Fleet', icon: Truck },
  { id: 'ngo', label: 'NGO / Receiver', icon: HeartHandshake },
  { id: 'admin', label: 'Admin Ops', icon: ShieldCheck },
];

export default function DashboardPage() {
  const { role: paramRole } = useParams();
  const navigate = useNavigate();
  const { role, setRole, currentUser, resetDemoData } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [businessTab, setBusinessTab] = useState('overview');

  useEffect(() => {
    if (paramRole && ['business', 'collector', 'ngo', 'admin'].includes(paramRole)) {
      if (paramRole !== role) setRole(paramRole);
    }
  }, [paramRole]);

  const handleRoleSwitch = (nextRole) => {
    setRole(nextRole);
    navigate(`/dashboard/${nextRole}`);
    setSidebarOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
      {/* Top Role Switcher & Workspace Header */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl border border-ivory/15 text-ivory"
            aria-label="Toggle dashboard sidebar"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber">
              ROLE-BASED DEMO WORKSPACE • NO REAL AUTH
            </span>
            <h1 className="font-display text-2xl sm:text-3xl text-ivory">
              {currentUser.orgName}
            </h1>
            <p className="text-xs text-ivory-muted">
              Signed in as <strong className="text-ivory">{currentUser.name}</strong> ({currentUser.subtitle})
            </p>
          </div>
        </div>

        {/* Role Switcher Tabs */}
        <div className="flex flex-wrap gap-1.5 bg-forest-950/90 p-1.5 rounded-xl border border-ivory/10">
          {ROLES.map((r) => {
            const Icon = r.icon;
            const active = role === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleRoleSwitch(r.id)}
                className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  active ? 'text-forest-950' : 'text-ivory-muted hover:text-ivory'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dashboardRolePill"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-lg bg-amber"
                  />
                )}
                <Icon className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">{r.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapsible Sidebar + Dashboard Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside
          className={`lg:col-span-3 surface-card rounded-2xl p-4 space-y-4 ${
            sidebarOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-ivory-dim px-2 mb-2">
              Demo Accounts
            </p>
            <div className="space-y-1">
              {ROLES.map((r) => {
                const Icon = r.icon;
                const active = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleRoleSwitch(r.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs transition ${
                      active
                        ? 'bg-forest-700 text-amber border border-amber/30 font-medium'
                        : 'text-ivory-muted hover:text-ivory hover:bg-forest-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {role === 'business' && (
            <div className="pt-3 border-t border-ivory/10">
              <p className="text-[10px] font-mono uppercase tracking-wider text-ivory-dim px-2 mb-2">
                Business Sections
              </p>
              <div className="space-y-1">
                {[
                  { id: 'overview', label: 'Full Overview' },
                  { id: 'add', label: 'Add Surplus Form' },
                  { id: 'collections', label: 'Requests & Certificates' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setBusinessTab(tab.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs transition ${
                      businessTab === tab.id
                        ? 'bg-amber/15 text-amber font-medium'
                        : 'text-ivory-muted hover:text-ivory'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-ivory/10">
            <button
              type="button"
              onClick={resetDemoData}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-ivory/15 text-xs text-ivory-muted hover:text-ivory transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Local Demo State
            </button>
          </div>
        </aside>

        <div className="lg:col-span-9">
          <AnimatePresence mode="wait">
            <motion.div
              key={role}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              {role === 'business' && <BusinessDashboard activeSection={businessTab} />}
              {role === 'collector' && <CollectorDashboard />}
              {role === 'ngo' && <NgoDashboard />}
              {role === 'admin' && <AdminDashboard />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
