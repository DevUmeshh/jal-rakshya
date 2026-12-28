import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiArrowLeft, FiBookmark, FiPrinter } from 'react-icons/fi';
import { api } from '../lib/api';
import { isVillagePinned, togglePinnedVillage } from '../lib/pinnedVillages';
import { useLanguage } from '../context/LanguageContext';
import { StationMap } from '../components/StationMap';
import {
  Button,
  DataNotice,
  DistributionBar,
  ErrorState,
  LoadingState,
  MapLegend,
  StatusLabel,
} from '../components/ui';
import type { StationOverview } from '../types/api';

export default function VillagePage() {
  const { name = '' } = useParams();
  const stationName = decodeURIComponent(name);
  const { t } = useLanguage();
  const [pinned, setPinned] = useState<boolean>(() => isVillagePinned(stationName));

  const summaryQuery = useQuery({
    queryKey: ['station-summary', stationName],
    queryFn: () => api.getStationSummary(stationName),
    enabled: Boolean(stationName),
  });
  const predictionsQuery = useQuery({
    queryKey: ['station-predictions', stationName],
    queryFn: () => api.getPredictions(stationName),
    enabled: Boolean(stationName),
  });

  if (summaryQuery.isLoading) return <LoadingState />;
  if (summaryQuery.error || !summaryQuery.data?.summary) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-river underline">
          <FiArrowLeft size={14} aria-hidden="true" /> {t.common.backToMap}
        </Link>
        <ErrorState
          message={summaryQuery.error?.message || `No station named "${stationName}" was found.`}
          onRetry={() => summaryQuery.refetch()}
        />
      </div>
    );
  }

  const s = summaryQuery.data.summary;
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

  return (
    <div className="space-y-6">
      <div>
        <p className="print-only text-xs text-muted mb-2">
          Jal-Rakshya · {t.features.printedOn}: {new Date().toLocaleDateString()} ·{' '}
          {t.common.snapshotNoticeBody}
        </p>
        <Link
          to="/"
          className="no-print inline-flex items-center gap-1 text-sm text-river underline mb-2 min-h-[36px]"
        >
          <FiArrowLeft size={14} aria-hidden="true" /> {t.common.backToMap}
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-semibold text-ink tracking-tight">
              {s.location}
            </h1>
            <p className="text-sm text-muted mt-0.5">
              Nashik District, Maharashtra · {t.common.year}:{' '}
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
              <FiBookmark size={14} aria-hidden="true" />
              {pinned ? t.features.pinned : t.features.pin}
            </Button>
            <Button variant="secondary" onClick={() => window.print()}>
              <FiPrinter size={14} aria-hidden="true" />
              {t.features.printCard}
            </Button>
            <Link
              to={`/compare?station=${encodeURIComponent(s.location)}`}
              className="inline-flex items-center min-h-[36px] px-3 py-2 text-sm font-medium border border-line rounded-sm bg-surface hover:bg-subtle text-ink"
            >
              {t.village.compareLink}
            </Link>
            <Link
              to={`/calculator?station=${encodeURIComponent(s.location)}`}
              className="inline-flex items-center min-h-[36px] px-3 py-2 text-sm font-medium border border-river rounded-sm bg-river text-white hover:bg-river-hover dark:text-[#14191D]"
            >
              {t.village.calcLink}
            </Link>
          </div>
        </div>
      </div>

      <DataNotice />

      {/* Plain status & reason */}
      <section className="border border-line bg-surface rounded-sm p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <StatusLabel status={s.status} />
          <span className="text-sm font-semibold text-ink tabular-nums">
            {t.common.score}: {s.waterScore} / 100
          </span>
        </div>
        <p className="text-base text-ink leading-relaxed">{s.plainAnswer}</p>
        <div className="pt-2 border-t border-line">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted mb-1">
            {t.village.reasonHeading}
          </h2>
          <p className="text-sm text-ink">{s.reasonSummary}</p>
        </div>
        <p className="text-xs text-muted">
          {t.common.source}: {s.source} · {t.village.exportNote}
        </p>
      </section>

      {/* 3 Practical actions + Map */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="border border-line bg-surface rounded-sm p-5">
          <h2 className="text-lg font-semibold text-ink mb-3">{t.village.actionsHeading}</h2>
          <ol className="divide-y divide-line">
            {s.recommendedActions.slice(0, 3).map((act, idx) => (
              <li key={act.key} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                <span className="w-6 h-6 rounded-sm bg-river-tint text-river border border-river/30 text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {idx + 1}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink">{act.title}</h3>
                  <p className="text-sm text-muted mt-0.5 leading-snug">{act.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <StationMap
            stations={[mapPoint]}
            center={[s.coordinates.latitude, s.coordinates.longitude]}
            zoom={11}
            heightClass="h-[280px] sm:h-[320px]"
            highlighted={s.location}
          />
          <MapLegend />
        </section>
      </div>

      {/* Measurements table */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-ink">{t.village.metricsHeading}</h2>
        <div className="border border-line rounded-sm bg-surface overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[440px]">
            <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
              <tr>
                <th className="py-2 px-4 font-semibold">{t.table.measurement}</th>
                <th className="py-2 px-4 font-semibold">{t.table.recordedValue}</th>
                <th className="py-2 px-4 font-semibold">{t.table.notes}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="py-2.5 px-4 font-medium">{t.common.depth}</td>
                <td className="py-2.5 px-4 tabular-nums">{s.groundwaterLevel} m</td>
                <td className="py-2.5 px-4 text-muted">Below ground level</td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium">{t.common.rainfall}</td>
                <td className="py-2.5 px-4 tabular-nums">{s.rainfall} mm</td>
                <td className="py-2.5 px-4 text-muted">Annual recorded ({s.year})</td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium">{t.common.depletion}</td>
                <td className="py-2.5 px-4 tabular-nums">{s.depletionRate}%</td>
                <td className="py-2.5 px-4 text-muted">{s.depletionIndex.index}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium">{t.common.ph}</td>
                <td className="py-2.5 px-4 tabular-nums">{s.ph}</td>
                <td className="py-2.5 px-4 text-muted">pH band: {s.wqi.index}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium">{t.common.scarcity}</td>
                <td className="py-2.5 px-4">{s.scarcityLevel}</td>
                <td className="py-2.5 px-4 text-muted">
                  Dataset label (not used for status counts)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium">{t.table.sectorUsage}</td>
                <td className="py-2.5 px-4 tabular-nums">{s.consumption} Ml total</td>
                <td className="py-2.5 px-4 text-muted tabular-nums">
                  Agri {s.agriculturalUsage} · Ind {s.industrialUsage} · Home {s.householdUsage} Ml
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Sector demand breakdown */}
      <section className="border border-line bg-surface rounded-sm p-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-ink">{t.features.sectorHeading}</h2>
          <span className="text-xs text-muted tabular-nums">
            {t.features.perCapita}: <strong className="text-ink">{s.perCapitaUsage}</strong> l/d ·
            Total: <strong className="text-ink">{s.consumption} Ml</strong>
          </span>
        </div>
        <DistributionBar
          ariaLabel={t.features.sectorHeading}
          unit="Ml"
          segments={[
            { label: t.features.agri, value: s.agriculturalUsage, color: '#1B4965' },
            { label: t.features.industry, value: s.industrialUsage, color: '#525C65' },
            { label: t.features.household, value: s.householdUsage, color: '#6BA4C8' },
          ]}
        />
      </section>

      {/* Honest trends/forecasts gate */}
      <section className="border border-line bg-surface rounded-sm p-5">
        <h2 className="text-lg font-semibold text-ink mb-1">{t.village.historyHeading}</h2>
        <p className="text-sm text-muted leading-relaxed">
          {predictionsQuery.data?.reason || t.common.noHistoryNotice}
        </p>
      </section>

      {/* Nearest neighbouring stations */}
      {s.nearestStations.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-ink">{t.village.nearbyHeading}</h2>
          <div className="border border-line rounded-sm bg-surface overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[440px]">
              <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
                <tr>
                  <th className="py-2 px-4 font-semibold">{t.table.station}</th>
                  <th className="py-2 px-4 font-semibold">{t.common.distance}</th>
                  <th className="py-2 px-4 font-semibold">{t.common.year}</th>
                  <th className="py-2 px-4 font-semibold">{t.common.score}</th>
                  <th className="py-2 px-4 font-semibold">{t.table.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {s.nearestStations.map((n) => (
                  <tr key={n.location}>
                    <td className="py-2.5 px-4">
                      <Link
                        to={`/village/${encodeURIComponent(n.location)}`}
                        className="text-river font-medium underline"
                      >
                        {n.location}
                      </Link>
                    </td>
                    <td className="py-2.5 px-4 tabular-nums">{n.distanceKm} km</td>
                    <td className="py-2.5 px-4 tabular-nums">{n.year}</td>
                    <td className="py-2.5 px-4 tabular-nums">{n.waterScore}</td>
                    <td className="py-2.5 px-4">
                      <StatusLabel status={n.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
