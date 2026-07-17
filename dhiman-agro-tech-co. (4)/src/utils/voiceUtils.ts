/**
 * Global locale mapping for all supported languages on the platform to ensure 
 * correct speech recognition (listening) and speech synthesis (speaking) accents.
 */
export const languageSpeechLocaleMap: Record<string, string> = {
  en: 'en-US',
  hi: 'hi-IN',
  pa: 'pa-IN',
  ur: 'ur-PK',
  ar: 'ar-SA',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  it: 'it-IT',
  pt: 'pt-PT',
  ru: 'ru-RU',
  zh: 'zh-CN',
  ja: 'ja-JP',
  ko: 'ko-KR',
  th: 'th-TH',
  vi: 'vi-VN',
  tr: 'tr-TR',
  ms: 'ms-MY',
  id: 'id-ID',
  nl: 'nl-NL',
  pl: 'pl-PL',
  el: 'el-GR',
  ro: 'ro-RO',
  he: 'he-IL',
  fa: 'fa-IR',
  bn: 'bn-IN',
  gu: 'gu-IN',
  mr: 'mr-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  ne: 'ne-NP',
  si: 'si-LK'
};

/**
 * Helper to find the best native Voice for SpeechSynthesis based on language and gender settings.
 */
export function getNativeVoice(
  voices: SpeechSynthesisVoice[],
  languageCode: string,
  gender: 'male' | 'female' = 'female'
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  // Normalize target language, e.g. "hi", "en", "pa"
  const targetLang = languageCode.toLowerCase().split('-')[0];

  // 1. Filter voices matching the language code
  const langVoices = voices.filter(v => {
    const vLang = v.lang.toLowerCase().replace('_', '-');
    return vLang === targetLang || vLang.startsWith(targetLang + '-');
  });

  if (langVoices.length === 0) {
    // If no voice for target language, fallback to voices containing the language in their code
    const fallbackLangVoices = voices.filter(v => 
      v.lang.toLowerCase().includes(targetLang)
    );
    if (fallbackLangVoices.length > 0) {
      return fallbackLangVoices[0];
    }
    return null;
  }

  // Keywords to detect gender
  const femaleKeywords = [
    'female', 'woman', 'girl', 'samantha', 'zira', 'kalpana', 'heera', 'swara', 
    'hazel', 'moira', 'tessa', 'susan', 'karen', 'veena', 'priya', 'neerja', 'swara'
  ];
  const maleKeywords = [
    'male', 'man', 'boy', 'david', 'george', 'ravi', 'hemant', 'daniel', 
    'mark', 'richard', 'ryan', 'harish', 'ravi', 'microsoft david', 'microsoft ryan'
  ];

  // 2. Score voices to choose the highest-quality voice with matched gender
  const scoredVoices = langVoices.map(voice => {
    const nameLower = voice.name.toLowerCase();
    let score = 0;

    // Google/Microsoft/Apple natural/premium voices sound much less robotic, give them extra priority
    if (nameLower.includes('google') || nameLower.includes('natural') || nameLower.includes('premium') || nameLower.includes('neural')) {
      score += 15;
    }

    if (gender === 'female') {
      const matchesFemale = femaleKeywords.some(kw => nameLower.includes(kw));
      const matchesMale = maleKeywords.some(kw => nameLower.includes(kw));
      if (matchesFemale) {
        score += 30;
      } else if (matchesMale) {
        score -= 30;
      } else {
        // Neutral default
        score += 5;
      }
    } else {
      const matchesMale = maleKeywords.some(kw => nameLower.includes(kw));
      const matchesFemale = femaleKeywords.some(kw => nameLower.includes(kw));
      if (matchesMale) {
        score += 30;
      } else if (matchesFemale) {
        score -= 30;
      } else {
        score += 5;
      }
    }

    // Give slight preference to voices native to the actual subcontinent locale if it matches perfectly
    // e.g. for Hindi (hi) prefer "hi-IN" over just "hi"
    if (voice.lang.toLowerCase() === `${targetLang}-${targetLang === 'hi' ? 'in' : targetLang === 'en' ? 'us' : ''}`) {
      score += 5;
    }

    return { voice, score };
  });

  // Sort descending by score
  scoredVoices.sort((a, b) => b.score - a.score);

  return scoredVoices[0]?.voice || null;
}

/**
 * Standard test text for each language to ensure beautiful preview functionality.
 */
export function getTestSpeechText(lang: string, brandName: string = "Dhiman Agro Tech"): string {
  const target = lang.toLowerCase().split('-')[0];
  switch (target) {
    case 'hi':
      return `नमस्ते, धीमान एग्रो टेक में आपका स्वागत है। हम उच्च गुणवत्ता वाले कृषि उत्पाद बनाते हैं।`;
    case 'pa':
      return `ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ, ਧੀਮਾਨ ਐਗਰੋ ਟੈਕ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ।`;
    case 'ur':
      return `خوش آمدید، دھیمان ایگرو ٹیک में آپ کا خیر مقدم ہے۔`;
    case 'es':
      return `Hola, bienvenido a Dhiman Agro Tech. Ofrecemos maquinaria agrícola de alta calidad.`;
    case 'fr':
      return `Bonjour, bienvenue chez Dhiman Agro Tech. Nous concevons d'excellentes machines agricoles.`;
    case 'de':
      return `Hallo, willkommen bei Dhiman Agro Tech. Wir stellen hochwertige Agrarmaschinen her.`;
    case 'it':
      return `Ciao, benvenuto in Dhiman Agro Tech. Forniamo macchine agricole di alta qualità.`;
    case 'pt':
      return `Olá, bem-vindo à Dhiman Agro Tech.`;
    case 'zh':
      return `您好，欢迎来到 迪曼农业科技。我们提供高品质的农业机械。`;
    case 'ja':
      return `こんにちは、ディマン・アグロテックへようこそ。`;
    case 'ko':
      return `안녕하세요, 디만 아그로텍에 오신 것을 환영합니다.`;
    case 'ru':
      return `Здравствуйте, добро пожаловать в Dhiman Agro Tech.`;
    default:
      return `Hello, welcome to ${brandName}. We manufacture premium post-harvest sorting and grading machinery.`;
  }
}

/**
 * Automatically detects the language of a given text (supports Indian regional scripts, Hinglish, Punjabi-Latin, etc.)
 */
export function detectLanguageFromText(text: string): string {
  if (!text) return 'en';
  
  // 1. Check for Gurmukhi script (Punjabi)
  if (/[\u0A00-\u0A7F]/.test(text)) {
    return 'pa';
  }
  // 2. Check for Devanagari script (Hindi/Sanskrit)
  if (/[\u0900-\u097F]/.test(text)) {
    return 'hi';
  }
  // 3. Check for Arabic/Urdu script
  if (/[\u0600-\u06FF]/.test(text)) {
    return 'ur';
  }
  // 4. Check for Cyrillic (Russian)
  if (/[\u0400-\u04FF]/.test(text)) {
    return 'ru';
  }
  // 5. Check for Chinese characters
  if (/[\u4e00-\u9fa5]/.test(text)) {
    return 'zh';
  }
  // 6. Check for Japanese characters
  if (/[\u3040-\u309F\u30A0-\u30FF]/.test(text)) {
    return 'ja';
  }
  // 7. Check for Korean characters
  if (/[\uAC00-\uD7AF\u1100-\u11FF]/.test(text)) {
    return 'ko';
  }

  // 8. Hinglish / Punjabi in Latin script using keyword presence
  const lowerText = text.toLowerCase();
  
  const hindiLatinKeywords = [
    'bhai', 'shukriya', 'dhanyawad', 'aap', 'hai', 'mein', 'chahiye', 'milti', 
    'milega', 'batao', 'bataiye', 'hain', 'kya', 'kar', 'naam', 'kitna', 'kitni',
    'kaise', 'kab', 'kaha', 'kahan', 'meri', 'mera', 'apka', 'aapka', 'ki', 'ka', 'ko',
    'mujhe', 'chahie', 'chahiye', 'daam', 'price', 'kitne', 'kiya', 'gaya', 'hoga'
  ];
  const punjabiLatinKeywords = [
    'tusi', 'asi', 'dhanwad', 'vich', 'nu', 'da', 'di', 'de', 'te', 'ki', 'kiddan', 'chahida',
    'chahide', 'vadhia', 'galla', 'gal', 'krna', 'veere', 'paji', 'bhaji'
  ];

  let hindiCount = 0;
  let punjabiCount = 0;

  const words = lowerText.split(/\s+/);
  for (const word of words) {
    const cleanWord = word.replace(/[^a-z]/g, '');
    if (hindiLatinKeywords.includes(cleanWord)) hindiCount++;
    if (punjabiLatinKeywords.includes(cleanWord)) punjabiCount++;
  }

  if (punjabiCount > 0 && punjabiCount >= hindiCount) {
    return 'pa';
  }
  if (hindiCount > 0) {
    return 'hi';
  }

  return 'en';
}
