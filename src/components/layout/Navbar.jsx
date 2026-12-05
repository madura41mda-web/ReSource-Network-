import React, { useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../auth/AuthContext';
import { useStore } from '../../store/store';

const LINKS = [
  { to: '/giver', label: 'Giver' },
  { to: '/org', label: 'Organisation' },
  { to: '/collector', label: 'Collector' },
  { to: '/admin', label: 'Admin' },
  { to: '/sponsor', label: 'Sponsor' },
  { to: '/demo', label: 'Live demo' },
];

export default function Navbar() {
  const { state } = useStore();
  const { session, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const live = useMemo(
    () => state.listings.filter((l) => ['POSTED', 'MATCHED', 'ACCEPTED', 'ESCALATED', 'PICKED_UP', 'DELIVERED'].includes(l.status)).length,
    [state.listings]
  );

  return (
    <header className="fixed top-0 inset-x-0 z-50">
      <div className="mx-auto max-w-7xl px-4 pt-3">
        <nav className="glass rounded-full flex items-center justify-between pl-5 pr-2 py-2">
          <Link to="/" className="flex items-center gap-2.5 group" onClick={() => setOpen(false)}>
            <motion.span whileHover={{ rotate: 90, scale: 1.15 }} transition={{ type: 'spring', stiffness: 300 }}
              className="w-7 h-7 rounded-lg bg-pop grid place-items-center text-ink font-display font-bold text-sm">R</motion.span>
            <span className="font-display text-lg tracking-tight">ReSource<span className="text-pop">.</span></span>
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className="relative px-4 py-2 text-sm text-bone-muted hover:text-bone transition-colors">
                {({ isActive }) => (
                  <>
                    {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-pop/15 border border-pop/40" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
                    <span className={`relative ${isActive ? 'text-pop' : ''}`}>{l.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-ink-700/80 text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-pop pulse-dot" />
              <span className="text-bone-muted">{live} live</span>
            </div>
            {session ? (
              <>
                <Link to={session.role === 'giver' ? '/giver' : '/org'} className="hidden sm:block px-3 py-1.5 text-sm text-pop">My dashboard</Link>
                <button type="button" onClick={signOut} className="btn-ghost px-4 py-1.5 rounded-full text-sm">Log out</button>
              </>
            ) : <Link to="/login" className="btn-pop px-4 py-1.5 rounded-full text-sm font-semibold">Log in</Link>}
            <button className="lg:hidden w-10 h-10 rounded-full btn-ghost grid place-items-center" aria-label="Menu" onClick={() => setOpen((o) => !o)}>
              <span className="relative w-4 h-3 block">
                <motion.span className="absolute left-0 right-0 h-0.5 bg-bone top-0" animate={{ rotate: open ? 45 : 0, y: open ? 5 : 0 }} />
                <motion.span className="absolute left-0 right-0 h-0.5 bg-bone top-1.5" animate={{ opacity: open ? 0 : 1 }} />
                <motion.span className="absolute left-0 right-0 h-0.5 bg-bone top-3" animate={{ rotate: open ? -45 : 0, y: open ? -5 : 0 }} />
              </span>
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {open && (
            <motion.div key={loc.pathname} initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}
              className="lg:hidden glass rounded-3xl mt-2 p-3 grid grid-cols-2 gap-2">
              {LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)}
                  className={({ isActive }) => `px-4 py-3 rounded-2xl text-sm ${isActive ? 'bg-pop text-ink font-semibold' : 'bg-ink-700/70 text-bone-muted'}`}>
                  {l.label}
                </NavLink>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
