import React, { useState } from 'react';
import { Link, useLocation as useRouterLocation } from 'react-router-dom';
import {
  FiSun, FiMoon, FiDroplet, FiHome, FiMenu, FiX,
  FiMapPin, FiAlertTriangle, FiColumns, FiCloudRain, FiBookOpen,
} from 'react-icons/fi';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGES } from '../i18n/translations';

export default function Navbar() {
  const { darkMode, toggleDarkMode } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const { pathname } = useRouterLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: t.nav.home, icon: <FiHome size={14} />, match: (p) => p === '/' },
    { to: '/my-village', label: t.nav.myVillage, icon: <FiMapPin size={14} />, match: (p) => p === '/my-village' },
    { to: '/priority', label: t.nav.priority, icon: <FiAlertTriangle size={14} />, match: (p) => p === '/priority' },
    { to: '/compare', label: t.nav.compare, icon: <FiColumns size={14} />, match: (p) => p === '/compare' },
    { to: '/calculator', label: t.nav.calculator, icon: <FiCloudRain size={14} />, match: (p) => p === '/calculator' },
    { to: '/data-method', label: t.nav.dataMethod, icon: <FiBookOpen size={14} />, match: (p) => p === '/data-method' },
  ];

  const linkClass = (active) =>
    `flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs lg:text-sm font-medium whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
      active
        ? 'bg-primary-50 dark:bg-primary-950/50 text-primary-700 dark:text-primary-300'
        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
    }`;

  return (
    <nav
      aria-label="Primary"
      className="fixed top-0 left-0 right-0 z-50 glass border-b border-slate-200/60 dark:border-slate-700/30"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:px-3 focus:py-1.5 focus:rounded-lg focus:bg-primary-600 focus:text-white focus:text-sm"
      >
        {t.skipToContent}
      </a>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-2">
          <Link to="/" className="flex items-center gap-2 group flex-shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 rounded-lg">
            <div className="bg-primary-600 rounded-lg p-1.5 group-hover:bg-primary-700 transition-colors">
              <FiDroplet className="text-white text-base" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                {t.home.title}
              </span>
              <span className="hidden xl:block text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                {t.brandSubtitle}
              </span>
            </div>
          </Link>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-0.5 lg:gap-1">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={linkClass(item.match(pathname))}
                aria-current={item.match(pathname) ? 'page' : undefined}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <div
              className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700/60 p-0.5 bg-white/70 dark:bg-slate-800/60"
              role="group"
              aria-label={t.nav.language}
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLang(l.code)}
                  aria-pressed={lang === l.code}
                  title={l.label}
                  className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
                    lang === l.code
                      ? 'bg-primary-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {l.short}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              aria-label={darkMode ? t.nav.lightMode : t.nav.darkMode}
              aria-pressed={darkMode}
            >
              {darkMode ? <FiSun size={16} /> : <FiMoon size={16} />}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              aria-label={t.nav.toggleMenu}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <FiX size={18} /> : <FiMenu size={18} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="md:hidden border-t border-slate-200/60 dark:border-slate-700/30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl overflow-hidden"
          >
            <div className="px-4 py-2 space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  aria-current={item.match(pathname) ? 'page' : undefined}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    item.match(pathname)
                      ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
