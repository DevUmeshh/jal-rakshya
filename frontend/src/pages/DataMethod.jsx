import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import { FiDatabase, FiSliders, FiAlertTriangle, FiCode, FiAlertCircle } from 'react-icons/fi';
import { fetchMeta } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import OfficialResources from '../components/OfficialResources';
import LoadingSpinner from '../components/LoadingSpinner';

export default function DataMethod() {
  const { t } = useLanguage();
  const { darkMode } = useTheme();
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMeta()
      .then((res) => setMeta(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text={t.common.loading} />;

  if (error || !meta) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div role="alert" className="glass-card p-6 text-sm text-red-600 dark:text-red-400 flex items-center justify-center gap-2">
          <FiAlertCircle size={16} aria-hidden="true" /> {error || t.common.errorLoading}
        </div>
      </div>
    );
  }

  const { dataset, thresholds, limitations, officialLinks } = meta;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          {t.dataMethod.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {t.dataMethod.subtitle}
        </p>
      </header>

      {/* Dataset Summary */}
      <section className="glass-card p-5">
        <h2 className="section-title flex items-center gap-2">
          <FiDatabase size={16} className="text-primary-500" aria-hidden="true" />
          {t.dataMethod.datasetHeading}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
          {dataset.disclaimer}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <Stat label={t.home.stationsLabel} value={dataset.totalLocations} />
          <Stat label="Accepted rows" value={dataset.acceptedRows} />
          <Stat label="Rejected rows" value={dataset.rejectedRows} />
          <Stat label="Mode" value={meta.persistenceMode} />
        </div>
      </section>

      {/* Year Distribution */}
      <section className="glass-card p-5">
        <h2 className="section-title mb-3">{t.dataMethod.yearDistHeading}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          Notice each station appears in <strong>exactly one year</strong> — this is why time-series trends and forecasts are intentionally disabled until multi-year real files are supplied.
        </p>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dataset.yearsDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#e2e8f0'} />
              <XAxis dataKey="year" tick={{ fill: darkMode ? '#cbd5e1' : '#475569', fontSize: 12 }} />
              <YAxis tick={{ fill: darkMode ? '#cbd5e1' : '#475569', fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#0f172a' : '#fff',
                  borderColor: darkMode ? '#334155' : '#e2e8f0',
                  borderRadius: 10,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" name="Stations" fill="#0d9488" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Formula & Shared Thresholds */}
      <section className="glass-card p-5 space-y-4">
        <h2 className="section-title mb-0 flex items-center gap-2">
          <FiSliders size={16} className="text-primary-500" aria-hidden="true" />
          {t.dataMethod.formulaHeading}
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Fetched live from <code>GET /api/meta</code> (backed by <code>backend/config/thresholds.js</code>) so the UI and backend always agree.
        </p>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/40 p-4">
            <h3 className="font-semibold text-slate-800 dark:text-white mb-2">Score Weights (0–100)</h3>
            <ul className="space-y-1 text-slate-600 dark:text-slate-300 text-xs">
              <li>Groundwater depth ({thresholds.normalizationBounds.groundwaterLevel.min}–{thresholds.normalizationBounds.groundwaterLevel.max} m, lower is better): <strong>{thresholds.scoreWeights.groundwaterLevel * 100}%</strong></li>
              <li>Depletion rate ({thresholds.normalizationBounds.depletionRate.min}–{thresholds.normalizationBounds.depletionRate.max}%, lower is better): <strong>{thresholds.scoreWeights.depletionRate * 100}%</strong></li>
              <li>Rainfall ({thresholds.normalizationBounds.rainfall.min}–{thresholds.normalizationBounds.rainfall.max} mm, higher is better): <strong>{thresholds.scoreWeights.rainfall * 100}%</strong></li>
              <li>pH deviation from {thresholds.normalizationBounds.ph.ideal} (±{thresholds.normalizationBounds.ph.maxDeviation}): <strong>{thresholds.scoreWeights.ph * 100}%</strong></li>
            </ul>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/40 p-4">
            <h3 className="font-semibold text-slate-800 dark:text-white mb-2">Status Bands (Single Source)</h3>
            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <li><span className="status-safe px-2 py-0.5 rounded-full mr-2">Safe</span> {thresholds.statusBands.safe.min}–100</li>
              <li><span className="status-warning px-2 py-0.5 rounded-full mr-2">Warning</span> {thresholds.statusBands.warning.min}–{thresholds.statusBands.warning.max}</li>
              <li><span className="status-critical px-2 py-0.5 rounded-full mr-2">Critical</span> 0–{thresholds.statusBands.critical.max}</li>
            </ul>
            <h3 className="font-semibold text-slate-800 dark:text-white mt-3 mb-1">History Gates</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              YoY change requires ≥ {thresholds.historyRequirements.minYearsForChange} real years · Trend &amp; forecast require ≥ {thresholds.historyRequirements.minYearsForForecast} real years.
            </p>
          </div>
        </div>
      </section>

      {/* Honest Limitations */}
      <section className="glass-card p-5">
        <h2 className="section-title flex items-center gap-2">
          <FiAlertTriangle size={16} className="text-amber-500" aria-hidden="true" />
          {t.dataMethod.limitationsHeading}
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700 dark:text-slate-300">
          {limitations.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 italic">
          {t.dataMethod.translationNote}
        </p>
      </section>

      {/* Official Links */}
      <OfficialResources links={officialLinks} />

      {/* API Docs link */}
      <section className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="section-title mb-1 flex items-center gap-2">
            <FiCode size={16} className="text-primary-500" aria-hidden="true" />
            {t.dataMethod.apiHeading}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Browse every endpoint, parameter, validation rule, and status code in the OpenAPI 3.1 reference.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/api/docs" target="_blank" rel="noopener noreferrer" className="btn-primary text-xs py-2 px-4">
            Open API Docs
          </a>
          <a href="/api/openapi.json" target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs py-2 px-4">
            openapi.json
          </a>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/40 p-3">
      <p className="text-lg font-extrabold text-slate-900 dark:text-white">{value}</p>
      <p className="text-[11px] text-slate-500">{label}</p>
    </div>
  );
}
