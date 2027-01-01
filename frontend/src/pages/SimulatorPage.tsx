import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FiArrowLeft, FiRotateCcw } from 'react-icons/fi';
import { api } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { Button, ChartCard, PageHeader, StatCard } from '../components/ui';

export default function SimulatorPage() {
  const { lang } = useLanguage();
  const isMr = lang === 'mr';
  const { darkMode } = useTheme();
  const overviewQuery = useQuery({ queryKey: ['overview'], queryFn: api.getOverview });

  const stations = useMemo(
    () =>
      [...(overviewQuery.data?.data ?? [])].sort((a, b) => a.location.localeCompare(b.location)),
    [overviewQuery.data]
  );

  const [stationName, setStationName] = useState('');
  const [dripPct, setDripPct] = useState(0);
  const [rechargeStructures, setRechargeStructures] = useState(0);
  const [cropShiftPct, setCropShiftPct] = useState(0);

  // Transparent, user-editable illustrative assumptions (no hidden magic numbers).
  const [dripSavingFactor, setDripSavingFactor] = useState(30);
  const [yieldPerStructureMl, setYieldPerStructureMl] = useState(1.5);
  const [cropSavingFactor, setCropSavingFactor] = useState(25);

  const matched = stations.find((s) => s.location === stationName);
  const baselineAgri = matched?.agriculturalUsage ?? 200;
  const baselineOther = matched
    ? Math.max(0, matched.consumption - matched.agriculturalUsage)
    : 150;
  const baselineTotal = baselineAgri + baselineOther;

  const sim = useMemo(() => {
    const dripSaved = +(baselineAgri * (dripPct / 100) * (dripSavingFactor / 100)).toFixed(1);
    const remainingAgriAfterDrip = Math.max(0, baselineAgri - dripSaved);
    const cropSaved = +(
      remainingAgriAfterDrip *
      (cropShiftPct / 100) *
      (cropSavingFactor / 100)
    ).toFixed(1);
    const rechargeAdded = +(rechargeStructures * yieldPerStructureMl).toFixed(1);
    const afterDemand = +Math.max(0, baselineTotal - dripSaved - cropSaved - rechargeAdded).toFixed(
      1
    );
    const totalReduction = +(baselineTotal - afterDemand).toFixed(1);
    const pctReduction =
      baselineTotal > 0 ? +((totalReduction / baselineTotal) * 100).toFixed(1) : 0;

    return {
      dripSaved,
      cropSaved,
      rechargeAdded,
      afterDemand,
      totalReduction,
      pctReduction,
    };
  }, [
    baselineAgri,
    baselineTotal,
    dripPct,
    dripSavingFactor,
    cropShiftPct,
    cropSavingFactor,
    rechargeStructures,
    yieldPerStructureMl,
  ]);

  const chartData = [
    { name: isMr ? 'पूर्वी (नोंद)' : 'Before (recorded)', value: baselineTotal, color: '#46606D' },
    { name: isMr ? 'नंतर (अंदाज)' : 'After (scenario)', value: sim.afterDemand, color: '#2BB3C0' },
  ];

  const handleReset = () => {
    setDripPct(0);
    setRechargeStructures(0);
    setCropShiftPct(0);
    setDripSavingFactor(30);
    setYieldPerStructureMl(1.5);
    setCropSavingFactor(25);
  };

  return (
    <div className="space-y-6">
      <Link
        to="/tools"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-river underline min-h-[44px]"
      >
        <FiArrowLeft size={16} aria-hidden="true" /> {isMr ? 'साधनांकडे परत' : 'Back to Tools'}
      </Link>

      <PageHeader
        title={isMr ? 'बदल सिम्युलेटर (What-If)' : 'What-If Simulator'}
        lead={
          isMr
            ? 'ठिबक सिंचन, पुनर्भरण संरचना व पीक बदलाचे पूर्वी आणि नंतर परिणाम पहा.'
            : 'Adjust drip irrigation, recharge structures, and crop shift sliders to explore illustrative net demand changes.'
        }
        actions={
          <Button variant="secondary" onClick={handleReset}>
            <FiRotateCcw size={16} aria-hidden="true" />
            {isMr ? 'रीसेट करा' : 'Reset'}
          </Button>
        }
      />

      <div
        role="note"
        className="border border-warning/40 bg-warning-bg rounded p-4 text-sm text-ink"
      >
        <strong className="text-warning font-bold">
          {isMr ? 'अंदाज सूचना (भविष्यवाणी नाही):' : 'Scenario estimate (not a forecast):'}
        </strong>{' '}
        {isMr
          ? 'हा सिम्युलेटर फक्त संवादात्मक तुलना दाखवतो. सर्व बचत टक्केवारी तुम्ही स्वतः बदलू शकता.'
          : 'This tool models illustrative what-if savings using transparent assumptions you can edit below. It is not a multi-year groundwater forecast.'}
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <section className="lg:col-span-2 bg-surface border border-line rounded p-5 shadow-soft space-y-5">
          <div>
            <label htmlFor="sim-station" className="block text-sm font-semibold text-ink mb-1.5">
              {isMr ? 'स्थानक निवडा (बेसलाइनसाठी)' : 'Station baseline (optional)'}
            </label>
            <select
              id="sim-station"
              value={stationName}
              onChange={(e) => setStationName(e.target.value)}
              className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded"
            >
              <option value="">
                {isMr
                  ? 'उदाहरण बेसलाइन (200 शेती + 150 इतर Ml)'
                  : 'Sample baseline (200 agri + 150 other Ml)'}
              </option>
              {stations.map((s) => (
                <option key={s.location} value={s.location}>
                  {s.location} — {s.consumption} Ml ({s.year})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm font-semibold">
              <label htmlFor="sim-drip">
                {isMr ? 'ठिबक सिंचन विस्तार' : 'Drip irrigation adoption'}
              </label>
              <span className="text-river tabular-nums">{dripPct}%</span>
            </div>
            <input
              id="sim-drip"
              type="range"
              min="0"
              max="100"
              step="5"
              value={dripPct}
              aria-valuetext={`${dripPct} percent`}
              onChange={(e) => setDripPct(Number(e.target.value))}
              className="w-full h-11 accent-river"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm font-semibold">
              <label htmlFor="sim-recharge">
                {isMr ? 'पुनर्भरण संरचना (खड्डे / बंधारे)' : 'Recharge structures added'}
              </label>
              <span className="text-river tabular-nums">{rechargeStructures}</span>
            </div>
            <input
              id="sim-recharge"
              type="range"
              min="0"
              max="30"
              step="1"
              value={rechargeStructures}
              aria-valuetext={`${rechargeStructures} structures`}
              onChange={(e) => setRechargeStructures(Number(e.target.value))}
              className="w-full h-11 accent-river"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm font-semibold">
              <label htmlFor="sim-crop">
                {isMr ? 'कमी पाण्याच्या पिकांकडे वळण' : 'Shift to lower-water crops'}
              </label>
              <span className="text-river tabular-nums">{cropShiftPct}%</span>
            </div>
            <input
              id="sim-crop"
              type="range"
              min="0"
              max="80"
              step="5"
              value={cropShiftPct}
              aria-valuetext={`${cropShiftPct} percent`}
              onChange={(e) => setCropShiftPct(Number(e.target.value))}
              className="w-full h-11 accent-river"
            />
          </div>

          <details className="pt-3 border-t border-line text-xs space-y-3">
            <summary className="font-bold text-ink cursor-pointer min-h-[44px] flex items-center">
              {isMr ? 'गृहीतके बदला (ऐच्छिक)' : 'Edit illustrative assumptions'}
            </summary>
            <div className="grid grid-cols-3 gap-2 pt-2">
              <div>
                <label htmlFor="sim-df" className="block text-muted mb-1">
                  {isMr ? 'ठिबक बचत %' : 'Drip save %'}
                </label>
                <input
                  id="sim-df"
                  type="number"
                  min="5"
                  max="60"
                  value={dripSavingFactor}
                  onChange={(e) => setDripSavingFactor(Number(e.target.value) || 0)}
                  className="w-full min-h-[40px] px-2 bg-canvas border border-line rounded tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="sim-ry" className="block text-muted mb-1">
                  {isMr ? 'Ml/संरचना' : 'Ml/structure'}
                </label>
                <input
                  id="sim-ry"
                  type="number"
                  min="0.1"
                  max="20"
                  step="0.5"
                  value={yieldPerStructureMl}
                  onChange={(e) => setYieldPerStructureMl(Number(e.target.value) || 0)}
                  className="w-full min-h-[40px] px-2 bg-canvas border border-line rounded tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="sim-cf" className="block text-muted mb-1">
                  {isMr ? 'पीक बचत %' : 'Crop save %'}
                </label>
                <input
                  id="sim-cf"
                  type="number"
                  min="5"
                  max="60"
                  value={cropSavingFactor}
                  onChange={(e) => setCropSavingFactor(Number(e.target.value) || 0)}
                  className="w-full min-h-[40px] px-2 bg-canvas border border-line rounded tabular-nums"
                />
              </div>
            </div>
          </details>
        </section>

        <div className="lg:col-span-3 space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <StatCard
              label={isMr ? 'पूर्वी (बेसलाइन मागणी)' : 'Before (baseline)'}
              value={`${baselineTotal} Ml`}
            />
            <StatCard
              label={isMr ? 'नंतर (निव्वळ मागणी)' : 'After (net demand)'}
              value={`${sim.afterDemand} Ml`}
              tone="river"
            />
            <StatCard
              label={isMr ? 'एकूण बचत / भर' : 'Estimated saving'}
              value={`${sim.totalReduction} Ml`}
              sublabel={`${sim.pctReduction}% ${isMr ? 'घट' : 'reduction'}`}
              tone="safe"
            />
          </div>

          <ChartCard
            title={isMr ? 'पूर्वी विरुद्ध नंतर तुलना (Ml)' : 'Before vs after comparison (Ml)'}
            takeaway={
              isMr
                ? `ब्रेकअप — ठिबक बचत: ${sim.dripSaved} Ml · पीक बदल बचत: ${sim.cropSaved} Ml · पुनर्भरण भर: ${sim.rechargeAdded} Ml.`
                : `Breakdown — Drip saved: ${sim.dripSaved} Ml · Crop shift saved: ${sim.cropSaved} Ml · Recharge added: ${sim.rechargeAdded} Ml.`
            }
          >
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: 10, bottom: 8 }}>
                  <CartesianGrid stroke={darkMode ? '#284250' : '#D4E0E6'} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: darkMode ? '#9CB4C0' : '#46606D', fontSize: 13 }}
                  />
                  <YAxis tick={{ fill: darkMode ? '#9CB4C0' : '#46606D', fontSize: 12 }} />
                  <Tooltip
                    formatter={(v) => [`${v} Ml`, '']}
                    contentStyle={{
                      backgroundColor: darkMode ? '#15252E' : '#FFFFFF',
                      borderColor: darkMode ? '#284250' : '#D4E0E6',
                      borderRadius: 12,
                    }}
                  />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} isAnimationActive={false}>
                    {chartData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
