import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Clock,
  Filter,
  MapPin,
  Package,
  Search,
  Sparkles,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LOCATIONS, RESOURCE_CATEGORIES, URGENCY_LEVELS } from '../data/mockData';
import UrgencyBadge from '../components/common/UrgencyBadge';
import ResourceDetailModal from '../components/modals/ResourceDetailModal';
import { SafeImage } from '../components/motion/MotionPrimitives';
import { estimateResourceImpact, formatINR } from '../utils/formatters';

export default function MarketplacePage() {
  const { t, resources, requestCollection } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCat = searchParams.get('category') || 'All';
  const [category, setCategory] = useState(
    RESOURCE_CATEGORIES.includes(initialCat) ? initialCat : 'All'
  );
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('All Locations');
  const [urgencyFilter, setUrgencyFilter] = useState('All Urgency');
  const [selectedResource, setSelectedResource] = useState(null);

  const filteredResources = useMemo(() => {
    return resources.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (locationFilter !== 'All Locations' && item.location !== locationFilter) return false;
      if (urgencyFilter !== 'All Urgency' && item.urgency !== urgencyFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          item.title.toLowerCase().includes(q) ||
          item.businessName.toLowerCase().includes(q) ||
          item.businessType.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q) ||
          item.condition.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [resources, category, locationFilter, urgencyFilter, search]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    if (cat === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const resetFilters = () => {
    setCategory('All');
    setSearch('');
    setLocationFilter('All Locations');
    setUrgencyFilter('All Urgency');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-[0.2em] text-amber">
            {t.marketplace.eyebrow}
          </span>
          <h1 className="font-display text-3xl sm:text-5xl text-ivory mt-2">
            {t.marketplace.title}
          </h1>
          <p className="text-sm text-ivory-muted mt-2 max-w-2xl">
            Browse simulated surplus streams from partner restaurants, textile mills, bakeries,
            and retailers. NGOs receive all donated materials free of resource cost.
          </p>
        </div>
        <div className="text-xs font-mono px-3 py-1.5 rounded-full bg-forest-850 border border-ivory/15 text-sage">
          {filteredResources.length} of {resources.length} sample listings shown
        </div>
      </div>

      {/* Animated Category Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-forest-900/90 border border-ivory/10 w-fit max-w-full">
        {RESOURCE_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`relative px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                active ? 'text-forest-950' : 'text-ivory-muted hover:text-ivory'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="marketplaceCategoryPill"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-xl bg-amber"
                />
              )}
              <span className="relative z-10">{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Search & Filters Bar */}
      <div className="surface-card rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-ivory-dim absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.marketplace.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-forest-950 border border-ivory/10 text-sm text-ivory placeholder:text-ivory-dim focus:outline-none focus:border-amber"
          />
        </div>

        <div className="md:col-span-3 relative">
          <MapPin className="w-4 h-4 text-sage absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            aria-label="Filter by location"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-forest-950 border border-ivory/10 text-sm text-ivory focus:outline-none focus:border-amber"
          >
            {LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 relative">
          <Filter className="w-4 h-4 text-terracotta-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value)}
            aria-label="Filter by urgency"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-forest-950 border border-ivory/10 text-sm text-ivory focus:outline-none focus:border-amber"
          >
            {URGENCY_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-1 flex justify-end">
          <button
            type="button"
            onClick={resetFilters}
            title="Reset filters"
            className="w-full md:w-auto px-3 py-2.5 rounded-xl border border-ivory/15 text-xs text-ivory-muted hover:text-ivory hover:border-ivory/30 transition inline-flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="md:hidden">Reset</span>
          </button>
        </div>
      </div>

      {/* Resource Cards Grid */}
      {filteredResources.length === 0 ? (
        <div className="surface-card rounded-3xl p-12 text-center space-y-3">
          <Package className="w-10 h-10 text-amber mx-auto opacity-70" />
          <h3 className="font-display text-2xl text-ivory">No matching surplus listings</h3>
          <p className="text-sm text-ivory-muted max-w-md mx-auto">
            Try clearing your search query or switching to All Categories / All Locations.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 px-5 py-2.5 rounded-xl bg-amber text-forest-950 font-semibold text-xs"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredResources.map((item, idx) => {
            const impact = estimateResourceImpact(item.category, item.quantity);
            return (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.25) }}
                className="surface-card surface-card-hover rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div
                    onClick={() => setSelectedResource(item)}
                    className="relative h-48 overflow-hidden cursor-pointer group"
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.title}
                      fallbackLabel={item.category}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/20 to-transparent" />
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                      <UrgencyBadge level={item.urgency} />
                      <span className="px-2.5 py-1 rounded-full bg-forest-950/85 border border-ivory/15 text-[11px] font-mono text-ivory">
                        {item.distanceKm} km
                      </span>
                    </div>
                    <span className="absolute bottom-3 left-3 text-[11px] font-mono px-2.5 py-1 rounded-lg bg-forest-950/85 border border-ivory/10 text-amber-soft">
                      {item.category}
                    </span>
                  </div>

                  <div className="p-5 space-y-3">
                    <div>
                      <p className="text-[11px] font-mono text-ivory-dim">
                        {item.businessName} • {item.businessType}
                      </p>
                      <h2
                        onClick={() => setSelectedResource(item)}
                        className="font-display text-xl text-ivory mt-1 hover:text-amber transition-colors cursor-pointer leading-snug"
                      >
                        {item.title}
                      </h2>
                    </div>

                    <p className="text-xs text-ivory-muted line-clamp-2">{item.condition}</p>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <div className="flex items-center gap-1.5 text-ivory">
                        <Package className="w-3.5 h-3.5 text-amber shrink-0" />
                        <span>
                          {item.quantity} {item.unit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-ivory-muted">
                        <MapPin className="w-3.5 h-3.5 text-sage shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </div>
                      <div className="col-span-2 flex items-center gap-1.5 text-ivory-muted">
                        <Clock className="w-3.5 h-3.5 text-mutedblue shrink-0" />
                        <span className="truncate">{item.pickupWindow}</span>
                      </div>
                    </div>

                    <div className="px-3 py-2 rounded-xl bg-sage/10 border border-sage/20 flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 text-sage">
                        <Sparkles className="w-3 h-3" /> {impact.primaryLabel}
                      </span>
                      <span className="font-mono text-ivory-muted">-{impact.co2Kg} kg CO₂e</span>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-ivory/10 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-ivory-dim block">
                      Logistics Fee
                    </span>
                    <span className="font-mono text-sm text-ivory font-semibold">
                      {formatINR(item.collectionFee)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedResource(item)}
                      className="px-3 py-2 rounded-xl border border-ivory/15 text-xs text-ivory hover:border-ivory/35 transition"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      disabled={item.status !== 'Available'}
                      onClick={() => requestCollection(item)}
                      className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                        item.status === 'Available'
                          ? 'bg-amber text-forest-950 hover:bg-amber-soft'
                          : 'bg-forest-800 text-ivory-muted cursor-not-allowed'
                      }`}
                    >
                      <span>{item.status === 'Available' ? t.marketplace.requestCollection : item.status}</span>
                      {item.status === 'Available' && <ArrowUpRight className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <ResourceDetailModal
        resource={selectedResource}
        onClose={() => setSelectedResource(null)}
        onRequest={(res) => requestCollection(res)}
      />
    </div>
  );
}
