import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiCloudRain, FiInfo } from 'react-icons/fi';
import { fetchAllOverview } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const ROOF_MATERIALS = [
  { id: 'rcc', label: 'Concrete / RCC Roof (C = 0.85)', coeff: 0.85 },
  { id: 'metal', label: 'Corrugated Metal / GI Sheet (C = 0.90)', coeff: 0.90 },
  { id: 'tile', label: 'Clay / Mangalore Tiles (C = 0.75)', coeff: 0.75 },
  { id: 'paved', label: 'Brick / Stone Paved Terrace (C = 0.70)', coeff: 0.70 },
];

export default function RwhCalculator() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();

  const [stations, setStations] = useState([]);
  const [selectedStation, setSelectedStation] = useState('');
  const [area, setArea] = useState(100);
  const [unit, setUnit] = useState('sqm');
  const [materialId, setMaterialId] = useState('rcc');
  const [rainfallMm, setRainfallMm] = useState(780);
  const [householdSize, setHouseholdSize] = useState(5);
  const [dailyNeedL, setDailyNeedL] = useState(55);
  const [efficiencyPct, setEfficiencyPct] = useState(85);

  useEffect(() => {
    fetchAllOverview()
      .then((res) => {
        const list = (res.data || []).sort((a, b) => a.location.localeCompare(b.location));
        setStations(list);
        const param = searchParams.get('station');
        if (param) {
          const found = list.find((s) => s.location.toLowerCase() === param.toLowerCase());
          if (found) {
            setSelectedStation(found.location);
            setRainfallMm(found.rainfall);
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleStationChange = (name) => {
    setSelectedStation(name);
    const found = stations.find((s) => s.location === name);
    if (found) setRainfallMm(found.rainfall);
  };

  const results = useMemo(() => {
    const areaSqm = unit === 'sqft' ? Number(area) * 0.092903 : Number(area);
    const mat = ROOF_MATERIALS.find((m) => m.id === materialId) || ROOF_MATERIALS[0];
    const eff = Math.max(0.1, Math.min(1, Number(efficiencyPct) / 100));
    const rain = Math.max(0, Number(rainfallMm));
    const annualHarvestL = Math.max(0, Math.round(areaSqm * rain * mat.coeff * eff));
    const monthlyAvgL = Math.round(annualHarvestL / 12);
    const annualNeedL = Math.max(1, Math.round(Number(householdSize) * Number(dailyNeedL) * 365));
    const coveragePct = Math.min(100, Math.round((annualHarvestL / annualNeedL) * 100));
    // Illustrative storage sizing: 25% of annual harvest rounded up to nearest 1000 L (min 1000 L)
    const suggestedTankL = annualHarvestL > 0 ? Math.max(1000, Math.ceil((annualHarvestL * 0.25) / 1000) * 1000) : 0;

    return {
      areaSqm: +areaSqm.toFixed(1),
      coeff: mat.coeff,
      eff,
      annualHarvestL,
      monthlyAvgL,
      annualNeedL,
      coveragePct,
      suggestedTankL,
    };
  }, [area, unit, materialId, rainfallMm, householdSize, dailyNeedL, efficiencyPct]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
      <header className="mb-5">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40 px-2.5 py-0.5 rounded-full mb-2">
          <FiCloudRain size={12} aria-hidden="true" /> {t.calculator.estimateTag}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          {t.calculator.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {t.calculator.subtitle}
        </p>
      </header>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Form */}
        <section className="lg:col-span-3 glass-card p-5 space-y-4">
          <div>
            <label htmlFor="rwh-station" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t.calculator.prefillStation}
            </label>
            <select
              id="rwh-station"
              value={selectedStation}
              onChange={(e) => handleStationChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm"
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
              <label htmlFor="rwh-area" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {t.calculator.roofArea}
              </label>
              <input
                id="rwh-area"
                type="number"
                min="1"
                max="100000"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rwh-unit" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Unit
              </label>
              <select
                id="rwh-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2.5 text-sm"
              >
                <option value="sqm">{t.calculator.unitSqm}</option>
                <option value="sqft">{t.calculator.unitSqft}</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="rwh-material" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t.calculator.roofMaterial}
            </label>
            <select
              id="rwh-material"
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm"
            >
              {ROOF_MATERIALS.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rwh-rain" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {t.calculator.rainfallInput}
              </label>
              <input
                id="rwh-rain"
                type="number"
                min="0"
                max="15000"
                value={rainfallMm}
                onChange={(e) => setRainfallMm(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rwh-eff" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {t.calculator.collectionEff}
              </label>
              <input
                id="rwh-eff"
                type="number"
                min="10"
                max="100"
                value={efficiencyPct}
                onChange={(e) => setEfficiencyPct(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rwh-hh" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {t.calculator.householdSize}
              </label>
              <input
                id="rwh-hh"
                type="number"
                min="1"
                max="100"
                value={householdSize}
                onChange={(e) => setHouseholdSize(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rwh-lpcd" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {t.calculator.perCapitaNeed}
              </label>
              <input
                id="rwh-lpcd"
                type="number"
                min="5"
                max="500"
                value={dailyNeedL}
                onChange={(e) => setDailyNeedL(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Results */}
        <section className="lg:col-span-2 space-y-4">
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="section-title mb-0">{t.calculator.resultsTitle}</h2>
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                {t.common.estimated}
              </span>
            </div>

            <div className="rounded-xl bg-primary-50 dark:bg-primary-950/30 border border-primary-200/60 dark:border-primary-800/40 p-4 mb-4">
              <p className="text-xs text-primary-700 dark:text-primary-300 font-medium">{t.calculator.annualHarvest}</p>
              <p className="text-3xl font-extrabold text-primary-700 dark:text-primary-200 mt-1" data-testid="rwh-annual-output">
                {results.annualHarvestL.toLocaleString('en-IN')} {t.calculator.litres}
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <ResultRow label={t.calculator.monthlyAvg} value={`${results.monthlyAvgL.toLocaleString('en-IN')} ${t.calculator.litres}`} />
              <ResultRow label={t.calculator.householdNeed} value={`${results.annualNeedL.toLocaleString('en-IN')} ${t.calculator.litres}`} />
              <ResultRow label={t.calculator.coverage} value={`${results.coveragePct}%`} />
              <ResultRow label={t.calculator.suggestedTank} value={`${results.suggestedTankL.toLocaleString('en-IN')} ${t.calculator.litres}`} />
            </div>

            <div className="mt-4 h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden" aria-hidden="true">
              <div
                className="h-full bg-teal-500 rounded-full transition-all duration-300"
                style={{ width: `${results.coveragePct}%` }}
              />
            </div>
          </div>

          <div className="glass-card p-5 text-xs text-slate-600 dark:text-slate-400 space-y-2">
            <h3 className="font-semibold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <FiInfo size={14} className="text-primary-500" aria-hidden="true" />
              {t.calculator.assumptionsTitle}
            </h3>
            <p className="font-mono text-[11px] bg-slate-100 dark:bg-slate-800 p-2.5 rounded-lg text-slate-800 dark:text-slate-200">
              Harvest (L) = Area (m²) × Rainfall (mm) × Runoff Coeff × Efficiency
            </p>
            <p>
              Current calculation: {results.areaSqm} m² × {rainfallMm} mm × {results.coeff} × {results.eff.toFixed(2)} = <strong>{results.annualHarvestL.toLocaleString('en-IN')} L</strong>.
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li>1 mm of rain on 1 m² equals 1 litre of water.</li>
              <li>First-flush diverter, gutters, and overflow losses reduce usable capture (default 85%).</li>
              <li>Suggested tank assumes storing ~25% of annual harvest at a time — consult a civil engineer for final sizing and recharge-pit design.</li>
              <li>Rainfall prefill comes from the bundled single-year snapshot, not live IMD normals.</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}

function ResultRow({ label, value }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
      <span className="text-slate-600 dark:text-slate-400">{label}</span>
      <span className="font-bold text-slate-900 dark:text-white">{value}</span>
    </div>
  );
}
