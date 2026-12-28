import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiMenu, FiMoon, FiSun, FiX } from 'react-icons/fi';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES } from '../i18n/translations';

export function Navbar() {
  const { darkMode, toggleDarkMode } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const items = [
    { to: '/', label: t.nav.map, active: pathname === '/' || pathname.startsWith('/village/') },
    { to: '/priority', label: t.nav.priority, active: pathname === '/priority' },
    { to: '/compare', label: t.nav.compare, active: pathname === '/compare' },
    { to: '/calculator', label: t.nav.calculator, active: pathname === '/calculator' },
    { to: '/reports', label: t.nav.reports, active: pathname === '/reports' },
    { to: '/data-method', label: t.nav.dataMethod, active: pathname === '/data-method' },
  ];

  if (user && (user.role === 'officer' || user.role === 'admin')) {
    items.splice(5, 0, { to: '/officer', label: t.nav.officer, active: pathname === '/officer' });
  }

  return (
    <header className="sticky top-0 z-50 bg-surface border-b border-line">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-river focus:text-white focus:px-3 focus:py-2 focus:rounded-sm focus:text-sm"
      >
        {t.skipToContent}
      </a>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-14 gap-3">
          <Link to="/" className="flex items-baseline gap-2 min-w-0 flex-shrink-0">
            <span className="text-base font-bold text-river tracking-tight">{t.brand}</span>
            <span className="hidden sm:inline text-xs text-muted border-l border-line pl-2">
              {t.regionTag}
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
            {items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                aria-current={item.active ? 'page' : undefined}
                className={`px-3 py-1.5 text-sm font-medium rounded-sm border transition-colors whitespace-nowrap ${
                  item.active
                    ? 'border-river bg-river-tint text-river'
                    : 'border-transparent text-muted hover:text-ink hover:bg-subtle'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 flex-shrink-0">
            <div
              role="group"
              aria-label={t.nav.language}
              className="flex border border-line rounded-sm overflow-hidden"
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLang(l.code)}
                  aria-pressed={lang === l.code}
                  title={l.label}
                  className={`min-h-[36px] min-w-[34px] px-2.5 py-1.5 text-xs font-semibold border-r border-line last:border-r-0 ${
                    lang === l.code
                      ? 'bg-river text-white dark:text-[#14191D]'
                      : 'bg-surface text-muted hover:text-ink hover:bg-subtle'
                  }`}
                >
                  {l.short}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? t.nav.light : t.nav.dark}
              aria-pressed={darkMode}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center p-2 border border-line rounded-sm bg-surface text-ink hover:bg-subtle"
            >
              {darkMode ? <FiSun size={15} /> : <FiMoon size={15} />}
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                }}
                className="hidden sm:inline-flex items-center min-h-[36px] px-3 py-1.5 text-xs font-medium border border-line rounded-sm bg-surface text-ink hover:bg-subtle"
              >
                {t.nav.signOut}
              </button>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center min-h-[36px] px-3 py-1.5 text-xs font-medium border border-river rounded-sm text-river hover:bg-river-tint"
              >
                {t.nav.signIn}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={t.nav.menu}
              className="md:hidden min-h-[36px] min-w-[36px] flex items-center justify-center p-2 border border-line rounded-sm bg-surface text-ink hover:bg-subtle"
            >
              {open ? <FiX size={16} /> : <FiMenu size={16} />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-line bg-surface px-4 py-2 space-y-1"
        >
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              aria-current={item.active ? 'page' : undefined}
              className={`block px-3 py-2 text-sm font-medium rounded-sm border ${
                item.active
                  ? 'border-river bg-river-tint text-river'
                  : 'border-transparent text-ink hover:bg-subtle'
              }`}
            >
              {item.label}
            </Link>
          ))}
          {user ? (
            <button
              type="button"
              onClick={() => {
                logout();
                setOpen(false);
              }}
              className="block w-full text-left px-3 py-2 text-sm font-medium rounded-sm border border-line text-ink hover:bg-subtle"
            >
              {t.nav.signOut} ({user.role})
            </button>
          ) : (
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className="block px-3 py-2 text-sm font-medium rounded-sm border border-river text-river"
            >
              {t.nav.signIn}
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
