import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiArrowLeft, FiPrinter, FiShare2 } from 'react-icons/fi';
import { api } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import { formatAction, formatPlainAnswer } from '../lib/localizeSummary';
import { WellCrossSection } from '../components/WellCrossSection';
import { Button, DistributionBar, ErrorState, Skeleton, StatusBadge } from '../components/ui';

export default function ReportCardPage() {
  const { name = '' } = useParams();
  const stationName = decodeURIComponent(name);
  const { lang, t } = useLanguage();
  const isMr = lang === 'mr';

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

  if (summaryQuery.isLoading) {
    return (
      <div className="space-y-4 max-w-3xl mx-auto">
        <Skeleton className="h-24" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (summaryQuery.error || !summaryQuery.data?.summary) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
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
  const pageUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `https://jalrakshya.vercel.app/village/${encodeURIComponent(s.location)}`;

  const shareMessage = isMr
    ? `जल-रक्षा भूजल अहवाल पत्र — ${s.location} (वर्ष ${s.year})\nस्थिती: ${t.status[s.status]} (गुण ${s.waterScore}/100)\nपाण्याची खोली: ${s.groundwaterLevel} m | पाऊस: ${s.rainfall} mm | घट दर: ${s.depletionRate}%\nटीप: हा स्नॅपशॉट डेटा आहे, अधिकृत शासकीय सूचना नाही.\n${pageUrl}`
    : `Jal-Rakshya Groundwater Report Card — ${s.location} (${s.year} snapshot)\nStatus: ${s.status} (Score ${s.waterScore}/100)\nDepth: ${s.groundwaterLevel} m | Rainfall: ${s.rainfall} mm | Depletion: ${s.depletionRate}%\nNote: Snapshot data only; not an official government advisory.\n${pageUrl}`;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/village/${encodeURIComponent(s.location)}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-river underline min-h-[44px]"
        >
          <FiArrowLeft size={16} aria-hidden="true" />{' '}
          {isMr ? `${s.location} पानाकडे परत` : `Back to ${s.location}`}
        </Link>
        <div className="flex flex-wrap gap-2">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold rounded border border-safe bg-safe text-white hover:opacity-90"
          >
            <FiShare2 size={16} aria-hidden="true" />
            {isMr ? 'WhatsApp वर शेअर करा' : 'Share on WhatsApp'}
          </a>
          <Button onClick={() => window.print()}>
            <FiPrinter size={16} aria-hidden="true" />
            {isMr ? 'प्रिंट / PDF सेव्ह करा' : 'Print / Save PDF'}
          </Button>
        </div>
      </div>

      {/* Printable 1-page Gram Sabha Report Card */}
      <article className="print-card bg-surface border-2 border-river/30 rounded p-5 sm:p-8 shadow-soft space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-line">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-river">
              {isMr ? 'जल-रक्षा · ग्रामसभा भूजल अहवाल पत्र' : 'Jal-Rakshya · Gram Sabha Report Card'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink mt-1">{s.location}</h1>
            <p className="text-sm text-muted">
              {isMr ? 'नाशिक जिल्हा, महाराष्ट्र' : 'Nashik District, Maharashtra'} · {t.common.year}:{' '}
              <strong className="text-ink tabular-nums">{s.year}</strong>
            </p>
          </div>
          <div className="text-right space-y-1">
            <StatusBadge status={s.status} />
            <p className="text-2xl font-bold text-ink tabular-nums">{s.waterScore} / 100</p>
            <p className="text-xs text-muted">{t.common.score}</p>
          </div>
        </header>

        <p className="text-base text-ink leading-relaxed">{formatPlainAnswer(s, lang)}</p>

        <div className="grid sm:grid-cols-2 gap-4 items-start">
          <div className="space-y-3">
            <table className="w-full text-sm border border-line rounded overflow-hidden">
              <thead className="bg-subtle border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="py-2 px-3 text-left font-semibold">{t.table.measurement}</th>
                  <th className="py-2 px-3 text-right font-semibold">{s.location}</th>
                  {distAvg && (
                    <th className="py-2 px-3 text-right font-semibold">{t.compare.districtAvg}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums">
                <tr>
                  <td className="py-2 px-3 font-medium">{t.common.depth}</td>
                  <td className="py-2 px-3 text-right font-bold whitespace-nowrap">
                    {s.groundwaterLevel} m
                  </td>
                  {distAvg && (
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      {distAvg.groundwaterLevel} m
                    </td>
                  )}
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium">{t.common.rainfall}</td>
                  <td className="py-2 px-3 text-right font-bold whitespace-nowrap">
                    {s.rainfall} mm
                  </td>
                  {distAvg && (
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      {distAvg.rainfall} mm
                    </td>
                  )}
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium">{t.common.depletion}</td>
                  <td className="py-2 px-3 text-right font-bold whitespace-nowrap">
                    {s.depletionRate}%
                  </td>
                  {distAvg && (
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      {distAvg.depletionRate}%
                    </td>
                  )}
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium">{t.common.ph}</td>
                  <td className="py-2 px-3 text-right font-bold whitespace-nowrap">{s.ph}</td>
                  {distAvg && (
                    <td className="py-2 px-3 text-right whitespace-nowrap">{distAvg.ph}</td>
                  )}
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium">{t.features.perCapita}</td>
                  <td className="py-2 px-3 text-right font-bold whitespace-nowrap">
                    {s.perCapitaUsage} l/d
                  </td>
                  {distAvg && (
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      {distAvg.perCapitaUsage} l/d
                    </td>
                  )}
                </tr>
              </tbody>
            </table>

            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                {t.features.sectorHeading}
              </p>
              <DistributionBar
                ariaLabel={t.features.sectorHeading}
                unit="Ml"
                segments={[
                  { label: t.features.agri, value: s.agriculturalUsage, color: '#1B4965' },
                  { label: t.features.industry, value: s.industrialUsage, color: '#46606D' },
                  { label: t.features.household, value: s.householdUsage, color: '#2BB3C0' },
                ]}
              />
            </div>
          </div>

          <WellCrossSection
            depthMeters={s.groundwaterLevel}
            districtAvgDepth={distAvg?.groundwaterLevel}
            status={s.status}
            year={s.year}
          />
        </div>

        <section className="pt-3 border-t border-line">
          <h2 className="text-base font-bold text-ink mb-2">{t.village.actionsHeading}</h2>
          <ol className="space-y-2 text-sm">
            {s.recommendedActions.slice(0, 3).map((act, idx) => {
              const localized = formatAction(act, s, lang);
              return (
                <li key={act.key} className="flex gap-2.5">
                  <strong className="text-river tabular-nums">{idx + 1}.</strong>
                  <span>
                    <strong className="text-ink">{localized.title}:</strong> {localized.detail}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <footer className="pt-3 border-t border-line text-xs text-muted space-y-1">
          <p>
            <strong>{t.common.source}:</strong> {s.source} ({t.common.year}: {s.year}) ·{' '}
            {t.features.printedOn}: {new Date().toLocaleDateString()}
          </p>
          <p>
            {isMr
              ? 'हा एक शैक्षणिक स्नॅपशॉट अहवाल आहे; अधिकृत शासकीय प्रमाणपत्र नाही. निर्णयापूर्वी स्थानिक GSDA/CGWB नोंदींशी पडताळणी करा.'
              : 'Academic single-year snapshot card — not an official government advisory. Verify locally with GSDA/CGWB records before drilling or policy decisions.'}
          </p>
        </footer>
      </article>
    </div>
  );
}
