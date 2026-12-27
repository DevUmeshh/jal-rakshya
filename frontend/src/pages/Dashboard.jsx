import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  FiDroplet, FiCloudRain, FiTrendingDown, FiActivity,
  FiAward, FiBarChart2, FiArrowLeft, FiSearch, FiMapPin, FiColumns, FiCheckCircle,
} from 'react-icons/fi';
import { useLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';
import {
  fetchWaterData, fetchLatestData, fetchLocationByName, fetchLocationSummary,
} from '../utils/api';
import KPICard from '../components/KPICard';
import MapComponent from '../components/MapComponent';
import DataTable from '../components/DataTable';
import WaterScoreGauge from '../components/WaterScoreGauge';
import StatusBadge from '../components/StatusBadge';
import SnapshotBanner from '../components/SnapshotBanner';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Dashboard() {
  const { location: paramLoc } = useParams();
  const locationName = decodeURIComponent(paramLoc);
  const navigate = useNavigate();
  const { selectLocation } = useLocation();
  const { t } = useLanguage();

  const [waterData, setWaterData] = useState([]);
  const [latest, setLatest] = useState(null);
  const [locInfo, setLocInfo] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [wRes, lRes, locRes, sumRes] = await Promise.all([
        fetchWaterData(locationName),
        fetchLatestData(locationName),
        fetchLocationByName(locationName).catch(() => null),
        fetchLocationSummary(locationName).catch(() => null),
      ]);
      setWaterData(wRes.data || []);
      setLatest(lRes.data || null);
      setLocInfo(locRes?.data || null);
      setSummary(sumRes?.summary || null);
      selectLocation(locationName);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [locationName, selectLocation]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const mapCenter = locInfo
    ? { lat: locInfo.latitude, lng: locInfo.longitude }
    : { lat: 19.9975, lng: 73.7898 };

  if (loading) return <LoadingSpinner text={t.common.loading} />;

  if (error) {
    return (
      <div className="max-w-md mx-auto py-20 px-4 text-center">
        <div role="alert" className="glass-card p-8">
          <FiSearch className="text-3xl text-slate-400 mx-auto mb-3" aria-hidden="true" />
          <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">Station Not Found</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">{error}</p>
          <button type="button" onClick={() => navigate('/')} className="btn-primary text-sm">
            <FiArrowLeft className="inline mr-1.5" size={14} aria-hidden="true" /> {t.common.backHome}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <Link
            to="/"
            className="text-xs text-slate-500 hover:text-primary-600 mb-1 inline-flex items-center gap-1"
          >
            <FiArrowLeft size={12} aria-hidden="true" /> {t.nav.home}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <FiMapPin className="text-primary-500" size={18} aria-hidden="true" />
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {locationName}
            </h1>
            {latest && <StatusBadge status={latest.status} />}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 ml-6">
            Nashik District, Maharashtra · {t.common.year}: {latest?.year}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/compare?station=${encodeURIComponent(locationName)}`}
            className="btn-secondary flex items-center gap-1.5 text-xs py-2 px-3"
          >
            <FiColumns size={13} aria-hidden="true" /> {t.nav.compare}
          </Link>
          <Link
            to={`/calculator?station=${encodeURIComponent(locationName)}`}
            className="btn-secondary flex items-center gap-1.5 text-xs py-2 px-3"
          >
            <FiCloudRain size={13} aria-hidden="true" /> {t.nav.calculator}
          </Link>
          <Link
            to={`/analytics/${encodeURIComponent(locationName)}`}
            className="btn-primary flex items-center gap-1.5 text-xs py-2 px-3"
          >
            <FiBarChart2 size={13} aria-hidden="true" /> {t.common.viewAnalytics}
          </Link>
        </div>
      </div>

      <SnapshotBanner className="mb-4" />

      {summary && (
        <div className="mb-5 glass-card p-4">
          <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">{summary.narrative}</p>
          {!summary.trendAvailable && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 italic">
              {t.common.noMultiYearNotice}
            </p>
          )}
        </div>
      )}

      {latest && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-5">
          <KPICard icon={<FiDroplet size={18} />} title={t.common.depth} value={latest.groundwaterLevel} unit="m" color="blue" subtitle={`Snapshot ${latest.year}`} />
          <KPICard icon={<FiCloudRain size={18} />} title={t.common.rainfall} value={latest.rainfall} unit="mm" color="cyan" subtitle={`Snapshot ${latest.year}`} />
          <KPICard icon={<FiTrendingDown size={18} />} title={t.common.depletion} value={latest.depletionRate} unit="%" color="red" subtitle={latest.scarcityLevel} />
          <KPICard icon={<FiActivity size={18} />} title={t.common.ph} value={latest.ph} unit="" color="purple" subtitle={latest.wqi?.index || ''} />
          <KPICard icon={<FiAward size={18} />} title={t.common.score} value={latest.waterScore} unit="/100" color={latest.waterScore >= 70 ? 'green' : latest.waterScore >= 40 ? 'amber' : 'red'} subtitle={t.status[latest.status] || latest.status} />
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4 mb-5">
        <div className="lg:col-span-2 h-[300px] sm:h-[380px] rounded-xl overflow-hidden border border-slate-200/60 dark:border-slate-700/30">
          <MapComponent
            center={mapCenter}
            zoom={12}
            singleMarker={
              latest
                ? {
                    location: locationName,
                    groundwaterLevel: latest.groundwaterLevel,
                    rainfall: latest.rainfall,
                    depletionRate: latest.depletionRate,
                    ph: latest.ph,
                    status: latest.status,
                    waterScore: latest.waterScore,
                    scarcityLevel: latest.scarcityLevel,
                  }
                : null
            }
            isDashboard
          />
        </div>

        <div className="glass-card p-5 flex flex-col items-center justify-center gap-3">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            {t.common.score}
          </p>
          {latest && (
            <>
              <WaterScoreGauge score={latest.waterScore} size={140} />
              <StatusBadge status={latest.status} size="lg" />
              <div className="w-full space-y-2.5 mt-1">
                <IndexBar label="Water Quality (pH)" value={latest.wqi?.value} text={latest.wqi?.index} />
                <IndexBar label="Depletion Index" value={latest.depletionIndex?.value} text={latest.depletionIndex?.index} />
                <IndexBar label="Sustainability" value={latest.sustainabilityScore} text={`${latest.sustainabilityScore}/100`} />
              </div>
            </>
          )}
        </div>
      </div>

      {summary?.recommendedActions?.length > 0 && (
        <section className="glass-card p-5 mb-5">
          <h2 className="section-title mb-3">{t.myVillage.actionsHeading}</h2>
          <div className="grid md:grid-cols-3 gap-3">
            {summary.recommendedActions.map((act) => (
              <div key={act.key} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/40">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 mb-1">
                  <FiCheckCircle className="text-teal-500" size={13} aria-hidden="true" /> {act.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{act.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <DataTable data={waterData} />
    </div>
  );
}

function IndexBar({ label, value, text }) {
  const color = value >= 70 ? 'bg-green-500' : value >= 40 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className="text-slate-500 dark:text-slate-400">{label}</span>
        <span className="font-semibold text-slate-700 dark:text-slate-300">{text}</span>
      </div>
      <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${Math.min(100, value || 0)}%` }} />
      </div>
    </div>
  );
}
