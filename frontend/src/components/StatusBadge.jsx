import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function StatusBadge({ status, size = 'sm' }) {
  const { t } = useLanguage();
  const cls =
    status === 'Safe'
      ? 'status-safe'
      : status === 'Critical'
        ? 'status-critical'
        : 'status-warning';
  const sizeCls = size === 'lg' ? 'px-3 py-1 text-xs' : 'px-2 py-0.5 text-[10px]';
  const label = t.status[status] || status;

  return (
    <span className={`inline-flex items-center rounded-full whitespace-nowrap ${cls} ${sizeCls}`}>
      {label}
    </span>
  );
}
