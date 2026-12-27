import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiArrowRight, FiNavigation, FiSearch } from 'react-icons/fi';
import type { WaterStatus } from '../../../shared/thresholds';
import { api } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import { StationMap } from '../components/StationMap';
import {
  Button,
  DataNotice,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusLabel,
} from '../components/ui';

type StatusFilter = 'All' | WaterStatus;

export default function HomePage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [searchFeedback, setSearchFeedback] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [nearestCoords, setNearestCoords] = useState<{ lat: number; lng: number } | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['overview'],
    queryFn: api.getOverview,
  });
  const statsQuery = useQuery({
    queryKey: ['district-stats'],
    queryFn: api.getDistrictStats,
  });
  const priorityQuery = useQuery({
    queryKey: ['home-priority'],
    queryFn: () => api.getPriority({ sort: 'score_asc', page: 1, limit: 10 }),
  });
  const nearbyQuery = useQuery({
    queryKey: ['nearby', nearestCoords?.lat, nearestCoords?.lng],
    queryFn: () => api.getNearby(nearestCoords!.lat, nearestCoords!.lng, 5),
    enabled: Boolean(nearestCoords),
  });
  const linksQuery = useQuery({
    queryKey: ['official-links'],
    queryFn: api.getOfficialLinks,
  });

  const allStations = useMemo(() => overviewQuery.data?.data ?? [], [overviewQuery.data]);
  const stats = statsQuery.data?.stats;

  const filteredStations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allStations.filter((s) => {
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (q && !s.location.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allStations, search, statusFilter]);

  const searchMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return filteredStations.slice(0, 8);
  }, [filteredStations, search]);

  const handleUseLocation = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError(t.common.gpsError);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNearestCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setGpsError(t.common.gpsError);
        setLocating(false);
      },
      { timeout: 10000 }
    );
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!search.trim()) {
      setSearchFeedback(t.home.searchEmpty);
      return;
    }
    const target = searchMatches[0];
    if (target) {
      setSearchFeedback('');
      navigate(`/village/${encodeURIComponent(target.location)}`);
    } else {
      setSearchFeedback(t.home.searchNoMatch);
    }
  };

  const isLoading = overviewQuery.isLoading || statsQuery.isLoading;
  const loadError = overviewQuery.error || statsQuery.error;

  const filterButtons: Array<{ key: StatusFilter; label: string; count?: number }> = [
    { key: 'All', label: t.common.all, count: stats?.totalLocations },
    { key: 'Critical', label: t.status.Critical, count: stats?.criticalCount },
    { key: 'Warning', label: t.status.Warning, count: stats?.warningCount },
    { key: 'Safe', label: t.status.Safe, count: stats?.safeCount },
  ];

  return (
    <div className="space-y-6">
      {/* Compact title row (no giant hero) */}
      <div className="border-b border-line pb-4">
        <h1 className="text-2xl sm:text-[28px] font-semibold text-ink tracking-tight leading-tight">
          {t.home.title}
        </h1>
        <p className="mt-1 text-sm text-muted max-w-2xl">{t.home.lead}</p>
      </div>

      {/* Search + Use my location FIRST */}
      <section
        aria-label={t.common.searchLabel}
        className="bg-surface border border-line rounded-sm p-4"
      >
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col sm:flex-row gap-2 sm:items-end"
        >
          <div className="flex-1 min-w-0 relative">
            <label htmlFor="home-search" className="block text-xs font-semibold text-ink mb-1">
              {t.common.searchLabel}
            </label>
            <div className="relative">
              <FiSearch
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="home-search"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSearchFeedback('');
                }}
                placeholder={t.common.searchPlaceholder}
                autoComplete="off"
                className="w-full pl-9 pr-3 py-2 text-sm bg-canvas border border-line rounded-sm text-ink placeholder:text-muted"
              />
            </div>
            {searchMatches.length > 0 && (
              <ul
                aria-label="Matching stations"
                className="absolute z-30 left-0 right-0 mt-1 bg-surface border border-line rounded-sm divide-y divide-line max-h-60 overflow-y-auto"
              >
                {searchMatches.map((s) => (
                  <li key={s.location}>
                    <Link
                      to={`/village/${encodeURIComponent(s.location)}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-subtle"
                    >
                      <span className="truncate font-medium text-ink">
                        {s.location}
                        <span className="text-xs text-muted ml-2">({s.year})</span>
                      </span>
                      <StatusLabel status={s.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Button type="submit" className="sm:w-auto w-full">
            {t.common.viewRecord}
          </Button>
          <Button
            variant="secondary"
            onClick={handleUseLocation}
            disabled={locating}
            className="sm:w-auto w-full"
          >
            <FiNavigation size={14} aria-hidden="true" />
            {locating ? t.common.locating : t.common.useLocation}
          </Button>
        </form>

        {searchFeedback && (
          <p role="status" className="mt-2 text-xs text-warning font-medium">
            {searchFeedback}
          </p>
        )}
        {gpsError && (
          <p role="alert" className="mt-2 text-xs text-critical font-medium">
            {gpsError}
          </p>
        )}

        {nearbyQuery.data?.data && nearbyQuery.data.data.length > 0 && (
          <div className="mt-4 pt-3 border-t border-line">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">
              {t.home.nearestPrompt}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[420px]">
                <thead className="text-xs text-muted border-b border-line">
                  <tr>
                    <th className="py-1.5 pr-3 font-semibold">Station</th>
                    <th className="py-1.5 px-3 font-semibold">{t.common.distance}</th>
                    <th className="py-1.5 px-3 font-semibold">{t.common.year}</th>
                    <th className="py-1.5 pl-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {nearbyQuery.data.data.map((s) => (
                    <tr key={s.location}>
                      <td className="py-2 pr-3">
                        <Link
                          to={`/village/${encodeURIComponent(s.location)}`}
                          className="text-river font-medium underline"
                        >
                          {s.location}
                        </Link>
                      </td>
                      <td className="py-2 px-3 tabular-nums">{s.distanceKm} km</td>
                      <td className="py-2 px-3 tabular-nums">{s.year}</td>
                      <td className="py-2 pl-3">
                        <StatusLabel status={s.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <DataNotice />

      {isLoading && <LoadingState />}
      {loadError && (
        <ErrorState
          message={loadError.message}
          onRetry={() => {
            overviewQuery.refetch();
            statsQuery.refetch();
          }}
        />
      )}

      {!isLoading && !loadError && stats && (
        <>
          {/* Summary counts strip (single threshold source) */}
          <section
            aria-label="District status counts"
            className="grid grid-cols-2 sm:grid-cols-4 border border-line rounded-sm bg-surface divide-y sm:divide-y-0 sm:divide-x divide-line"
          >
            <div className="p-4 border-r sm:border-r-0 border-line">
              <p className="text-xs text-muted">{t.home.stationsCount}</p>
              <p className="text-2xl font-semibold text-ink tabular-nums mt-0.5">
                {stats.totalLocations}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-muted">{t.home.safeRange}</p>
              <p className="text-2xl font-semibold text-safe tabular-nums mt-0.5">
                {stats.safeCount}
              </p>
            </div>
            <div className="p-4 border-r sm:border-r-0 border-line">
              <p className="text-xs text-muted">{t.home.warningRange}</p>
              <p className="text-2xl font-semibold text-warning tabular-nums mt-0.5">
                {stats.warningCount}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-muted">{t.home.criticalRange}</p>
              <p className="text-2xl font-semibold text-critical tabular-nums mt-0.5">
                {stats.criticalCount}
              </p>
            </div>
          </section>

          {/* Status filters + Map */}
          <section aria-label={t.home.filterLabel} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div role="group" aria-label={t.home.filterLabel} className="flex flex-wrap gap-1.5">
                {filterButtons.map((btn) => (
                  <button
                    key={btn.key}
                    type="button"
                    aria-pressed={statusFilter === btn.key}
                    onClick={() => setStatusFilter(btn.key)}
                    className={`px-3 py-1.5 text-xs font-semibold border rounded-sm ${
                      statusFilter === btn.key
                        ? 'bg-river text-white border-river dark:text-[#14191D]'
                        : 'bg-surface text-ink border-line hover:bg-subtle'
                    }`}
                  >
                    {btn.label}
                    {btn.count !== undefined ? ` (${btn.count})` : ''}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted tabular-nums">
                {t.home.showingCount} {filteredStations.length} {t.home.ofCount}{' '}
                {allStations.length}
              </p>
            </div>

            {filteredStations.length > 0 ? (
              <StationMap
                stations={filteredStations}
                onSelectStation={(name) => navigate(`/village/${encodeURIComponent(name)}`)}
              />
            ) : (
              <EmptyState message="No stations match the current search and status filter." />
            )}
          </section>

          {/* Priority preview table */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink">{t.home.tableHeading}</h2>
              <Link
                to="/priority"
                className="inline-flex items-center gap-1 text-sm font-medium text-river underline"
              >
                {t.home.openPriority} <FiArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <div className="border border-line rounded-sm bg-surface overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[680px]">
                <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">#</th>
                    <th className="py-2.5 px-3 font-semibold">Station</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.year}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.score}</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.depth}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.depletion}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.rainfall}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {(priorityQuery.data?.items ?? []).map((item) => (
                    <tr key={item.location} className="hover:bg-subtle/60">
                      <td className="py-2.5 px-3 tabular-nums text-muted">{item.priorityRank}</td>
                      <td className="py-2.5 px-3 font-medium">
                        <Link
                          to={`/village/${encodeURIComponent(item.location)}`}
                          className="text-river underline"
                        >
                          {item.location}
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">{item.year}</td>
                      <td className="py-2.5 px-3 tabular-nums font-semibold">{item.waterScore}</td>
                      <td className="py-2.5 px-3">
                        <StatusLabel status={item.status} />
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">{item.groundwaterLevel} m</td>
                      <td className="py-2.5 px-3 tabular-nums">{item.depletionRate}%</td>
                      <td className="py-2.5 px-3 tabular-nums">{item.rainfall} mm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Official portals list (plain links, no generated gov updates) */}
          {linksQuery.data?.links && (
            <section className="border-t border-line pt-6">
              <h2 className="text-lg font-semibold text-ink">{t.common.officialHeading}</h2>
              <p className="text-xs text-muted mt-0.5 mb-3">{t.common.officialNote}</p>
              <ul className="border border-line rounded-sm bg-surface divide-y divide-line">
                {linksQuery.data.links.map((link) => (
                  <li
                    key={link.id}
                    className="p-3 sm:flex sm:items-baseline sm:justify-between gap-4"
                  >
                    <div>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-semibold text-river underline"
                      >
                        {link.name}
                      </a>
                      <p className="text-xs text-muted mt-0.5">{link.description}</p>
                    </div>
                    <span className="text-xs text-muted whitespace-nowrap">{link.category}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
