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
    let description =
      'Check recorded groundwater depth, rainfall, depletion rate, status, and actions for 314 Nashik district stations.';
    if (pathname.startsWith('/village/')) {
      const name = decodeURIComponent(pathname.replace('/village/', ''));
      pageTitle = `${name} — ${t.brand}`;
      description = `Recorded groundwater status, well depth cross-section, district comparison, and practical actions for ${name}, Nashik district.`;
    } else if (pathname.startsWith('/report-card/')) {
      const name = decodeURIComponent(pathname.replace('/report-card/', ''));
      pageTitle = `${name} Report Card — ${t.brand}`;
      description = `One-page printable Gram Sabha groundwater report card for ${name}, Nashik district.`;
    } else if (pathname === '/my-village') {
      pageTitle = `${t.nav5.myVillage} — ${t.brand}`;
      description = 'Search your village, use GPS, or open pinned Nashik groundwater stations.';
    } else if (pathname === '/insights') {
      pageTitle = `${t.nav5.insights} — ${t.brand}`;
      description =
        'Sector water demand breakdown, threshold stress counts, and station map across Nashik district.';
    } else if (pathname.startsWith('/tools')) {
      pageTitle = `${t.nav5.tools} — ${t.brand}`;
      description =
        'Water planning tools: harvesting calculator, water budget estimator, what-if simulator, crop advisor, and verified scheme links.';
    } else if (pathname === '/priority') {
      pageTitle = `${t.priority.title} — ${t.brand}`;
      description =
        'Ranked priority list of Nashik groundwater stations with shareable filters and CSV export.';
    } else if (pathname === '/compare') {
      pageTitle = `${t.compare.title} — ${t.brand}`;
      description = 'Compare a Nashik village station against the district average and neighbours.';
    } else if (pathname === '/calculator') {
      pageTitle = `${t.calculator.title} — ${t.brand}`;
      description =
        'Estimate annual rooftop rainwater harvesting potential in litres with visible formula and assumptions.';
    } else if (pathname === '/data-method') {
      pageTitle = `${t.dataMethod.title} — ${t.brand}`;
      description =
        'Source dataset summary, shared score weights, limitations, and OpenAPI docs for Jal-Rakshya.';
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
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', description);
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
