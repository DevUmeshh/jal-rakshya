import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Tooltip, Legend, Filler,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { FiArrowLeft, FiDownload, FiInfo } from 'react-icons/fi';
import { fetchWaterData, fetchPredictions } from '../utils/api';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { CHART_PALETTE, chartColors, getScoreGrade } from '../utils/helpers';
import LoadingSpinner from '../components/LoadingSpinner';
import SnapshotBanner from '../components/SnapshotBanner';
import RiskScoreGauge from '../components/analytics/RiskScoreGauge';
import DetailedIndexPanel from '../components/analytics/DetailedIndexPanel';
import ForecastChart from '../components/analytics/ForecastChart';
import TrendIndicators from '../components/analytics/TrendIndicators';
import { generateReport } from '../utils/pdfReport';
import toast from 'react-hot-toast';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Tooltip, Legend, Filler
);

export default function Analytics() {
  const { location: paramLoc } = useParams();
  const locationName = decodeURIComponent(paramLoc);
  const navigate = useNavigate();
  const { darkMode } = useTheme();
  const { t } = useLanguage();
  const reportRef = useRef(null);

  const [waterData, setWaterData] = useState([]);
  const [predMeta, setPredMeta] = useState({ available: false, reason: '', predictions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const colors = chartColors(darkMode);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [wRes, pRes] = await Promise.all([
        fetchWaterData(locationName),
        fetchPredictions(locationName, 3),
      ]);
      setWaterData(wRes.data || []);
      setPredMeta({
        available: Boolean(pRes.available),
        reason: pRes.reason || '',
        predictions: pRes.predictions || [],
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [locationName]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const latestData = waterData.length ? waterData[waterData.length - 1] : null;
  const hasMultiYear = waterData.length >= 3;
  const grade = latestData ? getScoreGrade(latestData.waterScore) : { grade: '–', label: '–' };

  const pieData = useMemo(() => {
    if (!latestData) return null;
    return {
      labels: ['Agricultural', 'Industrial', 'Household'],
      datasets: [{
        data: [latestData.agriculturalUsage, latestData.industrialUsage, latestData.householdUsage],
        backgroundColor: [CHART_PALETTE[2], CHART_PALETTE[4], CHART_PALETTE[6]],
        borderWidth: 3,
        borderColor: darkMode ? '#1e293b' : '#fff',
      }],
    };
  }, [latestData, darkMode]);

  const usageBarData = useMemo(() => {
    if (!latestData) return null;
    return {
      labels: ['Agricultural', 'Industrial', 'Household'],
      datasets: [{
        label: `Usage in Ml (${latestData.year})`,
        data: [latestData.agriculturalUsage, latestData.industrialUsage, latestData.householdUsage],
        backgroundColor: [CHART_PALETTE[2], CHART_PALETTE[4], CHART_PALETTE[6]],
        borderRadius: 6,
      }],
    };
  }, [latestData]);

  const exportPDF = async () => {
    if (!reportRef.current) return;
    setExporting(true);
    toast.loading('Generating PDF report...', { id: 'pdf' });
    try {
      await generateReport({
        locationName,
        data: waterData,
        predictions: predMeta.available ? predMeta.predictions : [],
        grade,
        darkMode,
        reportRef,
      });
      toast.success('PDF exported', { id: 'pdf' });
    } catch {
      toast.error('PDF export failed', { id: 'pdf' });
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <LoadingSpinner text={t.common.loading} />;

  if (error || !latestData) {
    return (
      <div className="max-w-md mx-auto py-20 px-4 text-center">
        <div role="alert" className="glass-card p-8">
          <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">Unable to Load Analytics</h1>
          <p className="text-sm text-slate-500 mb-5">{error || t.common.noData}</p>
          <div className="flex gap-2 justify-center">
            <button type="button" onClick={loadData} className="btn-primary text-sm">{t.common.retry}</button>
            <button type="button" onClick={() => navigate('/')} className="btn-secondary text-sm">{t.common.backHome}</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-5" ref={reportRef}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link to={`/dashboard/${encodeURIComponent(locationName)}`} className="text-xs text-slate-500 hover:text-primary-600 inline-flex items-center gap-1 mb-1">
            <FiArrowLeft size={12} aria-hidden="true" /> {t.common.viewDashboard}
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {t.nav.analytics} — {locationName}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {waterData.length} real record(s) · {latestData.source}
          </p>
        </div>
        <button type="button" onClick={exportPDF} disabled={exporting} className="btn-secondary text-xs flex items-center gap-1.5 py-2 px-3" data-no-pdf>
          <FiDownload size={13} aria-hidden="true" /> {exporting ? 'Exporting...' : 'Export PDF'}
        </button>
      </div>

      <SnapshotBanner />

      <div className="grid md:grid-cols-2 gap-4">
        <RiskScoreGauge score={latestData.waterScore} />
        <DetailedIndexPanel data={latestData} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {usageBarData && (
          <div className="chart-container">
            <h2 className="section-title">Sector Water Usage ({latestData.year})</h2>
            <div className="h-[260px]">
              <Bar
                data={usageBarData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: { ticks: { color: colors.textColor }, grid: { color: colors.gridColor } },
                    y: { ticks: { color: colors.textColor }, grid: { color: colors.gridColor }, title: { display: true, text: 'Megalitres (Ml)', color: colors.textColor } },
                  },
                }}
              />
            </div>
          </div>
        )}

        {pieData && (
          <div className="chart-container flex flex-col items-center">
            <h2 className="section-title self-start">Usage Share ({latestData.year})</h2>
            <div className="h-[260px] w-full max-w-[280px]">
              <Doughnut
                data={pieData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  cutout: '58%',
                  plugins: {
                    legend: { position: 'bottom', labels: { color: colors.textColor, font: { size: 11 } } },
                  },
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Honest History Gate for Trends & Forecasts */}
      {hasMultiYear && predMeta.available ? (
        <div className="space-y-4">
          <TrendIndicators data={waterData} />
          <ForecastChart data={waterData} predictions={predMeta.predictions} field="groundwaterLevel" label="Water Level" unit="m" />
        </div>
      ) : (
        <section className="glass-card p-5 border-slate-200 dark:border-slate-700/60">
          <div className="flex items-start gap-3">
            <FiInfo size={18} className="text-primary-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Trends &amp; Forecasts Hidden (Insufficient Real History)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                {predMeta.reason || t.common.noMultiYearNotice}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                Earlier versions invented 2016–2021 rows to draw charts. That generator has been removed so every chart shows only real recorded rows.
              </p>
              <Link to={`/compare?station=${encodeURIComponent(locationName)}`} className="inline-block mt-3 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline">
                Compare with district average and nearby stations instead →
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
