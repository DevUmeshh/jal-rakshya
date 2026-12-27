import React from 'react';
import { FiExternalLink, FiLink } from 'react-icons/fi';
import { useLanguage } from '../context/LanguageContext';

export default function OfficialResources({ links = [] }) {
  const { t } = useLanguage();

  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between gap-2 mb-1">
        <h3 className="section-title mb-0 flex items-center gap-1.5">
          <FiLink size={14} className="text-primary-500" />
          {t.common.officialSources}
        </h3>
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
        {t.common.officialNote}
      </p>
      <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
        {links.map((link) => (
          <a
            key={link.id || link.url}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block p-3.5 bg-white dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/30 rounded-lg hover:border-primary-400 dark:hover:border-primary-600/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 transition-colors group"
          >
            <div className="flex items-start justify-between gap-2 mb-1">
              <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-100 leading-tight group-hover:text-primary-600 dark:group-hover:text-primary-400">
                {link.name}
              </h4>
              <FiExternalLink
                size={13}
                className="text-slate-400 group-hover:text-primary-500 flex-shrink-0 mt-0.5"
                aria-hidden="true"
              />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-1.5">
              {link.description}
            </p>
            <span className="inline-block text-[10px] font-semibold uppercase tracking-wide text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30 px-2 py-0.5 rounded">
              {link.category}
            </span>
          </a>
        ))}
        {!links.length && (
          <p className="text-center py-6 text-sm text-slate-400 dark:text-slate-500">
            {t.common.noData}
          </p>
        )}
      </div>
    </div>
  );
}
