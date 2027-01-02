import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export default function NotFoundPage() {
  const { t, lang } = useLanguage();
  const priorityLabel =
    lang === 'mr' ? 'प्राधान्य यादी पहा' : lang === 'hi' ? 'प्राथमिकता सूची देखें' : 'Open priority table';

  return (
    <div className="max-w-lg border border-line bg-surface rounded p-6 mt-8 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted tabular-nums">404</p>
      <h1 className="text-2xl font-bold text-ink mt-1">{t.notFound.title}</h1>
      <p className="text-base text-muted mt-2 mb-5 leading-relaxed">{t.notFound.body}</p>
      <div className="flex flex-wrap gap-2">
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-sm font-semibold rounded border border-river bg-river text-white hover:bg-river-hover dark:text-[#0E1A21]"
        >
          {t.common.backToMap}
        </Link>
        <Link
          to="/priority"
          className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-sm font-semibold rounded border border-line bg-surface text-ink hover:bg-subtle"
        >
          {priorityLabel}
        </Link>
      </div>
    </div>
  );
}
