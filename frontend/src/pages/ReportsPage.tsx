import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Button, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui';

export default function ReportsPage() {
  const { user, databaseConfigured } = useAuth();
  const { lang } = useLanguage();
  const isMr = lang === 'mr';
  const qc = useQueryClient();

  const [villageName, setVillageName] = useState('');
  const [depthMeters, setDepthMeters] = useState('');
  const [observedDate, setObservedDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [formMsg, setFormMsg] = useState('');

  const myReportsQuery = useQuery({
    queryKey: ['my-reports'],
    queryFn: api.getMyReports,
    enabled: Boolean(user && databaseConfigured),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      api.submitReport({
        villageName,
        depthMeters: Number(depthMeters),
        observedDate,
        notes,
      }),
    onSuccess: () => {
      setVillageName('');
      setDepthMeters('');
      setNotes('');
      setFormMsg('Report submitted and marked Pending until an officer reviews it.');
      qc.invalidateQueries({ queryKey: ['my-reports'] });
    },
  });

  if (!databaseConfigured) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={isMr ? 'विहीर पाणी पातळी नोंदी' : 'Well Water-Level Reports'}
          lead={
            isMr
              ? 'नागरिक विहिरीची खोली नोंदवतात; अधिकारी तपासणी करून मंजूर किंवा नाकारतात.'
              : 'Citizens submit measured well depths; officers approve or reject entries before they are trusted.'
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
            ? 'नागरिक नोंदी कायमस्वरूपी साठवण्यासाठी Vercel मध्ये DATABASE_URL, DIRECT_URL आणि JWT_SECRET जोडा.'
            : 'Connect a Neon PostgreSQL database (DATABASE_URL, DIRECT_URL, JWT_SECRET) in Vercel to store citizen well reports persistently. No fake submissions are stored in browser memory.'}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Well Water-Level Reports"
          lead="Sign in to submit a well reading and track officer approval status."
        />
        <Link
          to="/login"
          className="inline-block px-4 py-2 text-sm font-medium rounded-sm border border-river bg-river text-white dark:text-[#14191D]"
        >
          Sign in or create account
        </Link>
      </div>
    );
  }

  const badge = (status: 'pending' | 'approved' | 'rejected') => {
    const map = {
      pending: 'text-warning bg-warning-bg border-warning/30',
      approved: 'text-safe bg-safe-bg border-safe/30',
      rejected: 'text-critical bg-critical-bg border-critical/30',
    };
    return (
      <span
        className={`inline-block px-2 py-0.5 text-xs font-semibold border rounded-sm capitalize ${map[status]}`}
      >
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Well Water-Level Reports"
        lead="Reports stay marked Pending until verified by a district officer."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setFormMsg('');
          submitMutation.mutate();
        }}
        className="border border-line bg-surface rounded-sm p-5 max-w-2xl space-y-4"
      >
        <h2 className="text-base font-semibold text-ink">Submit a reading</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="rp-village" className="block text-xs font-semibold text-ink mb-1">
              Village / station
            </label>
            <input
              id="rp-village"
              required
              value={villageName}
              onChange={(e) => setVillageName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-sm"
            />
          </div>
          <div>
            <label htmlFor="rp-depth" className="block text-xs font-semibold text-ink mb-1">
              Depth below ground (m)
            </label>
            <input
              id="rp-depth"
              type="number"
              min="0"
              max="300"
              step="0.1"
              required
              value={depthMeters}
              onChange={(e) => setDepthMeters(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-sm tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="rp-date" className="block text-xs font-semibold text-ink mb-1">
              Observed date
            </label>
            <input
              id="rp-date"
              type="date"
              required
              value={observedDate}
              onChange={(e) => setObservedDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-sm"
            />
          </div>
        </div>
        <div>
          <label htmlFor="rp-notes" className="block text-xs font-semibold text-ink mb-1">
            Notes (optional)
          </label>
          <textarea
            id="rp-notes"
            rows={2}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-sm"
          />
        </div>

        {submitMutation.error && (
          <p role="alert" className="text-sm text-critical">
            {submitMutation.error.message}
          </p>
        )}
        {formMsg && (
          <p role="status" className="text-sm text-safe font-medium">
            {formMsg}
          </p>
        )}

        <Button type="submit" disabled={submitMutation.isPending}>
          {submitMutation.isPending ? 'Submitting...' : 'Submit report'}
        </Button>
      </form>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-ink">My submitted reports</h2>
        {myReportsQuery.isLoading && <LoadingState />}
        {myReportsQuery.error && (
          <ErrorState
            message={myReportsQuery.error.message}
            onRetry={() => myReportsQuery.refetch()}
          />
        )}
        {!myReportsQuery.isLoading && myReportsQuery.data?.reports.length === 0 && (
          <EmptyState message="You have not submitted any well readings yet." />
        )}
        {myReportsQuery.data && myReportsQuery.data.reports.length > 0 && (
          <div className="border border-line bg-surface rounded-sm overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[600px]">
              <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
                <tr>
                  <th className="py-2 px-3 font-semibold">{isMr ? 'गाव' : 'Village'}</th>
                  <th className="py-2 px-3 font-semibold">{isMr ? 'खोली' : 'Depth'}</th>
                  <th className="py-2 px-3 font-semibold">{isMr ? 'तारीख' : 'Date'}</th>
                  <th className="py-2 px-3 font-semibold">{isMr ? 'स्थिती' : 'Status'}</th>
                  <th className="py-2 px-3 font-semibold">
                    {isMr ? 'अधिकाऱ्यांची नोंद' : 'Officer note'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {myReportsQuery.data.reports.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-3 font-medium">{r.villageName}</td>
                    <td className="py-2.5 px-3 tabular-nums">{r.depthMeters} m</td>
                    <td className="py-2.5 px-3 tabular-nums">{r.observedDate.slice(0, 10)}</td>
                    <td className="py-2.5 px-3">{badge(r.status)}</td>
                    <td className="py-2.5 px-3 text-muted">{r.officerNote || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
