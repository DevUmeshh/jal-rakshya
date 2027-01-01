import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { ErrorState, LoadingState, PageHeader, StatusLabel } from '../components/ui';

export default function DataMethodPage() {
  const { lang, t } = useLanguage();
  const isMr = lang === 'mr';
  const { darkMode } = useTheme();
  const query = useQuery({
    queryKey: ['meta'],
    queryFn: api.getMeta,
  });

  if (query.isLoading) return <LoadingState />;
  if (query.error || !query.data) {
    return (
      <ErrorState
        message={query.error?.message || t.common.errorHeading}
        onRetry={() => query.refetch()}
      />
    );
  }

  const { dataset, thresholds, limitations, officialLinks, persistenceMode } = query.data;

  return (
    <div className="space-y-6">
      <PageHeader title={t.dataMethod.title} lead={t.dataMethod.lead} />

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-ink">{t.dataMethod.datasetHeading}</h2>
        <p className="text-sm text-muted max-w-3xl">{dataset.disclaimer}</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 border border-line rounded-sm bg-surface divide-y sm:divide-y-0 sm:divide-x divide-line">
          <div className="p-4 border-r sm:border-r-0 border-line">
            <p className="text-xs text-muted">{isMr ? 'स्थानके' : 'Stations'}</p>
            <p className="text-xl font-semibold tabular-nums mt-0.5">{dataset.totalLocations}</p>
          </div>
          <div className="p-4">
            <p className="text-xs text-muted">{isMr ? 'स्वीकारलेल्या नोंदी' : 'Accepted rows'}</p>
            <p className="text-xl font-semibold tabular-nums mt-0.5">{dataset.acceptedRows}</p>
          </div>
          <div className="p-4 border-r sm:border-r-0 border-line">
            <p className="text-xs text-muted">{isMr ? 'नाकारलेल्या नोंदी' : 'Rejected rows'}</p>
            <p className="text-xl font-semibold tabular-nums mt-0.5">{dataset.rejectedRows}</p>
          </div>
          <div className="p-4">
            <p className="text-xs text-muted">{isMr ? 'साठवण पद्धत' : 'Storage mode'}</p>
            <p className="text-sm font-semibold mt-1.5">{persistenceMode}</p>
          </div>
        </div>
      </section>

      <section className="border border-line bg-surface rounded-sm p-4">
        <h2 className="text-base font-semibold text-ink mb-2">{t.dataMethod.yearsHeading}</h2>
        <p className="text-xs text-muted mb-3">{t.chart.yearsCaption}</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={dataset.yearsDistribution}
              margin={{ top: 8, right: 16, left: 8, bottom: 16 }}
            >
              <CartesianGrid stroke={darkMode ? '#303A43' : '#DDD9D0'} vertical={false} />
              <XAxis
                dataKey="year"
                tick={{ fill: darkMode ? '#9DA7B1' : '#525C65', fontSize: 12 }}
                label={{
                  value: t.chart.yearAxis,
                  position: 'insideBottom',
                  offset: -10,
                  style: { fill: darkMode ? '#9DA7B1' : '#525C65', fontSize: 11 },
                }}
              />
              <YAxis
                tick={{ fill: darkMode ? '#9DA7B1' : '#525C65', fontSize: 12 }}
                label={{
                  value: t.chart.stationsAxis,
                  angle: -90,
                  position: 'insideLeft',
                  style: { fill: darkMode ? '#9DA7B1' : '#525C65', fontSize: 11 },
                }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#1C2329' : '#FFFFFF',
                  borderColor: darkMode ? '#303A43' : '#DDD9D0',
                  borderRadius: 4,
                  fontSize: 12,
                }}
              />
              <Bar
                dataKey="count"
                name="Stations"
                fill={darkMode ? '#6BA4C8' : '#1B4965'}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-ink">{t.dataMethod.thresholdsHeading}</h2>
        <div className="border border-line bg-surface rounded-sm overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[440px]">
            <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
              <tr>
                <th className="py-2 px-4 font-semibold">{isMr ? 'घटक' : 'Factor'}</th>
                <th className="py-2 px-4 font-semibold">{isMr ? 'मर्यादा' : 'Range'}</th>
                <th className="py-2 px-4 font-semibold">{isMr ? 'भार' : 'Weight'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="py-2 px-4">
                  {isMr ? 'भूजल खोली (कमी म्हणजे चांगले)' : 'Groundwater depth (lower is better)'}
                </td>
                <td className="py-2 px-4 tabular-nums">
                  {thresholds.normalizationBounds.groundwaterLevel.min}–
                  {thresholds.normalizationBounds.groundwaterLevel.max} m
                </td>
                <td className="py-2 px-4 tabular-nums font-semibold">
                  {thresholds.scoreWeights.groundwaterLevel * 100}%
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4">
                  {isMr ? 'घट दर (कमी म्हणजे चांगले)' : 'Depletion rate (lower is better)'}
                </td>
                <td className="py-2 px-4 tabular-nums">
                  {thresholds.normalizationBounds.depletionRate.min}–
                  {thresholds.normalizationBounds.depletionRate.max}%
                </td>
                <td className="py-2 px-4 tabular-nums font-semibold">
                  {thresholds.scoreWeights.depletionRate * 100}%
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4">
                  {isMr ? 'पर्जन्यमान (जास्त म्हणजे चांगले)' : 'Rainfall (higher is better)'}
                </td>
                <td className="py-2 px-4 tabular-nums">
                  {thresholds.normalizationBounds.rainfall.min}–
                  {thresholds.normalizationBounds.rainfall.max} mm
                </td>
                <td className="py-2 px-4 tabular-nums font-semibold">
                  {thresholds.scoreWeights.rainfall * 100}%
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4">
                  {isMr
                    ? `pH (${thresholds.normalizationBounds.ph.ideal} पासूनचा फरक)`
                    : `pH deviation from ${thresholds.normalizationBounds.ph.ideal}`}
                </td>
                <td className="py-2 px-4 tabular-nums">
                  ±{thresholds.normalizationBounds.ph.maxDeviation}
                </td>
                <td className="py-2 px-4 tabular-nums font-semibold">
                  {thresholds.scoreWeights.ph * 100}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-3 text-sm pt-1">
          <span className="flex items-center gap-2">
            <StatusLabel status="Safe" /> {thresholds.statusBands.safe.min}–100
          </span>
          <span className="flex items-center gap-2">
            <StatusLabel status="Warning" /> {thresholds.statusBands.warning.min}–
            {thresholds.statusBands.warning.max}
          </span>
          <span className="flex items-center gap-2">
            <StatusLabel status="Critical" /> 0–{thresholds.statusBands.critical.max}
          </span>
        </div>
      </section>

      <section className="border border-line bg-surface rounded-sm p-5">
        <h2 className="text-lg font-semibold text-ink mb-2">{t.dataMethod.limitationsHeading}</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-ink">
          {limitations.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">{t.dataMethod.translationNote}</p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-ink mb-2">{t.common.officialHeading}</h2>
        <ul className="border border-line rounded-sm bg-surface divide-y divide-line">
          {officialLinks.map((link) => (
            <li key={link.id} className="p-3 sm:flex sm:items-baseline sm:justify-between gap-4">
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

      <section className="border border-line bg-surface rounded-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">{t.dataMethod.apiHeading}</h2>
          <p className="text-xs text-muted">
            {isMr
              ? '/api/v1 एंडपॉइंट्ससाठी OpenAPI 3.1 संदर्भ.'
              : 'OpenAPI 3.1 reference for /api/v1 endpoints.'}
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/api/v1/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center min-h-[44px] px-4 py-2 text-sm font-medium rounded border border-river bg-river text-white dark:text-[#0E1A21]"
          >
            {isMr ? 'API दस्तऐवज उघडा' : 'Open API docs'}
          </a>
          <a
            href="/api/v1/openapi.json"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center min-h-[44px] px-4 py-2 text-sm font-medium rounded border border-line bg-surface text-ink hover:bg-subtle"
          >
            openapi.json
          </a>
        </div>
      </section>
    </div>
  );
}
