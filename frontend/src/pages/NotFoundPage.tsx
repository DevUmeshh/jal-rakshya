import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export default function NotFoundPage() {
  const { t } = useLanguage();
  return (
    <div className="max-w-lg border border-line bg-surface rounded-sm p-6 mt-8">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">404</p>
      <h1 className="text-2xl font-semibold text-ink mt-1">Page not found</h1>
      <p className="text-sm text-muted mt-2 mb-4">
        The address you opened does not match a page in Jal-Rakshya.
      </p>
      <Link
        to="/"
        className="inline-block px-4 py-2 text-sm font-medium rounded-sm border border-river bg-river text-white dark:text-[#14191D]"
      >
        {t.common.backToMap}
      </Link>
    </div>
  );
}
