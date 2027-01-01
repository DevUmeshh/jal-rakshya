import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { DataNotice, ErrorState, LoadingState, PageHeader, StatusLabel } from '../components/ui';

export default function ComparePage() {
  const { lang, t } = useLanguage();
  const isMr = lang === 'mr';
  const { darkMode } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedOverride, setSelectedOverride] = useState<string | null>(null);

  const locationsQuery = useQuery({
    queryKey: ['locations'],
    queryFn: () => api.getLocations('', 500),
  });

  const selected =
    selectedOverride ?? searchParams.get('station') ?? locationsQuery.data?.data[0]?.name ?? '';

  const compareQuery = useQuery({
    queryKey: ['compare', selected],
    queryFn: () => api.getCompare(selected, 4),
    enabled: Boolean(selected),
  });

  const handleChange = (name: string) => {
    setSelectedOverride(name);
    setSearchParams({ station: name }, { replace: true });
  };

  const c = compareQuery.data?.comparison;
  const chartData = c
    ? [
        { name: c.location.location.slice(0, 14), Score: c.location.waterScore },
        { name: t.compare.districtAvg, Score: c.districtAverage.waterScore },
        ...c.nearby.map((n) => ({ name: n.location.slice(0, 14), Score: n.waterScore })),
      ]
    : [];

  const diffText = (value: number, avg: number, lowerIsBetter = false) => {
    const d = +(value - avg).toFixed(2);
    if (d === 0) return `0 (${t.table.same})`;
    const good = lowerIsBetter ? d < 0 : d > 0;
    return `${d > 0 ? `+${d}` : d} (${good ? t.table.better : t.table.worse})`;
  };

  return (
    <div className="space-y-5">
      <PageHeader title={t.compare.title} lead={t.compare.lead} />
      <DataNotice />

      <div className="border border-line bg-surface rounded-sm p-4 max-w-md">
        <label htmlFor="cmp-station" className="block text-xs font-semibold text-ink mb-1">
          {t.compare.selectStation}
        </label>
        <select
          id="cmp-station"
          value={selected}
          onChange={(e) => handleChange(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-sm"
        >
          {(locationsQuery.data?.data ?? []).map((loc) => (
            <option key={loc.name} value={loc.name}>
              {loc.name}
            </option>
          ))}
        </select>
      </div>

      {compareQuery.isLoading && <LoadingState />}
      {compareQuery.error && (
        <ErrorState message={compareQuery.error.message} onRetry={() => compareQuery.refetch()} />
      )}

      {c && (
        <>
          <section className="border border-line bg-surface rounded-sm p-4">
            <h2 className="text-base font-semibold text-ink mb-1">
              {t.common.score}: {c.location.location} {isMr ? 'विरुद्ध' : 'vs'}{' '}
              {t.compare.districtAvg}
            </h2>
            <p className="text-xs text-muted mb-3">{t.chart.compareCaption}</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                  <CartesianGrid stroke={darkMode ? '#303A43' : '#DDD9D0'} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: darkMode ? '#9DA7B1' : '#525C65', fontSize: 11 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: darkMode ? '#9DA7B1' : '#525C65', fontSize: 11 }}
                    label={{
                      value: t.chart.scoreAxis,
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
                    dataKey="Score"
                    name={t.common.score}
                    fill={darkMode ? '#6BA4C8' : '#1B4965'}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="border border-line bg-surface rounded-sm overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[520px]">
              <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">{t.compare.metric}</th>
                  <th className="py-2.5 px-4 font-semibold">
                    {c.location.location} ({c.location.year})
                  </th>
                  <th className="py-2.5 px-4 font-semibold">
                    {t.compare.districtAvg} ({c.districtAverage.totalLocations})
                  </th>
                  <th className="py-2.5 px-4 font-semibold">{t.compare.vsDistrict}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="py-2.5 px-4 font-medium">{t.common.score}</td>
                  <td className="py-2.5 px-4 tabular-nums">
                    <span className="font-semibold mr-2">{c.location.waterScore}</span>
                    <StatusLabel status={c.location.status} />
                  </td>
                  <td className="py-2.5 px-4 tabular-nums">{c.districtAverage.waterScore}</td>
                  <td className="py-2.5 px-4 tabular-nums">
                    {diffText(c.location.waterScore, c.districtAverage.waterScore)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium">{t.common.depth} (m)</td>
                  <td className="py-2.5 px-4 tabular-nums">{c.location.groundwaterLevel}</td>
                  <td className="py-2.5 px-4 tabular-nums">{c.districtAverage.groundwaterLevel}</td>
                  <td className="py-2.5 px-4 tabular-nums">
                    {diffText(
                      c.location.groundwaterLevel,
                      c.districtAverage.groundwaterLevel,
                      true
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium">{t.common.rainfall} (mm)</td>
                  <td className="py-2.5 px-4 tabular-nums">{c.location.rainfall}</td>
                  <td className="py-2.5 px-4 tabular-nums">{c.districtAverage.rainfall}</td>
                  <td className="py-2.5 px-4 tabular-nums">
                    {diffText(c.location.rainfall, c.districtAverage.rainfall)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium">{t.common.depletion} (%)</td>
                  <td className="py-2.5 px-4 tabular-nums">{c.location.depletionRate}</td>
                  <td className="py-2.5 px-4 tabular-nums">{c.districtAverage.depletionRate}</td>
                  <td className="py-2.5 px-4 tabular-nums">
                    {diffText(c.location.depletionRate, c.districtAverage.depletionRate, true)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium">{t.common.ph}</td>
                  <td className="py-2.5 px-4 tabular-nums">{c.location.ph}</td>
                  <td className="py-2.5 px-4 tabular-nums">{c.districtAverage.ph}</td>
                  <td className="py-2.5 px-4 tabular-nums">
                    {diffText(
                      Math.abs(c.location.ph - 7),
                      Math.abs(c.districtAverage.ph - 7),
                      true
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-ink">{t.compare.nearbyTitle}</h2>
            <div className="border border-line rounded-sm bg-surface overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[600px]">
                <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">{t.table.station}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.distance}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.year}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.score}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.table.status}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.depth}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.depletion}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {c.nearby.map((n) => (
                    <tr key={n.location}>
                      <td className="py-2.5 px-4 font-medium">
                        <Link
                          to={`/village/${encodeURIComponent(n.location)}`}
                          className="text-river underline"
                        >
                          {n.location}
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">{n.distanceKm} km</td>
                      <td className="py-2.5 px-3 tabular-nums">{n.year}</td>
                      <td className="py-2.5 px-3 tabular-nums font-semibold">{n.waterScore}</td>
                      <td className="py-2.5 px-3">
                        <StatusLabel status={n.status} />
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">{n.groundwaterLevel} m</td>
                      <td className="py-2.5 px-3 tabular-nums">{n.depletionRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
