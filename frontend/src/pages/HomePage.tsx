import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  FiArrowRight,
  FiBarChart2,
  FiBookmark,
  FiCloudRain,
  FiList,
  FiNavigation,
  FiX,
} from 'react-icons/fi';
import { STATUS_COLORS } from '../../../shared/thresholds';
import { api } from '../lib/api';
import { getPinnedVillages, removePinnedVillage } from '../lib/pinnedVillages';
import { useLanguage } from '../context/LanguageContext';
import {
  Button,
  DataNotice,
  DistributionBar,
  ErrorState,
  SearchInput,
  Skeleton,
  StatCard,
  StatusBadge,
  Stepper,
} from '../components/ui';

export default function HomePage() {
  const { lang, t } = useLanguage();
  const isMr = lang === 'mr';
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [searchFeedback, setSearchFeedback] = useState('');
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [nearestCoords, setNearestCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [pinned, setPinned] = useState<string[]>(() => getPinnedVillages());

  const overviewQuery = useQuery({ queryKey: ['overview'], queryFn: api.getOverview });
  const statsQuery = useQuery({ queryKey: ['district-stats'], queryFn: api.getDistrictStats });
  const nearbyQuery = useQuery({
    queryKey: ['nearby', nearestCoords?.lat, nearestCoords?.lng],
    queryFn: () => api.getNearby(nearestCoords!.lat, nearestCoords!.lng, 4),
    enabled: Boolean(nearestCoords),
  });

  const allStations = useMemo(() => overviewQuery.data?.data ?? [], [overviewQuery.data]);
  const stats = statsQuery.data?.stats;

  const searchMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return allStations.filter((s) => s.location.toLowerCase().includes(q)).slice(0, 8);
  }, [allStations, search]);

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

  return (
    <div className="space-y-8">
      {/* Calm hero with one-line promise + large village search */}
      <section className="bg-surface border border-line rounded p-5 sm:p-8 shadow-soft space-y-5">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-river mb-2">
            {isMr ? 'नाशिक जिल्हा · ३१४ भूजल स्थानके' : 'Nashik District · 314 groundwater stations'}
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight leading-tight">
            {isMr
              ? 'तुमच्या गावाचे पाणी सुरक्षित आहे का ते तपासा.'
              : 'Know if your village groundwater is safe — and what to do next.'}
          </h1>
          <p className="mt-2 text-base text-muted">
            {isMr
              ? 'खोली, पाऊस आणि घट दराची स्पष्ट माहिती एकाच ठिकाणी (नोंद वर्ष २०१६–२०२१).'
              : 'Plain-language status, well depth, rainfall, and practical actions from recorded 2016–2021 station snapshots.'}
          </p>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col sm:flex-row gap-3 sm:items-end max-w-3xl"
        >
          <div className="flex-1 min-w-0 relative">
            <SearchInput
              id="home-search"
              label={t.common.searchLabel}
              placeholder={t.common.searchPlaceholder}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSearchFeedback('');
              }}
              large
            />
            {searchMatches.length > 0 && (
              <ul
                aria-label="Matching stations"
                className="absolute z-30 left-0 right-0 mt-1.5 bg-surface border border-line rounded shadow-card divide-y divide-line max-h-72 overflow-y-auto"
              >
                {searchMatches.map((s) => (
                  <li key={s.location}>
                    <Link
                      to={`/village/${encodeURIComponent(s.location)}`}
                      className="flex items-center justify-between gap-3 px-4 min-h-[48px] text-base hover:bg-subtle"
                    >
                      <span className="truncate font-medium text-ink">
                        {s.location}{' '}
                        <span className="text-xs text-muted tabular-nums">({s.year})</span>
                      </span>
                      <StatusBadge status={s.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Button type="submit" className="sm:w-auto w-full min-h-[52px] px-6 text-base">
            {t.common.viewRecord}
          </Button>
          <Button
            variant="secondary"
            onClick={handleUseLocation}
            disabled={locating}
            className="sm:w-auto w-full min-h-[52px]"
          >
            <FiNavigation size={16} aria-hidden="true" />
            {locating ? t.common.locating : t.common.useLocation}
          </Button>
        </form>

        {searchFeedback && (
          <p role="status" className="text-sm text-warning font-semibold">
            {searchFeedback}
          </p>
        )}
        {gpsError && (
          <p role="alert" className="text-sm text-critical font-semibold">
            {gpsError}
          </p>
        )}

        {nearbyQuery.data?.data && nearbyQuery.data.data.length > 0 && (
          <div className="pt-3 border-t border-line space-y-2 max-w-3xl">
            <h2 className="text-sm font-bold text-ink">{t.home.nearestPrompt}</h2>
            <ul className="grid sm:grid-cols-2 gap-2">
              {nearbyQuery.data.data.map((s) => (
                <li key={s.location}>
                  <Link
                    to={`/village/${encodeURIComponent(s.location)}`}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[48px] bg-canvas border border-line rounded hover:border-aqua"
                  >
                    <span className="min-w-0 truncate">
                      <span className="font-semibold text-river underline">{s.location}</span>
                      <span className="text-xs text-muted ml-2 tabular-nums">
                        {s.distanceKm} km · {s.year}
                      </span>
                    </span>
                    <StatusBadge status={s.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 3 key district figures */}
      <section aria-label={isMr ? 'जिल्हा आकडेवारी' : 'Key district figures'} className="space-y-4">
        {statsQuery.isLoading && (
          <div className="grid sm:grid-cols-3 gap-4">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        )}
        {statsQuery.error && (
          <ErrorState
            message={statsQuery.error.message}
            onRetry={() => {
              statsQuery.refetch();
              overviewQuery.refetch();
            }}
          />
        )}
        {stats && (
          <>
            <div className="grid sm:grid-cols-3 gap-4">
              <StatCard
                label={isMr ? 'एकूण नोंदवलेली स्थानके' : 'Stations recorded'}
                value={stats.totalLocations}
                sublabel={
                  stats.yearRange
                    ? `${isMr ? 'नोंद वर्षे' : 'Snapshot years'}: ${stats.yearRange.min}–${stats.yearRange.max}`
                    : undefined
                }
                tone="river"
              />
              <StatCard
                label={isMr ? 'गंभीर स्थानके (0–39 गुण)' : 'Critical stations (score 0–39)'}
                value={stats.criticalCount}
                sublabel={`${((stats.criticalCount / stats.totalLocations) * 100).toFixed(1)}% ${isMr ? 'तातडीचे लक्ष आवश्यक' : 'need priority action'}`}
                tone="critical"
              />
              <StatCard
                label={isMr ? 'इशारा स्थानके (40–69 गुण)' : 'Warning stations (score 40–69)'}
                value={stats.warningCount}
                sublabel={`${((stats.warningCount / stats.totalLocations) * 100).toFixed(1)}% ${isMr ? 'सजग वापर आवश्यक' : 'need careful water use'}`}
                tone="warning"
              />
            </div>

            <div className="bg-surface border border-line rounded p-4 shadow-soft">
              <DistributionBar
                ariaLabel={t.table.distLabel}
                segments={[
                  { label: t.status.Safe, value: stats.safeCount, color: STATUS_COLORS.Safe },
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
          </>
        )}
      </section>

      {/* Primary shortcuts */}
      <section
        aria-label={isMr ? 'त्वरित साधने' : 'Next steps'}
        className="grid md:grid-cols-3 gap-4"
      >
        <Link
          to="/priority"
          className="group bg-surface border border-line rounded p-5 shadow-soft hover:border-aqua flex flex-col justify-between gap-4 min-h-[136px]"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="w-10 h-10 rounded bg-river-tint text-river flex items-center justify-center flex-shrink-0">
              <FiList size={20} aria-hidden="true" />
            </span>
            <FiArrowRight
              size={18}
              className="text-muted group-hover:text-river mt-1"
              aria-hidden="true"
            />
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink">
              {isMr ? 'प्राधान्य यादी पहा' : 'Open priority list'}
            </h2>
            <p className="text-sm text-muted mt-0.5">
              {isMr
                ? 'सर्वात जास्त ताण असलेली गावे शोधा व तुलना करा.'
                : 'Find and filter the most stressed villages across Nashik.'}
            </p>
          </div>
        </Link>

        <Link
          to="/calculator"
          className="group bg-surface border border-line rounded p-5 shadow-soft hover:border-aqua flex flex-col justify-between gap-4 min-h-[136px]"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="w-10 h-10 rounded bg-aqua-tint text-river flex items-center justify-center flex-shrink-0">
              <FiCloudRain size={20} aria-hidden="true" />
            </span>
            <FiArrowRight
              size={18}
              className="text-muted group-hover:text-river mt-1"
              aria-hidden="true"
            />
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink">
              {isMr ? 'पाऊसपाणी संकलन गणित' : 'Harvesting calculator'}
            </h2>
            <p className="text-sm text-muted mt-0.5">
              {isMr
                ? 'छतावरून दरवर्षी किती लिटर पाणी साचेल ते काढा.'
                : 'Estimate litres of rooftop rainwater per year with formula.'}
            </p>
          </div>
        </Link>

        <Link
          to="/insights"
          className="group bg-surface border border-line rounded p-5 shadow-soft hover:border-aqua flex flex-col justify-between gap-4 min-h-[136px]"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="w-10 h-10 rounded bg-subtle text-river flex items-center justify-center flex-shrink-0">
              <FiBarChart2 size={20} aria-hidden="true" />
            </span>
            <FiArrowRight
              size={18}
              className="text-muted group-hover:text-river mt-1"
              aria-hidden="true"
            />
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink">
              {isMr ? 'जिल्हा अंतर्दृष्टी व नकाशा' : 'District insights & map'}
            </h2>
            <p className="text-sm text-muted mt-0.5">
              {isMr
                ? 'शेती, उद्योग व घरगुती मागणी आणि स्थानक नकाशा पहा.'
                : 'Explore sector water demand and the Nashik station map.'}
            </p>
          </div>
        </Link>
      </section>

      {/* Pinned villages strip */}
      {pinned.length > 0 && (
        <section
          aria-label={t.features.pinnedHeading}
          className="bg-surface border border-line rounded p-5 shadow-soft space-y-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-bold text-ink inline-flex items-center gap-2">
              <FiBookmark size={16} className="text-aqua" aria-hidden="true" />
              {t.features.pinnedHeading}
            </h2>
            <span className="text-xs text-muted">{t.features.pinnedNote}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {pinned.map((name) => (
              <span
                key={name}
                className="inline-flex items-center border border-line rounded bg-canvas overflow-hidden"
              >
                <Link
                  to={`/village/${encodeURIComponent(name)}`}
                  className="px-3.5 min-h-[44px] inline-flex items-center text-sm font-semibold text-river underline"
                >
                  {name}
                </Link>
                <button
                  type="button"
                  aria-label={`${t.features.remove} ${name}`}
                  onClick={() => setPinned(removePinnedVillage(name))}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted hover:text-critical hover:bg-critical-bg border-l border-line"
                >
                  <FiX size={15} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Calm 4-step how-to */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">{t.guide.title}</h2>
        <Stepper
          ariaLabel={t.guide.title}
          steps={[
            { title: t.guide.step1Title, description: t.guide.step1Desc },
            { title: t.guide.step2Title, description: t.guide.step2Desc },
            { title: t.guide.step3Title, description: t.guide.step3Desc },
            { title: t.guide.step4Title, description: t.guide.step4Desc },
          ]}
        />
      </section>

      <DataNotice />
    </div>
  );
}
