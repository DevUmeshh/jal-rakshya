import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiDownload } from 'react-icons/fi';
import { api } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import {
  Button,
  DataNotice,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusLabel,
} from '../components/ui';

function escapeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export default function PriorityPage() {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [scarcity, setScarcity] = useState('');
  const [minDepletion, setMinDepletion] = useState('');
  const [sort, setSort] = useState('score_asc');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const params = {
    search: search.trim() || undefined,
    status: status || undefined,
    scarcity: scarcity || undefined,
    minDepletion: minDepletion !== '' ? minDepletion : undefined,
    sort,
    page,
    limit: 50,
  };

  const query = useQuery({
    queryKey: ['priority', params],
    queryFn: () => api.getPriority(params),
  });

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await api.getPriority({ ...params, page: 1, limit: 500 });
      const headers = [
        'Rank',
        'Station',
        'Year',
        'Score',
        'Status',
        'Scarcity',
        'Depth_m',
        'Rainfall_mm',
        'Depletion_pct',
        'pH',
        'Reasons',
      ];
      const lines = [
        headers.join(','),
        ...res.items.map((r) =>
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
            r.reasons.join('; '),
          ]
            .map(escapeCsvCell)
            .join(',')
        ),
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jal-rakshya-priority-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const reset = () => {
    setSearch('');
    setStatus('');
    setScarcity('');
    setMinDepletion('');
    setSort('score_asc');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.priority.title}
        lead={t.priority.lead}
        actions={
          <Button onClick={handleExport} disabled={exporting || query.isLoading}>
            <FiDownload size={14} aria-hidden="true" />
            {exporting ? t.common.loading : t.priority.exportCsv}
          </Button>
        }
      />

      <DataNotice />

      <section className="border border-line bg-surface rounded-sm p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="pr-search" className="block text-xs font-semibold text-ink mb-1">
              {t.common.searchLabel}
            </label>
            <input
              id="pr-search"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.common.searchPlaceholder}
              className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-sm"
            />
          </div>
          <div>
            <label htmlFor="pr-status" className="block text-xs font-semibold text-ink mb-1">
              {t.priority.statusFilter}
            </label>
            <select
              id="pr-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-2 text-sm bg-canvas border border-line rounded-sm"
            >
              <option value="">{t.common.all}</option>
              <option value="Critical">{t.status.Critical}</option>
              <option value="Warning">{t.status.Warning}</option>
              <option value="Safe">{t.status.Safe}</option>
            </select>
          </div>
          <div>
            <label htmlFor="pr-scarcity" className="block text-xs font-semibold text-ink mb-1">
              {t.priority.scarcityFilter}
            </label>
            <select
              id="pr-scarcity"
              value={scarcity}
              onChange={(e) => {
                setScarcity(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-2 text-sm bg-canvas border border-line rounded-sm"
            >
              <option value="">{t.common.all}</option>
              {['Extreme', 'Severe', 'High', 'Moderate', 'Low'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pr-dep" className="block text-xs font-semibold text-ink mb-1">
              {t.priority.minDepletion}
            </label>
            <input
              id="pr-dep"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={minDepletion}
              onChange={(e) => {
                setMinDepletion(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-sm"
            />
          </div>
          <div>
            <label htmlFor="pr-sort" className="block text-xs font-semibold text-ink mb-1">
              {t.priority.sortLabel}
            </label>
            <select
              id="pr-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-2 text-sm bg-canvas border border-line rounded-sm"
            >
              <option value="score_asc">Lowest score first</option>
              <option value="score_desc">Highest score first</option>
              <option value="depth_desc">Deepest water table</option>
              <option value="depletion_desc">Highest depletion</option>
              <option value="rainfall_asc">Lowest rainfall</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line text-xs text-muted">
          <span className="tabular-nums">
            {t.priority.showing} {query.data?.items.length ?? 0} {t.priority.of}{' '}
            {query.data?.pagination.total ?? 0}
          </span>
          <button type="button" onClick={reset} className="text-river underline font-medium">
            {t.priority.reset}
          </button>
        </div>
      </section>

      {query.isLoading && <LoadingState />}
      {query.error && (
        <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
      )}
      {!query.isLoading && !query.error && query.data?.items.length === 0 && (
        <EmptyState message="Try clearing one or more filters." />
      )}

      {!query.isLoading && !query.error && query.data && query.data.items.length > 0 && (
        <div className="border border-line rounded-sm bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[820px]">
              <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">#</th>
                  <th className="py-2.5 px-3 font-semibold">Station</th>
                  <th className="py-2.5 px-3 font-semibold">{t.common.year}</th>
                  <th className="py-2.5 px-3 font-semibold">{t.common.score}</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold">{t.common.depth}</th>
                  <th className="py-2.5 px-3 font-semibold">{t.common.depletion}</th>
                  <th className="py-2.5 px-3 font-semibold">{t.priority.reasonsCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {query.data.items.map((item) => (
                  <tr key={item.location} className="hover:bg-subtle/60">
                    <td className="py-2.5 px-3 tabular-nums text-muted">{item.priorityRank}</td>
                    <td className="py-2.5 px-3 font-medium">
                      <Link
                        to={`/village/${encodeURIComponent(item.location)}`}
                        className="text-river underline"
                      >
                        {item.location}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">{item.year}</td>
                    <td className="py-2.5 px-3 tabular-nums font-semibold">{item.waterScore}</td>
                    <td className="py-2.5 px-3">
                      <StatusLabel status={item.status} />
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">{item.groundwaterLevel} m</td>
                    <td className="py-2.5 px-3 tabular-nums">{item.depletionRate}%</td>
                    <td className="py-2.5 px-3 text-xs text-muted">
                      {item.reasons.length ? item.reasons.join(' · ') : 'Within safe thresholds'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {query.data.pagination.pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-line text-xs">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="py-1 px-3 text-xs"
              >
                Previous
              </Button>
              <span className="text-muted tabular-nums">
                Page {query.data.pagination.page} of {query.data.pagination.pages}
              </span>
              <Button
                variant="secondary"
                disabled={page >= query.data.pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="py-1 px-3 text-xs"
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
