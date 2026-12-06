import React, { Suspense, lazy } from 'react';
import { AuthProvider, useAuth, isEmbed, homeFor } from './auth/AuthContext';
import GiverLogin from './pages/GiverLogin';
import OrgLogin from './pages/OrgLogin';
import CollectorLogin from './pages/CollectorLogin';
import LoginChooser from './pages/LoginChooser';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig, motion } from 'motion/react';
import { StoreProvider } from './store/store';
import MainLayout from './layouts/MainLayout';
import ErrorBoundary from './shell/ErrorBoundary';
import HomePage from './pages/HomePage';
import DemoPage from './shell/DemoPage';

// import.meta.glob tolerates dashboards that other workers have not written yet.
const modules = import.meta.glob('./dashboards/*.jsx');
const dashboard = (name, label) => {
  const loader = modules[`./dashboards/${name}.jsx`];
  const Comp = lazy(
    loader
      ? loader
      : () => Promise.resolve({ default: () => <Missing label={label} /> })
  );
  return function Wrapped() {
    return (
      <ErrorBoundary label={label}>
        <Suspense fallback={<Loading label={label} />}>
          <Comp />
        </Suspense>
      </ErrorBoundary>
    );
  };
};

function Missing({ label }) {
  return (
    <div className="max-w-xl mx-auto mt-24 card p-8 text-center">
      <div className="font-display text-2xl mb-1">{label}</div>
      <div className="text-sm text-bone-muted">This workspace is still being built.</div>
    </div>
  );
}

function Loading({ label }) {
  return (
    <div className="grid place-items-center py-40">
      <div className="flex items-center gap-3 text-bone-muted font-mono text-sm">
        <span className="w-2.5 h-2.5 rounded-full bg-pop pulse-dot" /> Loading {label}
      </div>
    </div>
  );
}

const Giver = dashboard('GiverDashboard', 'Giver dashboard');
const Org = dashboard('OrgDashboard', 'Organisation dashboard');
const Collector = dashboard('CollectorView', 'Collector view');
const Admin = dashboard('AdminView', 'Admin');

function RequireAuth({ role, children }) {
  const { session } = useAuth();
  if (isEmbed() || (session && session.role === role)) return children;
  if (session) return <Navigate to={homeFor(session.role)} replace />;
  return <Navigate to={`/login/${role}`} replace />;
}

function CollectorRoute() {
  return <RequireAuth role="collector"><Collector /></RequireAuth>;
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <motion.div key={location.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginChooser />} />
          <Route path="/login/giver" element={<GiverLogin />} />
          <Route path="/login/org" element={<OrgLogin />} />
          <Route path="/login/collector" element={<CollectorLogin />} />
          <Route path="/giver" element={<RequireAuth role="giver"><Giver /></RequireAuth>} />
          <Route path="/org" element={<RequireAuth role="org"><Org /></RequireAuth>} />
          <Route path="/collector" element={<CollectorRoute />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/sponsor" element={<Navigate to="/" replace />} />
          <Route path="/demo" element={<DemoPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <StoreProvider>
            <MainLayout>
              <AnimatedRoutes />
            </MainLayout>
          </StoreProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
