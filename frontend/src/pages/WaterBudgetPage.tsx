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

// Verified CGWB GEC-2015 Rainfall Infiltration Factor (RIF) norms for Deccan Trap basalt (BS01).
const BASALT_NORMS = [
  {
    id: 'weathered',
    en: 'Weathered basalt (7% — range 6–8%)',
    mr: 'विदरित बेसॉल्ट (7% — मर्यादा 6–8%)',
    rif: 7,
  },
  {
    id: 'vesicular',
    en: 'Vesicular / jointed basalt (13% — range 12–14%)',
    mr: 'सछिद्र / जोडदार बेसॉल्ट (13% — मर्यादा 12–14%)',
    rif: 13,
  },
  {
    id: 'massive',
    en: 'Massive / poorly jointed basalt (2% — range 1–3%)',
    mr: 'घट्ट / अखंड बेसॉल्ट (2% — मर्यादा 1–3%)',
    rif: 2,
  },
];

export default function WaterBudgetPage() {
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
  const [areaHa, setAreaHa] = useState(500);
  const [formationId, setFormationId] = useState('weathered');
  const [rainOverride, setRainOverride] = useState<number | null>(null);
  const [demandOverride, setDemandOverride] = useState<number | null>(null);

  const matched = stations.find((s) => s.location === stationName);
  const rainfallMm = rainOverride ?? matched?.rainfall ?? 800;
  const demandMl = demandOverride ?? matched?.consumption ?? 350;
  const formation = BASALT_NORMS.find((f) => f.id === formationId) ?? BASALT_NORMS[0];

  const calc = useMemo(() => {
    const safeArea = Math.max(0, Number.isFinite(areaHa) ? areaHa : 0);
    // GEC-2015 caps rainfall at 3,000 mm for direct infiltration estimation.
    const effectiveRain = Math.min(3000, Math.max(0, Number.isFinite(rainfallMm) ? rainfallMm : 0));
    const safeDemand = Math.max(0, Number.isFinite(demandMl) ? demandMl : 0);
    // 1 ha * 1 mm = 10,000 L = 0.01 Ml
    const rechargeMl = +(safeArea * effectiveRain * 0.01 * (formation.rif / 100)).toFixed(1);
    const balanceMl = +(rechargeMl - safeDemand).toFixed(1);
    const isSurplus = balanceMl >= 0;
    return { safeArea, effectiveRain, safeDemand, rechargeMl, balanceMl, isSurplus };
  }, [areaHa, rainfallMm, demandMl, formation.rif]);

  const chartData = [
    { name: isMr ? 'अंदाजे पुनर्भरण' : 'Est. Recharge', value: calc.rechargeMl, color: '#2BB3C0' },
    { name: isMr ? 'नोंदवलेली मागणी' : 'Demand', value: calc.safeDemand, color: '#1B4965' },
  ];

  const handleReset = () => {
    setStationName('');
    setAreaHa(500);
    setFormationId('weathered');
    setRainOverride(null);
    setDemandOverride(null);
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
        title={isMr ? 'पाणी अर्थसंकल्प (Water Budget)' : 'Water Budget Estimator'}
        lead={
          isMr
            ? 'CGWB GEC-2015 बेसॉल्ट मानकांवर आधारित अंदाजे भूजल पुनर्भरण विरुद्ध वार्षिक मागणी.'
            : 'Illustrative village recharge vs annual demand using CGWB GEC-2015 Deccan Trap basalt infiltration norms.'
        }
        actions={
          <Button variant="secondary" onClick={handleReset}>
            <FiRotateCcw size={16} aria-hidden="true" />
            {isMr ? 'रीसेट' : 'Reset'}
          </Button>
        }
      />

      <div
        role="note"
        className="border border-warning/40 bg-warning-bg rounded p-4 text-sm text-ink"
      >
        <strong className="text-warning font-bold">
          {isMr ? 'अंदाज सूचना:' : 'Estimate notice:'}
        </strong>{' '}
        {isMr
          ? 'मूळ CSV मध्ये गावाचे पाणलोट क्षेत्रफळ (हेक्टर) नाही. अचूक क्षेत्रफळ स्वतः टाका; निकाल फक्त नियोजन अंदाज आहे.'
          : 'The bundled CSV does not include village catchment area (ha). Enter your local catchment area below — output is an illustrative planning estimate, not an official GSDA assessment.'}
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <section className="lg:col-span-2 bg-surface border border-line rounded p-5 shadow-soft space-y-4">
          <div>
            <label htmlFor="wb-station" className="block text-sm font-semibold text-ink mb-1.5">
              {isMr ? 'स्थानकावरून पाऊस व मागणी भरा' : 'Prefill rainfall & demand from station'}
            </label>
            <select
              id="wb-station"
              value={stationName}
              onChange={(e) => {
                setStationName(e.target.value);
                setRainOverride(null);
                setDemandOverride(null);
              }}
              className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded"
            >
              <option value="">
                {isMr ? 'स्थानक निवडा (ऐच्छिक)' : 'Select a station (optional)'}
              </option>
              {stations.map((s) => (
                <option key={s.location} value={s.location}>
                  {s.location} — {s.rainfall} mm / {s.consumption} Ml ({s.year})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="wb-area" className="block text-sm font-semibold text-ink mb-1.5">
              {isMr ? 'पाणलोट क्षेत्रफळ (हेक्टर / ha)' : 'Catchment area (hectares)'}
            </label>
            <input
              id="wb-area"
              type="number"
              min="1"
              value={areaHa}
              onChange={(e) => setAreaHa(Number(e.target.value) || 0)}
              className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="wb-formation" className="block text-sm font-semibold text-ink mb-1.5">
              {isMr ? 'खडक प्रकार (CGWB GEC-2015)' : 'Basalt formation (CGWB GEC-2015)'}
            </label>
            <select
              id="wb-formation"
              value={formationId}
              onChange={(e) => setFormationId(e.target.value)}
              className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded"
            >
              {BASALT_NORMS.map((f) => (
                <option key={f.id} value={f.id}>
                  {isMr ? f.mr : f.en}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="wb-rain" className="block text-sm font-semibold text-ink mb-1.5">
                {isMr ? 'पाऊस (mm)' : 'Rainfall (mm)'}
              </label>
              <input
                id="wb-rain"
                type="number"
                min="0"
                value={rainfallMm}
                onChange={(e) => setRainOverride(Number(e.target.value) || 0)}
                className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="wb-demand" className="block text-sm font-semibold text-ink mb-1.5">
                {isMr ? 'मागणी (Ml)' : 'Demand (Ml)'}
              </label>
              <input
                id="wb-demand"
                type="number"
                min="0"
                value={demandMl}
                onChange={(e) => setDemandOverride(Number(e.target.value) || 0)}
                className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded tabular-nums"
              />
            </div>
          </div>
        </section>

        <div className="lg:col-span-3 space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <StatCard
              label={isMr ? 'अंदाजे पुनर्भरण' : 'Estimated recharge'}
              value={`${calc.rechargeMl} Ml`}
              tone="river"
            />
            <StatCard
              label={isMr ? 'वार्षिक मागणी' : 'Annual demand'}
              value={`${calc.safeDemand} Ml`}
              tone="default"
            />
            <StatCard
              label={
                calc.isSurplus
                  ? isMr
                    ? 'शिल्लक (Surplus)'
                    : 'Surplus'
                  : isMr
                    ? 'तूट (Shortfall)'
                    : 'Shortfall'
              }
              value={`${calc.balanceMl > 0 ? '+' : ''}${calc.balanceMl} Ml`}
              tone={calc.isSurplus ? 'safe' : 'critical'}
            />
          </div>

          <ChartCard
            title={isMr ? 'पुनर्भरण विरुद्ध मागणी (Ml)' : 'Estimated recharge vs demand (Ml)'}
            takeaway={
              calc.isSurplus
                ? isMr
                  ? 'अंदाजे पुनर्भरण वार्षिक मागणीपेक्षा अधिक आहे. तरीही उन्हाळ्यातील विहीर पातळीवर लक्ष ठेवा.'
                  : 'Estimated recharge exceeds annual demand under these assumptions. Still verify seasonal well levels locally.'
                : isMr
                  ? `वार्षिक तूट सुमारे ${Math.abs(calc.balanceMl)} Ml आहे. ठिबक सिंचन, पुनर्भरण खड्डे व कमी पाण्याच्या पिकांचा विचार करा.`
                  : `Estimated shortfall is ${Math.abs(calc.balanceMl)} Ml/year under these assumptions. Drip irrigation, recharge pits, and lower-water crops can help close the gap.`
            }
          >
            <div
              className="h-56 w-full"
              role="img"
              aria-label={
                isMr
                  ? `अंदाजे पुनर्भरण ${calc.rechargeMl} Ml विरुद्ध मागणी ${calc.safeDemand} Ml`
                  : `Estimated recharge ${calc.rechargeMl} Ml versus demand ${calc.safeDemand} Ml`
              }
            >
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
            <p className="mt-3 text-xs font-mono bg-subtle border border-line rounded p-3 text-ink tabular-nums">
              Recharge (Ml) = {calc.safeArea} ha × {calc.effectiveRain} mm × 0.01 × {formation.rif}%
              = {calc.rechargeMl} Ml
            </p>
            <p className="mt-2 text-xs text-muted">
              {isMr
                ? 'स्रोत: CGWB GEC-2015 बेसॉल्ट पर्जन्य झिरपा गुणांक (RIF) मानके (कमाल पाऊस मर्यादा 3,000 mm).'
                : 'Source: CGWB GEC-2015 Groundwater Resource Estimation Committee basalt RIF norms (rainfall capped at 3,000 mm). 1 ha × 1 mm = 10,000 L = 0.01 Ml.'}
            </p>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
