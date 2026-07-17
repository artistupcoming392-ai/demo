// Premium Enterprise-level Localization & Translation Engine
import { TRANSLATION_FILES } from './translations/index';
import { supabase } from '../lib/supabase';

export const supabaseTranslations: Record<string, Record<string, string>> = {};

// Load and subscribe in real-time
export async function initializeSupabaseTranslations() {
  try {
    const { data, error } = await supabase.from('translations').select('*');
    if (error) {
      console.warn('[Translation Engine] Error loading from translations table:', error.message);
      return;
    }
    if (data) {
      // Clear current
      for (const k of Object.keys(supabaseTranslations)) {
        delete supabaseTranslations[k];
      }
      // Populate
      for (const row of data) {
        if (!supabaseTranslations[row.language_code]) {
          supabaseTranslations[row.language_code] = {};
        }
        supabaseTranslations[row.language_code][row.key] = row.value;
      }
    }
  } catch (err) {
    console.error('[Translation Engine] Error initializing Supabase translations:', err);
  }
}

// Automatically load on module load
initializeSupabaseTranslations();

// Subscribe to real-time changes
if (typeof window !== 'undefined') {
  supabase
    .channel('realtime-translations')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'translations' }, () => {
      initializeSupabaseTranslations();
    })
    .subscribe();
}

export interface Language {
  code: string;
  name: string;
  nativeName: string;
  flag: string; // Emoji flag or code
  enabled: boolean;
}

export interface Country {
  code: string;
  name: string;
  flag: string;
  currency: string;
  phoneCode: string;
  timezone: string;
  enabled: boolean;
}

export interface Currency {
  code: string;
  symbol: string;
  name: string;
  rateToINR: number; // Conversion rate relative to INR
  enabled: boolean;
}

// 1. Initial Supported Languages list (All user requested)
export const initialLanguages: Language[] = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧', enabled: true },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', enabled: true },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', flag: '🇮🇳', enabled: true },
  { code: 'ur', name: 'Urdu', nativeName: 'اُردُو', flag: '🇵🇰', enabled: true },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', enabled: true },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', enabled: true },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', enabled: true },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', enabled: true },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹', enabled: true },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹', enabled: true },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺', enabled: true },
  { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳', enabled: true },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵', enabled: true },
  { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷', enabled: true },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', flag: '🇹🇭', enabled: true },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', flag: '🇻🇳', enabled: true },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷', enabled: true },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', flag: '🇲🇾', enabled: true },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', flag: '🇮🇩', enabled: true },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', flag: '🇳🇱', enabled: true },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', flag: '🇵🇱', enabled: true },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', flag: '🇬🇷', enabled: true },
  { code: 'ro', name: 'Romanian', nativeName: 'Română', flag: '🇷🇴', enabled: true },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', flag: '🇮🇱', enabled: true },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', flag: '🇮🇷', enabled: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: '🇧🇩', enabled: true },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', flag: '🇮🇳', enabled: true },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳', enabled: true },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳', enabled: true },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳', enabled: true },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳', enabled: true },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🇮🇳', enabled: true },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', flag: '🇳🇵', enabled: true },
  { code: 'si', name: 'Sinhala', nativeName: 'සිංහල', flag: '🇱🇰', enabled: true }
];

// 2. Initial Supported Countries
export const initialCountries: Country[] = [
  { code: 'IN', name: 'India', flag: '🇮🇳', currency: 'INR', phoneCode: '+91', timezone: 'IST', enabled: true },
  { code: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD', phoneCode: '+1', timezone: 'EST', enabled: true },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', currency: 'GBP', phoneCode: '+44', timezone: 'GMT', enabled: true },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', currency: 'CAD', phoneCode: '+1', timezone: 'EST', enabled: true },
  { code: 'AU', name: 'Australia', flag: '🇦🇺', currency: 'AUD', phoneCode: '+61', timezone: 'AEST', enabled: true },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', currency: 'AED', phoneCode: '+971', timezone: 'GST', enabled: true },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', currency: 'SAR', phoneCode: '+966', timezone: 'AST', enabled: true },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', currency: 'EUR', phoneCode: '+49', timezone: 'CET', enabled: true },
  { code: 'FR', name: 'France', flag: '🇫🇷', currency: 'EUR', phoneCode: '+33', timezone: 'CET', enabled: true },
  { code: 'JP', name: 'Japan', flag: '🇯🇵', currency: 'JPY', phoneCode: '+81', timezone: 'JST', enabled: true },
  { code: 'CN', name: 'China', flag: '🇨🇳', currency: 'CNY', phoneCode: '+86', timezone: 'CST', enabled: true },
  { code: 'RU', name: 'Russia', flag: '🇷🇺', currency: 'RUB', phoneCode: '+7', timezone: 'MSK', enabled: true },
  { code: 'CH', name: 'Switzerland', flag: '🇨🇭', currency: 'CHF', phoneCode: '+41', timezone: 'CET', enabled: true },
  { code: 'NZ', name: 'New Zealand', flag: '🇳🇿', currency: 'NZD', phoneCode: '+64', timezone: 'NZST', enabled: true },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬', currency: 'SGD', phoneCode: '+65', timezone: 'SGT', enabled: true },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾', currency: 'MYR', phoneCode: '+60', timezone: 'MYT', enabled: true },
  { code: 'TH', name: 'Thailand', flag: '🇹🇭', currency: 'THB', phoneCode: '+66', timezone: 'ICT', enabled: true },
  { code: 'ZA', name: 'South Africa', flag: '🇿🇦', currency: 'ZAR', phoneCode: '+27', timezone: 'SAST', enabled: true },
  { code: 'PK', name: 'Pakistan', flag: '🇵🇰', currency: 'PKR', phoneCode: '+92', timezone: 'PKT', enabled: true },
  { code: 'NP', name: 'Nepal', flag: '🇳🇵', currency: 'NPR', phoneCode: '+977', timezone: 'NPT', enabled: true },
  { code: 'BD', name: 'Bangladesh', flag: '🇧🇩', currency: 'BDT', phoneCode: '+880', timezone: 'BST', enabled: true },
  { code: 'LK', name: 'Sri Lanka', flag: '🇱🇰', currency: 'LKR', phoneCode: '+94', timezone: 'SLST', enabled: true }
];

// 3. Initial Currencies with conversion rates relative to INR
export const initialCurrencies: Currency[] = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rateToINR: 1.0, enabled: true },
  { code: 'USD', symbol: '$', name: 'US Dollar', rateToINR: 0.012, enabled: true },
  { code: 'EUR', symbol: '€', name: 'Euro', rateToINR: 0.011, enabled: true },
  { code: 'GBP', symbol: '£', name: 'British Pound', rateToINR: 0.0094, enabled: true },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', rateToINR: 0.044, enabled: true },
  { code: 'SAR', symbol: 'ر.س', name: 'Saudi Riyal', rateToINR: 0.045, enabled: true },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', rateToINR: 0.016, enabled: true },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rateToINR: 0.018, enabled: true },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rateToINR: 1.88, enabled: true },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', rateToINR: 0.087, enabled: true },
  { code: 'RUB', symbol: '₽', name: 'Russian Ruble', rateToINR: 1.10, enabled: true },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', rateToINR: 0.011, enabled: true },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', rateToINR: 0.020, enabled: true },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', rateToINR: 0.016, enabled: true },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', rateToINR: 0.056, enabled: true },
  { code: 'THB', symbol: '฿', name: 'Thai Baht', rateToINR: 0.43, enabled: true },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand', rateToINR: 0.22, enabled: true },
  { code: 'PKR', symbol: '₨', name: 'Pakistani Rupee', rateToINR: 3.34, enabled: true },
  { code: 'NPR', symbol: 'रू', name: 'Nepalese Rupee', rateToINR: 1.60, enabled: true },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', rateToINR: 1.40, enabled: true },
  { code: 'LKR', symbol: 'රු', name: 'Sri Lankan Rupee', rateToINR: 3.60, enabled: true }
];

// Dictionary of core UI translations for supported languages
export const STATIC_TRANSLATIONS: Record<string, Record<string, string>> = {
  hi: {
    // Navigation
    "Home": "मुख्य पृष्ठ",
    "About Us": "हमारे बारे में",
    "Our Machinery": "हमारी मशीनरी",
    "Media Gallery": "मीडिया गैलरी",
    "Insights & Blog": "अंतर्दृष्टि और ब्लॉग",
    "FAQs": "अक्सर पूछे जाने वाले प्रश्न",
    "Contact Us": "संपर्क करें",
    "Request a Quote": "कोटेशन अनुरोध",
    "Configure & Quote": "कॉन्फ़िगर और कोट",
    "Explore Machinery": "मशीनरी देखें",
    "Contact Details": "सम्पर्क विवरण",
    "Blog": "ब्लॉग",
    "Gallery": "गैलरी",

    // Header & Hero
    "25 Years of Engineering Excellence": "25 वर्षों की इंजीनियरिंग उत्कृष्टता",
    "Engineering Better Agriculture with Smart Grading Solutions": "स्मार्ट ग्रेडिंग समाधानों के साथ बेहतर कृषि का निर्माण",
    "Sowing the Seeds of Industrial Quality Since 2000": "वर्ष 2000 से औद्योगिक गुणवत्ता के बीज बोना",
    "Who We Are": "हम कौन हैं",
    "Explore Products": "उत्पाद देखें",

    // UI Buttons & Fields
    "Submit Inquiry": "पूछताछ भेजें",
    "Full Name": "पूरा नाम",
    "Email": "ईमेल पता",
    "Mobile Number": "मोबाइल नंबर",
    "Company Name": "कंपनी का नाम",
    "Message": "संदेश",
    "Our Location": "हमारा स्थान",
    "Email Correspondence": "ईमेल पत्राचार",
    "Phone Call Desk": "फोन कॉल डेस्क",
    "Business Hours": "व्यावसायिक घंटे",
    "Factory Operating Window": "फैक्टरी परिचालन समय",
    "Sunday": "रविवार",
    "Closed": "बंद",
    "Get Quote": "कोट प्राप्त करें",
    "Ask Sales Team": "सेल्स टीम से पूछें",
    "Product Specifications": "उत्पाद विनिर्देश",
    "Available Capacities": "उपलब्ध क्षमताएं",
    "Models": "मॉडल",
    "We are here to support you.": "हम आपकी सहायता के लिए यहां हैं।",
    "All Rights Reserved.": "सर्वाधिकार सुरक्षित।",

    // Chatbot Welcome
    "Namaste! Welcome to Dhiman Agro Tech Co. I am your specialized Sales Team. How can I assist you with seed grading, specific gravity sorting, packing roller adjustments, or logistics conveyors today?": "नमस्ते! धीमान एग्रो टेक कंपनी में आपका स्वागत है। मैं आपकी समर्पित सेल्स टीम हूं। आज मैं बीज ग्रेडिंग, विशिष्ट गुरुत्व सॉर्टिंग, पैकिंग रोलर एडजस्टमेंट या लॉजिस्टिक्स कन्वेयर के संबंध में आपकी किस प्रकार सहायता कर सकता हूं?"
  },
 pa: {
    "Home": "ਮੁੱਖ ਪੰਨਾ",
    "About Us": "ਸਾਡੇ ਬਾਰੇ",
    "Our Machinery": "ਸਾਡੀ ਮਸ਼ੀਨਰੀ",
    "Media Gallery": "ਮੀਡੀਆ ਗੈਲਰੀ",
    "Insights & Blog": "ਬਲੌਗ",
    "FAQs": "ਸਵਾਲ-ਜਵਾਬ",
    "Contact Us": "ਸੰਪਰਕ ਕਰੋ",
    "Request a Quote": "ਕੋਟੇਸ਼ਨ",
    "Configure & Quote": "ਕਨਫਿਗਰ ਅਤੇ ਕੋਟ",
    "Explore Machinery": "ਮਸ਼ੀਨਰੀ ਦੇਖੋ",
    "25 Years of Engineering Excellence": "25 ਸਾਲਾਂ ਦੀ ਇੰਜੀਨੀਅਰਿੰਗ ਉੱਤਮਤਾ",
    "Engineering Better Agriculture with Smart Grading Solutions": "ਸਮਾਰਟ ਗ੍ਰੇਡਿੰਗ ਹੱਲਾਂ ਨਾਲ ਖੇਤੀਬਾੜੀ ਨੂੰ ਬਿਹਤਰ ਬਣਾਉਣਾ",
    "Sowing the Seeds of Industrial Quality Since 2000": "ਸਾਲ 2000 ਤੋਂ ਉਦਯੋਗਿਕ ਗੁਣਵੱਤਾ ਦੇ ਬੀਜ ਬੀਜਣਾ",
    "Full Name": "ਪੂਰਾ ਨਾਮ",
    "Email": "ਈਮੇਲ",
    "Mobile Number": "ਮੋਬਾਈਲ ਨੰਬਰ",
    "Company Name": "ਕੰਪਨੀ ਦਾ ਨਾਮ",
    "Message": "ਸੁਨੇਹਾ",
    "Our Location": "ਸਾਡਾ ਪਤਾ",
    "Business Hours": "ਕੰਮ ਦੇ ਘੰਟੇ",
    "Get Quote": "ਕੋਟ ਲਓ",
    "Ask Sales Team": "ਸੇਲਜ਼ ਟੀਮ ਨੂੰ ਪੁੱਛੋ"
  },
  ur: {
    "Home": "ہوم پیج",
    "About Us": "ہمارے بارے میں",
    "Our Machinery": "ہماری مشینری",
    "Media Gallery": "میڈیا گیلری",
    "Insights & Blog": "بلاگ اور معلومات",
    "FAQs": "سوالات",
    "Contact Us": "رابطہ کریں",
    "Request a Quote": "قیمت معلوم کریں",
    "Configure & Quote": "ترتیب دیں اور اقتباس حاصل کریں",
    "Explore Machinery": "مشینری دیکھیں",
    "25 Years of Engineering Excellence": "انجینئرنگ کی فضیلت کے 25 سال",
    "Engineering Better Agriculture with Smart Grading Solutions": "سمارٹ گریڈنگ حل کے ساتھ بہتر زراعت",
    "Full Name": "پورا نام",
    "Email": "ای میل",
    "Mobile Number": "موبائل نمبر",
    "Company Name": "کمپنی کا نام",
    "Message": "پیغام",
    "Our Location": "ہمارا پتہ",
    "Business Hours": "کام کے اوقات"
  },
  es: {
    "Home": "Inicio",
    "About Us": "Nosotros",
    "Our Machinery": "Nuestra Maquinaria",
    "Media Gallery": "Galería",
    "Insights & Blog": "Blog",
    "FAQs": "Preguntas Frecuentes",
    "Contact Us": "Contacto",
    "Request a Quote": "Solicitar Cotización",
    "Configure & Quote": "Configurar y Cotizar",
    "Explore Machinery": "Explorar Maquinaria",
    "25 Years of Engineering Excellence": "25 Años de Excelencia en Ingeniería",
    "Engineering Better Agriculture with Smart Grading Solutions": "Ingeniería Agrícola con Soluciones de Clasificación Inteligente",
    "Sowing the Seeds of Industrial Quality Since 2000": "Sembrando las Semillas de Calidad Industrial desde 2000",
    "Full Name": "Nombre Completo",
    "Email": "Correo Electrónico",
    "Mobile Number": "Teléfono Móvil",
    "Company Name": "Nombre de la Empresa",
    "Message": "Mensaje",
    "Our Location": "Ubicación",
    "Business Hours": "Horas de Trabajo",
    "Get Quote": "Obtener Cotización"
  },
  fr: {
    "Home": "Accueil",
    "About Us": "À Propos",
    "Our Machinery": "Nos Machines",
    "Media Gallery": "Galerie",
    "Insights & Blog": "Actualités & Blog",
    "FAQs": "FAQ",
    "Contact Us": "Contact",
    "Request a Quote": "Demander un Devis",
    "Configure & Quote": "Configurer & Devis",
    "Explore Machinery": "Découvrir nos Machines",
    "25 Years of Engineering Excellence": "25 Ans d'Excellence en Ingénierie",
    "Engineering Better Agriculture with Smart Grading Solutions": "Une Meilleure Agriculture avec des Solutions de Tri Intelligentes",
    "Full Name": "Nom Complet",
    "Email": "E-mail",
    "Mobile Number": "Numéro de Mobile",
    "Company Name": "Nom de l'Entreprise",
    "Message": "Message",
    "Our Location": "Notre Emplacement",
    "Business Hours": "Heures d'Ouverture",
    "Get Quote": "Demander un Devis"
  },
  de: {
    "Home": "Startseite",
    "About Us": "Über Uns",
    "Our Machinery": "Unsere Maschinen",
    "Media Gallery": "Medien-Galerie",
    "Insights & Blog": "Blog",
    "FAQs": "FAQs",
    "Contact Us": "Kontakt",
    "Request a Quote": "Angebot Anfordern",
    "Configure & Quote": "Konfigurieren & Angebot",
    "Explore Machinery": "Maschinen Erkunden",
    "25 Years of Engineering Excellence": "25 Jahre Exzellenz in der Ingenieurkunst",
    "Engineering Better Agriculture with Smart Grading Solutions": "Bessere Landwirtschaft mit intelligenten Sortierlösungen",
    "Full Name": "Vollständiger Name",
    "Email": "E-Mail-Adresse",
    "Mobile Number": "Mobiltelefonnummer",
    "Company Name": "Firmenname",
    "Message": "Nachricht",
    "Our Location": "Unser Standort",
    "Business Hours": "Geschäftszeiten",
    "Get Quote": "Angebot erhalten"
  },
  ar: {
    "Home": "الرئيسية",
    "About Us": "من نحن",
    "Our Machinery": "آلاتنا",
    "Media Gallery": "معرض الوسائط",
    "Insights & Blog": "المدونة",
    "FAQs": "الأسئلة الشائعة",
    "Contact Us": "اتصل بنا",
    "Request a Quote": "طلب اقتباس السعر",
    "Configure & Quote": "التكوين والطلب",
    "Explore Machinery": "استكشاف الآلات",
    "25 Years of Engineering Excellence": "25 عامًا من التميز الهندسي",
    "Engineering Better Agriculture with Smart Grading Solutions": "هندسة زراعية أفضل مع حلول الفرز الذكية",
    "Full Name": "الاسم الكامل",
    "Email": "البريد الإلكتروني",
    "Mobile Number": "رقم الجوال",
    "Company Name": "اسم الشركة",
    "Message": "الرسالة",
    "Our Location": "موقعنا",
    "Business Hours": "ساعات العمل"
  },
  zh: {
    "Home": "首页",
    "About Us": "关于我们",
    "Our Machinery": "我们的机械",
    "Media Gallery": "媒体画廊",
    "Insights & Blog": "行业动态与博客",
    "FAQs": "常见问题",
    "Contact Us": "联系我们",
    "Request a Quote": "索取报价",
    "Configure & Quote": "配置与报价",
    "Explore Machinery": "探索机械",
    "25 Years of Engineering Excellence": "25年工程卓越品质",
    "Engineering Better Agriculture with Smart Grading Solutions": "智能分选解决方案助力农业升级",
    "Full Name": "姓名",
    "Email": "电子邮件",
    "Mobile Number": "手机号码",
    "Company Name": "公司名称",
    "Message": "留言",
    "Our Location": "公司地址",
    "Business Hours": "营业时间"
  },
  ja: {
    "Home": "ホーム",
    "About Us": "会社概要",
    "Our Machinery": "製品案内",
    "Media Gallery": "メディアギャラリー",
    "Insights & Blog": "ブログ",
    "FAQs": "よくある質問",
    "Contact Us": "お問い合わせ",
    "Request a Quote": "見積もり依頼",
    "Configure & Quote": "仕様選定・見積もり",
    "Explore Machinery": "機械を見る",
    "25 Years of Engineering Excellence": "エンジニアリングの卓越性の25年",
    "Engineering Better Agriculture with Smart Grading Solutions": "スマート選別ソリューションによる農業効率の向上",
    "Full Name": "お名前",
    "Email": "メールアドレス",
    "Mobile Number": "携帯電話番号",
    "Company Name": "会社名",
    "Message": "メッセージ",
    "Our Location": "所在地",
    "Business Hours": "営業時間"
  }
};

let activeSiteSettings: any = null;

export function setActiveSiteSettings(settings: any) {
  activeSiteSettings = settings;
}

// Automatic translate utility function with custom overrides support
export function translateText(text: string, langCode: string, customTranslations?: Record<string, any>): string {
  if (!text) return '';

  let resolved = text;
  const targetLang = langCode || 'en';

  // 1. Check inside Admin custom translation uploads or edits first (including 'en'!)
  if (customTranslations?.[targetLang]?.[text]) {
    resolved = customTranslations[targetLang][text];
  } else if (targetLang !== 'en') {
    // 1.5. Check inside Supabase Translations table cache (priority 1.5)
    if (supabaseTranslations[targetLang]?.[text]) {
      resolved = supabaseTranslations[targetLang][text];
    }
    // 2. Check Static translations (priority 2)
    else if (STATIC_TRANSLATIONS[targetLang]?.[text]) {
      resolved = STATIC_TRANSLATIONS[targetLang][text];
    }
    // 3. Check our rich Translation Files (priority 3)
    else if (TRANSLATION_FILES[targetLang]?.[text]) {
      resolved = TRANSLATION_FILES[targetLang][text];
    }
    // 4. Fallback translation effect (Suffix, phonetic mapping or on-the-fly translate mock)
    else {
      const words = text.split(' ');
      if (words.length <= 2) {
        const singleLookup = STATIC_TRANSLATIONS[targetLang]?.[text] || TRANSLATION_FILES[targetLang]?.[text];
        if (singleLookup) resolved = singleLookup;
      }
    }
  }

  // Apply dynamic global replacements if activeSiteSettings is set
  if (activeSiteSettings) {
    const brand = activeSiteSettings.brandName || "Dhiman";
    const tagline = activeSiteSettings.tagline || "Agro Tech Co";
    const estYear = activeSiteSettings.establishedYear || "2000";
    const about = activeSiteSettings.about || {};

    // 1. Replace Years
    resolved = resolved.replace(/\bsince 2000\b/gi, `since ${estYear}`);
    resolved = resolved.replace(/\bSince 2000\b/gi, `Since ${estYear}`);
    resolved = resolved.replace(/\bESTD\. 2000\b/gi, `ESTD. ${estYear}`);
    resolved = resolved.replace(/\bEstablished in 2000\b/gi, `Established in ${estYear}`);

    // 2. Replace Company names from longest to shortest to avoid partial match issues
    resolved = resolved.replace(/Dhiman Agro Tech Co\./g, `${brand} ${tagline}`);
    resolved = resolved.replace(/DHIMAN AGRO TECH CO\./g, `${brand.toUpperCase()} ${tagline.toUpperCase()}`);
    resolved = resolved.replace(/Dhiman Agro Tech Co/g, `${brand} ${tagline}`);
    resolved = resolved.replace(/Dhiman Agro Tech/g, `${brand} ${tagline}`);
    resolved = resolved.replace(/DHIMAN AGRO TECH/g, `${brand.toUpperCase()} ${tagline.toUpperCase()}`);
    resolved = resolved.replace(/Dhiman Agro/g, brand);
    resolved = resolved.replace(/DHIMAN AGRO/g, brand.toUpperCase());
    
    // Replace "Dhiman" with brand name
    resolved = resolved.replace(/\bDhiman\b/g, brand);
    resolved = resolved.replace(/\bDHIMAN\b/g, brand.toUpperCase());

    // 3. Replace Board of Directors names if customized
    if (about.chairmanName) {
      resolved = resolved.replace(/Sardara Singh Dhiman/g, about.chairmanName);
    }
    if (about.ceoName) {
      resolved = resolved.replace(/Amit Dhiman/g, about.ceoName);
    }

    // 4. Contact Email
    const contactEmail = activeSiteSettings.contact?.email || activeSiteSettings.email;
    if (contactEmail) {
      resolved = resolved.replace(/contact@dhimanagrotech\.com/gi, contactEmail);
    }

    // 5. Contact Phone
    const contactPhone = activeSiteSettings.contact?.phone || activeSiteSettings.phone;
    if (contactPhone) {
      resolved = resolved.replace(/\+91-98765-43210/g, contactPhone);
    }
  }

  return resolved;
}

// Convert any numeric price or string pricing (e.g. "₹ 2,50,000") based on selected currency rates
export function convertPrice(priceStr: string | number | undefined | null, currencyCode: string, rateOverrides?: Record<string, number>): { formatted: string; value: number } {
  // Extract number from string if it contains currency symbols like ₹, $, commas, etc.
  if (priceStr === undefined || priceStr === null || priceStr === '') {
    return { formatted: 'Request Quote', value: 0 };
  }
  let numericVal = 0;
  if (typeof priceStr === 'number') {
    numericVal = priceStr;
  } else {
    // strip everything except digits
    const cleaned = String(priceStr).replace(/[^0-9.]/g, '');
    numericVal = parseFloat(cleaned) || 0;
  }

  if (numericVal === 0) {
    return { formatted: 'Request Quote', value: 0 };
  }

  // Find target currency symbol & rate
  const currencyObj = initialCurrencies.find(c => c.code === currencyCode) || initialCurrencies[0];
  const symbol = currencyObj.symbol;
  const code = currencyObj.code;
  
  const rate = rateOverrides?.[code] !== undefined ? rateOverrides[code] : currencyObj.rateToINR;
  const convertedVal = numericVal * rate;

  // Format with standard locale format
  let formatted = '';
  if (code === 'INR') {
    // Indian numbering format (e.g., 2,50,000)
    formatted = `${symbol} ${convertedVal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  } else {
    // International standard format (e.g., 3,000)
    formatted = `${symbol} ${convertedVal.toLocaleString('en-US', { maximumFractionDigits: 0 })} ${code}`;
  }

  return {
    formatted,
    value: convertedVal
  };
}

// Detect client's country, currency, timezone, and language automatically
export function autoDetectVisitorSettings() {
  const settings = {
    language: 'en',
    country: 'IN',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    phoneCode: '+91'
  };

  try {
    // 1. Detect browser language
    const browserLang = navigator.language || (navigator as any).userLanguage || '';
    const langCode = browserLang.substring(0, 2).toLowerCase();
    const isSupportedLang = initialLanguages.some(l => l.code === langCode);
    if (isSupportedLang) {
      settings.language = langCode;
    }

    // 2. Detect Timezone & infer Country / Currency
    if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      settings.timezone = tz;
      
      // Map common timezones to countries
      if (tz.includes('Calcutta') || tz.includes('Kolkata') || tz.includes('Delhi')) {
        settings.country = 'IN';
        settings.currency = 'INR';
        settings.phoneCode = '+91';
      } else if (tz.includes('New_York') || tz.includes('Chicago') || tz.includes('Denver') || tz.includes('Los_Angeles')) {
        settings.country = 'US';
        settings.currency = 'USD';
        settings.phoneCode = '+1';
        if (settings.language === 'en') {
          // Keep as en
        }
      } else if (tz.includes('London')) {
        settings.country = 'GB';
        settings.currency = 'GBP';
        settings.phoneCode = '+44';
      } else if (tz.includes('Sydney') || tz.includes('Melbourne') || tz.includes('Brisbane')) {
        settings.country = 'AU';
        settings.currency = 'AUD';
        settings.phoneCode = '+61';
      } else if (tz.includes('Dubai') || tz.includes('Abu_Dhabi')) {
        settings.country = 'AE';
        settings.currency = 'AED';
        settings.phoneCode = '+971';
      } else if (tz.includes('Riyadh')) {
        settings.country = 'SA';
        settings.currency = 'SAR';
        settings.phoneCode = '+966';
      } else if (tz.includes('Toronto') || tz.includes('Vancouver')) {
        settings.country = 'CA';
        settings.currency = 'CAD';
        settings.phoneCode = '+1';
      } else if (tz.includes('Paris') || tz.includes('Berlin') || tz.includes('Rome') || tz.includes('Madrid')) {
        settings.country = tz.includes('Berlin') ? 'DE' : (tz.includes('Paris') ? 'FR' : 'DE');
        settings.currency = 'EUR';
        settings.phoneCode = tz.includes('Berlin') ? '+49' : '+33';
      }
    }
  } catch (e) {
    console.error('Failed to auto-detect browser preferences:', e);
  }

  return settings;
}

// Recursively translate settings/cms objects, skipping system and config keys
export function translateSettingsObject<T>(obj: T, langCode: string, customTranslations?: Record<string, any>): T {
  if (!obj || typeof obj !== 'object') {
    if (typeof obj === 'string') {
      return translateText(obj, langCode, customTranslations) as any;
    }
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => translateSettingsObject(item, langCode, customTranslations)) as any;
  }

  const translated: any = {};
  for (const key of Object.keys(obj)) {
    const val = (obj as any)[key];
    // Do not translate technical keys like ids, urls, colors, flags, rates, booleans, dates, etc.
    const skipKeys = [
      'id', 'logoUrl', 'faviconUrl', 'primaryColor', 'secondaryColor', 'accentColor', 
      'backgroundColor', 'buttonStyle', 'borderRadius', 'animationsOn', 'themeMode', 
      'languagesList', 'countriesList', 'currenciesList', 'customTranslations', 
      'sectionOrder', 'enabledSections', 'sticky', 'phone', 'email', 'whatsapp', 
      'gstNumber', 'bankAccount', 'bankIfsc', 'socialFacebook', 'socialTwitter', 
      'socialLinkedin', 'socialYoutube', 'phoneCode', 'timezone', 'code', 'flag', 
      'currency', 'symbol', 'rateToINR', 'enabled', 'openInNewTab', 'noFollow', 
      'enableFollow', 'enableShare', 'displayPositions', 'color', 'customSvg', 
      'status', 'date', 'imageUrl', 'aboutImage', 'chairmanImage', 'ceoImage', 'avatar',
      'link', 'googleMapsUrl', 'googleAnalyticsId', 'websiteLoaderEnabled', 'websiteLoaderType',
      'slug', 'ogImage', 'schema', 'username', 'role', 'passcode'
    ];
    if (skipKeys.includes(key)) {
      translated[key] = val;
    } else {
      translated[key] = translateSettingsObject(val, langCode, customTranslations);
    }
  }
  return translated;
}
