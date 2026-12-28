import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertCircle, FiInfo } from 'react-icons/fi';
import { STATUS_COLORS, type WaterStatus } from '../../../shared/thresholds';
import { useLanguage } from '../context/LanguageContext';

export function StatusLabel({ status }: { status: WaterStatus }) {
  const { t } = useLanguage();
  const styleMap: Record<WaterStatus, string> = {
    Safe: 'text-safe bg-safe-bg border-safe/30',
    Warning: 'text-warning bg-warning-bg border-warning/30',
    Critical: 'text-critical bg-critical-bg border-critical/30',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold border rounded-sm whitespace-nowrap ${styleMap[status]}`}
    >
      <span
        aria-hidden="true"
        className="w-2 h-2 rounded-full flex-shrink-0"
        style={{ backgroundColor: STATUS_COLORS[status] }}
      />
      {t.status[status]}
    </span>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
}

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 min-h-[36px] px-4 py-2 text-sm font-medium rounded-sm border transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
  const styles =
    variant === 'primary'
      ? 'bg-river text-white border-river hover:bg-river-hover dark:text-[#14191D]'
      : 'bg-surface text-ink border-line hover:bg-subtle';
  return <button type={type} className={`${base} ${styles} ${className}`} {...props} />;
}

export function DataNotice({ className = '' }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <div
      role="note"
      className={`flex items-start gap-2 border-l-4 border-river bg-river-tint px-4 py-3 text-sm text-ink rounded-sm ${className}`}
    >
      <FiInfo className="mt-0.5 flex-shrink-0 text-river" size={16} aria-hidden="true" />
      <p className="leading-snug">
        <strong className="font-semibold">{t.common.snapshotNoticeLabel}:</strong>{' '}
        {t.common.snapshotNoticeBody}{' '}
        <Link to="/data-method" className="underline text-river font-medium">
          {t.nav.dataMethod}
        </Link>
      </p>
    </div>
  );
}

export function PageHeader({
  title,
  lead,
  actions,
}: {
  title: string;
  lead?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 mb-6 border-b border-line">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-[28px] font-semibold text-ink tracking-tight leading-tight">
          {title}
        </h1>
        {lead && <p className="mt-1 text-sm text-muted max-w-2xl leading-relaxed">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 flex-shrink-0 no-print">{actions}</div>}
    </header>
  );
}

export function StatTile({
  label,
  value,
  sublabel,
  tone = 'default',
  className = '',
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: 'default' | 'safe' | 'warning' | 'critical' | 'river';
  className?: string;
}) {
  const toneClass: Record<typeof tone, string> = {
    default: 'text-ink',
    safe: 'text-safe',
    warning: 'text-warning',
    critical: 'text-critical',
    river: 'text-river',
  };
  return (
    <div className={`p-4 ${className}`}>
      <p className="text-xs text-muted">{label}</p>
      <p className={`text-2xl font-semibold tabular-nums mt-0.5 ${toneClass[tone]}`}>{value}</p>
      {sublabel && <p className="text-xs text-muted tabular-nums mt-0.5">{sublabel}</p>}
    </div>
  );
}

export interface DistributionSegment {
  label: string;
  value: number;
  color: string;
  detail?: string;
}

export function DistributionBar({
  segments,
  ariaLabel,
  unit = '',
}: {
  segments: DistributionSegment[];
  ariaLabel: string;
  unit?: string;
}) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  if (total <= 0) return null;

  return (
    <div className="space-y-2">
      <div
        role="img"
        aria-label={ariaLabel}
        className="w-full h-3 rounded-sm overflow-hidden flex bg-subtle border border-line"
      >
        {segments.map((seg) => {
          const pct = (Math.max(0, seg.value) / total) * 100;
          if (pct <= 0) return null;
          return (
            <div
              key={seg.label}
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              title={`${seg.label}: ${seg.value}${unit ? ` ${unit}` : ''} (${pct.toFixed(1)}%)`}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {segments.map((seg) => {
          const pct = ((Math.max(0, seg.value) / total) * 100).toFixed(1);
          return (
            <span key={seg.label} className="inline-flex items-center gap-1.5 tabular-nums">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-ink font-medium">{seg.label}:</span>{' '}
              <span>
                {seg.value}
                {unit ? ` ${unit}` : ''} ({pct}%)
                {seg.detail ? ` — ${seg.detail}` : ''}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function MapLegend() {
  const { t } = useLanguage();
  const items: Array<{ status: WaterStatus; band: string }> = [
    { status: 'Safe', band: '70–100' },
    { status: 'Warning', band: '40–69' },
    { status: 'Critical', band: '0–39' },
  ];
  return (
    <div
      aria-label={t.common.legend}
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted px-3 py-2 bg-subtle border border-t-0 border-line rounded-b-sm"
    >
      <span className="font-semibold text-ink">{t.common.legend}:</span>
      {items.map((item) => (
        <span key={item.status} className="inline-flex items-center gap-1.5 tabular-nums">
          <span
            aria-hidden="true"
            className="w-2.5 h-2.5 rounded-full border border-white flex-shrink-0"
            style={{ backgroundColor: STATUS_COLORS[item.status] }}
          />
          <span className="text-ink font-medium">{t.status[item.status]}</span>
          <span>({item.band})</span>
        </span>
      ))}
    </div>
  );
}

export function SkeletonBox({ className = 'h-24', label }: { className?: string; label?: string }) {
  return (
    <div
      role="status"
      aria-label={label || 'Loading'}
      className={`border border-line bg-subtle rounded-sm ${className}`}
    />
  );
}

export function LoadingState({ message }: { message?: string }) {
  const { t } = useLanguage();
  return (
    <div
      role="status"
      className="border border-line bg-surface rounded-sm px-4 py-8 text-sm text-muted"
    >
      {message || t.common.loading}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useLanguage();
  return (
    <div
      role="alert"
      className="border border-critical/40 bg-critical-bg rounded-sm px-4 py-5 text-sm text-critical flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-2">
        <FiAlertCircle className="mt-0.5 flex-shrink-0" size={16} aria-hidden="true" />
        <div>
          <p className="font-semibold">{t.common.errorHeading}</p>
          <p className="text-ink mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          {t.common.retry}
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  const { t } = useLanguage();
  return (
    <div className="border border-line bg-surface rounded-sm px-4 py-8 text-sm text-muted">
      <p className="font-semibold text-ink mb-1">{t.common.emptyHeading}</p>
      <p>{message}</p>
    </div>
  );
}
