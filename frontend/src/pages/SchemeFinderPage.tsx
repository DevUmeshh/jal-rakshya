import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiExternalLink } from 'react-icons/fi';
import { useLanguage } from '../context/LanguageContext';
import { PageHeader } from '../components/ui';

type SchemeCategory = 'All' | 'Irrigation' | 'Conservation' | 'Data';

interface VerifiedScheme {
  id: string;
  category: Exclude<SchemeCategory, 'All'>;
  nameEn: string;
  nameMr: string;
  orgEn: string;
  orgMr: string;
  url: string;
  descEn: string;
  descMr: string;
}

// Verified official .gov.in portals only — zero invented subsidy figures or eligibility promises.
const SCHEMES: VerifiedScheme[] = [
  {
    id: 'pmksy',
    category: 'Irrigation',
    nameEn: 'PMKSY — Per Drop More Crop (Micro-Irrigation)',
    nameMr: 'PMKSY — प्रत्येक थेंब अधिक पीक (सूक्ष्म सिंचन)',
    orgEn: 'Ministry of Agriculture & Farmers Welfare',
    orgMr: 'कृषी आणि शेतकरी कल्याण मंत्रालय',
    url: 'https://pmksy.gov.in/microirrigation/',
    descEn:
      'Official national portal for drip and sprinkler micro-irrigation programme guidelines and state contacts.',
    descMr: 'ठिबक आणि तुषार सिंचन योजनेच्या मार्गदर्शक सूचनांसाठी अधिकृत राष्ट्रीय पोर्टल.',
  },
  {
    id: 'mahadbt',
    category: 'Irrigation',
    nameEn: 'MahaDBT Farmer Portal (Maharashtra)',
    nameMr: 'महाडीबीटी शेतकरी पोर्टल (महाराष्ट्र)',
    orgEn: 'Government of Maharashtra',
    orgMr: 'महाराष्ट्र शासन',
    url: 'https://mahadbt.maharashtra.gov.in/Farmer/Login/Login',
    descEn:
      'Official Maharashtra portal for farmer applications across state agriculture and micro-irrigation schemes.',
    descMr: 'महाराष्ट्रातील शेती व सिंचन योजनांच्या अर्जांसाठी अधिकृत पोर्टल.',
  },
  {
    id: 'wcd-mh',
    category: 'Conservation',
    nameEn: 'Soil & Water Conservation Department (Jalyukt Shivar)',
    nameMr: 'मृद व जलसंधारण विभाग (जलयुक्त शिवार)',
    orgEn: 'Government of Maharashtra',
    orgMr: 'महाराष्ट्र शासन',
    url: 'https://wcd.maharashtra.gov.in/',
    descEn:
      'State department portal covering watershed development and Jalyukt Shivar conservation initiatives.',
    descMr: 'पाणलोट विकास व जलयुक्त शिवार अभियानासाठी महाराष्ट्र शासनाचे अधिकृत पोर्टल.',
  },
  {
    id: 'gsda',
    category: 'Conservation',
    nameEn: 'GSDA Maharashtra (Groundwater Agency)',
    nameMr: 'GSDA महाराष्ट्र (भूजल सर्वेक्षण आणि विकास यंत्रणा)',
    orgEn: 'Government of Maharashtra',
    orgMr: 'महाराष्ट्र शासन',
    url: 'https://gsda.maharashtra.gov.in/',
    descEn:
      'District groundwater assessments, drinking water source protection, and artificial recharge guidance.',
    descMr: 'जिल्हा भूजल मूल्यांकन, पिण्याचे पाणी संरक्षण व पुनर्भरण मार्गदर्शन.',
  },
  {
    id: 'jal-shakti',
    category: 'Conservation',
    nameEn: 'Ministry of Jal Shakti (Department of Water Resources)',
    nameMr: 'जल शक्ती मंत्रालय (जल संसाधन विभाग)',
    orgEn: 'Government of India',
    orgMr: 'भारत सरकार',
    url: 'https://jalshakti-dowr.gov.in/',
    descEn:
      'Official national programmes on artificial recharge, rainwater harvesting, and aquifer management.',
    descMr: 'कृत्रिम पुनर्भरण, पाऊसपाणी संकलन व भूजल व्यवस्थापनाचे राष्ट्रीय कार्यक्रम.',
  },
  {
    id: 'cgwb',
    category: 'Data',
    nameEn: 'Central Ground Water Board (CGWB)',
    nameMr: 'केंद्रीय भूजल मंडळ (CGWB)',
    orgEn: 'Ministry of Jal Shakti',
    orgMr: 'जल शक्ती मंत्रालय',
    url: 'https://cgwb.gov.in/',
    descEn: 'National groundwater yearbooks, aquifer maps, and GEC estimation reports.',
    descMr: 'राष्ट्रीय भूजल अहवाल, जलधारक नकाशे व मूल्यांकन दस्तऐवज.',
  },
  {
    id: 'india-wris',
    category: 'Data',
    nameEn: 'India-WRIS Monitoring Portal',
    nameMr: 'India-WRIS निरीक्षण पोर्टल',
    orgEn: 'Ministry of Jal Shakti / ISRO',
    orgMr: 'जल शक्ती मंत्रालय / ISRO',
    url: 'https://indiawris.gov.in/',
    descEn: 'Public portal to explore historical groundwater level and rainfall time-series data.',
    descMr: 'ऐतिहासिक भूजल पातळी व पर्जन्यमान डेटा पाहण्यासाठी अधिकृत पोर्टल.',
  },
  {
    id: 'nashik',
    category: 'Data',
    nameEn: 'Nashik District Official Portal',
    nameMr: 'नाशिक जिल्हा अधिकृत पोर्टल',
    orgEn: 'Nashik District Collectorate',
    orgMr: 'जिल्हाधिकारी कार्यालय, नाशिक',
    url: 'https://nashik.gov.in/',
    descEn: 'Official district administration notices and local department contacts.',
    descMr: 'नाशिक जिल्हा प्रशासनाच्या अधिकृत सूचना व संपर्क माहिती.',
  },
];

export default function SchemeFinderPage() {
  const { lang } = useLanguage();
  const isMr = lang === 'mr';
  const [cat, setCat] = useState<SchemeCategory>('All');

  const filtered = cat === 'All' ? SCHEMES : SCHEMES.filter((s) => s.category === cat);

  const tabs: Array<{ id: SchemeCategory; en: string; mr: string }> = [
    { id: 'All', en: 'All', mr: 'सर्व' },
    { id: 'Irrigation', en: 'Micro-Irrigation', mr: 'सूक्ष्म सिंचन' },
    { id: 'Conservation', en: 'Conservation', mr: 'जलसंधारण' },
    { id: 'Data', en: 'Official Data', mr: 'अधिकृत डेटा' },
  ];

  return (
    <div className="space-y-6">
      <Link
        to="/tools"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-river underline min-h-[44px]"
      >
        <FiArrowLeft size={16} aria-hidden="true" /> {isMr ? 'साधनांकडे परत' : 'Back to Tools'}
      </Link>

      <PageHeader
        title={isMr ? 'योजना शोधक (अधिकृत पोर्टल्स)' : 'Official Scheme & Portal Finder'}
        lead={
          isMr
            ? 'केवळ तपासलेल्या .gov.in शासकीय पोर्टल्सच्या थेट लिंक्स.'
            : 'Direct links to verified official .gov.in portals for irrigation, conservation, and groundwater information.'
        }
      />

      <div
        role="note"
        className="border border-river/20 border-l-4 border-l-aqua bg-river-tint rounded p-4 text-sm text-ink"
      >
        <strong className="font-bold">{isMr ? 'सूचना:' : 'Verification notice:'}</strong>{' '}
        {isMr
          ? 'जल-रक्षा अनुदानाची रक्कम किंवा पात्रता तयार करत नाही. अद्ययावत पात्रता आणि अर्जाची माहिती संबंधित अधिकृत पोर्टलवरच तपासा.'
          : 'Jal-Rakshya does not publish subsidy figures or claim eligibility. Always verify current scheme guidelines and application deadlines on the official .gov.in portals below.'}
      </div>

      <div role="group" aria-label="Filter schemes" className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={cat === tab.id}
            onClick={() => setCat(tab.id)}
            className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded border ${
              cat === tab.id
                ? 'bg-river text-white border-river dark:text-[#0E1A21]'
                : 'bg-surface text-ink border-line hover:bg-subtle'
            }`}
          >
            {isMr ? tab.mr : tab.en}
          </button>
        ))}
      </div>

      <ul className="grid md:grid-cols-2 gap-4">
        {filtered.map((s) => (
          <li
            key={s.id}
            className="bg-surface border border-line rounded p-5 shadow-soft flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-river uppercase tracking-wider">
                {isMr ? s.orgMr : s.orgEn}
              </p>
              <h2 className="text-base font-bold text-ink">{isMr ? s.nameMr : s.nameEn}</h2>
              <p className="text-sm text-muted leading-relaxed">{isMr ? s.descMr : s.descEn}</p>
            </div>
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold rounded border border-river text-river hover:bg-river-tint w-fit"
            >
              {isMr ? 'अधिकृत पोर्टल उघडा' : 'Open official portal'}
              <FiExternalLink size={14} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
