import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type ImportReport } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Button, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui';

export default function OfficerPage() {
  const { user, databaseConfigured } = useAuth();
  const { lang } = useLanguage();
  const isMr = lang === 'mr';
  const qc = useQueryClient();
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [importResult, setImportResult] = useState<ImportReport | null>(null);
  const [importError, setImportError] = useState('');

  const isStaff = user?.role === 'officer' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const reportsQuery = useQuery({
    queryKey: ['officer-reports'],
    queryFn: () => api.getAllReports(),
    enabled: Boolean(databaseConfigured && isStaff),
  });

  const auditQuery = useQuery({
    queryKey: ['admin-audit'],
    queryFn: api.getAuditLogs,
    enabled: Boolean(databaseConfigured && isAdmin),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'rejected' }) =>
      api.reviewReport(id, status, noteById[id] || ''),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['officer-reports'] });
      qc.invalidateQueries({ queryKey: ['admin-audit'] });
    },
  });

  const handleCsvUpload = async (file: File | undefined) => {
    if (!file) return;
    setImportError('');
    setImportResult(null);
    try {
      const res = await api.importCsv(file);
      setImportResult(res.report);
      qc.invalidateQueries({ queryKey: ['admin-audit'] });
    } catch (err) {
      const apiErr = err as Error & { report?: ImportReport };
      setImportError(apiErr instanceof Error ? apiErr.message : 'Import failed');
      if (apiErr.report) setImportResult(apiErr.report);
    }
  };

  if (!databaseConfigured) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={isMr ? 'अधिकारी व अ‍ॅडमिन कन्सोल' : 'Officer & Admin Console'}
          lead={
            isMr
              ? 'नागरिक नोंदी तपासा, प्रमाणित CSV आयात करा (अ‍ॅडमिन) आणि ऑडिट लॉग पहा.'
              : 'Review citizen well reports, import validated CSV files (admin), and inspect the audit trail.'
          }
        />
        <div
          role="note"
          className="border-l-4 border-warning bg-warning-bg px-4 py-3 text-sm text-ink rounded"
        >
          <strong className="font-semibold text-warning">
            {isMr ? 'PostgreSQL आवश्यक:' : 'PostgreSQL required:'}
          </strong>{' '}
          {isMr
            ? 'अधिकारी लॉगिन, पुनरावलोकन, CSV आयात आणि ऑडिट लॉगसाठी Vercel मध्ये DATABASE_URL, DIRECT_URL आणि JWT_SECRET जोडा.'
            : 'Set DATABASE_URL, DIRECT_URL, and JWT_SECRET in Vercel to enable officer sign-in, review decisions, CSV imports, and audit logging.'}
        </div>
        <Link
          to="/priority"
          className="inline-flex items-center min-h-[44px] text-sm text-river underline font-semibold"
        >
          {isMr
            ? 'तोपर्यंत सार्वजनिक प्राधान्य यादी उघडा →'
            : 'Open the public Priority Table in the meantime →'}
        </Link>
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="space-y-4">
        <PageHeader title="Officer & Admin Console" />
        <p className="text-sm text-muted">
          You need an officer or admin account to view this page.
        </p>
        <Link
          to="/login"
          className="inline-block px-4 py-2 text-sm font-medium rounded-sm border border-river bg-river text-white dark:text-[#14191D]"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Officer & Admin Console"
        lead={`Signed in as ${user?.name} (${user?.role}).`}
      />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">
          {isMr ? 'नागरिक नोंद तपासणी रांग' : 'Citizen report review queue'}
        </h2>
        {reportsQuery.isLoading && <LoadingState />}
        {reportsQuery.error && (
          <ErrorState message={reportsQuery.error.message} onRetry={() => reportsQuery.refetch()} />
        )}
        {!reportsQuery.isLoading && reportsQuery.data?.reports.length === 0 && (
          <EmptyState message="No citizen reports have been submitted yet." />
        )}
        {reportsQuery.data && reportsQuery.data.reports.length > 0 && (
          <div className="border border-line bg-surface rounded-sm overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[760px]">
              <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
                <tr>
                  <th className="py-2 px-3 font-semibold">Village</th>
                  <th className="py-2 px-3 font-semibold">Depth</th>
                  <th className="py-2 px-3 font-semibold">Submitted by</th>
                  <th className="py-2 px-3 font-semibold">Status</th>
                  <th className="py-2 px-3 font-semibold">Review note</th>
                  <th className="py-2 px-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {reportsQuery.data.reports.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-3 font-medium">
                      {r.villageName}
                      <p className="text-xs text-muted">{r.observedDate.slice(0, 10)}</p>
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">{r.depthMeters} m</td>
                    <td className="py-2.5 px-3 text-xs">{r.submittedBy?.name || 'Citizen'}</td>
                    <td className="py-2.5 px-3 capitalize font-semibold">{r.status}</td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        placeholder="Optional note"
                        value={noteById[r.id] ?? r.officerNote}
                        onChange={(e) =>
                          setNoteById((prev) => ({ ...prev, [r.id]: e.target.value }))
                        }
                        className="w-full px-2 py-1 text-xs bg-canvas border border-line rounded-sm"
                      />
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap space-x-2">
                      <Button
                        className="py-1 px-2.5 text-xs"
                        disabled={reviewMutation.isPending}
                        onClick={() => reviewMutation.mutate({ id: r.id, status: 'approved' })}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="secondary"
                        className="py-1 px-2.5 text-xs"
                        disabled={reviewMutation.isPending}
                        onClick={() => reviewMutation.mutate({ id: r.id, status: 'rejected' })}
                      >
                        Reject
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isAdmin && (
        <>
          <section className="border border-line bg-surface rounded-sm p-5 space-y-3">
            <h2 className="text-lg font-semibold text-ink">
              {isMr ? 'अ‍ॅडमिन CSV आयात' : 'Admin CSV import'}
            </h2>
            <p className="text-xs text-muted">
              Every row is validated with Zod before running a PostgreSQL transaction. Invalid
              values (such as water depth -999) reject the entire batch and record an audit entry.
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => handleCsvUpload(e.target.files?.[0])}
              className="text-sm"
            />
            {importError && (
              <p role="alert" className="text-sm text-critical">
                {importError}
              </p>
            )}
            {importResult && (
              <div className="text-xs border border-line bg-canvas p-3 rounded-sm space-y-2">
                <p>
                  Total: {importResult.totalRows} · Accepted: {importResult.acceptedCount} ·
                  Rejected: {importResult.rejectedCount} · Committed:{' '}
                  {String(importResult.committed)}
                </p>
                {importResult.errors.length > 0 && (
                  <ul className="list-disc pl-4 space-y-1 text-critical">
                    {importResult.errors.map((e) => (
                      <li key={e.row}>
                        Row {e.row}: {e.errors.join('; ')}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-ink">{isMr ? 'ऑडिट लॉग' : 'Audit log'}</h2>
            {auditQuery.isLoading && <LoadingState />}
            {auditQuery.data && (
              <div className="border border-line bg-surface rounded-sm overflow-x-auto">
                <table className="w-full text-xs text-left min-w-[600px]">
                  <thead className="bg-subtle border-b border-line text-muted uppercase">
                    <tr>
                      <th className="py-2 px-3 font-semibold">Time</th>
                      <th className="py-2 px-3 font-semibold">Actor</th>
                      <th className="py-2 px-3 font-semibold">Action</th>
                      <th className="py-2 px-3 font-semibold">Entity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {auditQuery.data.logs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2 px-3 tabular-nums">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="py-2 px-3">{log.actor?.email || 'system'}</td>
                        <td className="py-2 px-3 font-mono">{log.action}</td>
                        <td className="py-2 px-3">
                          {log.entityType} {log.entityId ? `(${log.entityId.slice(0, 8)})` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
