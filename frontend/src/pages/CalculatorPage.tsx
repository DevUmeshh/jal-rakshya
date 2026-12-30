import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiArrowRight, FiRotateCcw } from 'react-icons/fi';
import { api } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import { Button, ChartCard, PageHeader } from '../components/ui';

const MATERIALS = [
  { id: 'rcc', en: 'Concrete / RCC roof (0.85)', mr: 'सिमेंट / RCC छत (0.85)', coeff: 0.85 },
  { id: 'metal', en: 'Metal / GI sheet (0.90)', mr: 'पत्र्याचे / GI छत (0.90)', coeff: 0.9 },
  { id: 'tile', en: 'Clay / Mangalore tiles (0.75)', mr: 'कौलारू छत (0.75)', coeff: 0.75 },
  {
    id: 'paved',
    en: 'Brick / stone paved terrace (0.70)',
    mr: 'विट / दगड फरशी छत (0.70)',
    coeff: 0.7,
  },
];

export default function CalculatorPage() {
  const { lang, t } = useLanguage();
  const isMr = lang === 'mr';
  const [searchParams] = useSearchParams();
  const [stationOverride, setStationOverride] = useState<string | null>(null);
  const [area, setArea] = useState(100);
  const [unit, setUnit] = useState<'sqm' | 'sqft'>('sqm');
  const [materialId, setMaterialId] = useState('rcc');
  const [rainfallOverride, setRainfallOverride] = useState<number | null>(null);
  const [efficiencyPct, setEfficiencyPct] = useState(85);
  const [household, setHousehold] = useState(5);
  const [dailyNeed, setDailyNeed] = useState(55);

  const overviewQuery = useQuery({ queryKey: ['overview'], queryFn: api.getOverview });

  const stations = useMemo(
    () =>
      [...(overviewQuery.data?.data ?? [])].sort((a, b) => a.location.localeCompare(b.location)),
    [overviewQuery.data]
  );

  const stationParam = searchParams.get('station') || '';
  const station = stationOverride ?? stationParam;
  const matchedStation = useMemo(
    () => stations.find((s) => s.location.toLowerCase() === station.toLowerCase()),
    [stations, station]
  );
  const rainfallMm = rainfallOverride ?? matchedStation?.rainfall ?? 780;

  const results = useMemo(() => {
    const safeArea = Math.max(0, Number.isFinite(area) ? area : 0);
    const safeRain = Math.max(0, Number.isFinite(rainfallMm) ? rainfallMm : 0);
    const safeHousehold = Math.max(1, Number.isFinite(household) ? household : 1);
    const safeDailyNeed = Math.max(1, Number.isFinite(dailyNeed) ? dailyNeed : 1);
    const areaSqm = unit === 'sqft' ? safeArea * 0.092903 : safeArea;
    const mat = MATERIALS.find((m) => m.id === materialId) ?? MATERIALS[0];
    const eff = Math.max(0.1, Math.min(1, efficiencyPct / 100));
    const annualHarvest = Math.round(areaSqm * safeRain * mat.coeff * eff);
    const monthlyAvg = Math.round(annualHarvest / 12);
    const annualNeed = Math.round(safeHousehold * safeDailyNeed * 365);
    const sharePct = Math.min(100, Math.round((annualHarvest / annualNeed) * 100));
    const tankSize =
      annualHarvest > 0 ? Math.max(1000, Math.ceil((annualHarvest * 0.25) / 1000) * 1000) : 0;
    return {
      areaSqm: +areaSqm.toFixed(1),
      safeRain,
      coeff: mat.coeff,
      eff,
      annualHarvest,
      monthlyAvg,
      annualNeed,
      sharePct,
      tankSize,
      wasClamped: area < 0 || rainfallMm < 0 || efficiencyPct < 10 || efficiencyPct > 100,
    };
  }, [area, unit, materialId, rainfallMm, efficiencyPct, household, dailyNeed]);

  const handleReset = () => {
    setArea(100);
    setUnit('sqm');
    setMaterialId('rcc');
    setRainfallOverride(null);
    setEfficiencyPct(85);
    setHousehold(5);
    setDailyNeed(55);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.calculator.title}
        lead={t.calculator.lead}
        actions={
          <Button variant="secondary" onClick={handleReset}>
            <FiRotateCcw size={16} aria-hidden="true" />
            {isMr ? 'रीसेट करा' : 'Reset'}
          </Button>
        }
      />

      <div className="grid lg:grid-cols-5 gap-6">
        <section className="lg:col-span-3 bg-surface border border-line rounded p-5 sm:p-6 shadow-soft space-y-4">
          <div>
            <label htmlFor="rwh-station" className="block text-sm font-semibold text-ink mb-1.5">
              {t.calculator.stationPrefill}
            </label>
            <select
              id="rwh-station"
              value={matchedStation?.location || ''}
              onChange={(e) => {
                setStationOverride(e.target.value);
                setRainfallOverride(null);
              }}
              className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded"
            >
              <option value="">{t.calculator.chooseStation}</option>
              {stations.map((s) => (
                <option key={s.location} value={s.location}>
                  {s.location} — {s.rainfall} mm ({s.year})
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="rwh-area" className="block text-sm font-semibold text-ink mb-1.5">
                {t.calculator.roofArea}
              </label>
              <input
                id="rwh-area"
                type="number"
                min="1"
                value={area}
                onChange={(e) => setArea(Number(e.target.value) || 0)}
                className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="rwh-unit" className="block text-sm font-semibold text-ink mb-1.5">
                {t.calcExtra.unitLabel}
              </label>
              <select
                id="rwh-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value as 'sqm' | 'sqft')}
                className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded"
              >
                <option value="sqm">{t.calculator.unitSqm}</option>
                <option value="sqft">{t.calculator.unitSqft}</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="rwh-mat" className="block text-sm font-semibold text-ink mb-1.5">
              {t.calculator.material}
            </label>
            <select
              id="rwh-mat"
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value)}
              className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded"
            >
              {MATERIALS.map((m) => (
                <option key={m.id} value={m.id}>
                  {isMr ? m.mr : m.en}
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rwh-rain" className="block text-sm font-semibold text-ink mb-1.5">
                {t.calculator.rainfall}
              </label>
              <input
                id="rwh-rain"
                type="number"
                min="0"
                value={rainfallMm}
                onChange={(e) => setRainfallOverride(Number(e.target.value) || 0)}
                className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="rwh-eff" className="block text-sm font-semibold text-ink mb-1.5">
                {t.calculator.efficiency}
              </label>
              <input
                id="rwh-eff"
                type="number"
                min="10"
                max="100"
                value={efficiencyPct}
                onChange={(e) => setEfficiencyPct(Number(e.target.value) || 10)}
                className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded tabular-nums"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rwh-hh" className="block text-sm font-semibold text-ink mb-1.5">
                {t.calculator.household}
              </label>
              <input
                id="rwh-hh"
                type="number"
                min="1"
                value={household}
                onChange={(e) => setHousehold(Number(e.target.value) || 1)}
                className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="rwh-need" className="block text-sm font-semibold text-ink mb-1.5">
                {t.calculator.dailyNeed}
              </label>
              <input
                id="rwh-need"
                type="number"
                min="5"
                value={dailyNeed}
                onChange={(e) => setDailyNeed(Number(e.target.value) || 5)}
                className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded tabular-nums"
              />
            </div>
          </div>
        </section>

        <div className="lg:col-span-2 space-y-4">
          <ChartCard
            title={t.calculator.resultsHeading}
            actions={
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full border border-warning/40 bg-warning-bg text-warning">
                {t.common.estimated}
              </span>
            }
          >
            <p className="text-sm text-muted">{t.calculator.annualHarvest}</p>
            <p className="text-4xl font-bold text-river tabular-nums mt-1 mb-4">
              {results.annualHarvest.toLocaleString('en-IN')} L
            </p>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="py-2.5 text-muted">{t.calculator.monthlyAvg}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">
                    {results.monthlyAvg.toLocaleString('en-IN')} L
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-muted">{t.calculator.annualNeed}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">
                    {results.annualNeed.toLocaleString('en-IN')} L
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-muted">{t.calculator.shareCovered}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">
                    {results.sharePct}%
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-muted">{t.calculator.tankSize}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">
                    {results.tankSize.toLocaleString('en-IN')} L
                  </td>
                </tr>
              </tbody>
            </table>
          </ChartCard>

          <ChartCard title={t.calculator.assumptionsHeading}>
            <div className="space-y-2.5 text-xs text-muted">
              <p className="font-mono bg-subtle border border-line rounded p-3 text-ink">
                Harvest (L) = Area (m²) × Rainfall (mm) × Runoff × Efficiency
              </p>
              <p className="tabular-nums text-sm">
                {results.areaSqm} m² × {results.safeRain} mm × {results.coeff} ×{' '}
                {results.eff.toFixed(2)} ={' '}
                <strong className="text-ink">
                  {results.annualHarvest.toLocaleString('en-IN')} L
                </strong>
              </p>
              {results.wasClamped && (
                <p role="status" className="text-warning font-semibold text-sm">
                  {t.calcExtra.clampedNote}
                </p>
              )}
              <ul className="list-disc pl-4 space-y-1">
                <li>{t.calcExtra.bullet1}</li>
                <li>{t.calcExtra.bullet2}</li>
                <li>{t.calcExtra.bullet3}</li>
                <li>
                  {isMr
                    ? 'स्रोत: मानक रनऑफ गुणांक; नोंद वर्षाचा स्नॅपशॉट पाऊस.'
                    : 'Source: Standard roof runoff coefficient bands; rainfall from bundled single-year snapshot.'}
                </li>
              </ul>
              <Link
                to="/tools/water-budget"
                className="inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-river underline min-h-[44px]"
              >
                {isMr ? 'पुढील: पाणी अर्थसंकल्प पहा' : 'Next: Open Water Budget estimator'}{' '}
                <FiArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
