import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function LegalPage({ type = 'privacy' }) {
  const isPrivacy = type === 'privacy';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-amber hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
      </Link>
      <div className="surface-card rounded-3xl p-7 md:p-9 space-y-4">
        <span className="text-xs font-mono uppercase tracking-widest text-sage">
          FRONTEND DEMO POLICY
        </span>
        <h1 className="font-display text-3xl sm:text-4xl text-ivory">
          {isPrivacy ? 'Privacy Policy (Demo)' : 'Terms & Conditions (Demo)'}
        </h1>
        <p className="text-sm text-ivory-muted leading-relaxed">
          ReSource is currently running strictly as an interactive frontend prototype. No personal
          credentials, payment instruments, real GPS coordinates, or backend database records are
          transmitted or stored on any external server.
        </p>
        <p className="text-sm text-ivory-muted leading-relaxed">
          Any listings, collector status transitions, OTP confirmations, or NGO requirements you
          create during your session are stored solely inside your own browser&apos;s{' '}
          <code className="font-mono text-amber">localStorage</code> and can be cleared anytime
          using &ldquo;Reset Demo Data&rdquo;.
        </p>
      </div>
    </div>
  );
}
