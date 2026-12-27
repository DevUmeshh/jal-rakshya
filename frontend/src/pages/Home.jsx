import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiSearch, FiMapPin, FiDroplet, FiShield, FiArrowRight,
  FiAlertTriangle, FiColumns, FiCloudRain, FiBookOpen, FiAlertCircle,
} from 'react-icons/fi';
import { useLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';
import {
  fetchLocations,
  fetchDistrictStats,
  fetchAllOverview,
  fetchAlerts,
  fetchDistrictAlerts,
  fetchOfficialResources,
  fetchSearchSuggestions,
} from '../utils/api';
import MapComponent from '../components/MapComponent';
import AlertPanel from '../components/AlertPanel';
import OfficialResources from '../components/OfficialResources';
import SnapshotBanner from '../components/SnapshotBanner';
import StatusBadge from '../components/StatusBadge';

export default function Home() {
  const navigate = useNavigate();
  const { selectedLocation, selectLocation, setAllLocations } = useLocation();
  const { t } = useLanguage();

  const [locations, setLocations] = useState([]);
  const [search, setSearch] = useState(selectedLocation || '');
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [overviewData, setOverviewData] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [officialLinks, setOfficialLinks] = useState([]);
  const [exploredLocation, setExploredLocation] = useState(selectedLocation || '');
  const [suggestions, setSuggestions] = useState([]);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const dropdownRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowDropdown(false);
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setShowDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleSearchChange = useCallback((value) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(value), 180);
  }, []);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [locRes, statRes, ovRes, dAlertRes, linksRes] = await Promise.all([
        fetchLocations('', 1, 500),
        fetchDistrictStats(),
        fetchAllOverview(),
        fetchDistrictAlerts(),
        fetchOfficialResources(),
      ]);
      const locList = locRes.data || [];
      setLocations(locList);
      setAllLocations(locList);
      setStats(statRes.stats);
      setOverviewData(ovRes.data || []);
      setAlerts(dAlertRes.alerts || []);
      setOfficialLinks(linksRes.links || []);
    } catch (err) {
      setError(err.message || t.common.errorLoading);
    } finally {
      setLoading(false);
    }
  }, [setAllLocations, t.common.errorLoading]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!exploredLocation) return;
    let cancelled = false;
    fetchAlerts(exploredLocation)
      .then((res) => { if (!cancelled) setAlerts(res.alerts || []); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [exploredLocation]);

  useEffect(() => {
    if (!debouncedSearch.trim()) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    fetchSearchSuggestions(debouncedSearch)
      .then((res) => { if (!cancelled) setSuggestions(res.suggestions || []); })
      .catch(() => { if (!cancelled) setSuggestions([]); });
    return () => { cancelled = true; };
  }, [debouncedSearch]);

  const mapMarkers = useMemo(() => (
    overviewData.map((loc) => ({
      position: { lat: loc.coordinates?.latitude, lng: loc.coordinates?.longitude },
      location: loc.location,
      groundwaterLevel: loc.groundwaterLevel,
      rainfall: loc.rainfall,
      status: loc.status,
      waterScore: loc.waterScore,
      scarcityLevel: loc.scarcityLevel,
      depletionRate: loc.depletionRate,
      ph: loc.ph,
      consumption: loc.consumption,
      perCapitaUsage: loc.perCapitaUsage,
    }))
  ), [overviewData]);

  const filtered = useMemo(() => {
    if (!debouncedSearch.trim()) return locations.slice(0, 12);
    const q = debouncedSearch.toLowerCase();
    return locations.filter((l) => l.name.toLowerCase().includes(q)).slice(0, 12);
  }, [debouncedSearch, locations]);

  const handleSelect = (name) => {
    setSearch(name);
    setExploredLocation(name);
    setShowDropdown(false);
  };

  const handleExplore = (name) => {
    const trimmed = (name || '').trim();
    if (!trimmed) return;
    const found = locations.find((l) => l.name.toLowerCase() === trimmed.toLowerCase());
    const finalName = found ? found.name : trimmed;
    selectLocation(finalName);
    setShowDropdown(false);
    navigate(`/dashboard/${encodeURIComponent(finalName)}`);
  };

  const tools = [
    { to: '/my-village', icon: <FiMapPin size={19} />, title: t.nav.myVillage, desc: t.myVillage.subtitle },
    { to: '/priority', icon: <FiAlertTriangle size={19} />, title: t.nav.priority, desc: t.priority.subtitle },
    { to: '/compare', icon: <FiColumns size={19} />, title: t.nav.compare, desc: t.compare.subtitle },
    { to: '/calculator', icon: <FiCloudRain size={19} />, title: t.nav.calculator, desc: t.calculator.subtitle },
    { to: '/data-method', icon: <FiBookOpen size={19} />, title: t.nav.dataMethod, desc: t.dataMethod.subtitle },
    { to: '/api/docs', external: true, icon: <FiShield size={19} />, title: 'OpenAPI Docs', desc: 'Interactive API reference for every endpoint, parameter, and validation rule.' },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="pt-10 sm:pt-14 pb-10 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <span className="inline-flex items-center gap-1.5 bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-300 px-3 py-1 rounded-md text-xs font-semibold tracking-wide uppercase mb-4">
              <FiDroplet size={12} aria-hidden="true" /> {t.home.eyebrow}
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">
              {t.home.title}
            </h1>
            <p className="text-base sm:text-xl font-medium text-slate-600 dark:text-slate-300 mb-3">
              {t.home.subtitle}
            </p>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-2xl mx-auto mb-6 leading-relaxed">
              {t.home.description}
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
              <Link to="/my-village" className="btn-primary text-sm flex items-center gap-1.5">
                <FiMapPin size={14} aria-hidden="true" /> {t.home.myVillageCta}
              </Link>
              <Link to="/priority" className="btn-secondary text-sm flex items-center gap-1.5">
                <FiAlertTriangle size={14} aria-hidden="true" /> {t.home.priorityCta}
              </Link>
            </div>
          </motion.div>

          {/* Search */}
          <div className="max-w-lg mx-auto relative" ref={dropdownRef}>
            <div className="flex items-center gap-2 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-xl p-1.5 shadow-sm focus-within:ring-2 focus-within:ring-primary-400/50">
              <div className="flex-1 relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} aria-hidden="true" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => { handleSearchChange(e.target.value); setShowDropdown(true); }}
                  onFocus={() => setShowDropdown(true)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && search.trim()) handleExplore(search); }}
                  placeholder={t.common.searchPlaceholder}
                  aria-label={t.common.searchPlaceholder}
                  className="w-full pl-9 pr-3 py-2.5 bg-transparent text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none text-sm"
                  role="combobox"
                  aria-expanded={showDropdown}
                  aria-haspopup="listbox"
                  aria-autocomplete="list"
                />
              </div>
              <button
                type="button"
                onClick={() => handleExplore(search)}
                className="btn-primary flex items-center gap-1.5 text-sm py-2.5 px-4"
              >
                {t.common.explore} <FiArrowRight size={14} aria-hidden="true" />
              </button>
            </div>

            {showDropdown && filtered.length > 0 && (
              <div
                className="absolute z-40 w-full mt-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl max-h-72 overflow-y-auto shadow-lg"
                role="listbox"
              >
                {(suggestions.length > 0 ? suggestions : filtered).map((loc) => {
                  const name = loc.name || loc;
                  const hasMeta = loc.waterScore !== undefined;
                  return (
                    <button
                      key={name}
                      type="button"
                      className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-700/40 flex items-center gap-3 border-b border-slate-100 dark:border-slate-700/30 last:border-0"
                      onClick={() => handleSelect(name)}
                      role="option"
                    >
                      <FiMapPin className="text-primary-500 flex-shrink-0" size={13} aria-hidden="true" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-slate-800 dark:text-slate-100 truncate">{name}</p>
                        <p className="text-[11px] text-slate-500">
                          {loc.year ? `${t.common.year} ${loc.year} · ` : ''}Nashik
                        </p>
                      </div>
                      {hasMeta && (
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{loc.waterScore}</span>
                          <StatusBadge status={loc.status} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <SnapshotBanner className="max-w-2xl mx-auto mt-6 text-left" />

          {error && (
            <div role="alert" className="max-w-lg mx-auto mt-5 glass-card p-4 text-sm text-red-600 dark:text-red-400 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2"><FiAlertCircle size={15} /> {error}</span>
              <button type="button" onClick={loadInitial} className="btn-secondary text-xs py-1 px-3">
                {t.common.retry}
              </button>
            </div>
          )}

          {/* Live counts from single threshold module */}
          {stats && (
            <div className="max-w-2xl mx-auto mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatTile value={stats.totalLocations} label={t.home.stationsLabel} color="text-primary-600 dark:text-primary-400" />
              <StatTile value={stats.safeCount} label={t.home.safeLabel} color="text-green-600 dark:text-green-400" />
              <StatTile value={stats.warningCount} label={t.home.warningLabel} color="text-amber-600 dark:text-amber-400" />
              <StatTile value={stats.criticalCount} label={t.home.criticalLabel} color="text-red-600 dark:text-red-400" />
            </div>
          )}

          {stats?.best5 && (
            <div className="max-w-2xl mx-auto mt-4 grid sm:grid-cols-2 gap-3 text-left">
              <RankMiniCard title="Top 5 Highest Scores" items={stats.best5} onPick={handleExplore} />
              <RankMiniCard title="5 Lowest Scores (Priority)" items={stats.worst5 || []} onPick={handleExplore} />
            </div>
          )}
        </div>
      </section>

      {/* Alerts & Verified Official Portals */}
      <section className="px-4 mb-10">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <FiShield className="text-primary-500" size={14} aria-hidden="true" />
              {exploredLocation ? `${t.home.locationSnapshot}: ${exploredLocation}` : t.home.districtSnapshot}
            </h2>
            {exploredLocation && (
              <button
                type="button"
                onClick={() => handleExplore(exploredLocation)}
                className="btn-secondary text-xs flex items-center gap-1 py-1.5 px-3"
              >
                {t.common.viewDashboard} <FiArrowRight size={12} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <AlertPanel alerts={alerts} />
            <OfficialResources links={officialLinks} />
          </div>
        </div>
      </section>

      {/* Snapshot Map */}
      <section className="py-8 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-5">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-1">
              {t.home.mapTitle}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
              {stats ? `${stats.totalLocations} ${t.home.stationsLabel}. ` : ''}{t.home.mapSubtitle}
            </p>
          </div>
          <div className="h-[320px] sm:h-[420px] lg:h-[480px] rounded-xl overflow-hidden border border-slate-200/60 dark:border-slate-700/30 shadow-sm">
            <MapComponent
              center={{ lat: 20.0, lng: 73.78 }}
              zoom={10}
              markers={mapMarkers}
              height="480px"
              showAllOverview
              onMarkerClick={(m) => {
                if (m.location) navigate(`/dashboard/${encodeURIComponent(m.location)}`);
              }}
            />
          </div>
        </div>
      </section>

      {/* Tools Grid */}
      <section className="py-10 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-lg sm:text-xl font-bold text-center text-slate-900 dark:text-white mb-6">
            {t.home.capabilitiesTitle}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tools.map((item) => {
              const cardInner = (
                <>
                  <div className="w-9 h-9 rounded-lg bg-primary-50 dark:bg-primary-950/30 text-primary-600 dark:text-primary-400 flex items-center justify-center mb-3">
                    {item.icon}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">{item.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                </>
              );
              const cls = 'block glass-card p-5 hover:border-primary-400 dark:hover:border-primary-600/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400';
              return item.external ? (
                <a key={item.to} href={item.to} target="_blank" rel="noopener noreferrer" className={cls}>
                  {cardInner}
                </a>
              ) : (
                <Link key={item.to} to={item.to} className={cls}>
                  {cardInner}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Browse Stations */}
      <section className="py-8 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-lg sm:text-xl font-bold text-center text-slate-900 dark:text-white mb-5">
            {t.home.popularTitle}
          </h2>
          {loading ? (
            <div className="flex justify-center py-6"><div className="spinner" /></div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
              {locations.slice(0, 15).map((loc) => (
                <button
                  key={loc.name}
                  type="button"
                  onClick={() => handleExplore(loc.name)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-white dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/30 hover:border-primary-300 dark:hover:border-primary-600/50 transition-colors group text-left"
                >
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{loc.name}</span>
                  <FiArrowRight className="text-slate-300 group-hover:text-primary-500 flex-shrink-0 ml-1" size={13} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-6 px-4 border-t border-slate-200/60 dark:border-slate-800/60 mt-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
            <FiDroplet className="text-primary-600" size={14} aria-hidden="true" /> {t.home.title}
          </div>
          <p className="text-center sm:text-right">{t.home.footerNote}</p>
        </div>
      </footer>
    </div>
  );
}

function StatTile({ value, label, color }) {
  return (
    <div className="glass-card-sm p-3.5 text-center">
      <p className={`text-2xl font-extrabold tabular-nums ${color}`}>{value}</p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">{label}</p>
    </div>
  );
}

function RankMiniCard({ title, items, onPick }) {
  return (
    <div className="glass-card-sm p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
        {title}
      </p>
      <div className="space-y-1">
        {items.map((loc, i) => (
          <button
            key={loc.location}
            type="button"
            onClick={() => onPick(loc.location)}
            className="w-full flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-700/30 rounded px-1.5 py-1 transition-colors"
          >
            <span className="text-xs text-slate-700 dark:text-slate-200 truncate">
              <strong className="text-primary-500 mr-1">#{i + 1}</strong>
              {loc.location}
            </span>
            <span className="text-xs font-bold tabular-nums ml-2 text-slate-700 dark:text-slate-200">
              {loc.score}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
