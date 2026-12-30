import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { LoadingState } from './components/ui';

const HomePage = lazy(() => import('./pages/HomePage'));
const MyVillagePage = lazy(() => import('./pages/MyVillagePage'));
const VillagePage = lazy(() => import('./pages/VillagePage'));
const ReportCardPage = lazy(() => import('./pages/ReportCardPage'));
const PriorityPage = lazy(() => import('./pages/PriorityPage'));
const InsightsPage = lazy(() => import('./pages/InsightsPage'));
const ToolsPage = lazy(() => import('./pages/ToolsPage'));
const WaterBudgetPage = lazy(() => import('./pages/WaterBudgetPage'));
const SimulatorPage = lazy(() => import('./pages/SimulatorPage'));
const CropAdvisorPage = lazy(() => import('./pages/CropAdvisorPage'));
const SchemeFinderPage = lazy(() => import('./pages/SchemeFinderPage'));
const ComparePage = lazy(() => import('./pages/ComparePage'));
const CalculatorPage = lazy(() => import('./pages/CalculatorPage'));
const DataMethodPage = lazy(() => import('./pages/DataMethodPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const OfficerPage = lazy(() => import('./pages/OfficerPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function LegacyRedirect() {
  const { location = '' } = useParams();
  return <Navigate to={`/village/${encodeURIComponent(decodeURIComponent(location))}`} replace />;
}

function RouteTitleManager() {
  const { pathname } = useLocation();
  const { t } = useLanguage();

  useEffect(() => {
    let pageTitle = t.home.title;
    if (pathname.startsWith('/village/')) {
      const name = decodeURIComponent(pathname.replace('/village/', ''));
      pageTitle = `${name} — ${t.brand}`;
    } else if (pathname.startsWith('/report-card/')) {
      const name = decodeURIComponent(pathname.replace('/report-card/', ''));
      pageTitle = `${name} Report Card — ${t.brand}`;
    } else if (pathname === '/my-village') {
      pageTitle = `${t.nav5.myVillage} — ${t.brand}`;
    } else if (pathname === '/insights') {
      pageTitle = `${t.nav5.insights} — ${t.brand}`;
    } else if (pathname.startsWith('/tools')) {
      pageTitle = `${t.nav5.tools} — ${t.brand}`;
    } else if (pathname === '/priority') {
      pageTitle = `${t.priority.title} — ${t.brand}`;
    } else if (pathname === '/compare') {
      pageTitle = `${t.compare.title} — ${t.brand}`;
    } else if (pathname === '/calculator') {
      pageTitle = `${t.calculator.title} — ${t.brand}`;
    } else if (pathname === '/data-method') {
      pageTitle = `${t.dataMethod.title} — ${t.brand}`;
    } else if (pathname === '/reports') {
      pageTitle = `${t.nav.reports} — ${t.brand}`;
    } else if (pathname === '/officer') {
      pageTitle = `${t.nav.officer} — ${t.brand}`;
    } else if (pathname === '/login') {
      pageTitle = `${t.nav.signIn} — ${t.brand}`;
    } else if (pathname === '/') {
      pageTitle = `${t.brand} — ${t.home.title}`;
    } else {
      pageTitle = `${t.notFound.title} — ${t.brand}`;
    }
    document.title = pageTitle;
  }, [pathname, t]);

  return null;
}

function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-line bg-surface">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 text-xs text-muted flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span>{t.footer.line1}</span>
        <span>{t.footer.line2}</span>
      </div>
    </footer>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <BrowserRouter>
              <RouteTitleManager />
              <div className="min-h-screen flex flex-col bg-canvas text-ink">
                <Navbar />
                <main
                  id="main-content"
                  className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-10"
                >
                  <Suspense fallback={<LoadingState />}>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/my-village" element={<MyVillagePage />} />
                      <Route path="/village/:name" element={<VillagePage />} />
                      <Route path="/report-card/:name" element={<ReportCardPage />} />
                      <Route path="/priority" element={<PriorityPage />} />
                      <Route path="/insights" element={<InsightsPage />} />
                      <Route path="/tools" element={<ToolsPage />} />
                      <Route path="/tools/water-budget" element={<WaterBudgetPage />} />
                      <Route path="/tools/simulator" element={<SimulatorPage />} />
                      <Route path="/tools/crop-advisor" element={<CropAdvisorPage />} />
                      <Route path="/tools/schemes" element={<SchemeFinderPage />} />
                      <Route path="/compare" element={<ComparePage />} />
                      <Route path="/calculator" element={<CalculatorPage />} />
                      <Route path="/reports" element={<ReportsPage />} />
                      <Route path="/officer" element={<OfficerPage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/data-method" element={<DataMethodPage />} />
                      <Route path="/dashboard/:location" element={<LegacyRedirect />} />
                      <Route path="/analytics/:location" element={<LegacyRedirect />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </Suspense>
                </main>
                <Footer />
              </div>
            </BrowserRouter>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
