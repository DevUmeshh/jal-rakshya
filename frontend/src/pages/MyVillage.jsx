import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiMapPin, FiSearch, FiNavigation, FiAlertCircle,
  FiArrowRight, FiCheckCircle, FiCloudRain, FiColumns, FiBarChart2,
} from 'react-icons/fi';
import { fetchLocations, fetchNearbyLocations, fetchLocationSummary } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import StatusBadge from '../components/StatusBadge';
import SnapshotBanner from '../components/SnapshotBanner';
import LoadingSpinner from '../components/LoadingSpinner';

export default function MyVillage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [locations, setLocations] = useState([]);
  const [search, setSearch] = useState('');
  const [showList, setShowList] = useState(false);
  const [selectedName, setSelectedName] = useState('');
  const [distanceKm, setDistanceKm] = useState(null);
  const [nearbyList, setNearbyList] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [gpsError, setGpsError] = useState('');

  useEffect(() => {
    fetchLocations('', 1, 500)
      .then((res) => setLocations(res.data || []))
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return locations.slice(0, 12);
    return locations.filter((l) => l.name.toLowerCase().includes(q)).slice(0, 12);
  }, [locations, search]);

  const loadStation = async (name, dist = null) => {
    setSelectedName(name);
    setSearch(name);
    setDistanceKm(dist);
    setShowList(false);
    setError('');
    setLoading(true);
    try {
      const res = await fetchLocationSummary(name);
      setSummary(res.summary);
    } catch (err) {
      setSummary(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUseGps = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError(t.myVillage.gpsDenied);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetchNearbyLocations(latitude, longitude, 5);
          const stations = res.data || [];
          setNearbyList(stations);
          if (stations.length) {
            await loadStation(stations[0].location, stations[0].distanceKm);
          } else {
            setGpsError(t.common.noData);
          }
        } catch (err) {
          setGpsError(err.message);
        } finally {
          setLocating(false);
        }
      },
      () => {
        setGpsError(t.myVillage.gpsDenied);
        setLocating(false);
      },
      { timeout: 10000, maximumAge: 60000 }
    );
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-8">
      <header className="mb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          {t.myVillage.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {t.myVillage.subtitle}
        </p>
      </header>

      <SnapshotBanner className="mb-5" />

      {/* GPS + Search Card */}
      <div className="glass-card p-4 sm:p-5 mb-6">
        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-3 mb-4"
        >
          <FiNavigation size={15} aria-hidden="true" />
          {locating ? t.myVillage.locating : t.myVillage.useGps}
        </button>

        {gpsError && (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-950/20 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
            <FiAlertCircle className="flex-shrink-0 mt-0.5" size={14} aria-hidden="true" />
            <span>{gpsError}</span>
          </div>
        )}

        <div className="relative">
          <label htmlFor="village-search" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            {t.myVillage.orSearch}
          </label>
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} aria-hidden="true" />
            <input
              id="village-search"
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setShowList(true); }}
              onFocus={() => setShowList(true)}
              placeholder={t.common.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              role="combobox"
              aria-expanded={showList}
              aria-autocomplete="list"
              aria-controls="village-options"
            />
          </div>
          {showList && filtered.length > 0 && (
            <ul
              id="village-options"
              role="listbox"
              className="absolute z-30 w-full mt-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg max-h-60 overflow-y-auto"
            >
              {filtered.map((loc) => (
                <li key={loc.name}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={loc.name === selectedName}
                    onClick={() => loadStation(loc.name, null)}
                    className="w-full text-left px-3.5 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-700/40 flex items-center gap-2 border-b border-slate-100 dark:border-slate-700/30 last:border-0"
                  >
                    <FiMapPin size={13} className="text-primary-500 flex-shrink-0" aria-hidden="true" />
                    <span className="text-slate-800 dark:text-slate-100">{loc.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* States */}
      {loading && <LoadingSpinner text={t.common.loading} />}

      {error && !loading && (
        <div role="alert" className="glass-card p-5 border-red-200 dark:border-red-800/40 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {!loading && !summary && !error && (
        <div className="glass-card p-6 text-center text-sm text-slate-500 dark:text-slate-400">
          <FiMapPin className="mx-auto mb-2 text-primary-500" size={22} aria-hidden="true" />
          <p>{t.myVillage.emptyPrompt}</p>
        </div>
      )}

      {!loading && summary && (
        <div className="space-y-4">
          {/* Plain Answer Card */}
          <section aria-labelledby="plain-answer-title" className="glass-card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {distanceKm !== null ? `${t.myVillage.nearestLabel} · ${distanceKm} ${t.myVillage.kmAway}` : t.myVillage.nearestLabel}
                </p>
                <h2 id="plain-answer-title" className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                  {summary.location}
                </h2>
              </div>
              <StatusBadge status={summary.status} size="lg" />
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/40 p-4 mb-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-600 dark:text-primary-400 mb-1">
                {t.myVillage.plainAnswerHeading}
              </p>
              <p className="text-base font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                {summary.plainAnswer}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                {t.myVillage.dataYearLabel}: <strong className="text-slate-700 dark:text-slate-200">{summary.year}</strong>
                {' · '}
                {t.common.source}: {summary.source}
              </p>
            </div>

            {/* Key metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <MetricBox label={t.common.score} value={`${summary.waterScore}/100`} />
              <MetricBox label={t.common.depth} value={`${summary.groundwaterLevel} m`} />
              <MetricBox label={t.common.rainfall} value={`${summary.rainfall} mm`} />
              <MetricBox label={t.common.depletion} value={`${summary.depletionRate}%`} />
            </div>

            {summary.reasons?.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                  {t.myVillage.reasonsHeading}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {summary.reasons.map((r) => (
                    <span
                      key={r}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300 border border-red-200/70 dark:border-red-800/40"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!summary.trendAvailable && (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 italic">
                {t.common.noMultiYearNotice}
              </p>
            )}
          </section>

          {/* 3 Actions */}
          <section aria-labelledby="actions-title" className="glass-card p-5 sm:p-6">
            <h2 id="actions-title" className="section-title mb-3">
              {t.myVillage.actionsHeading}
            </h2>
            <ol className="space-y-3">
              {(summary.recommendedActions || []).slice(0, 3).map((act, idx) => (
                <li
                  key={act.key || idx}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/40"
                >
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary-600 text-white text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <FiCheckCircle className="text-teal-500" size={13} aria-hidden="true" />
                      {act.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {act.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            {/* Quick links */}
            <div className="grid sm:grid-cols-3 gap-2.5 mt-5">
              <Link
                to={`/compare?station=${encodeURIComponent(summary.location)}`}
                className="btn-secondary text-xs flex items-center justify-center gap-1.5 py-2.5"
              >
                <FiColumns size={13} aria-hidden="true" /> {t.myVillage.compareNearbyBtn}
              </Link>
              <Link
                to={`/dashboard/${encodeURIComponent(summary.location)}`}
                className="btn-secondary text-xs flex items-center justify-center gap-1.5 py-2.5"
              >
                <FiBarChart2 size={13} aria-hidden="true" /> {t.myVillage.openDashboardBtn}
              </Link>
              <Link
                to={`/calculator?station=${encodeURIComponent(summary.location)}`}
                className="btn-secondary text-xs flex items-center justify-center gap-1.5 py-2.5"
              >
                <FiCloudRain size={13} aria-hidden="true" /> {t.myVillage.openCalculatorBtn}
              </Link>
            </div>
          </section>

          {/* Other nearby stations from GPS search */}
          {nearbyList.length > 1 && (
            <section className="glass-card p-5">
              <h2 className="section-title mb-3">{t.compare.nearbyStations}</h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-700/40">
                {nearbyList.map((s) => (
                  <button
                    key={s.location}
                    type="button"
                    onClick={() => loadStation(s.location, s.distanceKm)}
                    className="w-full py-2.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-lg transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{s.location}</p>
                      <p className="text-[11px] text-slate-500">{s.distanceKm} {t.myVillage.kmAway} · {s.year}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={s.status} />
                      <FiArrowRight size={13} className="text-slate-400" aria-hidden="true" />
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function MetricBox({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200/70 dark:border-slate-700/40 bg-white dark:bg-slate-900/40 p-3">
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{value}</p>
    </div>
  );
}
