import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  FiArrowRight,
  FiBookmark,
  FiChevronDown,
  FiChevronUp,
  FiNavigation,
  FiSearch,
  FiX,
} from 'react-icons/fi';
import { ALERT_THRESHOLDS, STATUS_COLORS, type WaterStatus } from '../../../shared/thresholds';
import { api } from '../lib/api';
import { getPinnedVillages, removePinnedVillage } from '../lib/pinnedVillages';
import { useLanguage } from '../context/LanguageContext';
import { StationMap } from '../components/StationMap';
import {
  Button,
  DataNotice,
  DistributionBar,
  EmptyState,
  ErrorState,
  MapLegend,
  SkeletonBox,
  StatTile,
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
  const [pinned, setPinned] = useState<string[]>(() => getPinnedVillages());
  const [showGuide, setShowGuide] = useState<boolean>(() => {
    try {
      return localStorage.getItem('jr_guide_dismissed') !== '1';
    } catch {
      return true;
    }
  });

  const toggleGuide = () => {
    setShowGuide((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('jr_guide_dismissed', next ? '0' : '1');
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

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
      <div className="border-b border-line pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold text-ink tracking-tight leading-tight">
            {t.home.title}
          </h1>
          <p className="mt-1 text-sm text-muted max-w-2xl">{t.home.lead}</p>
        </div>
        <button
          type="button"
          onClick={toggleGuide}
          className="inline-flex items-center gap-1 self-start sm:self-auto text-xs font-medium text-river underline min-h-[36px]"
        >
          {showGuide ? t.guide.hide : t.guide.show}
          {showGuide ? (
            <FiChevronUp size={14} aria-hidden="true" />
          ) : (
            <FiChevronDown size={14} aria-hidden="true" />
          )}
        </button>
      </div>

      {/* First-time 4-step guide */}
      {showGuide && (
        <section
          aria-label={t.guide.title}
          className="border border-line bg-surface rounded-sm p-4"
        >
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted mb-3">
            {t.guide.title}
          </h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              { title: t.guide.step1Title, desc: t.guide.step1Desc },
              { title: t.guide.step2Title, desc: t.guide.step2Desc },
              { title: t.guide.step3Title, desc: t.guide.step3Desc },
              { title: t.guide.step4Title, desc: t.guide.step4Desc },
            ].map((step, idx) => (
              <li key={step.title} className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-sm bg-river-tint text-river border border-river/30 text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {idx + 1}
                </span>
                <div>
                  <p className="font-semibold text-ink">{step.title}</p>
                  <p className="text-muted mt-0.5 leading-snug">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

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

      {/* Pinned villages (browser-saved, no login needed) */}
      {pinned.length > 0 && (
        <section
          aria-label={t.features.pinnedHeading}
          className="border border-line bg-surface rounded-sm p-4 space-y-2"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink inline-flex items-center gap-1.5">
              <FiBookmark size={14} className="text-river" aria-hidden="true" />
              {t.features.pinnedHeading}
            </h2>
            <span className="text-xs text-muted">{t.features.pinnedNote}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {pinned.map((name) => (
              <span
                key={name}
                className="inline-flex items-center border border-line rounded-sm bg-canvas overflow-hidden"
              >
                <Link
                  to={`/village/${encodeURIComponent(name)}`}
                  className="px-3 py-1.5 text-xs font-medium text-river underline min-h-[32px] inline-flex items-center"
                >
                  {name}
                </Link>
                <button
                  type="button"
                  aria-label={`${t.features.remove} ${name}`}
                  onClick={() => setPinned(removePinnedVillage(name))}
                  className="px-2 py-1.5 text-muted hover:text-critical hover:bg-subtle border-l border-line min-h-[32px]"
                >
                  <FiX size={12} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </section>
      )}

      {isLoading && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <SkeletonBox className="h-24" />
            <SkeletonBox className="h-24" />
            <SkeletonBox className="h-24" />
            <SkeletonBox className="h-24" />
          </div>
          <SkeletonBox className="h-[360px] sm:h-[440px]" label={t.common.loading} />
        </div>
      )}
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
          {/* Summary counts strip + proportional distribution bar */}
          <section
            aria-label={t.table.distLabel}
            className="border border-line rounded-sm bg-surface overflow-hidden"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-line">
              <StatTile
                label={t.home.stationsCount}
                value={stats.totalLocations}
                className="border-r sm:border-r-0 border-line"
              />
              <StatTile label={t.home.safeRange} value={stats.safeCount} tone="safe" />
              <StatTile
                label={t.home.warningRange}
                value={stats.warningCount}
                tone="warning"
                className="border-r sm:border-r-0 border-line"
              />
              <StatTile label={t.home.criticalRange} value={stats.criticalCount} tone="critical" />
            </div>
            <div className="px-4 py-3 border-t border-line bg-canvas/50">
              <DistributionBar
                ariaLabel={t.table.distLabel}
                segments={[
                  {
                    label: t.status.Safe,
                    value: stats.safeCount,
                    color: STATUS_COLORS.Safe,
                  },
                  {
                    label: t.status.Warning,
                    value: stats.warningCount,
                    color: STATUS_COLORS.Warning,
                  },
                  {
                    label: t.status.Critical,
                    value: stats.criticalCount,
                    color: STATUS_COLORS.Critical,
                  },
                ]}
              />
            </div>
          </section>

          {/* District threshold stress breakdown + sector demand */}
          {stats.thresholdBreakdown && (
            <section className="grid lg:grid-cols-2 gap-4">
              <div className="border border-line rounded-sm bg-surface p-4 space-y-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">{t.features.stressHeading}</h2>
                  <p className="text-xs text-muted mt-0.5">{t.features.stressSub}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    {
                      label: t.features.deepWater,
                      count: stats.thresholdBreakdown.deepWaterCount,
                      href: `/priority?minDepth=${ALERT_THRESHOLDS.criticalWaterLevel}&sort=depth_desc`,
                    },
                    {
                      label: t.features.highDepletion,
                      count: stats.thresholdBreakdown.highDepletionCount,
                      href: `/priority?minDepletion=${ALERT_THRESHOLDS.criticalDepletion}&sort=depletion_desc`,
                    },
                    {
                      label: t.features.lowRainfall,
                      count: stats.thresholdBreakdown.lowRainfallCount,
                      href: '/priority?sort=rainfall_asc',
                    },
                    {
                      label: t.features.phBand,
                      count: stats.thresholdBreakdown.phOutOfRangeCount,
                      href: '/priority',
                    },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      to={item.href}
                      className="border border-line rounded-sm p-3 bg-canvas hover:bg-subtle transition-colors"
                    >
                      <p className="text-xs text-muted">{item.label}</p>
                      <p className="text-lg font-semibold text-ink tabular-nums mt-0.5">
                        {item.count}{' '}
                        <span className="text-xs font-normal text-muted">
                          {t.features.stationsSuffix}
                        </span>
                      </p>
                    </Link>
                  ))}
                </div>
              </div>

              {stats.sectorTotals && (
                <div className="border border-line rounded-sm bg-surface p-4 space-y-3 flex flex-col justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-ink">{t.features.sectorHeading}</h2>
                    <p className="text-xs text-muted mt-0.5 tabular-nums">
                      {t.features.perCapita}:{' '}
                      <strong className="text-ink">{stats.sectorTotals.avgPerCapitaUsage}</strong>{' '}
                      l/d avg
                    </p>
                  </div>
                  <DistributionBar
                    ariaLabel={t.features.sectorHeading}
                    unit="Ml"
                    segments={[
                      {
                        label: t.features.agri,
                        value: stats.sectorTotals.agriculturalUsage,
                        color: '#1B4965',
                      },
                      {
                        label: t.features.industry,
                        value: stats.sectorTotals.industrialUsage,
                        color: '#525C65',
                      },
                      {
                        label: t.features.household,
                        value: stats.sectorTotals.householdUsage,
                        color: '#6BA4C8',
                      },
                    ]}
                  />
                </div>
              )}
            </section>
          )}

          {/* Status filters + Map + Legend */}
          <section aria-label={t.home.filterLabel} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div role="group" aria-label={t.home.filterLabel} className="flex flex-wrap gap-1.5">
                {filterButtons.map((btn) => (
                  <button
                    key={btn.key}
                    type="button"
                    aria-pressed={statusFilter === btn.key}
                    onClick={() => setStatusFilter(btn.key)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold border rounded-sm ${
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
              <div>
                <StationMap
                  stations={filteredStations}
                  onSelectStation={(name) => navigate(`/village/${encodeURIComponent(name)}`)}
                />
                <MapLegend />
              </div>
            ) : (
              <EmptyState message={t.table.noStationsMatch} />
            )}
          </section>

          {/* Priority preview: mobile cards + desktop table */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink">{t.home.tableHeading}</h2>
              <Link
                to="/priority"
                className="inline-flex items-center gap-1 text-sm font-medium text-river underline min-h-[36px]"
              >
                {t.home.openPriority} <FiArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {/* Mobile stacked cards (< sm) — prevents clipped status badges */}
            <ul className="sm:hidden border border-line rounded-sm bg-surface divide-y divide-line">
              {(priorityQuery.data?.items ?? []).map((item) => (
                <li key={item.location} className="p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/village/${encodeURIComponent(item.location)}`}
                      className="text-sm font-semibold text-river underline min-w-0 truncate"
                    >
                      {item.priorityRank}. {item.location}
                    </Link>
                    <StatusLabel status={item.status} />
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted tabular-nums">
                    <span>
                      {t.common.score}: <strong className="text-ink">{item.waterScore}</strong>
                    </span>
                    <span>
                      {t.common.depth}: {item.groundwaterLevel} m
                    </span>
                    <span>
                      {t.common.depletion}: {item.depletionRate}%
                    </span>
                    <span>
                      {t.common.rainfall}: {item.rainfall} mm
                    </span>
                    <span>({item.year})</span>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop table (sm+) */}
            <div className="hidden sm:block border border-line rounded-sm bg-surface overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[680px]">
                <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">#</th>
                    <th className="py-2.5 px-3 font-semibold">{t.table.station}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.year}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.score}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.table.status}</th>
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
