import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertCircle, FiCheckCircle, FiInfo, FiSearch, FiX } from 'react-icons/fi';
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
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded-full whitespace-nowrap ${styleMap[status]}`}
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

export const StatusBadge = StatusLabel;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'aqua' | 'ghost';
}

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold rounded border disabled:opacity-50 disabled:cursor-not-allowed';
  const styles: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-river text-white border-river hover:bg-river-hover dark:text-[#0E1A21]',
    secondary: 'bg-surface text-ink border-line hover:bg-subtle',
    aqua: 'bg-aqua text-[#102A37] border-aqua hover:opacity-90',
    ghost: 'bg-transparent text-river border-transparent hover:bg-river-tint',
  };
  return <button type={type} className={`${base} ${styles[variant]} ${className}`} {...props} />;
}

interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  id: string;
  large?: boolean;
}

export function SearchInput({
  label,
  id,
  large = false,
  className = '',
  ...props
}: SearchInputProps) {
  return (
    <div className="w-full min-w-0">
      <label htmlFor={id} className="block text-sm font-semibold text-ink mb-1.5">
        {label}
      </label>
      <div className="relative">
        <FiSearch
          size={large ? 20 : 16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          autoComplete="off"
          className={`w-full ${
            large ? 'min-h-[52px] pl-11 pr-4 text-base' : 'min-h-[44px] pl-10 pr-3 text-base'
          } bg-surface border border-line rounded text-ink placeholder:text-muted shadow-soft ${className}`}
          {...props}
        />
      </div>
    </div>
  );
}

export function DataNotice({ className = '' }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <div
      role="note"
      className={`flex items-start gap-2.5 border border-river/20 border-l-4 border-l-aqua bg-river-tint px-4 py-3 text-sm text-ink rounded ${className}`}
    >
      <FiInfo className="mt-0.5 flex-shrink-0 text-river" size={18} aria-hidden="true" />
      <p className="leading-snug">
        <strong className="font-semibold">{t.common.snapshotNoticeLabel}:</strong>{' '}
        {t.common.snapshotNoticeBody}{' '}
        <Link to="/data-method" className="underline text-river font-semibold">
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
        <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight leading-tight">
          {title}
        </h1>
        {lead && <p className="mt-1.5 text-base text-muted max-w-2xl leading-relaxed">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 flex-shrink-0 no-print">{actions}</div>}
    </header>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  tone = 'default',
  className = '',
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: 'default' | 'safe' | 'warning' | 'critical' | 'river' | 'aqua';
  className?: string;
}) {
  const toneClass: Record<typeof tone, string> = {
    default: 'text-ink',
    safe: 'text-safe',
    warning: 'text-warning',
    critical: 'text-critical',
    river: 'text-river',
    aqua: 'text-river',
  };
  return (
    <div className={`p-4 sm:p-5 bg-surface border border-line rounded shadow-soft ${className}`}>
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className={`text-3xl font-bold tabular-nums mt-1 leading-none ${toneClass[tone]}`}>
        {value}
      </p>
      {sublabel && <p className="text-xs text-muted tabular-nums mt-2">{sublabel}</p>}
    </div>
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
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className={`text-2xl sm:text-3xl font-bold tabular-nums mt-1 ${toneClass[tone]}`}>
        {value}
      </p>
      {sublabel && <p className="text-xs text-muted tabular-nums mt-1">{sublabel}</p>}
    </div>
  );
}

export function ChartCard({
  title,
  subtitle,
  takeaway,
  actions,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  takeaway?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`bg-surface border border-line rounded p-5 shadow-soft ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          {subtitle && <p className="text-sm text-muted mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="flex-shrink-0 no-print">{actions}</div>}
      </div>
      {children}
      {takeaway && (
        <p className="mt-4 pt-3 border-t border-line text-sm text-ink leading-relaxed">
          {takeaway}
        </p>
      )}
    </section>
  );
}

export function DataTable({
  headers,
  children,
  minWidthClass = 'min-w-[680px]',
}: {
  headers: ReactNode;
  children: ReactNode;
  minWidthClass?: string;
}) {
  return (
    <div className="bg-surface border border-line rounded shadow-soft overflow-hidden">
      <div className="overflow-x-auto">
        <table className={`w-full text-sm text-left ${minWidthClass}`}>
          <thead className="bg-subtle border-b border-line text-xs text-muted uppercase">
            {headers}
          </thead>
          <tbody className="divide-y divide-line">{children}</tbody>
        </table>
      </div>
    </div>
  );
}

export interface StepItem {
  title: string;
  description: string;
}

export function Stepper({ steps, ariaLabel }: { steps: StepItem[]; ariaLabel?: string }) {
  return (
    <ol
      aria-label={ariaLabel}
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm"
    >
      {steps.map((step, idx) => (
        <li
          key={step.title}
          className="flex items-start gap-3 p-3.5 rounded bg-surface border border-line"
        >
          <span className="w-7 h-7 rounded-full bg-aqua-tint text-river border border-aqua/50 text-xs font-bold flex items-center justify-center flex-shrink-0">
            {idx + 1}
          </span>
          <div>
            <p className="font-semibold text-ink leading-snug">{step.title}</p>
            <p className="text-xs text-muted mt-0.5 leading-relaxed">{step.description}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Toast({
  message,
  tone = 'success',
  onClose,
}: {
  message: string;
  tone?: 'success' | 'info' | 'error';
  onClose?: () => void;
}) {
  const { lang } = useLanguage();
  const dismissLabel = lang === 'mr' ? 'बंद करा' : lang === 'hi' ? 'बंद करें' : 'Dismiss';
  const styles = {
    success: 'bg-safe-bg border-safe/40 text-safe',
    info: 'bg-river-tint border-river/30 text-river',
    error: 'bg-critical-bg border-critical/40 text-critical',
  };
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto z-50 md:max-w-sm flex items-center gap-2.5 px-4 py-2 border rounded shadow-card text-sm font-medium ${styles[tone]}`}
    >
      {tone === 'error' ? (
        <FiAlertCircle size={18} className="flex-shrink-0" aria-hidden="true" />
      ) : (
        <FiCheckCircle size={18} className="flex-shrink-0" aria-hidden="true" />
      )}
      <span className="flex-1 text-ink py-1">{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={dismissLabel}
          className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded hover:bg-surface/60"
        >
          <FiX size={18} aria-hidden="true" />
        </button>
      )}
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
    <div className="space-y-2.5">
      <div
        role="img"
        aria-label={ariaLabel}
        className="w-full h-3.5 rounded-full overflow-hidden flex bg-subtle border border-line"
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
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
        {segments.map((seg) => {
          const pct = ((Math.max(0, seg.value) / total) * 100).toFixed(1);
          return (
            <span key={seg.label} className="inline-flex items-center gap-1.5 tabular-nums">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-ink font-semibold">{seg.label}:</span>{' '}
              <span>
                {seg.value.toLocaleString('en-IN')}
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
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted px-4 py-2.5 bg-subtle border border-t-0 border-line rounded-b"
    >
      <span className="font-semibold text-ink">{t.common.legend}:</span>
      {items.map((item) => (
        <span key={item.status} className="inline-flex items-center gap-1.5 tabular-nums">
          <span
            aria-hidden="true"
            className="w-2.5 h-2.5 rounded-full border border-white flex-shrink-0"
            style={{ backgroundColor: STATUS_COLORS[item.status] }}
          />
          <span className="text-ink font-semibold">{t.status[item.status]}</span>
          <span>({item.band})</span>
        </span>
      ))}
    </div>
  );
}

export function Skeleton({ className = 'h-24', label }: { className?: string; label?: string }) {
  return (
    <div
      role="status"
      aria-label={label || 'Loading'}
      className={`border border-line bg-subtle rounded ${className}`}
    />
  );
}

export const SkeletonBox = Skeleton;

export function LoadingState({ message }: { message?: string }) {
  const { t } = useLanguage();
  return (
    <div
      role="status"
      className="border border-line bg-surface rounded px-5 py-8 text-base text-muted shadow-soft"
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
      className="border border-critical/40 bg-critical-bg rounded px-5 py-5 text-sm text-critical flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-2.5">
        <FiAlertCircle className="mt-0.5 flex-shrink-0" size={18} aria-hidden="true" />
        <div>
          <p className="font-semibold text-base">{t.common.errorHeading}</p>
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

export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  const { t } = useLanguage();
  return (
    <div className="border border-line bg-surface rounded px-5 py-8 text-base text-muted shadow-soft space-y-3">
      <div>
        <p className="font-semibold text-ink mb-1">{t.common.emptyHeading}</p>
        <p className="text-sm">{message}</p>
      </div>
      {action}
    </div>
  );
}
