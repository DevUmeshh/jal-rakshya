import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertCircle, FiInfo } from 'react-icons/fi';
import type { WaterStatus } from '../../../shared/thresholds';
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
      className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold border rounded-sm whitespace-nowrap ${styleMap[status]}`}
    >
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
    'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-sm border transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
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
      {actions && <div className="flex flex-wrap gap-2 flex-shrink-0">{actions}</div>}
    </header>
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
