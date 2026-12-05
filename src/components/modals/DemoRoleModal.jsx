import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Building2,
  Truck,
  HeartHandshake,
  ShieldCheck,
  X,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DEMO_USERS } from '../../data/mockData';
import { useApp } from '../../context/AppContext';

const ROLE_CARDS = [
  {
    key: 'business',
    icon: Building2,
    accent: 'text-amber border-amber/30 bg-amber/10',
    desc: 'List surplus meals, fabric offcuts, or unsold stock. Track collections & download donation certificates.',
  },
  {
    key: 'collector',
    icon: Truck,
    accent: 'text-sage border-sage/30 bg-sage/10',
    desc: 'Accept nearby pickup runs, update live transit stages, verify QR/OTP handovers, and track 80% fee payouts.',
  },
  {
    key: 'ngo',
    icon: HeartHandshake,
    accent: 'text-terracotta-soft border-terracotta/30 bg-terracotta/10',
    desc: 'Publish resource needs, request zero-cost donations, confirm deliveries, and view community impact.',
  },
  {
    key: 'admin',
    icon: ShieldCheck,
    accent: 'text-mutedblue border-mutedblue/30 bg-mutedblue/10',
    desc: 'Verify partner organizations, monitor collections, resolve disputes, and audit 20% commission analytics.',
  },
];

export default function DemoRoleModal() {
  const { loginModalOpen, setLoginModalOpen, role, setRole, resetDemoData } = useApp();
  const navigate = useNavigate();

  const handleSelect = (selectedRole) => {
    setRole(selectedRole);
    setLoginModalOpen(false);
    navigate(`/dashboard/${selectedRole}`);
  };

  return (
    <AnimatePresence>
      {loginModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setLoginModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="surface-card w-full max-w-2xl rounded-2xl p-6 md:p-8 relative overflow-hidden"
          >
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-amber mb-2">
                  Frontend Demo Switcher • No Password Required
                </span>
                <h2 className="text-2xl md:text-3xl font-display text-ivory">
                  Enter a Role Workspace
                </h2>
                <p className="text-sm text-ivory-muted mt-1">
                  Explore how businesses, collectors, NGOs, and admins collaborate using simulated local state.
                </p>
              </div>
              <button
                onClick={() => setLoginModalOpen(false)}
                className="p-2 rounded-lg border border-ivory/10 text-ivory-muted hover:text-ivory hover:border-ivory/25 transition"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {ROLE_CARDS.map((card) => {
                const user = DEMO_USERS[card.key];
                const Icon = card.icon;
                const active = role === card.key;
                return (
                  <button
                    key={card.key}
                    onClick={() => handleSelect(card.key)}
                    className={`text-left p-4 rounded-xl border transition-all group ${
                      active
                        ? 'border-amber/60 bg-forest-700/80 shadow-glow-amber'
                        : 'border-ivory/10 bg-forest-850/80 hover:border-ivory/25 hover:bg-forest-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className={`p-2 rounded-lg border ${card.accent}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-[11px] font-mono uppercase tracking-wider text-ivory-muted group-hover:text-amber flex items-center gap-1">
                        {active ? 'Active' : 'Launch'}
                        <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                    <p className="font-display text-lg text-ivory">{user.orgName}</p>
                    <p className="text-xs font-mono text-amber-soft/90 mb-2">
                      {card.key.toUpperCase()} • {user.name}
                    </p>
                    <p className="text-xs text-ivory-muted leading-relaxed">{card.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 pt-4 border-t border-ivory/10 flex flex-wrap items-center justify-between gap-3 text-xs text-ivory-muted">
              <span>All actions persist locally in your browser via localStorage.</span>
              <button
                onClick={() => {
                  resetDemoData();
                  setLoginModalOpen(false);
                }}
                className="inline-flex items-center gap-1.5 text-ivory-muted hover:text-ivory px-3 py-1.5 rounded-lg border border-ivory/10 hover:border-ivory/25 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Data
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
