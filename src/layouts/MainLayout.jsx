import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import BackgroundLayer from '../shell/BackgroundLayer';
import CustomCursor from '../shell/CustomCursor';
import { useStore } from '../store/store';

export function useEmbed() {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embed') === '1';
}

export default function MainLayout({ children }) {
  const { toast } = useStore();
  const embed = useEmbed();

  if (embed) {
    // Iframe mode for /demo: no chrome, no WebGL, no custom cursor.
    return (
      <div className="min-h-screen bg-ink text-bone embed-body">
        <main className="px-3 pt-3 pb-8">{children}</main>
        <Toast toast={toast} />
      </div>
    );
  }

  return (
    <div className="min-h-screen text-bone relative">
      <BackgroundLayer />
      <CustomCursor />
      <Navbar />
      <main className="relative z-10 pt-24">{children}</main>
      <Footer />
      <Toast toast={toast} />
    </div>
  );
}

function Toast({ toast }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div key={toast.id} initial={{ opacity: 0, y: 24, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.95 }}
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] px-5 py-3 rounded-full bg-pop text-ink text-sm font-semibold shadow-[0_10px_40px_-10px_rgba(200,255,46,.6)]"
          style={toast.tone === 'error' ? { background: '#FF5B3A' } : undefined}>
          {toast.message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
