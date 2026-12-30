import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiDownload, FiLink, FiSliders } from 'react-icons/fi';
import { api } from '../lib/api';
import { translateReasonFlag } from '../lib/localizeSummary';
import { useLanguage } from '../context/LanguageContext';
import {
  Button,
  DataNotice,
  DataTable,
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  Skeleton,
  StatusBadge,
  Toast,
} from '../components/ui';

function escapeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export default function PriorityPage() {
  const { lang, t } = useLanguage();
  const isMr = lang === 'mr';
  const [searchParams, setSearchParams] = useSearchParams();
  const [exporting, setExporting] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || '';
  const scarcity = searchParams.get('scarcity') || '';
  const minDepletion = searchParams.get('minDepletion') || '';
  const minDepth = searchParams.get('minDepth') || '';
  const sort = searchParams.get('sort') || 'score_asc';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const activeFilterCount = [status, scarcity, minDepletion, minDepth].filter(Boolean).length;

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
      setToastMsg(isMr ? 'CSV फाईल डाउनलोड झाली.' : 'Priority CSV exported.');
    } finally {
      setExporting(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setToastMsg(t.features.linkCopied);
    } catch {
      setToastMsg(window.location.href);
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
              <FiLink size={16} aria-hidden="true" />
              {t.features.copyLink}
            </Button>
            <Button onClick={handleExport} disabled={exporting || query.isLoading}>
              <FiDownload size={16} aria-hidden="true" />
              {exporting ? t.common.loading : t.priority.exportCsv}
            </Button>
          </>
        }
      />

      {toastMsg && <Toast message={toastMsg} onClose={() => setToastMsg('')} />}

      <DataNotice />

      {/* Search + quick sort + collapsible filters on mobile */}
      <section className="bg-surface border border-line rounded p-4 sm:p-5 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <SearchInput
            id="pr-search"
            label={t.common.searchLabel}
            value={search}
            onChange={(e) => updateParam({ search: e.target.value || null, page: null })}
            placeholder={t.common.searchPlaceholder}
          />
          <div className="sm:w-56 flex-shrink-0">
            <label htmlFor="pr-sort" className="block text-sm font-semibold text-ink mb-1.5">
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
              className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded"
            >
              <option value="score_asc">{t.sortOptions.score_asc}</option>
              <option value="score_desc">{t.sortOptions.score_desc}</option>
              <option value="depth_desc">{t.sortOptions.depth_desc}</option>
              <option value="depletion_desc">{t.sortOptions.depletion_desc}</option>
              <option value="rainfall_asc">{t.sortOptions.rainfall_asc}</option>
            </select>
          </div>
          <Button
            variant="secondary"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className="sm:hidden w-full"
          >
            <FiSliders size={16} aria-hidden="true" />
            {isMr ? 'फिल्टर' : 'Filters'}
            {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Button>
        </div>

        <div
          className={`${showFilters ? 'grid' : 'hidden sm:grid'} grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-line`}
        >
          <div>
            <label htmlFor="pr-status" className="block text-xs font-semibold text-ink mb-1">
              {t.priority.statusFilter}
            </label>
            <select
              id="pr-status"
              value={status}
              onChange={(e) => updateParam({ status: e.target.value || null, page: null })}
              className="w-full min-h-[44px] px-3 text-sm bg-canvas border border-line rounded"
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
              className="w-full min-h-[44px] px-3 text-sm bg-canvas border border-line rounded"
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
              className="w-full min-h-[44px] px-3 text-sm bg-canvas border border-line rounded tabular-nums"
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
              className="w-full min-h-[44px] px-3 text-sm bg-canvas border border-line rounded tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line text-sm text-muted">
          <span className="tabular-nums">
            {t.priority.showing}{' '}
            <strong className="text-ink">{query.data?.items.length ?? 0}</strong> {t.priority.of}{' '}
            <strong className="text-ink">{query.data?.pagination.total ?? 0}</strong>
          </span>
          {(activeFilterCount > 0 || search || sort !== 'score_asc') && (
            <button
              type="button"
              onClick={reset}
              className="text-river underline font-semibold min-h-[44px] px-2"
            >
              {t.priority.reset}
            </button>
          )}
        </div>
      </section>

      {query.isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      )}
      {query.error && <ErrorState message={query.error.message} onRetry={() => query.refetch()} />}
      {!query.isLoading && !query.error && query.data?.items.length === 0 && (
        <EmptyState
          message={t.table.tryClearingFilters}
          action={
            <Button variant="secondary" onClick={reset}>
              {t.priority.reset}
            </Button>
          }
        />
      )}

      {!query.isLoading && !query.error && query.data && query.data.items.length > 0 && (
        <div className="space-y-4">
          {/* Mobile card layout (< md) */}
          <ul className="md:hidden space-y-3">
            {query.data.items.map((item) => (
              <li
                key={item.location}
                className="bg-surface border border-line rounded p-4 shadow-soft space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/village/${encodeURIComponent(item.location)}`}
                    className="text-base font-bold text-river underline min-h-[44px] flex items-center"
                  >
                    #{item.priorityRank} {item.location}
                  </Link>
                  <StatusBadge status={item.status} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs bg-canvas border border-line rounded p-2.5 tabular-nums">
                  <div>
                    <span className="text-muted block">{t.common.score}</span>
                    <strong className="text-sm text-ink">{item.waterScore}</strong>
                  </div>
                  <div>
                    <span className="text-muted block">{t.common.depth}</span>
                    <strong className="text-sm text-ink">{item.groundwaterLevel} m</strong>
                  </div>
                  <div>
                    <span className="text-muted block">{t.common.depletion}</span>
                    <strong className="text-sm text-ink">{item.depletionRate}%</strong>
                  </div>
                </div>
                <p className="text-xs text-muted">
                  <strong className="text-ink tabular-nums">{item.year}</strong> ·{' '}
                  {item.reasons.length
                    ? item.reasons.map((r) => (isMr ? translateReasonFlag(r) : r)).join(' · ')
                    : t.table.withinSafe}
                </p>
              </li>
            ))}
          </ul>

          {/* Desktop table (md+) */}
          <div className="hidden md:block">
            <DataTable
              headers={
                <tr>
                  <th className="py-3 px-4 font-semibold">#</th>
                  <th className="py-3 px-4 font-semibold">{t.table.station}</th>
                  <th className="py-3 px-3 font-semibold">{t.common.year}</th>
                  <th className="py-3 px-3 font-semibold">{t.common.score}</th>
                  <th className="py-3 px-3 font-semibold">{t.table.status}</th>
                  <th className="py-3 px-3 font-semibold">{t.common.depth}</th>
                  <th className="py-3 px-3 font-semibold">{t.common.depletion}</th>
                  <th className="py-3 px-4 font-semibold">{t.priority.reasonsCol}</th>
                </tr>
              }
            >
              {query.data.items.map((item) => (
                <tr key={item.location} className="hover:bg-subtle/60">
                  <td className="py-3 px-4 tabular-nums text-muted">{item.priorityRank}</td>
                  <td className="py-3 px-4 font-semibold">
                    <Link
                      to={`/village/${encodeURIComponent(item.location)}`}
                      className="text-river underline"
                    >
                      {item.location}
                    </Link>
                  </td>
                  <td className="py-3 px-3 tabular-nums">{item.year}</td>
                  <td className="py-3 px-3 tabular-nums font-bold">{item.waterScore}</td>
                  <td className="py-3 px-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="py-3 px-3 tabular-nums">{item.groundwaterLevel} m</td>
                  <td className="py-3 px-3 tabular-nums">{item.depletionRate}%</td>
                  <td className="py-3 px-4 text-xs text-muted">
                    {item.reasons.length
                      ? item.reasons.map((r) => (isMr ? translateReasonFlag(r) : r)).join(' · ')
                      : t.table.withinSafe}
                  </td>
                </tr>
              ))}
            </DataTable>
          </div>

          {query.data.pagination.pages > 1 && (
            <div className="flex items-center justify-between bg-surface border border-line rounded px-4 py-3 shadow-soft">
              <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                {t.table.previous}
              </Button>
              <span className="text-sm text-muted tabular-nums">
                {t.table.page} <strong className="text-ink">{query.data.pagination.page}</strong>{' '}
                {t.table.of} <strong className="text-ink">{query.data.pagination.pages}</strong>
              </span>
              <Button
                variant="secondary"
                disabled={page >= query.data.pagination.pages}
                onClick={() => setPage(page + 1)}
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
