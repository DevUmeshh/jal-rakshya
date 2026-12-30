import { Suspense, lazy, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiArrowLeft, FiBookmark, FiCloudRain, FiFileText } from 'react-icons/fi';
import { api } from '../lib/api';
import { isVillagePinned, togglePinnedVillage } from '../lib/pinnedVillages';
import {
  formatAction,
  formatHistoryGate,
  formatPlainAnswer,
  formatReasonSummary,
} from '../lib/localizeSummary';
import { useLanguage } from '../context/LanguageContext';
import { WellCrossSection } from '../components/WellCrossSection';

const StationMap = lazy(() =>
  import('../components/StationMap').then((m) => ({ default: m.StationMap }))
);
import {
  Button,
  ChartCard,
  DataNotice,
  DistributionBar,
  ErrorState,
  MapLegend,
  Skeleton,
  StatCard,
  StatusBadge,
} from '../components/ui';
import type { StationOverview } from '../types/api';

export default function VillagePage() {
  const { name = '' } = useParams();
  const stationName = decodeURIComponent(name);
  const { lang, t } = useLanguage();
  const isMr = lang === 'mr';
  const [pinned, setPinned] = useState<boolean>(() => isVillagePinned(stationName));

  const summaryQuery = useQuery({
    queryKey: ['station-summary', stationName],
    queryFn: () => api.getStationSummary(stationName),
    enabled: Boolean(stationName),
  });
  const compareQuery = useQuery({
    queryKey: ['compare', stationName],
    queryFn: () => api.getCompare(stationName, 3),
    enabled: Boolean(stationName),
  });
  const predictionsQuery = useQuery({
    queryKey: ['station-predictions', stationName],
    queryFn: () => api.getPredictions(stationName),
    enabled: Boolean(stationName),
  });

  if (summaryQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28" />
        <div className="grid sm:grid-cols-3 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (summaryQuery.error || !summaryQuery.data?.summary) {
    return (
      <div className="space-y-4">
        <Link
          to="/my-village"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-river underline min-h-[44px]"
        >
          <FiArrowLeft size={16} aria-hidden="true" /> {t.common.backToMap}
        </Link>
        <ErrorState
          message={summaryQuery.error?.message || `No station named "${stationName}" was found.`}
          onRetry={() => summaryQuery.refetch()}
        />
      </div>
    );
  }

  const s = summaryQuery.data.summary;
  const distAvg = compareQuery.data?.comparison?.districtAverage;
  const hasCoords =
    Number.isFinite(s.coordinates.latitude) && Number.isFinite(s.coordinates.longitude);

  const mapPoint: StationOverview = {
    location: s.location,
    year: s.year,
    waterScore: s.waterScore,
    status: s.status,
    statusColor: s.statusColor,
    scarcityLevel: s.scarcityLevel,
    groundwaterLevel: s.groundwaterLevel,
    rainfall: s.rainfall,
    depletionRate: s.depletionRate,
    ph: s.ph,
    consumption: s.consumption,
    perCapitaUsage: s.perCapitaUsage,
    agriculturalUsage: s.agriculturalUsage,
    industrialUsage: s.industrialUsage,
    householdUsage: s.householdUsage,
    source: s.source,
    isDemoSnapshot: s.isDemoSnapshot,
    coordinates: s.coordinates,
  };

  const diffBadge = (val: number, avg: number, lowerIsBetter = false, unit = '') => {
    const diff = +(val - avg).toFixed(1);
    if (diff === 0) return isMr ? 'जिल्हा सरासरी इतकेच' : 'Same as district avg';
    const better = lowerIsBetter ? diff < 0 : diff > 0;
    const sign = diff > 0 ? '+' : '';
    return `${sign}${diff}${unit} (${better ? t.table.better : t.table.worse})`;
  };

  return (
    <div className="space-y-6">
      {/* Header & primary action to Report Card */}
      <div>
        <Link
          to="/my-village"
          className="no-print inline-flex items-center gap-1.5 text-sm font-semibold text-river underline min-h-[44px]"
        >
          <FiArrowLeft size={16} aria-hidden="true" />{' '}
          {isMr ? 'माझे गाव शोधण्याकडे परत' : 'Back to village search'}
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
          <div>
            <h1 className="text-3xl font-bold text-ink tracking-tight">{s.location}</h1>
            <p className="text-sm text-muted mt-1">
              {isMr ? 'नाशिक जिल्हा, महाराष्ट्र' : 'Nashik District, Maharashtra'} · {t.common.year}:{' '}
              <strong className="text-ink tabular-nums">{s.year}</strong>
            </p>
          </div>
          <div className="no-print flex flex-wrap gap-2">
            <Button
              variant="secondary"
              aria-pressed={pinned}
              onClick={() => {
                togglePinnedVillage(s.location);
                setPinned(isVillagePinned(s.location));
              }}
            >
              <FiBookmark size={16} aria-hidden="true" />
              {pinned ? t.features.pinned : t.features.pin}
            </Button>
            <Link
              to={`/report-card/${encodeURIComponent(s.location)}`}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold rounded border border-river bg-river text-white hover:bg-river-hover dark:text-[#0E1A21]"
            >
              <FiFileText size={16} aria-hidden="true" />
              {isMr ? 'अहवाल पत्र (PDF / WhatsApp)' : 'Open report card'}
            </Link>
          </div>
        </div>
      </div>

      {/* 1. STATUS FIRST */}
      <section className="bg-surface border border-line rounded p-5 sm:p-6 shadow-soft space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={s.status} />
          <span className="text-base font-bold text-ink tabular-nums">
            {t.common.score}: {s.waterScore} / 100
          </span>
        </div>
        <p className="text-lg font-medium text-ink leading-relaxed">{formatPlainAnswer(s, lang)}</p>
        <div className="pt-3 border-t border-line">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted mb-1">
            {t.village.reasonHeading}
          </h2>
          <p className="text-sm text-ink leading-relaxed">{formatReasonSummary(s, lang)}</p>
        </div>
      </section>

      {/* 2. THREE KEY METRICS (depth, rainfall, depletion) */}
      <section aria-label={t.village.metricsHeading} className="grid sm:grid-cols-3 gap-4">
        <StatCard
          label={t.common.depth}
          value={`${s.groundwaterLevel} m`}
          sublabel={
            distAvg
              ? diffBadge(s.groundwaterLevel, distAvg.groundwaterLevel, true, ' m')
              : isMr
                ? 'जमिनीखाली खोली'
                : 'Below ground level'
          }
          tone={
            s.groundwaterLevel >= 15 ? 'critical' : s.groundwaterLevel >= 12 ? 'warning' : 'safe'
          }
        />
        <StatCard
          label={t.common.rainfall}
          value={`${s.rainfall} mm`}
          sublabel={
            distAvg
              ? diffBadge(s.rainfall, distAvg.rainfall, false, ' mm')
              : `${isMr ? 'वार्षिक नोंद' : 'Annual'} (${s.year})`
          }
          tone="river"
        />
        <StatCard
          label={t.common.depletion}
          value={`${s.depletionRate}%`}
          sublabel={
            distAvg
              ? diffBadge(s.depletionRate, distAvg.depletionRate, true, '%')
              : s.depletionIndex.index
          }
          tone={s.depletionRate >= 7 ? 'critical' : s.depletionRate >= 5 ? 'warning' : 'safe'}
        />
      </section>

      {/* 3. WELL CROSS-SECTION + TOP 3 ACTIONS */}
      <div className="grid lg:grid-cols-2 gap-6">
        <WellCrossSection
          depthMeters={s.groundwaterLevel}
          districtAvgDepth={distAvg?.groundwaterLevel}
          status={s.status}
          year={s.year}
        />

        <section className="bg-surface border border-line rounded p-5 shadow-soft flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-ink mb-3">{t.village.actionsHeading}</h2>
            <ol className="divide-y divide-line">
              {s.recommendedActions.slice(0, 3).map((act, idx) => {
                const localized = formatAction(act, s, lang);
                return (
                  <li key={act.key} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-aqua-tint text-river border border-aqua/50 text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {idx + 1}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-ink">{localized.title}</h3>
                      <p className="text-sm text-muted mt-0.5 leading-relaxed">
                        {localized.detail}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
          <Link
            to={`/calculator?station=${encodeURIComponent(s.location)}`}
            className="no-print inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold rounded border border-line bg-canvas hover:border-aqua text-river"
          >
            <FiCloudRain size={16} aria-hidden="true" />
            {t.village.calcLink}
          </Link>
        </section>
      </div>

      {/* 4. INLINE COMPARISON WITH DISTRICT AVERAGE */}
      {distAvg && (
        <ChartCard
          title={
            isMr
              ? `${s.location} विरुद्ध नाशिक जिल्हा सरासरी`
              : `${s.location} vs Nashik district average`
          }
          subtitle={
            isMr
              ? `${distAvg.totalLocations} स्थानकांच्या सरासरीशी थेट तुलना`
              : `Direct comparison with the average across ${distAvg.totalLocations} stations`
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[460px]">
              <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">{t.compare.metric}</th>
                  <th className="py-2.5 px-3 font-semibold">
                    {s.location} ({s.year})
                  </th>
                  <th className="py-2.5 px-3 font-semibold">{t.compare.districtAvg}</th>
                  <th className="py-2.5 px-3 font-semibold">{t.compare.vsDistrict}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums">
                <tr>
                  <td className="py-2.5 px-3 font-semibold">{t.common.score}</td>
                  <td className="py-2.5 px-3 font-bold">{s.waterScore} / 100</td>
                  <td className="py-2.5 px-3">{distAvg.waterScore} / 100</td>
                  <td className="py-2.5 px-3">{diffBadge(s.waterScore, distAvg.waterScore)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold">{t.common.depth}</td>
                  <td className="py-2.5 px-3">{s.groundwaterLevel} m</td>
                  <td className="py-2.5 px-3">{distAvg.groundwaterLevel} m</td>
                  <td className="py-2.5 px-3">
                    {diffBadge(s.groundwaterLevel, distAvg.groundwaterLevel, true, ' m')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold">{t.common.rainfall}</td>
                  <td className="py-2.5 px-3">{s.rainfall} mm</td>
                  <td className="py-2.5 px-3">{distAvg.rainfall} mm</td>
                  <td className="py-2.5 px-3">
                    {diffBadge(s.rainfall, distAvg.rainfall, false, ' mm')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold">{t.common.depletion}</td>
                  <td className="py-2.5 px-3">{s.depletionRate}%</td>
                  <td className="py-2.5 px-3">{distAvg.depletionRate}%</td>
                  <td className="py-2.5 px-3">
                    {diffBadge(s.depletionRate, distAvg.depletionRate, true, '%')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold">{t.common.ph}</td>
                  <td className="py-2.5 px-3">{s.ph}</td>
                  <td className="py-2.5 px-3">{distAvg.ph}</td>
                  <td className="py-2.5 px-3">{s.wqi.index}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </ChartCard>
      )}

      {/* 5. SECTOR DEMAND & MAP */}
      <div className="grid lg:grid-cols-2 gap-6">
        <ChartCard
          title={t.features.sectorHeading}
          subtitle={`${t.features.perCapita}: ${s.perCapitaUsage} l/d · Total: ${s.consumption} Ml`}
          takeaway={
            s.agriculturalUsage >= s.industrialUsage && s.agriculturalUsage >= s.householdUsage
              ? isMr
                ? 'या स्थानकामध्ये शेतीसाठी पाण्याचा सर्वाधिक वापर नोंदवला आहे. ठिबक सिंचन व पुनर्भरण उपयुक्त ठरू शकते.'
                : 'Agriculture accounts for the largest share of recorded water demand here. Drip irrigation and recharge offer the highest leverage.'
              : isMr
                ? 'विविध क्षेत्रांमधील मागणी संतुलित ठेवण्यासाठी स्थानिक पाण्याचा आढावा घ्या.'
                : 'Check local usage patterns across sectors to target conservation efforts effectively.'
          }
        >
          <DistributionBar
            ariaLabel={t.features.sectorHeading}
            unit="Ml"
            segments={[
              { label: t.features.agri, value: s.agriculturalUsage, color: '#1B4965' },
              { label: t.features.industry, value: s.industrialUsage, color: '#46606D' },
              { label: t.features.household, value: s.householdUsage, color: '#2BB3C0' },
            ]}
          />
        </ChartCard>

        {hasCoords && (
          <section
            className="no-print"
            aria-label={isMr ? 'स्थानकाचा नकाशा' : 'Station location map'}
          >
            <Suspense fallback={<Skeleton className="h-[260px]" />}>
              <StationMap
                stations={[mapPoint]}
                center={[s.coordinates.latitude, s.coordinates.longitude]}
                zoom={11}
                heightClass="h-[260px]"
                highlighted={s.location}
              />
            </Suspense>
            <MapLegend />
          </section>
        )}
      </div>

      {/* Honest history gate */}
      <section className="bg-surface border border-line rounded p-5 shadow-soft">
        <h2 className="text-base font-bold text-ink mb-1">{t.village.historyHeading}</h2>
        <p className="text-sm text-muted leading-relaxed">
          {predictionsQuery.data?.available === false || !predictionsQuery.data
            ? formatHistoryGate(s.yearsAvailable.length, lang)
            : predictionsQuery.data.reason || t.common.noHistoryNotice}
        </p>
      </section>

      {/* Nearest neighbours */}
      {s.nearestStations.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-ink">{t.village.nearbyHeading}</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            {s.nearestStations.map((n) => (
              <Link
                key={n.location}
                to={`/village/${encodeURIComponent(n.location)}`}
                className="flex items-center justify-between gap-2 p-4 bg-surface border border-line rounded shadow-soft hover:border-aqua min-h-[68px]"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-river underline truncate">{n.location}</p>
                  <p className="text-xs text-muted tabular-nums">
                    {n.distanceKm} km · {n.year} · {t.common.score} {n.waterScore}
                  </p>
                </div>
                <StatusBadge status={n.status} />
              </Link>
            ))}
          </div>
        </section>
      )}

      <DataNotice />
    </div>
  );
}
