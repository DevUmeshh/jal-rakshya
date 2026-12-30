import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiArrowLeft, FiExternalLink } from 'react-icons/fi';
import { api } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import { DataTable, PageHeader } from '../components/ui';

interface CropReference {
  id: string;
  en: string;
  mr: string;
  seasonEn: string;
  seasonMr: string;
  minMm: number;
  maxMm: number;
  demandLevel: 'Low' | 'Moderate' | 'High' | 'Very High';
  noteEn: string;
  noteMr: string;
}

// Reference ranges from FAO / ICAR guidelines (seasonal crop water requirement / ETc).
const CROPS: CropReference[] = [
  {
    id: 'bajra',
    en: 'Bajra (Pearl Millet)',
    mr: 'बाजरी',
    seasonEn: '2.5–3.5 months (Kharif / Summer)',
    seasonMr: '2.5–3.5 महिने (खरीप / उन्हाळी)',
    minMm: 300,
    maxMm: 500,
    demandLevel: 'Low',
    noteEn: 'Drought-tolerant option well suited to rainfed, low-rainfall areas.',
    noteMr: 'कमी पावसाच्या व जिरायती भागासाठी योग्य, दुष्काळ सहन करणारे पीक.',
  },
  {
    id: 'onion',
    en: 'Onion',
    mr: 'कांदा',
    seasonEn: '3.5–5 months (Rabi / Kharif)',
    seasonMr: '3.5–5 महिने (रब्बी / खरीप)',
    minMm: 350,
    maxMm: 550,
    demandLevel: 'Low',
    noteEn: 'Major Nashik crop; sensitive to water stress during bulb formation.',
    noteMr: 'नाशिकमधील प्रमुख पीक; कांदा पोसताना पाण्याचा ताण टाळावा.',
  },
  {
    id: 'wheat',
    en: 'Wheat',
    mr: 'गहू',
    seasonEn: '4–5 months (Rabi)',
    seasonMr: '4–5 महिने (रब्बी)',
    minMm: 450,
    maxMm: 650,
    demandLevel: 'Moderate',
    noteEn: 'Uses residual winter soil moisture with limited protective irrigation.',
    noteMr: 'हिवाळी ओलावा आणि मर्यादित संरक्षित सिंचनावर घेतले जाते.',
  },
  {
    id: 'grape',
    en: 'Grape',
    mr: 'द्राक्ष',
    seasonEn: '4–6 months (perennial cycle)',
    seasonMr: '4–6 महिने (बहुवार्षिक पीक)',
    minMm: 500,
    maxMm: 1200,
    demandLevel: 'Moderate',
    noteEn: 'Widely grown in Nashik with drip irrigation and regulated water stress.',
    noteMr: 'नाशिकमध्ये ठिबक सिंचनासह मोठ्या प्रमाणात घेतले जाते.',
  },
  {
    id: 'cotton',
    en: 'Cotton',
    mr: 'कापूस',
    seasonEn: '5–6 months (Kharif)',
    seasonMr: '5–6 महिने (खरीप)',
    minMm: 700,
    maxMm: 1300,
    demandLevel: 'High',
    noteEn: 'Supplemental irrigation during dry spells improves yield stability.',
    noteMr: 'पावसात खंड पडल्यास संरक्षित सिंचनाने उत्पादन स्थिर राहते.',
  },
  {
    id: 'sugarcane',
    en: 'Sugarcane',
    mr: 'ऊस',
    seasonEn: '~12 months (perennial)',
    seasonMr: '~12 महिने (वार्षिक)',
    minMm: 1500,
    maxMm: 2500,
    demandLevel: 'Very High',
    noteEn: 'Very water-intensive; micro-irrigation strongly advised in stressed zones.',
    noteMr: 'अतिशय जास्त पाणी लागणारे पीक; ताणग्रस्त भागात ठिबक सिंचन अत्यावश्यक.',
  },
];

export default function CropAdvisorPage() {
  const { lang } = useLanguage();
  const isMr = lang === 'mr';
  const overviewQuery = useQuery({ queryKey: ['overview'], queryFn: api.getOverview });
  const stations = useMemo(
    () =>
      [...(overviewQuery.data?.data ?? [])].sort((a, b) => a.location.localeCompare(b.location)),
    [overviewQuery.data]
  );
  const [stationName, setStationName] = useState('');
  const matched = stations.find((s) => s.location === stationName);
  const stationRain = matched?.rainfall ?? null;

  const badge = (level: CropReference['demandLevel']) => {
    const map = {
      Low: 'text-safe bg-safe-bg border-safe/30',
      Moderate: 'text-river bg-river-tint border-river/30',
      High: 'text-warning bg-warning-bg border-warning/30',
      'Very High': 'text-critical bg-critical-bg border-critical/30',
    };
    const mrLabel = {
      Low: 'कमी',
      Moderate: 'मध्यम',
      High: 'जास्त',
      'Very High': 'अतिशय जास्त',
    };
    return (
      <span
        className={`inline-block px-2.5 py-1 text-xs font-semibold border rounded-full ${map[level]}`}
      >
        {isMr ? mrLabel[level] : level}
      </span>
    );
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
        title={isMr ? 'पीक पाणी गरज संदर्भ (Crop Advisor)' : 'Crop Water-Need Reference'}
        lead={
          isMr
            ? 'FAO व ICAR मार्गदर्शक तत्त्वांवर आधारित हंगामी पाणी गरज (mm).'
            : 'Seasonal crop water requirement (ETc) reference ranges from FAO / ICAR guidelines compared against your station rainfall snapshot.'
        }
      />

      <div
        role="note"
        className="border border-warning/40 bg-warning-bg rounded p-4 text-sm text-ink space-y-1"
      >
        <p>
          <strong className="text-warning font-bold">
            {isMr ? 'संदर्भ सूचना:' : 'Reference & approval notice:'}
          </strong>{' '}
          {isMr
            ? 'ही फक्त सामान्य संदर्भ श्रेणी आहे. लागवडीचा निर्णय घेण्यापूर्वी स्थानिक कृषी विज्ञान केंद्र (KVK) किंवा कृषी विद्यापीठाशी (MPKV राहुरी) सल्लामसलत करा.'
            : 'These are general FAO/ICAR seasonal consumptive-use ranges (not tailored sowing prescriptions). Confirm with your local Krishi Vigyan Kendra or agricultural officer before planting.'}
        </p>
      </div>

      <section className="bg-surface border border-line rounded p-5 shadow-soft max-w-md space-y-2">
        <label htmlFor="crop-station" className="block text-sm font-semibold text-ink">
          {isMr ? 'तुमच्या स्थानकाचा पाऊस पहा (ऐच्छिक)' : 'Compare against station rainfall (optional)'}
        </label>
        <select
          id="crop-station"
          value={stationName}
          onChange={(e) => setStationName(e.target.value)}
          className="w-full min-h-[44px] px-3 text-base bg-canvas border border-line rounded"
        >
          <option value="">{isMr ? 'स्थानक निवडा' : 'Select a station'}</option>
          {stations.map((s) => (
            <option key={s.location} value={s.location}>
              {s.location} — {s.rainfall} mm ({s.year})
            </option>
          ))}
        </select>
        {matched && (
          <p className="text-xs text-muted tabular-nums">
            {matched.location}: <strong className="text-ink">{matched.rainfall} mm</strong> (
            {matched.year} snapshot · {matched.status})
          </p>
        )}
      </section>

      <DataTable
        minWidthClass="min-w-[680px]"
        headers={
          <tr>
            <th className="py-3 px-4 font-semibold">{isMr ? 'पीक' : 'Crop'}</th>
            <th className="py-3 px-3 font-semibold">{isMr ? 'हंगाम / कालावधी' : 'Season'}</th>
            <th className="py-3 px-3 font-semibold">
              {isMr ? 'पाणी गरज (mm)' : 'Water need (mm/season)'}
            </th>
            <th className="py-3 px-3 font-semibold">{isMr ? 'मागणी पातळी' : 'Demand'}</th>
            {stationRain !== null && (
              <th className="py-3 px-3 font-semibold">
                {isMr ? 'पावसाशी तुलना' : 'vs station rain'}
              </th>
            )}
            <th className="py-3 px-4 font-semibold">{isMr ? 'टीप' : 'Notes'}</th>
          </tr>
        }
      >
        {CROPS.map((crop) => {
          const gap =
            stationRain === null
              ? ''
              : stationRain >= crop.maxMm
                ? isMr
                  ? 'पाऊस पुरेसा (अंदाजे)'
                  : 'Within rainfall snapshot'
                : stationRain >= crop.minMm
                  ? isMr
                    ? 'पूरक सिंचन लागू शकते'
                    : 'Partial / supplemental needed'
                  : isMr
                    ? 'सिंचन आवश्यक (तूट)'
                    : `Supplemental ~${crop.minMm - stationRain}+ mm`;
          return (
            <tr key={crop.id} className="hover:bg-subtle/60">
              <td className="py-3 px-4 font-semibold text-ink">{isMr ? crop.mr : crop.en}</td>
              <td className="py-3 px-3 text-muted">{isMr ? crop.seasonMr : crop.seasonEn}</td>
              <td className="py-3 px-3 font-semibold tabular-nums">
                {crop.minMm.toLocaleString('en-IN')}–{crop.maxMm.toLocaleString('en-IN')} mm
              </td>
              <td className="py-3 px-3">{badge(crop.demandLevel)}</td>
              {stationRain !== null && (
                <td className="py-3 px-3 text-xs font-medium text-ink">{gap}</td>
              )}
              <td className="py-3 px-4 text-xs text-muted">{isMr ? crop.noteMr : crop.noteEn}</td>
            </tr>
          );
        })}
      </DataTable>

      <p className="text-xs text-muted flex flex-wrap items-center gap-2">
        <span>
          {isMr ? 'संदर्भ स्रोत:' : 'Sources:'} FAO Crop Water Information &amp; ICAR guidelines.
        </span>
        <a
          href="https://www.fao.org/land-water/databases-and-software/crop-information/en/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-river underline font-medium"
        >
          fao.org <FiExternalLink size={12} aria-hidden="true" />
        </a>
      </p>
    </div>
  );
}
