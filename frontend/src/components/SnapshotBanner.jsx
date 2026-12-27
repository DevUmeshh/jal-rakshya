import React from 'react';
import { Link } from 'react-router-dom';
import { FiInfo } from 'react-icons/fi';
import { useLanguage } from '../context/LanguageContext';

export default function SnapshotBanner({ className = '' }) {
  const { t } = useLanguage();

  return (
    <div
      role="note"
      className={`flex items-start gap-2.5 rounded-xl border border-amber-200/80 dark:border-amber-800/40 bg-amber-50/80 dark:bg-amber-950/20 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 ${className}`}
    >
      <FiInfo className="flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" size={14} aria-hidden="true" />
      <p className="leading-relaxed">
        <strong className="font-semibold">{t.common.snapshotBadge}:</strong>{' '}
        {t.common.snapshotBanner}{' '}
        <Link to="/data-method" className="underline font-medium hover:text-amber-700 dark:hover:text-amber-100">
          {t.nav.dataMethod}
        </Link>
      </p>
    </div>
  );
}
