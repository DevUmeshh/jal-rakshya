import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FiDownload, FiRotateCcw, FiArrowRight, FiAlertCircle } from 'react-icons/fi';
import { fetchPriorityList } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import StatusBadge from '../components/StatusBadge';
import SnapshotBanner from '../components/SnapshotBanner';
import LoadingSpinner from '../components/LoadingSpinner';

function escapeCsvCell(value) {
  let str = value === null || value === undefined ? '' : String(value);
  // Prevent CSV formula injection when opened in spreadsheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function PriorityList() {
  const { t } = useLanguage();

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    scarcity: '',
    minDepletion: '',
    minDepth: '',
    sort: 'score_asc',
    page: 1,
    limit: 50,
  });

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const buildParams = useCallback((overrides = {}) => {
    const merged = { ...filters, ...overrides };
    const clean = { sort: merged.sort, page: merged.page, limit: merged.limit };
    if (merged.search.trim()) clean.search = merged.search.trim();
    if (merged.status) clean.status = merged.status;
    if (merged.scarcity) clean.scarcity = merged.scarcity;
    if (merged.minDepletion !== '') clean.minDepletion = merged.minDepletion;
    if (merged.minDepth !== '') clean.minDepth = merged.minDepth;
    return clean;
  }, [filters]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchPriorityList(buildParams());
      setItems(res.items || []);
      setSummary(res.summary || null);
      setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    const timer = setTimeout(load, 150);
    return () => clearTimeout(timer);
  }, [load]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await fetchPriorityList(buildParams({ page: 1, limit: 500 }));
      const rows = res.items || [];
      const headers = [
        'PriorityRank',
        'Location',
        'Year',
        'WaterScore',
        'Status',
        'ScarcityLevel',
        'GroundwaterLevel_m',
        'Rainfall_mm',
        'DepletionRate_pct',
        'pH',
        'Reasons',
        'Source',
      ];
      const lines = [
        headers.join(','),
        ...rows.map((r) =>
          [
            r.priorityRank,
            r.location,
            r.year,
            r.waterScore,
            r.status,
            r.scarcityLevel,
            r.groundwaterLevel,
            r.rainfall,
            r.depletionRate,
            r.ph,
            (r.reasons || []).join('; '),
            r.source,
          ]
            .map(escapeCsvCell)
            .join(',')
        ),
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jal-rakshya-priority-list-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      status: '',
      scarcity: '',
      minDepletion: '',
      minDepth: '',
      sort: 'score_asc',
      page: 1,
      limit: 50,
    });
  };

  const updateFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value, page: 1 }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            {t.priority.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {t.priority.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={exporting || loading || !pagination.total}
          className="btn-primary flex items-center justify-center gap-2 text-sm py-2.5 px-4 disabled:opacity-50"
        >
          <FiDownload size={14} aria-hidden="true" />
          {exporting ? t.common.loading : t.priority.exportCsv}
        </button>
      </header>

      <SnapshotBanner className="mb-5" />

      {/* Shared status counts */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          <div className="glass-card-sm p-3.5 text-center">
            <p className="text-xl font-extrabold text-primary-600 dark:text-primary-400">{summary.totalLocations}</p>
            <p className="text-[11px] text-slate-500">{t.home.stationsLabel}</p>
          </div>
          <div className="glass-card-sm p-3.5 text-center">
            <p className="text-xl font-extrabold text-green-600 dark:text-green-400">{summary.safeCount}</p>
            <p className="text-[11px] text-slate-500">{t.home.safeLabel}</p>
          </div>
          <div className="glass-card-sm p-3.5 text-center">
            <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400">{summary.warningCount}</p>
            <p className="text-[11px] text-slate-500">{t.home.warningLabel}</p>
          </div>
          <div className="glass-card-sm p-3.5 text-center">
            <p className="text-xl font-extrabold text-red-600 dark:text-red-400">{summary.criticalCount}</p>
            <p className="text-[11px] text-slate-500">{t.home.criticalLabel}</p>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <section aria-label="Filters" className="glass-card p-4 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <label htmlFor="p-search" className="block text-[11px] font-semibold text-slate-500 mb-1">
              {t.common.searchPlaceholder}
            </label>
            <input
              id="p-search"
              type="text"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder={t.common.searchPlaceholder}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-status" className="block text-[11px] font-semibold text-slate-500 mb-1">
              {t.priority.filterStatus}
            </label>
            <select
              id="p-status"
              value={filters.status}
              onChange={(e) => updateFilter('status', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-sm"
            >
              <option value="">{t.priority.allStatuses}</option>
              <option value="Critical">{t.status.Critical}</option>
              <option value="Warning">{t.status.Warning}</option>
              <option value="Safe">{t.status.Safe}</option>
            </select>
          </div>
          <div>
            <label htmlFor="p-scarcity" className="block text-[11px] font-semibold text-slate-500 mb-1">
              {t.priority.filterScarcity}
            </label>
            <select
              id="p-scarcity"
              value={filters.scarcity}
              onChange={(e) => updateFilter('scarcity', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-sm"
            >
              <option value="">{t.priority.allScarcity}</option>
              {['Extreme', 'Severe', 'High', 'Moderate', 'Low'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="p-min-dep" className="block text-[11px] font-semibold text-slate-500 mb-1">
              {t.priority.minDepletion}
            </label>
            <input
              id="p-min-dep"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={filters.minDepletion}
              onChange={(e) => updateFilter('minDepletion', e.target.value)}
              placeholder="e.g. 5"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-sort" className="block text-[11px] font-semibold text-slate-500 mb-1">
              {t.priority.filterSort}
            </label>
            <select
              id="p-sort"
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-sm"
            >
              <option value="score_asc">Worst score first</option>
              <option value="score_desc">Best score first</option>
              <option value="depth_desc">Deepest water table</option>
              <option value="depletion_desc">Highest depletion</option>
              <option value="rainfall_asc">Lowest rainfall</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
          <span>
            {t.priority.showing} <strong>{items.length}</strong> {t.priority.of} <strong>{pagination.total}</strong>
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-primary-600 dark:text-primary-400 hover:underline font-medium"
          >
            <FiRotateCcw size={12} aria-hidden="true" /> {t.priority.resetFilters}
          </button>
        </div>
      </section>

      {loading && <LoadingSpinner text={t.common.loading} />}

      {error && !loading && (
        <div role="alert" className="glass-card p-5 flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
          <FiAlertCircle size={16} aria-hidden="true" /> {error}
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="glass-card p-8 text-center text-sm text-slate-500">
          {t.priority.noMatches}
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[780px]">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-left text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-3">{t.compare.station}</th>
                  <th className="py-3 px-3">{t.common.year}</th>
                  <th className="py-3 px-3">{t.common.score}</th>
                  <th className="py-3 px-3">{t.common.depth}</th>
                  <th className="py-3 px-3">{t.common.depletion}</th>
                  <th className="py-3 px-3">{t.common.rainfall}</th>
                  <th className="py-3 px-3">{t.priority.reasons}</th>
                  <th className="py-3 px-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => (
                  <tr key={item.location} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-semibold text-slate-500">{item.priorityRank}</td>
                    <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">{item.location}</td>
                    <td className="py-3 px-3 text-slate-500">{item.year}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-bold mr-2">{item.waterScore}</span>
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-3 px-3">{item.groundwaterLevel} m</td>
                    <td className="py-3 px-3">{item.depletionRate}%</td>
                    <td className="py-3 px-3">{item.rainfall} mm</td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {item.reasons?.length ? item.reasons.map((r) => (
                          <span
                            key={r}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                          >
                            {r}
                          </span>
                        )) : <span className="text-xs text-slate-400">—</span>}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <Link
                        to={`/dashboard/${encodeURIComponent(item.location)}`}
                        className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline inline-flex items-center gap-1"
                      >
                        {t.common.viewDashboard} <FiArrowRight size={11} aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200/70 dark:border-slate-800 text-xs">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-40"
              >
                Prev
              </button>
              <span className="text-slate-500">
                Page {pagination.page} / {pagination.pages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.pages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
