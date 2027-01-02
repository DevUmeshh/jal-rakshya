import { Link } from 'react-router-dom';
import {
  FiBookOpen,
  FiCloudRain,
  FiDroplet,
  FiFileText,
  FiShield,
  FiSliders,
  FiTrendingUp,
} from 'react-icons/fi';
import { useLanguage } from '../context/LanguageContext';
import { PageHeader } from '../components/ui';

export default function ToolsPage() {
  const { lang } = useLanguage();
  const isMr = lang === 'mr';
  const isHi = lang === 'hi';
  const pick = (en: string, hi: string, mr: string) => (isMr ? mr : isHi ? hi : en);

  const tools = [
    {
      to: '/calculator',
      icon: FiCloudRain,
      title: pick(
        'Rainwater Harvesting Calculator',
        'वर्षा जल संचयन कैलकुलेटर',
        'पाऊसपाणी संकलन कॅल्क्युलेटर'
      ),
      desc: pick(
        'Calculate annual harvestable rainwater from roof area, material, and rainfall.',
        'छत के क्षेत्रफल, सामग्री और वर्षा से वार्षिक वर्षा जल संचयन लीटर में निकालें।',
        'छताचे क्षेत्रफळ व पावसावरून वार्षिक संकलन लिटरमध्ये काढा.'
      ),
      badge: pick('Estimate', 'अनुमान', 'अंदाज'),
    },
    {
      to: '/tools/water-budget',
      icon: FiDroplet,
      title: pick(
        'Water Budget Estimator',
        'जल बजट अनुमानक (Water Budget)',
        'पाणी अर्थसंकल्प (Water Budget)'
      ),
      desc: pick(
        'Estimated recharge vs demand using CGWB GEC-2015 basalt infiltration norms.',
        'CGWB GEC-2015 बेसॉल्ट मानकों पर आधारित अनुमानित पुनर्भरण बनाम माँग।',
        'CGWB GEC-2015 बेसॉल्ट मानकांवर आधारित अंदाजे पुनर्भरण विरुद्ध मागणी.'
      ),
      badge: pick('Estimate', 'अनुमान', 'अंदाज'),
    },
    {
      to: '/tools/simulator',
      icon: FiSliders,
      title: pick('What-If Simulator', 'क्या-होगा सिम्युलेटर (What-If)', 'बदल सिम्युलेटर (What-If)'),
      desc: pick(
        'Model drip irrigation, recharge pits, and crop shift scenarios with reset.',
        'ड्रिप सिंचाई, पुनर्भरण गड्ढे और फसल बदलाव के पहले/बाद परिणाम देखें।',
        'ठिबक सिंचन, पुनर्भरण व पीक बदलाचे पूर्वी/नंतर परिणाम पहा.'
      ),
      badge: pick('Estimate', 'अनुमान', 'अंदाज'),
    },
    {
      to: '/tools/crop-advisor',
      icon: FiTrendingUp,
      title: pick('Crop Advisor', 'फसल सलाहकार', 'पीक सल्लागार'),
      desc: pick(
        'FAO/ICAR seasonal crop water reference ranges with village rainfall comparison.',
        'FAO/ICAR मौसमी फसल जल आवश्यकता संदर्भ और गाँव की वर्षा से तुलना।',
        'FAO/ICAR पाणी गरज संदर्भ (हंगामी mm) व स्थानिक पडताळणी सूचना.'
      ),
      badge: pick('Reference', 'संदर्भ', 'संदर्भ'),
    },
    {
      to: '/tools/schemes',
      icon: FiBookOpen,
      title: pick('Scheme Finder', 'योजना खोजक', 'योजना शोधक'),
      desc: pick(
        'Verified official portals for PMKSY, MahaDBT, GSDA, and conservation programmes.',
        'PMKSY, MahaDBT, GSDA और जल संरक्षण योजनाओं के आधिकारिक पोर्टल लिंक।',
        'PMKSY, MahaDBT, GSDA आणि जलसंधारण योजनांच्या अधिकृत पोर्टल लिंक्स.'
      ),
      badge: pick('Official links', 'आधिकारिक लिंक', 'अधिकृत लिंक्स'),
    },
    {
      to: '/compare',
      icon: FiFileText,
      title: pick('Compare Villages', 'गाँवों की तुलना', 'गावांची तुलना'),
      desc: pick(
        'Compare one station with the Nashik district average and nearby stations.',
        'एक स्टेशन की नाशिक जिला औसत और नजदीकी स्टेशनों से तुलना करें।',
        'एका गावाची जिल्हा सरासरी व जवळच्या गावांशी तुलना करा.'
      ),
      badge: pick('Data', 'डेटा', 'डेटा'),
    },
    {
      to: '/reports',
      icon: FiShield,
      title: pick('Citizen Well Reports', 'नागरिक कुआँ रिपोर्ट', 'विहीर पाणी पातळी नोंदी'),
      desc: pick(
        'Submit well depth readings for officer review (requires connected PostgreSQL).',
        'अधिकारी समीक्षा के लिए कुएँ की गहराई दर्ज करें (PostgreSQL कनेक्ट होने पर सक्रिय)।',
        'विहिरीची खोली नोंदवा (डेटाबेस जोडल्यानंतर सक्रिय).'
      ),
      badge: pick('Auth', 'लॉगिन', 'लॉगिन'),
    },
    {
      to: '/officer',
      icon: FiShield,
      title: pick('Officer & Admin Console', 'अधिकारी व एडमिन कंसोल', 'अधिकारी व अ‍ॅडमिन कन्सोल'),
      desc: pick(
        'Review pending citizen reports, import validated CSV files, and inspect audit logs.',
        'लंबित नागरिक रिपोर्ट की समीक्षा करें, सत्यापित CSV आयात करें और ऑडिट लॉग देखें।',
        'नागरिक नोंदी तपासा आणि CSV डेटा आयात करा.'
      ),
      badge: pick('Staff', 'अधिकारी', 'अधिकारी'),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={pick('Water Planning Tools', 'जल नियोजन उपकरण', 'साधने आणि मार्गदर्शन')}
        lead={pick(
          'Practical planning tools for farmers, gram panchayats, and district officials. All estimates display their assumptions and sources.',
          'किसानों, ग्राम पंचायतों और जिला अधिकारियों के लिए सरल नियोजन उपकरण। हर अनुमान के साथ उसकी मान्यताएँ और स्रोत दिए गए हैं।',
          'शेतकरी, सरपंच आणि अधिकाऱ्यांसाठी सोपी नियोजन साधने. प्रत्येक अंदाज स्पष्टपणे दर्शविला आहे.'
        )}
      />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.to}
              to={tool.to}
              className="group bg-surface border border-line rounded p-5 shadow-soft hover:border-aqua flex flex-col gap-3 min-h-[140px]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="w-10 h-10 rounded bg-aqua-tint text-river flex items-center justify-center flex-shrink-0">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-subtle text-muted border border-line">
                  {tool.badge}
                </span>
              </div>
              <div>
                <h2 className="text-base font-bold text-ink group-hover:text-river">
                  {tool.title}
                </h2>
                <p className="text-sm text-muted mt-1 leading-relaxed">{tool.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
