import React, { useEffect, useState, useCallback, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation as useRouterLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { FiChevronUp } from 'react-icons/fi';
import { LocationProvider } from './context/LocationContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import Navbar from './components/Navbar';
import LoadingSpinner from './components/LoadingSpinner';

const Home = lazy(() => import('./pages/Home'));
const MyVillage = lazy(() => import('./pages/MyVillage'));
const Compare = lazy(() => import('./pages/Compare'));
const PriorityList = lazy(() => import('./pages/PriorityList'));
const RwhCalculator = lazy(() => import('./pages/RwhCalculator'));
const DataMethod = lazy(() => import('./pages/DataMethod'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Analytics = lazy(() => import('./pages/Analytics'));
const NotFound = lazy(() => import('./pages/NotFound'));

function ScrollToTop() {
  const { pathname } = useRouterLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  const handleScroll = useCallback(() => {
    setVisible(window.scrollY > 400);
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  return (
    <button
      type="button"
      className={`scroll-to-top ${visible ? 'visible' : ''}`}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll to top"
    >
      <FiChevronUp size={20} aria-hidden="true" />
    </button>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <LocationProvider>
          <Router>
            <div className="min-h-screen transition-colors duration-300">
              <Navbar />
              <ScrollToTop />
              <main id="main-content" className="pt-14">
                <Suspense fallback={<LoadingSpinner text="Loading page..." />}>
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/my-village" element={<MyVillage />} />
                    <Route path="/compare" element={<Compare />} />
                    <Route path="/priority" element={<PriorityList />} />
                    <Route path="/calculator" element={<RwhCalculator />} />
                    <Route path="/data-method" element={<DataMethod />} />
                    <Route path="/dashboard/:location" element={<Dashboard />} />
                    <Route path="/analytics/:location" element={<Analytics />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </main>
              <ScrollToTopButton />
              <Toaster
                position="top-right"
                toastOptions={{
                  className: 'glass',
                  duration: 3500,
                  style: { borderRadius: '12px', padding: '12px 16px' },
                }}
              />
            </div>
          </Router>
        </LocationProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
