import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts';
import { FiArrowRight, FiAlertCircle } from 'react-icons/fi';
import { fetchLocations, fetchCompareDistrictNearby } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import StatusBadge from '../components/StatusBadge';
import SnapshotBanner from '../components/SnapshotBanner';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Compare() {
  const { t } = useLanguage();
  const { darkMode } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const [locations, setLocations] = useState([]);
  const [selected, setSelected] = useState(searchParams.get('station') || '');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchLocations('', 1, 500)
      .then((res) => {
        const list = res.data || [];
        setLocations(list);
        if (!searchParams.get('station') && list.length > 0) {
          setSelected(list[0].name);
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    setError('');
    setSearchParams({ station: selected }, { replace: true });
    fetchCompareDistrictNearby(selected, 4)
      .then((res) => setData(res.comparison))
      .catch((err) => {
        setData(null);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, [selected]);

  const chartData = data
    ? [
        {
          name: data.location.location.slice(0, 14),
          Score: data.location.waterScore,
          Depth: data.location.groundwaterLevel,
          Depletion: data.location.depletionRate,
        },
        {
          name: t.compare.districtAvg,
          Score: data.districtAverage.waterScore,
          Depth: data.districtAverage.groundwaterLevel,
          Depletion: data.districtAverage.depletionRate,
        },
        ...data.nearby.map((n) => ({
          name: n.location.slice(0, 14),
          Score: n.waterScore,
          Depth: n.groundwaterLevel,
          Depletion: n.depletionRate,
        })),
      ]
    : [];

  const diffBadge = (val, avg, lowerIsBetter = false) => {
    const diff = +(val - avg).toFixed(2);
    if (diff === 0) return <span className="text-slate-500">0</span>;
    const isGood = lowerIsBetter ? diff < 0 : diff > 0;
    return (
      <span className={isGood ? 'text-green-600 dark:text-green-400 font-semibold' : 'text-red-600 dark:text-red-400 font-semibold'}>
        {diff > 0 ? `+${diff}` : diff} ({isGood ? t.compare.better : t.compare.worse})
      </span>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
      <header className="mb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          {t.compare.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {t.compare.subtitle}
        </p>
      </header>

      <SnapshotBanner className="mb-5" />

      <div className="glass-card p-4 sm:p-5 mb-6 max-w-md">
        <label htmlFor="compare-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
          {t.compare.selectLabel}
        </label>
        <select
          id="compare-select"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
        >
          {locations.map((l) => (
            <option key={l.name} value={l.name}>{l.name}</option>
          ))}
        </select>
      </div>

      {loading && <LoadingSpinner text={t.common.loading} />}

      {error && !loading && (
        <div role="alert" className="glass-card p-5 flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
          <FiAlertCircle size={16} aria-hidden="true" /> {error}
        </div>
      )}

      {!loading && data && (
        <div className="space-y-6">
          {/* Score Comparison Chart */}
          <section className="glass-card p-5">
            <h2 className="section-title mb-4">{t.common.score} — {data.location.location} vs {t.compare.districtAvg} &amp; {t.compare.nearbyStations}</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#e2e8f0'} />
                  <XAxis dataKey="name" tick={{ fill: darkMode ? '#cbd5e1' : '#475569', fontSize: 11 }} />
                  <YAxis tick={{ fill: darkMode ? '#cbd5e1' : '#475569', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: darkMode ? '#0f172a' : '#fff',
                      borderColor: darkMode ? '#334155' : '#e2e8f0',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Score" name={t.common.score} fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Village vs District table */}
          <section className="glass-card p-5 overflow-x-auto">
            <h2 className="section-title mb-3">
              {data.location.location} vs {t.compare.districtAvg}
            </h2>
            <table className="w-full text-sm min-w-[480px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">{t.compare.metric}</th>
                  <th className="py-2 px-3">{data.location.location} ({data.location.year})</th>
                  <th className="py-2 px-3">{t.compare.districtAvg} ({data.districtAverage.totalLocations})</th>
                  <th className="py-2 pl-3">{t.compare.difference}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td className="py-2.5 pr-4 font-medium">{t.common.score}</td>
                  <td className="py-2.5 px-3 font-bold">{data.location.waterScore}/100 <StatusBadge status={data.location.status} /></td>
                  <td className="py-2.5 px-3">{data.districtAverage.waterScore}/100</td>
                  <td className="py-2.5 pl-3">{diffBadge(data.location.waterScore, data.districtAverage.waterScore, false)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium">{t.common.depth} (m)</td>
                  <td className="py-2.5 px-3">{data.location.groundwaterLevel}</td>
                  <td className="py-2.5 px-3">{data.districtAverage.groundwaterLevel}</td>
                  <td className="py-2.5 pl-3">{diffBadge(data.location.groundwaterLevel, data.districtAverage.groundwaterLevel, true)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium">{t.common.rainfall} (mm)</td>
                  <td className="py-2.5 px-3">{data.location.rainfall}</td>
                  <td className="py-2.5 px-3">{data.districtAverage.rainfall}</td>
                  <td className="py-2.5 pl-3">{diffBadge(data.location.rainfall, data.districtAverage.rainfall, false)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium">{t.common.depletion} (%)</td>
                  <td className="py-2.5 px-3">{data.location.depletionRate}</td>
                  <td className="py-2.5 px-3">{data.districtAverage.depletionRate}</td>
                  <td className="py-2.5 pl-3">{diffBadge(data.location.depletionRate, data.districtAverage.depletionRate, true)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium">{t.common.ph}</td>
                  <td className="py-2.5 px-3">{data.location.ph}</td>
                  <td className="py-2.5 px-3">{data.districtAverage.ph}</td>
                  <td className="py-2.5 pl-3">{diffBadge(Math.abs(data.location.ph - 7), Math.abs(data.districtAverage.ph - 7), true)}</td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Nearby Stations */}
          <section className="glass-card p-5 overflow-x-auto">
            <h2 className="section-title mb-3">{t.compare.nearbyStations}</h2>
            <table className="w-full text-sm min-w-[600px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">{t.compare.station}</th>
                  <th className="py-2 px-3">{t.common.distance}</th>
                  <th className="py-2 px-3">{t.common.year}</th>
                  <th className="py-2 px-3">{t.common.score}</th>
                  <th className="py-2 px-3">{t.common.depth}</th>
                  <th className="py-2 px-3">{t.common.rainfall}</th>
                  <th className="py-2 px-3">{t.common.depletion}</th>
                  <th className="py-2 pl-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.nearby.map((n) => (
                  <tr key={n.location}>
                    <td className="py-2.5 pr-4 font-medium">{n.location}</td>
                    <td className="py-2.5 px-3">{n.distanceKm} km</td>
                    <td className="py-2.5 px-3">{n.year}</td>
                    <td className="py-2.5 px-3 font-semibold">{n.waterScore} <StatusBadge status={n.status} /></td>
                    <td className="py-2.5 px-3">{n.groundwaterLevel} m</td>
                    <td className="py-2.5 px-3">{n.rainfall} mm</td>
                    <td className="py-2.5 px-3">{n.depletionRate}%</td>
                    <td className="py-2.5 pl-3 text-right">
                      <Link
                        to={`/dashboard/${encodeURIComponent(n.location)}`}
                        className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline inline-flex items-center gap-1"
                      >
                        {t.common.viewDashboard} <FiArrowRight size={11} aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
}
