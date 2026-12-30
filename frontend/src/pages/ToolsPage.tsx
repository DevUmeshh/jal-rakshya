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

  const tools = [
    {
      to: '/calculator',
      icon: FiCloudRain,
      title: isMr ? 'पाऊसपाणी संकलन कॅल्क्युलेटर' : 'Rainwater Harvesting Calculator',
      desc: isMr
        ? 'छताचे क्षेत्रफळ व पावसावरून वार्षिक संकलन लिटरमध्ये काढा.'
        : 'Calculate annual harvestable rainwater from roof area, material, and rainfall.',
      badge: isMr ? 'अंदाज' : 'Estimate',
    },
    {
      to: '/tools/water-budget',
      icon: FiDroplet,
      title: isMr ? 'पाणी अर्थसंकल्प (Water Budget)' : 'Water Budget Estimator',
      desc: isMr
        ? 'CGWB GEC-2015 बेसॉल्ट मानकांवर आधारित अंदाजे पुनर्भरण विरुद्ध मागणी.'
        : 'Estimated recharge vs demand using CGWB GEC-2015 basalt infiltration norms.',
      badge: isMr ? 'अंदाज' : 'Estimate',
    },
    {
      to: '/tools/simulator',
      icon: FiSliders,
      title: isMr ? 'बदल सिम्युलेटर (What-If)' : 'What-If Simulator',
      desc: isMr
        ? 'ठिबक सिंचन, पुनर्भरण व पीक बदलाचे पूर्वी/नंतर परिणाम पहा.'
        : 'Model drip irrigation, recharge pits, and crop shift scenarios with reset.',
      badge: isMr ? 'अंदाज' : 'Estimate',
    },
    {
      to: '/tools/crop-advisor',
      icon: FiTrendingUp,
      title: isMr ? 'पीक सल्लागार' : 'Crop Advisor',
      desc: isMr
        ? 'FAO/ICAR पाणी गरज संदर्भ (हंगामी mm) व स्थानिक पडताळणी सूचना.'
        : 'FAO/ICAR seasonal crop water reference ranges with village rainfall comparison.',
      badge: isMr ? 'संदर्भ' : 'Reference',
    },
    {
      to: '/tools/schemes',
      icon: FiBookOpen,
      title: isMr ? 'योजना शोधक' : 'Scheme Finder',
      desc: isMr
        ? 'PMKSY, MahaDBT, GSDA आणि जलसंधारण योजनांच्या अधिकृत पोर्टल लिंक्स.'
        : 'Verified official portals for PMKSY, MahaDBT, GSDA, and conservation programmes.',
      badge: isMr ? 'अधिकृत लिंक्स' : 'Official links',
    },
    {
      to: '/compare',
      icon: FiFileText,
      title: isMr ? 'गावांची तुलना' : 'Compare Villages',
      desc: isMr
        ? 'एका गावाची जिल्हा सरासरी व जवळच्या गावांशी तुलना करा.'
        : 'Compare one station with the Nashik district average and nearby stations.',
      badge: isMr ? 'डेटा' : 'Data',
    },
    {
      to: '/reports',
      icon: FiShield,
      title: isMr ? 'विहीर पाणी पातळी नोंदी' : 'Citizen Well Reports',
      desc: isMr
        ? 'विहिरीची खोली नोंदवा (डेटाबेस जोडल्यानंतर सक्रिय).'
        : 'Submit well depth readings for officer review (requires connected PostgreSQL).',
      badge: isMr ? 'लॉगिन' : 'Auth',
    },
    {
      to: '/officer',
      icon: FiShield,
      title: isMr ? 'अधिकारी व अ‍ॅडमिन कन्सोल' : 'Officer & Admin Console',
      desc: isMr
        ? 'नागरिक नोंदी तपासा आणि CSV डेटा आयात करा.'
        : 'Review pending citizen reports, import validated CSV files, and inspect audit logs.',
      badge: isMr ? 'अधिकारी' : 'Staff',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={isMr ? 'साधने आणि मार्गदर्शन' : 'Water Planning Tools'}
        lead={
          isMr
            ? 'शेतकरी, सरपंच आणि अधिकाऱ्यांसाठी सोपी नियोजन साधने. प्रत्येक अंदाज स्पष्टपणे दर्शविला आहे.'
            : 'Practical planning tools for farmers, gram panchayats, and district officials. All estimates display their assumptions and sources.'
        }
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
