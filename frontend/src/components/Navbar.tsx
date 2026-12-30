import { Link, useLocation } from 'react-router-dom';
import { FiBarChart2, FiHome, FiList, FiMapPin, FiMoon, FiSun, FiTool } from 'react-icons/fi';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export function Navbar() {
  const { darkMode, toggleDarkMode } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const { pathname } = useLocation();

  const navItems = [
    { to: '/', label: t.nav5.home, icon: FiHome, active: pathname === '/' },
    {
      to: '/my-village',
      label: t.nav5.myVillage,
      icon: FiMapPin,
      active:
        pathname === '/my-village' ||
        pathname.startsWith('/village/') ||
        pathname.startsWith('/report-card/'),
    },
    {
      to: '/priority',
      label: t.nav5.priority,
      icon: FiList,
      active: pathname === '/priority',
    },
    {
      to: '/insights',
      label: t.nav5.insights,
      icon: FiBarChart2,
      active: pathname === '/insights' || pathname === '/compare' || pathname === '/data-method',
    },
    {
      to: '/tools',
      label: t.nav5.tools,
      icon: FiTool,
      active:
        pathname.startsWith('/tools') ||
        pathname === '/calculator' ||
        pathname === '/reports' ||
        pathname === '/officer' ||
        pathname === '/login',
    },
  ];

  const toggleLanguage = () => setLang(lang === 'mr' ? 'en' : 'mr');

  return (
    <>
      <header className="sticky top-0 z-50 bg-surface/95 backdrop-blur-sm border-b border-line no-print">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-river focus:text-white focus:px-4 focus:py-2 focus:rounded focus:text-sm"
        >
          {t.skipToContent}
        </a>

        <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16 gap-3">
            <Link to="/" className="flex items-center gap-2.5 min-w-0 flex-shrink-0">
              <span
                aria-hidden="true"
                className="w-8 h-8 rounded bg-river flex items-center justify-center flex-shrink-0"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                  <path
                    d="M12 3.5C8.5 8.5 6 11.7 6 14.8a6 6 0 0 0 12 0c0-3.1-2.5-6.3-6-11.3Z"
                    fill="#2BB3C0"
                  />
                </svg>
              </span>
              <span className="flex flex-col leading-tight min-w-0">
                <span className="text-base font-bold text-river tracking-tight truncate">
                  {t.brand}
                </span>
                <span className="hidden sm:inline text-xs text-muted">{t.regionTag}</span>
              </span>
            </Link>

            {/* Desktop top navigation (5 core sections) */}
            <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={item.active ? 'page' : undefined}
                    className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 text-sm font-semibold rounded border whitespace-nowrap ${
                      item.active
                        ? 'border-aqua/50 bg-aqua-tint text-river'
                        : 'border-transparent text-muted hover:text-ink hover:bg-subtle'
                    }`}
                  >
                    <Icon size={16} aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Language (EN / मराठी) + theme controls */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <div
                role="group"
                aria-label={t.nav.language}
                className="flex border border-line rounded overflow-hidden bg-surface"
              >
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  aria-pressed={lang === 'en'}
                  className={`min-h-[44px] min-w-[44px] px-2.5 text-xs font-bold border-r border-line ${
                    lang === 'en'
                      ? 'bg-river text-white dark:text-[#0E1A21]'
                      : 'text-muted hover:text-ink hover:bg-subtle'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('mr')}
                  aria-pressed={lang === 'mr'}
                  className={`min-h-[44px] min-w-[52px] px-2.5 text-xs font-bold ${
                    lang === 'mr'
                      ? 'bg-river text-white dark:text-[#0E1A21]'
                      : 'text-muted hover:text-ink hover:bg-subtle'
                  }`}
                >
                  मराठी
                </button>
              </div>
              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label={darkMode ? t.nav.light : t.nav.dark}
                aria-pressed={darkMode}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center border border-line rounded bg-surface text-ink hover:bg-subtle"
              >
                {darkMode ? <FiSun size={18} /> : <FiMoon size={18} />}
              </button>
              <button
                type="button"
                onClick={toggleLanguage}
                className="sr-only"
                aria-label="Switch between English and Marathi"
              >
                Toggle language
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile bottom navigation (5 sections, 44px+ touch targets) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-surface border-t border-line shadow-card no-print"
      >
        <div className="grid grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={item.active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[60px] px-1 text-[11px] font-semibold ${
                  item.active
                    ? 'text-river bg-aqua-tint/60 border-t-2 border-t-aqua'
                    : 'text-muted hover:text-ink border-t-2 border-t-transparent'
                }`}
              >
                <Icon size={20} aria-hidden="true" />
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
