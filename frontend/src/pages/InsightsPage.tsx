import { Suspense, lazy, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FiArrowRight } from 'react-icons/fi';
import { ALERT_THRESHOLDS, type WaterStatus } from '../../../shared/thresholds';
import { api } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

const StationMap = lazy(() =>
  import('../components/StationMap').then((m) => ({ default: m.StationMap }))
);
import {
  ChartCard,
  DataNotice,
  DistributionBar,
  EmptyState,
  ErrorState,
  MapLegend,
  PageHeader,
  Skeleton,
} from '../components/ui';

type StatusFilter = 'All' | WaterStatus;

export default function InsightsPage() {
  const { lang, t } = useLanguage();
  const isMr = lang === 'mr';
  const { darkMode } = useTheme();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');

  const overviewQuery = useQuery({ queryKey: ['overview'], queryFn: api.getOverview });
  const statsQuery = useQuery({ queryKey: ['district-stats'], queryFn: api.getDistrictStats });

  const stats = statsQuery.data?.stats;
  const allStations = useMemo(() => overviewQuery.data?.data ?? [], [overviewQuery.data]);
  const mappableStations = useMemo(
    () =>
      allStations.filter(
        (s) =>
          Number.isFinite(s.coordinates?.latitude) &&
          Number.isFinite(s.coordinates?.longitude) &&
          (statusFilter === 'All' || s.status === statusFilter)
      ),
    [allStations, statusFilter]
  );

  const sectorChartData = stats?.sectorTotals
    ? [
        { name: t.features.agri, value: stats.sectorTotals.agriculturalUsage, color: '#1B4965' },
        { name: t.features.industry, value: stats.sectorTotals.industrialUsage, color: '#46606D' },
        { name: t.features.household, value: stats.sectorTotals.householdUsage, color: '#2BB3C0' },
      ]
    : [];

  const sectorTotal = sectorChartData.reduce((s, d) => s + d.value, 0);
  const agriPct =
    sectorTotal > 0 ? ((sectorChartData[0].value / sectorTotal) * 100).toFixed(1) : '0';

  const filterButtons: Array<{ key: StatusFilter; label: string; count?: number }> = [
    { key: 'All', label: t.common.all, count: stats?.totalLocations },
    { key: 'Critical', label: t.status.Critical, count: stats?.criticalCount },
    { key: 'Warning', label: t.status.Warning, count: stats?.warningCount },
    { key: 'Safe', label: t.status.Safe, count: stats?.safeCount },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={isMr ? 'जिल्हा अंतर्दृष्टी' : 'District Insights'}
        lead={
          isMr
            ? 'नाशिकमधील ३१४ स्थानकांची क्षेत्रनिहाय पाणी मागणी, गंभीर सीमा आणि नकाशा.'
            : 'Sector water demand, threshold stress counts, and station map across 314 Nashik stations.'
        }
        actions={
          <>
            <Link
              to="/compare"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold border border-line rounded bg-surface hover:border-aqua text-ink"
            >
              {t.nav.compare} <FiArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link
              to="/data-method"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold border border-line rounded bg-surface hover:border-aqua text-river"
            >
              {t.nav.dataMethod}
            </Link>
          </>
        }
      />

      <DataNotice />

      {(statsQuery.isLoading || overviewQuery.isLoading) && (
        <div className="space-y-4">
          <Skeleton className="h-72" />
          <Skeleton className="h-96" />
        </div>
      )}
      {(statsQuery.error || overviewQuery.error) && (
        <ErrorState
          message={(statsQuery.error || overviewQuery.error)!.message}
          onRetry={() => {
            statsQuery.refetch();
            overviewQuery.refetch();
          }}
        />
      )}

      {stats && stats.sectorTotals && (
        <>
          <ChartCard
            title={t.features.sectorHeading}
            subtitle={
              isMr
                ? `एकूण नोंदवलेला वापर: ${stats.sectorTotals.totalConsumption.toLocaleString('en-IN')} Ml · प्रति व्यक्ती सरासरी: ${stats.sectorTotals.avgPerCapitaUsage} l/d`
                : `Recorded total: ${stats.sectorTotals.totalConsumption.toLocaleString('en-IN')} Ml · Avg per capita: ${stats.sectorTotals.avgPerCapitaUsage} l/d`
            }
            takeaway={
              isMr
                ? `मुख्य निष्कर्ष: शेती क्षेत्राचा वाटा ${agriPct}% आहे. त्यामुळे ठिबक सिंचन व पीक नियोजनातून सर्वाधिक पाणी बचत होऊ शकते. (सूचना: मूळ CSV मधील ६ ओळींमध्ये क्षेत्रांची बेरीज एकूण वापरापेक्षा थोडी वेगळी आहे.)`
                : `Takeaway: Agriculture accounts for ${agriPct}% of summed sector demand across Nashik stations — drip irrigation and crop choices offer the largest water savings. (Data note: in 6 CSV rows, the sector sum differs slightly from total consumption.)`
            }
          >
            <div className="space-y-5">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={sectorChartData}
                    margin={{ top: 10, right: 16, left: 12, bottom: 8 }}
                  >
                    <CartesianGrid stroke={darkMode ? '#284250' : '#D4E0E6'} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: darkMode ? '#9CB4C0' : '#46606D', fontSize: 13 }}
                    />
                    <YAxis
                      tick={{ fill: darkMode ? '#9CB4C0' : '#46606D', fontSize: 12 }}
                      label={{
                        value: 'Ml',
                        angle: -90,
                        position: 'insideLeft',
                        style: { fill: darkMode ? '#9CB4C0' : '#46606D', fontSize: 12 },
                      }}
                    />
                    <Tooltip
                      formatter={(val) => [
                        `${Number(val).toLocaleString('en-IN')} Ml`,
                        isMr ? 'वापर' : 'Demand',
                      ]}
                      contentStyle={{
                        backgroundColor: darkMode ? '#15252E' : '#FFFFFF',
                        borderColor: darkMode ? '#284250' : '#D4E0E6',
                        borderRadius: 12,
                        fontSize: 13,
                      }}
                    />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} isAnimationActive={false}>
                      {sectorChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <DistributionBar
                ariaLabel={t.features.sectorHeading}
                unit="Ml"
                segments={sectorChartData.map((d) => ({
                  label: d.name,
                  value: d.value,
                  color: d.color,
                }))}
              />
            </div>
          </ChartCard>

          {stats.thresholdBreakdown && (
            <ChartCard title={t.features.stressHeading} subtitle={t.features.stressSub}>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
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
                    className="p-4 rounded border border-line bg-canvas hover:border-aqua min-h-[84px] flex flex-col justify-between"
                  >
                    <p className="text-sm text-muted">{item.label}</p>
                    <p className="text-2xl font-bold text-ink tabular-nums">
                      {item.count}{' '}
                      <span className="text-xs font-medium text-muted">
                        {t.features.stationsSuffix}
                      </span>
                    </p>
                  </Link>
                ))}
              </div>
            </ChartCard>
          )}
        </>
      )}

      {/* Map rendered only when valid coordinates exist */}
      {allStations.length > 0 && (
        <ChartCard
          title={isMr ? 'नाशिक स्थानक नकाशा' : 'Nashik station map'}
          subtitle={
            isMr
              ? 'स्थितीनुसार फिल्टर करा किंवा गावाचा तपशील पाहण्यासाठी बिंदूवर क्लिक करा.'
              : 'Filter by status or click any dot to open that village record.'
          }
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div role="group" aria-label={t.home.filterLabel} className="flex flex-wrap gap-2">
                {filterButtons.map((btn) => (
                  <button
                    key={btn.key}
                    type="button"
                    aria-pressed={statusFilter === btn.key}
                    onClick={() => setStatusFilter(btn.key)}
                    className={`min-h-[44px] px-3.5 py-1.5 text-sm font-semibold border rounded ${
                      statusFilter === btn.key
                        ? 'bg-river text-white border-river dark:text-[#0E1A21]'
                        : 'bg-canvas text-ink border-line hover:bg-subtle'
                    }`}
                  >
                    {btn.label}
                    {btn.count !== undefined ? ` (${btn.count})` : ''}
                  </button>
                ))}
              </div>
              <p className="text-sm text-muted tabular-nums">
                {t.home.showingCount} {mappableStations.length} {t.home.ofCount}{' '}
                {allStations.length}
              </p>
            </div>

            {mappableStations.length > 0 ? (
              <div>
                <Suspense fallback={<Skeleton className="h-[360px] sm:h-[440px]" />}>
                  <StationMap
                    stations={mappableStations}
                    onSelectStation={(name) => navigate(`/village/${encodeURIComponent(name)}`)}
                  />
                </Suspense>
                <MapLegend />
              </div>
            ) : (
              <EmptyState message={t.table.noStationsMatch} />
            )}
          </div>
        </ChartCard>
      )}
    </div>
  );
}
