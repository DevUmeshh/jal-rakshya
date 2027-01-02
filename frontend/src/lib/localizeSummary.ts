import type { LanguageCode } from '../i18n/translations';
import type { RecommendedAction, StationSummary } from '../types/api';

export function formatPlainAnswer(s: StationSummary, lang: LanguageCode): string {
  if (lang === 'hi') {
    if (s.status === 'Safe') {
      return `${s.year} के रिकॉर्ड के अनुसार ${s.location} सुरक्षित (स्कोर ${s.waterScore}/100) श्रेणी में है।`;
    }
    if (s.status === 'Warning') {
      return `${s.year} के रिकॉर्ड के अनुसार ${s.location} चेतावनी (स्कोर ${s.waterScore}/100) श्रेणी में है; पानी का सावधानी से उपयोग करें।`;
    }
    return `${s.year} के रिकॉर्ड के अनुसार ${s.location} गंभीर (स्कोर ${s.waterScore}/100) श्रेणी में है और भूजल पर अधिक दबाव है।`;
  }
  if (lang !== 'mr') return s.plainAnswer;
  if (s.status === 'Safe') {
    return `${s.year} मधील नोंदीनुसार ${s.location} हे गाव सुरक्षित (गुण ${s.waterScore}/100) श्रेणीत आहे.`;
  }
  if (s.status === 'Warning') {
    return `${s.year} मधील नोंदीनुसार ${s.location} हे गाव इशारा (गुण ${s.waterScore}/100) श्रेणीत असून पाण्याचा जपून वापर करणे गरजेचे आहे.`;
  }
  return `${s.year} मधील नोंदीनुसार ${s.location} हे गाव गंभीर (गुण ${s.waterScore}/100) श्रेणीत असून भूजलावर मोठा ताण आहे.`;
}

export function translateReasonFlag(flag: string, lang: LanguageCode = 'mr'): string {
  if (lang === 'hi') {
    return flag
      .replace('Critical depth', 'गंभीर जल गहराई')
      .replace('Deep water table', 'गहरा जल स्तर')
      .replace('Severe depletion', 'अत्यधिक गिरावट दर')
      .replace('High depletion', 'उच्च गिरावट दर')
      .replace('Very low rainfall', 'अति कम वर्षा')
      .replace('Low rainfall', 'कम वर्षा')
      .replace('pH outside', 'pH सुरक्षित सीमा से बाहर')
      .replace('threshold', 'सीमा')
      .replace('recorded', 'दर्ज');
  }
  return flag
    .replace('Critical depth', 'गंभीर पाणी खोली')
    .replace('Deep water table', 'खोल पाणी पातळी')
    .replace('Severe depletion', 'अतिशय जास्त घट दर')
    .replace('High depletion', 'जास्त घट दर')
    .replace('Very low rainfall', 'अतिशय कमी पाऊस')
    .replace('Low rainfall', 'कमी पाऊस')
    .replace('pH outside', 'pH सुरक्षित मर्यादेबाहेर')
    .replace('threshold', 'मर्यादा')
    .replace('recorded', 'नोंदवलेले');
}

export function formatReasonSummary(s: StationSummary, lang: LanguageCode): string {
  if (lang === 'hi') {
    if (s.reasons.length > 0) {
      return `पार की गई सीमाएँ: ${s.reasons.map((r) => translateReasonFlag(r, 'hi')).join('; ')}.`;
    }
    if (s.status === 'Safe') {
      return 'सभी प्रमुख मानक सुरक्षित सीमा के भीतर हैं।';
    }
    return `कोई एकल गंभीर सीमा पार नहीं हुई है, फिर भी गहराई (${s.groundwaterLevel} m), वर्षा (${s.rainfall} mm), गिरावट दर (${s.depletionRate}%) और pH (${s.ph}) का संयुक्त स्कोर (${s.waterScore}/100) सुरक्षित सीमा (70) से नीचे है।`;
  }
  if (lang !== 'mr') return s.reasonSummary;
  if (s.reasons.length > 0) {
    return `ओलांडलेल्या मर्यादा: ${s.reasons.map((r) => translateReasonFlag(r, 'mr')).join('; ')}.`;
  }
  if (s.status === 'Safe') {
    return 'सर्व प्रमुख घटक सुरक्षित मर्यादेत आहेत.';
  }
  return `एकही स्वतंत्र गंभीर मर्यादा ओलांडलेली नसली तरी, नोंदवलेली खोली (${s.groundwaterLevel} m), पाऊस (${s.rainfall} mm), घट दर (${s.depletionRate}%) आणि pH (${s.ph}) यांच्या एकत्रित गुणामुळे (${s.waterScore}/100) हे गाव सुरक्षित मर्यादेखाली (70) आहे.`;
}

export function formatAction(
  act: RecommendedAction,
  s: StationSummary,
  lang: LanguageCode
): { title: string; detail: string } {
  if (lang === 'hi') {
    switch (act.key) {
      case 'action_recharge_pit':
        return {
          title: 'भूजल पुनर्भरण को प्राथमिकता दें',
          detail: `जल स्तर की गहराई ${s.groundwaterLevel} m है। मानसून से पहले छत पुनर्भरण गड्ढों और चेक डैम की सफाई या निर्माण करें।`,
        };
      case 'action_protect_recharge':
        return {
          title: 'स्थानीय पुनर्भरण ढाँचों को सुरक्षित रखें',
          detail: `जल स्तर की गहराई ${s.groundwaterLevel} m है। मानसून से पहले सोख गड्ढों और खेत तालाबों से गाद साफ रखें।`,
        };
      case 'action_drip_irrigation':
        return {
          title: 'सिंचाई की माँग कम करें',
          detail: `${s.depletionRate}% गिरावट दर और ${s.rainfall} mm वर्षा के कारण बाढ़ सिंचाई की जगह ड्रिप/स्प्रिंकलर व कम पानी वाली फसलें अपनाएँ।`,
        };
      case 'action_rainwater_harvest':
        return {
          title: 'छत के वर्षा जल का संचयन करें',
          detail: `${s.rainfall} mm वर्षा के आधार पर वर्षा जल कैलकुलेटर से टैंक क्षमता का अनुमान लगाएँ।`,
        };
      case 'action_test_water':
        return {
          title: 'पेयजल की गुणवत्ता जाँचें',
          detail: `दर्ज pH ${s.ph} है। पीने से पहले प्रयोगशाला में पानी की जाँच करवाएँ।`,
        };
      case 'action_track_well':
      default:
        return {
          title: 'मौसमी कुआँ गहराई दर्ज करें',
          detail: `यह डेटा केवल ${s.year} का है। मानसून से पहले और बाद की गहराई दर्ज करें और GSDA/CGWB रिपोर्ट से मिलान करें।`,
        };
    }
  }
  if (lang !== 'mr') return { title: act.title, detail: act.detail };
  switch (act.key) {
    case 'action_recharge_pit':
      return {
        title: 'भूजल पुनर्भरणाला प्राधान्य द्या',
        detail: `पाण्याची खोली ${s.groundwaterLevel} m आहे. पावसाळ्यापूर्वी छतावरील पुनर्भरण खड्डे आणि बंधाऱ्यांची स्वच्छता/बांधणी करा.`,
      };
    case 'action_protect_recharge':
      return {
        title: 'स्थानिक पुनर्भरण रचना टिकवून ठेवा',
        detail: `पाण्याची खोली ${s.groundwaterLevel} m आहे. पावसाळ्यापूर्वी शोषखड्डे व शेततळी गाळमुक्त ठेवा.`,
      };
    case 'action_drip_irrigation':
      return {
        title: 'सिंचनाची मागणी कमी करा',
        detail: `${s.depletionRate}% घट दर व ${s.rainfall} mm पावसामुळे प्रवाही सिंचनाऐवजी ठिबक/तुषार सिंचन व कमी पाण्याची पिके निवडा.`,
      };
    case 'action_rainwater_harvest':
      return {
        title: 'छतावरील पावसाचे पाणी साठवा',
        detail: `${s.rainfall} mm पावसाच्या आधारे पाऊसपाणी संकलन कॅल्क्युलेटर वापरून टाकीची क्षमता ठरवा.`,
      };
    case 'action_test_water':
      return {
        title: 'पिण्याच्या पाण्याची गुणवत्ता तपासा',
        detail: `नोंदवलेला pH ${s.ph} आहे. पिण्यापूर्वी प्रयोगशाळेतून पाण्याची तपासणी करून घ्या.`,
      };
    case 'action_track_well':
    default:
      return {
        title: 'हंगामी विहीर खोलीची नोंद ठेवा',
        detail: `हा डेटा फक्त ${s.year} चा आहे. पावसाळ्यापूर्वी आणि नंतरच्या खोलीची नोंद ठेवा व GSDA/CGWB अहवालांशी तुलना करा.`,
      };
  }
}

export function formatHistoryGate(yearsCount: number, lang: LanguageCode): string {
  if (lang === 'mr') {
    return `भविष्यातील अंदाज देण्यासाठी पुरेसा बहु-वर्षीय डेटा उपलब्ध नाही. किमान 3 वर्षांच्या नोंदी आवश्यक आहेत; सध्या ${yearsCount} वर्षाची नोंद उपलब्ध आहे.`;
  }
  return `Not enough real historical data to forecast. Need at least 3 recorded years; found ${yearsCount}.`;
}
