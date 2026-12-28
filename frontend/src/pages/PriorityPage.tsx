import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiDownload, FiLink } from 'react-icons/fi';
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
  const [searchParams, setSearchParams] = useSearchParams();
  const [exporting, setExporting] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState('');

  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || '';
  const scarcity = searchParams.get('scarcity') || '';
  const minDepletion = searchParams.get('minDepletion') || '';
  const minDepth = searchParams.get('minDepth') || '';
  const sort = searchParams.get('sort') || 'score_asc';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const updateParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    setSearchParams(next, { replace: true });
  };

  const setPage = (nextPage: number) =>
    updateParam({ page: nextPage > 1 ? String(nextPage) : null });

  const params = {
    search: search.trim() || undefined,
    status: status || undefined,
    scarcity: scarcity || undefined,
    minDepletion: minDepletion !== '' ? minDepletion : undefined,
    minDepth: minDepth !== '' ? minDepth : undefined,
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

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedMsg(t.features.linkCopied);
      window.setTimeout(() => setCopiedMsg(''), 3000);
    } catch {
      setCopiedMsg(window.location.href);
    }
  };

  const reset = () => {
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.priority.title}
        lead={t.priority.lead}
        actions={
          <>
            <Button variant="secondary" onClick={handleCopyLink}>
              <FiLink size={14} aria-hidden="true" />
              {t.features.copyLink}
            </Button>
            <Button onClick={handleExport} disabled={exporting || query.isLoading}>
              <FiDownload size={14} aria-hidden="true" />
              {exporting ? t.common.loading : t.priority.exportCsv}
            </Button>
          </>
        }
      />

      {copiedMsg && (
        <p role="status" className="text-xs font-medium text-safe">
          {copiedMsg}
        </p>
      )}

      <DataNotice />

      <section className="border border-line bg-surface rounded-sm p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label htmlFor="pr-search" className="block text-xs font-semibold text-ink mb-1">
              {t.common.searchLabel}
            </label>
            <input
              id="pr-search"
              type="text"
              value={search}
              onChange={(e) => updateParam({ search: e.target.value || null, page: null })}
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
              onChange={(e) => updateParam({ status: e.target.value || null, page: null })}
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
              onChange={(e) => updateParam({ scarcity: e.target.value || null, page: null })}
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
            <label htmlFor="pr-depth" className="block text-xs font-semibold text-ink mb-1">
              {t.features.minDepth}
            </label>
            <input
              id="pr-depth"
              type="number"
              min="0"
              max="300"
              step="0.5"
              value={minDepth}
              onChange={(e) => updateParam({ minDepth: e.target.value || null, page: null })}
              className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-sm"
            />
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
              onChange={(e) => updateParam({ minDepletion: e.target.value || null, page: null })}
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
              onChange={(e) =>
                updateParam({
                  sort: e.target.value === 'score_asc' ? null : e.target.value,
                  page: null,
                })
              }
              className="w-full px-2.5 py-2 text-sm bg-canvas border border-line rounded-sm"
            >
              <option value="score_asc">{t.sortOptions.score_asc}</option>
              <option value="score_desc">{t.sortOptions.score_desc}</option>
              <option value="depth_desc">{t.sortOptions.depth_desc}</option>
              <option value="depletion_desc">{t.sortOptions.depletion_desc}</option>
              <option value="rainfall_asc">{t.sortOptions.rainfall_asc}</option>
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
      {query.error && <ErrorState message={query.error.message} onRetry={() => query.refetch()} />}
      {!query.isLoading && !query.error && query.data?.items.length === 0 && (
        <EmptyState message={t.table.tryClearingFilters} />
      )}

      {!query.isLoading && !query.error && query.data && query.data.items.length > 0 && (
        <div className="border border-line rounded-sm bg-surface overflow-hidden">
          <ul className="sm:hidden divide-y divide-line">
            {query.data.items.map((item) => (
              <li key={item.location} className="p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/village/${encodeURIComponent(item.location)}`}
                    className="text-sm font-semibold text-river underline truncate"
                  >
                    {item.priorityRank}. {item.location}
                  </Link>
                  <StatusLabel status={item.status} />
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted tabular-nums">
                  <span>
                    {t.common.score}: <strong className="text-ink">{item.waterScore}</strong>
                  </span>
                  <span>
                    {t.common.depth}: {item.groundwaterLevel} m
                  </span>
                  <span>
                    {t.common.depletion}: {item.depletionRate}%
                  </span>
                  <span>({item.year})</span>
                </div>
                <p className="text-xs text-muted">
                  {item.reasons.length ? item.reasons.join(' · ') : t.table.withinSafe}
                </p>
              </li>
            ))}
          </ul>

          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[820px]">
              <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">#</th>
                  <th className="py-2.5 px-3 font-semibold">{t.table.station}</th>
                  <th className="py-2.5 px-3 font-semibold">{t.common.year}</th>
                  <th className="py-2.5 px-3 font-semibold">{t.common.score}</th>
                  <th className="py-2.5 px-3 font-semibold">{t.table.status}</th>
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
                      {item.reasons.length ? item.reasons.join(' · ') : t.table.withinSafe}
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
                onClick={() => setPage(page - 1)}
                className="py-1 px-3 text-xs"
              >
                {t.table.previous}
              </Button>
              <span className="text-muted tabular-nums">
                {t.table.page} {query.data.pagination.page} {t.table.of}{' '}
                {query.data.pagination.pages}
              </span>
              <Button
                variant="secondary"
                disabled={page >= query.data.pagination.pages}
                onClick={() => setPage(page + 1)}
                className="py-1 px-3 text-xs"
              >
                {t.table.next}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
