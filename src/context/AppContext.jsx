import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  COMMISSION_TRANSACTIONS,
  DEMO_USERS,
  INITIAL_COLLECTIONS,
  INITIAL_DISPUTES,
  INITIAL_NGO_REQUIREMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_RESOURCES,
  INITIAL_REVIEWS,
  INITIAL_VERIFICATIONS,
} from '../data/mockData';
import { translations } from '../utils/translations';

const STORAGE_KEY = 'resource_platform_demo_v1';

const defaultState = {
  role: 'business',
  language: 'en',
  resources: INITIAL_RESOURCES,
  collections: INITIAL_COLLECTIONS,
  ngoRequirements: INITIAL_NGO_REQUIREMENTS,
  transactions: COMMISSION_TRANSACTIONS,
  verifications: INITIAL_VERIFICATIONS,
  disputes: INITIAL_DISPUTES,
  reviews: INITIAL_REVIEWS,
  notifications: INITIAL_NOTIFICATIONS,
  schedules: [
    {
      id: 'SCH-01',
      resourceTitle: 'Fresh Surplus Meals (Veg Thali & Pulao)',
      frequency: 'Daily • 9:30 PM',
      collectorName: 'Raghavendra Rao',
      active: true,
    },
    {
      id: 'SCH-02',
      resourceTitle: 'Combed Cotton Fabric Offcuts',
      frequency: 'Every Tuesday • 11:00 AM',
      collectorName: 'Karthik Gowda',
      active: true,
    },
  ],
};

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    return { ...defaultState, ...parsed };
  } catch {
    return defaultState;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }, [state]);

  const showToast = (message, tone = 'amber') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3600);
  };

  const pushNotification = (title, body, type = 'system') => {
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `NOTIF-${Date.now()}`,
          title,
          body,
          time: 'Just now',
          unread: true,
          type,
        },
        ...prev.notifications,
      ],
    }));
  };

  const setRole = (role) => {
    if (!DEMO_USERS[role]) return;
    setState((prev) => ({ ...prev, role }));
    showToast(`Switched demo workspace to ${DEMO_USERS[role].orgName} (${role.toUpperCase()})`);
  };

  const toggleLanguage = () => {
    setState((prev) => ({
      ...prev,
      language: prev.language === 'en' ? 'kn' : 'en',
    }));
  };

  const addResource = (form) => {
    const fee = Number(form.collectionFee) || 200;
    const newRes = {
      id: `RES-${Math.floor(1050 + Math.random() * 8900)}`,
      title: form.title,
      category: form.category,
      businessId: DEMO_USERS.business.id,
      businessName: DEMO_USERS.business.orgName,
      businessType: 'Partner Business',
      location: form.location || 'Indiranagar',
      address: form.address,
      quantity: Number(form.quantity) || 10,
      unit: form.unit || 'units',
      condition: form.description || 'Verified usable surplus',
      urgency: form.urgency || 'Moderate',
      pickupWindow: form.pickupTime || 'Today, 6:00 PM – 9:00 PM',
      expiryInfo: form.expiryInfo || 'Non-perishable',
      storageCondition: form.storageCondition || 'Standard clean packaging',
      instructions: form.instructions || 'Call on arrival at dispatch gate.',
      collectionFee: fee,
      commissionRate: 20,
      status: 'Available',
      distanceKm: 2.9,
      image: form.imagePreview || INITIAL_RESOURCES[0].image,
      createdAt: new Date().toISOString(),
      recurring: form.recurring || 'One-time',
    };

    setState((prev) => ({
      ...prev,
      resources: [newRes, ...prev.resources],
      schedules:
        form.recurring && form.recurring !== 'One-time'
          ? [
              {
                id: `SCH-${Date.now()}`,
                resourceTitle: newRes.title,
                frequency: form.recurring,
                collectorName: 'Auto-assigned on window',
                active: true,
              },
              ...prev.schedules,
            ]
          : prev.schedules,
    }));

    pushNotification(
      'New Surplus Listed',
      `${newRes.title} (${newRes.quantity} ${newRes.unit}) added to the demo marketplace.`,
      'resource'
    );
    showToast(`Listed "${newRes.title}" in marketplace (Demo)`);
    return newRes;
  };

  const requestCollection = (resource, ngoName = DEMO_USERS.ngo.orgName) => {
    const fee = resource.collectionFee || 200;
    const rate = resource.commissionRate || 20;
    const platformCommission = Math.round((fee * rate) / 100);
    const collectorPayout = fee - platformCommission;

    const newCol = {
      id: `COL-${Math.floor(8830 + Math.random() * 1100)}`,
      resourceId: resource.id,
      resourceTitle: resource.title,
      category: resource.category,
      quantityLabel: `${resource.quantity} ${resource.unit}`,
      businessName: resource.businessName,
      pickupLocation: resource.location,
      ngoName,
      deliveryLocation: 'HSR Layout Community Hub',
      collectorId: DEMO_USERS.collector.id,
      collectorName: DEMO_USERS.collector.name,
      collectorVehicle: 'Tata Ace EV • KA-01-EV-4412',
      collectorPhone: '+91 98450 ••219',
      distanceKm: resource.distanceKm || 4.2,
      etaMinutes: 25,
      collectionFee: fee,
      commissionRate: rate,
      collectorPayout,
      platformCommission,
      status: 'Request Created',
      collectorStep: 'Available',
      otpCode: String(Math.floor(100000 + Math.random() * 899999)),
      qrToken: `RS-${resource.id}-DEMO`,
      updatedAt: 'Just now',
    };

    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) =>
        r.id === resource.id ? { ...r, status: 'Requested' } : r
      ),
      collections: [newCol, ...prev.collections],
    }));

    pushNotification(
      'Collection Requested',
      `${newCol.id} created for ${resource.title}. Ready for collector pickup.`,
      'tracking'
    );
    showToast(`Collection request ${newCol.id} created (Demo)`);
    return newCol;
  };

  const updateCollectorStep = (collectionId, nextStep) => {
    const statusMap = {
      Available: 'Request Created',
      Accepted: 'Collector Assigned',
      'Picked Up': 'In Transit',
      Delivered: 'Delivered',
    };

    setState((prev) => ({
      ...prev,
      collections: prev.collections.map((c) =>
        c.id === collectionId
          ? {
              ...c,
              collectorStep: nextStep,
              status: statusMap[nextStep] || c.status,
              updatedAt: 'Just now',
            }
          : c
      ),
    }));

    pushNotification(
      `Collection ${collectionId} → ${nextStep}`,
      `Demo status updated to "${statusMap[nextStep]}".`,
      'tracking'
    );
    showToast(`Collection ${collectionId} marked as ${nextStep}`);
  };

  const verifyCollectionDelivery = (collectionId) => {
    let verifiedItem = null;
    setState((prev) => {
      const updatedCollections = prev.collections.map((c) => {
        if (c.id === collectionId) {
          verifiedItem = { ...c, status: 'Verified', collectorStep: 'Delivered', updatedAt: 'Verified just now' };
          return verifiedItem;
        }
        return c;
      });

      const alreadyHasTx = prev.transactions.some((t) => t.id === `TX-${collectionId}`);
      const newTransactions =
        verifiedItem && !alreadyHasTx
          ? [
              {
                id: `TX-${collectionId}`,
                date: '05 Dec 2026',
                resourceTitle: verifiedItem.resourceTitle,
                businessName: verifiedItem.businessName,
                collectorName: verifiedItem.collectorName,
                ngoName: verifiedItem.ngoName,
                collectionFee: verifiedItem.collectionFee,
                commissionRate: verifiedItem.commissionRate,
                collectorPayout: verifiedItem.collectorPayout,
                platformCommission: verifiedItem.platformCommission,
                status: 'Settled (Demo)',
              },
              ...prev.transactions,
            ]
          : prev.transactions;

      return {
        ...prev,
        collections: updatedCollections,
        transactions: newTransactions,
      };
    });

    pushNotification(
      'Delivery Verified via QR/OTP',
      `Collection ${collectionId} verified. Digital donation certificate is ready.`,
      'match'
    );
    showToast(`Collection ${collectionId} verified & settled (Demo)`, 'sage');
  };

  const addNgoRequirement = (req) => {
    const item = {
      id: `REQ-${Math.floor(310 + Math.random() * 680)}`,
      ngoName: DEMO_USERS.ngo.orgName,
      location: 'HSR Layout',
      category: req.category,
      neededItem: req.neededItem,
      quantityNeeded: req.quantityNeeded,
      urgency: req.urgency || 'Moderate',
      active: true,
    };
    setState((prev) => ({
      ...prev,
      ngoRequirements: [item, ...prev.ngoRequirements],
    }));
    showToast('NGO requirement published to Smart Matcher');
  };

  const toggleRequirement = (id) => {
    setState((prev) => ({
      ...prev,
      ngoRequirements: prev.ngoRequirements.map((r) =>
        r.id === id ? { ...r, active: !r.active } : r
      ),
    }));
  };

  const handleVerificationDecision = (id, decision) => {
    setState((prev) => ({
      ...prev,
      verifications: prev.verifications.map((v) =>
        v.id === id ? { ...v, status: decision } : v
      ),
    }));
    showToast(`Organization verification ${decision.toLowerCase()} (Demo)`);
  };

  const resolveDispute = (id) => {
    setState((prev) => ({
      ...prev,
      disputes: prev.disputes.map((d) =>
        d.id === id ? { ...d, status: 'Resolved (Demo)' } : d
      ),
    }));
    showToast(`Dispute ${id} marked resolved`);
  };

  const addReview = (review) => {
    setState((prev) => ({
      ...prev,
      reviews: [
        {
          id: `REV-${Date.now()}`,
          date: '05 Dec 2026',
          ...review,
        },
        ...prev.reviews,
      ],
    }));
    showToast('Thank you! Feedback added to demo ratings.');
  };

  const toggleSchedule = (id) => {
    setState((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) =>
        s.id === id ? { ...s, active: !s.active } : s
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(defaultState);
    showToast('Demo state reset to initial sample data');
  };

  const t = translations[state.language] || translations.en;
  const currentUser = DEMO_USERS[state.role] || DEMO_USERS.business;

  return (
    <AppContext.Provider
      value={{
        ...state,
        t,
        currentUser,
        loginModalOpen,
        setLoginModalOpen,
        toast,
        setRole,
        toggleLanguage,
        addResource,
        requestCollection,
        updateCollectorStep,
        verifyCollectionDelivery,
        addNgoRequirement,
        toggleRequirement,
        handleVerificationDecision,
        resolveDispute,
        addReview,
        toggleSchedule,
        markAllNotificationsRead,
        resetDemoData,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
