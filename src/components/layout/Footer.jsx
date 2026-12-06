import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../store/store';
import { useAuth, homeFor } from '../../auth/AuthContext';

export default function Footer() {
  const { actions } = useStore();
  const { session } = useAuth();
  return (
    <footer className="relative z-20 border-t border-bone/10 mt-24">
      <div className="mx-auto max-w-7xl px-6 py-14 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="font-display text-3xl">ReSource<span className="text-pop">.</span> Network</div>
          <p className="text-sm text-bone-muted mt-3 max-w-sm">
            Surplus food goes from kitchens to shelters in under an hour, proven by two OTPs and a photo.
            Payments, wallets, GPS and licence lookups are simulated in this prototype.
          </p>
          <button onClick={() => actions.resetDemo()} className="btn-ghost text-xs px-4 py-2 mt-5 hover:border-pop hover:text-pop transition-colors">
            Reset demo data
          </button>
        </div>
        <div className="text-sm space-y-2">
          <div className="label">Workspaces</div>
          {(session ? [[homeFor(session.role), 'My dashboard']] : [['/login/giver', 'Giver log in'], ['/login/org', 'Organisation log in'], ['/login/collector', 'Collector log in']]).map(([to, l]) => (
            <Link key={to} to={to} className="block text-bone-muted hover:text-pop transition-colors">{l}</Link>
          ))}
        </div>
        <div className="text-sm space-y-2">
          <div className="label">Notes</div>
          <p className="text-bone-muted">No beneficiary personal data is stored, only aggregate counts.</p>
          <p className="text-bone-dim text-xs">Check current FSSAI surplus food recovery rules for registration and record keeping. This is not legal advice.</p>
        </div>
      </div>
    </footer>
  );
}
