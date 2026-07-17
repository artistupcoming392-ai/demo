import { Product, BlogPost, FAQItem, SectionStyle, SocialAccount } from '../types';
import { initialProducts, initialBlogPosts, initialFAQs } from './blogData';
import { Language, Country, Currency, initialLanguages, initialCountries, initialCurrencies } from './translationEngine';

export interface CMSSettings {
  // General Design & Brand
  brandName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  establishedYear?: string;
  primaryColor: string; 
  secondaryColor: string; 
  accentColor: string; 
  backgroundColor: string; 
  fontFamily: string; 
  buttonStyle: 'rounded-xl' | 'rounded-lg' | 'rounded-full' | 'square';
  borderRadius: string; 
  animationsOn: boolean;
  themeMode: 'light' | 'dark';
  voiceChatEnabled?: boolean;
  voiceGender?: 'male' | 'female';
  voiceSpeed?: number;
  voicePitch?: number;
  voiceDefaultLanguage?: string;

  // Global Localization Lists
  languagesList?: Language[];
  countriesList?: Country[];
  currenciesList?: Currency[];
  customTranslations?: Record<string, Record<string, string>>;

  // Section configs for Rename, Style, Move etc
  sectionConfigs: Record<string, SectionStyle>;
  socialAccounts: SocialAccount[];


  // Section Visibility and Order
  sectionOrder: string[]; 
  enabledSections: Record<string, boolean>;

  brochures?: Array<{ id: string; title: string; category: string; description: string; language: string; fileSize: string; fileUrl: string; thumbnailUrl: string; lastUpdated: string }>;

  // Header settings
  header: {
    sticky: boolean;
    logoText: string;
    phone: string;
    email: string;
    ctaText: string;
    menuItems: Array<{ label: string; tab: string }>;
  };

  // Hero Section
  hero: {
    tag: string;
    heading: string;
    description: string;
    ctaPrimaryText: string;
    ctaPrimaryTab: string;
    ctaSecondaryText: string;
    ctaSecondaryTab: string;
    imageUrl: string;
    bullets: string[];
    worksTitle: string;
    worksSubtitle: string;
  };

  // About Section
  about: {
    heading: string;
    subheading: string;
    paragraph1: string;
    paragraph2: string;
    mission: string;
    vision: string;
    history: string;
    chairmanMessage: string;
    chairmanName: string;
    chairmanTitle: string;
    ceoMessage: string;
    ceoName: string;
    ceoTitle: string;
    aboutImage: string;
    chairmanImage: string;
    ceoImage: string;
  };

  // Factory / Manufacturing
  factory: {
    heading: string;
    subheading: string;
    steps: Array<{ title: string; desc: string }>;
    markets: Array<{ region: string; countries: string[] }>;
  };

  // Testimonials & Reviews
  testimonials: {
    heading: string;
    subheading: string;
    list: Array<{ name: string; role: string; text: string; rating: number; avatar: string }>;
  };

  // FAQ Section
  faq: {
    heading: string;
    subheading: string;
    list: FAQItem[];
  };

  // Contact details
  contact: {
    heading: string;
    subheading: string;
    phone: string;
    whatsapp: string;
    email: string;
    address: string;
    gstNumber: string;
    businessHours: string;
    fallbackText: string;
    bankName: string;
    bankAccount: string;
    bankIfsc: string;
    copyrightText: string;
    socialFacebook: string;
    socialTwitter: string;
    socialLinkedin: string;
    socialYoutube: string;
  };

  // Flat overrides used by AdminDashboard and CMS fields
  phone: string;
  email: string;
  address: string;
  whatsapp: string;
  businessHours: string;
  fallbackText: string;

  // Blog Page settings
  blog: {
    heading: string;
    subheading: string;
  };

  // Special pages & components
  cookiesBannerText: string;
  cookiesBannerEnabled: boolean;
  newsletterText: string;
  maintenanceMode: boolean;
  comingSoonMode: boolean;
  show404Page: boolean;

  // Website Polish & Global Overrides
  googleMapsUrl?: string;
  googleAnalyticsId?: string;
  websiteLoaderEnabled?: boolean;
  websiteLoaderType?: 'spinner' | 'pulse' | 'progress' | 'gear';
  announcementBar?: {
    enabled: boolean;
    text: string;
    link?: string;
    backgroundColor?: string;
    textColor?: string;
  };

  // SEO Page by Page
  seo: Record<string, {
    title: string;
    description: string;
    keywords: string;
    schema: string;
    slug: string;
    ogImage: string;
  }>;
  galleryVideoCoverUrl?: string;
  galleryVideoUrl?: string;
  tutorialVideos?: {
    hindiUrl?: string;
    englishUrl?: string;
    hindiType?: 'mp4' | 'youtube';
    englishType?: 'mp4' | 'youtube';
    hindiTitle?: string;
    englishTitle?: string;
  };
  guideVideos?: Record<string, {
    url?: string;
    type?: 'mp4' | 'youtube';
    title?: string;
  }>;
}

export const initialCmsSettings: CMSSettings = {
  brandName: "Dhiman",
  tagline: "Agro Tech Co",
  logoUrl: "/uploads/1784107999670-image.png",
  faviconUrl: "",
  establishedYear: "2000",
  galleryVideoCoverUrl: "/src/assets/images/dhiman_agro_hero_1783438096693.jpg",
  galleryVideoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
  primaryColor: "#0ad688", // Active Brand Theme Green
  secondaryColor: "#10b981", // Emerald 500
  accentColor: "#f59e0b", // Amber 500
  backgroundColor: "#f8fafc", // Slate 50
  fontFamily: "Inter",
  buttonStyle: "rounded-xl",
  borderRadius: "12px",
  animationsOn: true,
  themeMode: "light",
  voiceChatEnabled: true,
  voiceGender: "female",
  voiceSpeed: 1.0,
  voicePitch: 1.0,
  voiceDefaultLanguage: "en",

  // Initial Localization Preferences
  languagesList: initialLanguages,
  countriesList: initialCountries,
  currenciesList: initialCurrencies,
  customTranslations: {},

  brochures: [
    {
      id: "brochure-1",
      title: "Dhiman Corporate Profile 2026",
      category: "Company Profile",
      description: "An overview of Dhiman Agro Tech Co. manufacturing processes, infrastructure capabilities, quality standards and post-harvest expertise.",
      language: "English",
      fileSize: "4.8 MB",
      fileUrl: "https://pdfobject.com/pdf/sample.pdf",
      thumbnailUrl: "",
      lastUpdated: "2026-07-08"
    },
    {
      id: "brochure-2",
      title: "Seed Grading Machinery Catalogue",
      category: "Product Catalogs",
      description: "Detailed technical specifications, screen sizes, airflow systems and dimensional layouts for Dhiman fine seed grading and cleaning equipment.",
      language: "English",
      fileSize: "8.2 MB",
      fileUrl: "https://pdfobject.com/pdf/sample.pdf",
      thumbnailUrl: "",
      lastUpdated: "2026-07-06"
    },
    {
      id: "brochure-3",
      title: "Gravity Separator Series Technical Datasheet",
      category: "Technical Datasheets",
      description: "Sorting parameters, deck angles, fan RPM configurations, and power ratings for Dhiman high-precision deck gravity separators.",
      language: "English",
      fileSize: "2.1 MB",
      fileUrl: "https://pdfobject.com/pdf/sample.pdf",
      thumbnailUrl: "",
      lastUpdated: "2026-07-01"
    }
  ],

  googleMapsUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d13745.228581691384!2d76.81604555!3d30.3279185!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390fb64239846b0d%3A0x67db2368c74a362c!2sAmbala%20Cantt%2C%20Haryana!5e0!3m2!1sen!2sin!4v1783438100000!5m2!1sen!2sin",
  googleAnalyticsId: "G-XXXXXXXXXX",
  websiteLoaderEnabled: true,
  websiteLoaderType: "spinner",
  announcementBar: {
    enabled: true,
    text: "🔥 Check out our 2026 Aerodynamic Fine Seed Graders with 99.8% Sorting Purity! Request pricing ex-works.",
    link: "#",
    backgroundColor: "#059669",
    textColor: "#ffffff"
  },

  tutorialVideos: {
    hindiUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
    englishUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
    hindiType: "mp4",
    englishType: "mp4",
    hindiTitle: "Dhiman Seed Grader Demo (Hindi)",
    englishTitle: "Dhiman Seed Grader Demo (English)"
  },
  guideVideos: {
    hi: {
      url: "https://www.w3schools.com/html/mov_bbb.mp4",
      type: "mp4",
      title: "Website Guide (Hindi)"
    },
    en: {
      url: "https://www.w3schools.com/html/mov_bbb.mp4",
      type: "mp4",
      title: "Website Guide (English)"
    }
  },

  sectionOrder: ['hero', 'about', 'products', 'rfq', 'gallery', 'factory', 'testimonials', 'faq', 'contact', 'tutorial'],
  enabledSections: {
    hero: true,
    about: true,
    products: true,
    rfq: true,
    gallery: true,
    factory: true,
    testimonials: true,
    faq: true,
    contact: true,
    tutorial: true
  },

  header: {
    sticky: true,
    logoText: "Dhiman",
    phone: "+91-98765-43210",
    email: "contact@dhimanagrotech.com",
    ctaText: "Configure & Quote",
    menuItems: [
      { label: "Home", tab: "home" },
      { label: "About Us", tab: "about" },
      { label: "Our Machinery", tab: "products" },
      { label: "Media Gallery", tab: "gallery" },
      { label: "Resources", tab: "resources" },
      { label: "Insights & Blog", tab: "blog" },
      { label: "FAQs", tab: "faq" },
      { label: "Contact Us", tab: "contact" }
    ]
  },

  hero: {
    tag: "25 Years of Engineering Excellence",
    heading: "Engineering Better Agriculture with Smart Grading Solutions",
    description: "Since 2000, Dhiman Agro Tech Co. has been manufacturing high-quality agricultural processing machinery designed to improve productivity, accuracy, and profitability for farmers, seed plants, traders, exporters, and food industries.",
    ctaPrimaryText: "Explore Machinery",
    ctaPrimaryTab: "products",
    ctaSecondaryText: "Configure & Quote",
    ctaSecondaryTab: "products",
    imageUrl: "/src/assets/images/dhiman_agro_hero_1783438096693.jpg",
    bullets: [
      "Seed & Grain Cleaning",
      "Aerodynamic Gravity Separators",
      "Gentle Fruit Rollers",
      "Custom Material Handling"
    ],
    worksTitle: "Manufacturing Works",
    worksSubtitle: "State-of-the-Art Fabrication Plant, Ambala"
  },

  about: {
    heading: "Sowing the Seeds of Industrial Quality Since 2000",
    subheading: "Who We Are",
    paragraph1: "Headquartered in Ambala Cantt, Haryana, Dhiman Agro Tech Co. has spent over two and a half decades establishing itself as a premier innovator of customized post-harvest agricultural grading and material handling systems.",
    paragraph2: "We understand that every farm and seed plant operates under unique structural layouts, power profiles, and crop constraints. That is why we reject assembly-line rigidity, choosing to design and fabricate heavy-duty, highly customizable seed graders, gravity separators, fruit size sorting lines, and warehouse conveyors tailored to exact client physical parameters.",
    mission: "To deliver robust, high-precision engineering solutions that empower small farmers and massive enterprise mills alike to achieve 99.8% grain purity, reduce labor overhead, and maximize crop valuation.",
    vision: "To be the global benchmark for customer-focused post-harvest machinery, bridging the gap between innovative aerodynamic physics and mechanical durability.",
    history: "Founded in 2000 as a small mechanical assembly workshop, Dhiman Agro Tech has evolved into a state-of-the-art manufacturing plant covering 20,000 sq ft, fitted with high-precision CNC laser steel cutting bays and electrostatic powder-coating ovens, serving over 1,500 active customers across 15+ countries.",
    chairmanMessage: "Our engineering philosophy rests on structural honesty. We build machines with heavy-gauge carbon steels and top-tier industrial bearings so they run flawlessly through peak harvest cycles without downtime.",
    chairmanName: "Sardara Singh Dhiman",
    chairmanTitle: "Founding Chairman",
    ceoMessage: "We are bridging traditional agricultural resilience with digital-era precision, integrating smart PLC control interfaces and aerodynamic fluidization to help food packing companies meet export-grade parameters easily.",
    ceoName: "Amit Dhiman",
    ceoTitle: "Managing Director & CEO",
    aboutImage: "/src/assets/images/dhiman_agro_hero_1783438096693.jpg",
    chairmanImage: "https://picsum.photos/seed/chairman/400/500",
    ceoImage: "https://picsum.photos/seed/ceo/400/500"
  },

  factory: {
    heading: "A Glimpse Into Our Ambala Manufacturing Works",
    subheading: "Advanced Fabrication Process",
    steps: [
      { title: 'Design', desc: 'Custom CAD engineering based on specific client crop and warehouse spacing dimensions.' },
      { title: 'Material Selection', desc: 'Inspection of high-grade structural carbon steel, stainless steel, and food-grade silicone.' },
      { title: 'CNC Cutting', desc: 'Ultra-precise CNC laser cutting of steel plates for perfect structural alignment and assembly.' },
      { title: 'Fabrication', desc: 'Heavy-duty fabrication of chassis frames, fan ducts, screen decks, and intake hoppers.' },
      { title: 'Welding', desc: 'Double-seam robotic and manual welding by certified industrial fabricators for high strength.' },
      { title: 'Powder Coating', desc: 'Electrostatic powder baking at 200°C for scratch-resistant, heavy-duty anti-corrosive finishes.' },
      { title: 'Assembly', desc: 'Precise integration of balanced screens, bearing housings, multi-fan rotors, and electric panels.' },
      { title: 'Testing', desc: 'Four hours of no-load run followed by feed test using client seed samples to confirm sorting purity.' },
      { title: 'Packaging', desc: 'Lining machines with moisture-absorbing silica and wrapping in heavy-duty seaworthy export wooden crates.' },
      { title: 'Dispatch', desc: 'Safe container loading and dispatch tracking via port custom clearances to worldwide destinations.' }
    ],
    markets: [
      { region: 'Americas & Europe', countries: ['USA', 'Canada', 'United Kingdom', 'Germany', 'France', 'Italy', 'Netherlands', 'Poland'] },
      { region: 'Middle East', countries: ['UAE', 'Saudi Arabia', 'Qatar', 'Oman'] },
      { region: 'Asia Pacific', countries: ['Australia', 'New Zealand', 'Nepal', 'Bangladesh', 'Sri Lanka'] },
      { region: 'Africa', countries: ['South Africa', 'Kenya'] }
    ]
  },

  testimonials: {
    heading: "Trusted by Over 1,500 Farmers and Mills Globally",
    subheading: "Client Reviews",
    list: [
      {
        name: "Gurdev Singh Dhillon",
        role: "Director, Dhillon Certified Seeds (Punjab)",
        text: "Dhiman Agro Tech grader has been a game-changer for our certified wheat seed business. The seed germination uniformity we achieve has helped us secure the Punjab State Cooperative contract three years in a row.",
        rating: 5,
        avatar: "https://picsum.photos/seed/gurdev/100/100"
      },
      {
        name: "Marc Vandermeer",
        role: "Import Director, Organic Foods NV (Netherlands)",
        text: "Importing sesame cleaning machines from India was a logistical worry, but Dhiman's seaworthy wood packing, full export customs clearance coordination, and video manual support made it seamless. The gravity separator is running 24/7.",
        rating: 5,
        avatar: "https://picsum.photos/seed/marc/100/100"
      },
      {
        name: "Anil K. Bhat",
        role: "Owner, Bhat Apple Packing Cold-Store (Himachal Pradesh)",
        text: "Our apple packing house was bruising up to 15% of delicate apples on old slide-sorting boards. The soft silicone belt and stainless roller conveyor from Dhiman has cut damage to less than 1%. Highly recommended for fruit houses.",
        rating: 5,
        avatar: "https://picsum.photos/seed/anil/100/100"
      }
    ]
  },

  faq: {
    heading: "Frequently Answered Manufacturing Inquiries",
    subheading: "Support Desk",
    list: initialFAQs
  },

  contact: {
    heading: "Get a Customized Technical Configuration & Pricing Quote",
    subheading: "Connect with our Ambala Works",
    phone: "+91-98765-43210",
    whatsapp: "+91-98765-43210",
    email: "contact@dhimanagrotech.com",
    address: "Ambala Cantt, Haryana, 133001, India",
    gstNumber: "06AAAAA0000A1Z1",
    businessHours: "Monday - Saturday: 9:00 AM - 6:30 PM (IST)",
    fallbackText: "Thank you for your question. Our technical sales team has received your request and will contact you shortly.",
    bankName: "State Bank of India",
    bankAccount: "39876543210",
    bankIfsc: "SBIN0001234",
    copyrightText: "Dhiman Agro Tech Co. All Rights Reserved.",
    socialFacebook: "https://facebook.com/dhimanagrotech",
    socialTwitter: "https://twitter.com/dhimanagrotech",
    socialLinkedin: "https://linkedin.com/company/dhimanagrotech",
    socialYoutube: "https://youtube.com/dhimanagrotech"
  },

  blog: {
    heading: "Corporate Technical Insights & Agricultural Blog",
    subheading: "Latest Industry Publications"
  },

  cookiesBannerText: "We use cookies to optimize your browsing experience on our machinery catalog. By continuing, you agree to our terms.",
  cookiesBannerEnabled: true,
  newsletterText: "Subscribe to our technical bulletin for custom sieve specs, seasonal maintenance checkups, and exclusive pricing releases.",
  maintenanceMode: false,
  comingSoonMode: false,
  show404Page: false,

  phone: "+91-98765-43210",
  email: "contact@dhimanagrotech.com",
  address: "Ambala Cantt, Haryana, 133001, India",
  whatsapp: "+91-98765-43210",
  businessHours: "Monday - Saturday: 9:00 AM - 6:30 PM (IST)",
  fallbackText: "Thank you for your question. Our technical sales team has received your request and will contact you shortly.",

  seo: {
    home: {
      title: "Dhiman Agro Tech Co. | Leading Post-Harvest Machinery Manufacturers",
      description: "Since 2000, Dhiman Agro Tech has manufactured high-durability fine Seed Grader, Gravity Separator, Apple Size Grader, and Conveyors from Ambala.",
      keywords: "seed grader, gravity separator, agricultural machinery, apple grader, conveyors, ambala",
      schema: "",
      slug: "home",
      ogImage: ""
    },
    about: {
      title: "About Us | Dhiman Agro Tech Co. Ambala Cantt",
      description: "Discover our 25+ years of engineering heritage, manufacturing certified seed cleaning plants, gravity separators, and horticultural packaging lines.",
      keywords: "about dhiman agro, company history, sardara singh dhiman, manufacturing plant",
      schema: "",
      slug: "about-us",
      ogImage: ""
    },
    products: {
      title: "Agricultural Machinery Catalog | Dhiman Agro Tech Co.",
      description: "View our fully customizable seed grading machines, multi-fan gravity separators, apple sorting rollers, and inclined loading conveyors.",
      keywords: "machinery specifications, buy seed grader, gravity separator models, apple packing line",
      schema: "",
      slug: "machinery",
      ogImage: ""
    }
  },
  sectionConfigs: {
    hero: { id: 'hero', name: 'Hero Banner', customTitle: 'Engineering Better Agriculture', paddingTop: 'py-20', paddingBottom: 'py-20', backgroundColor: '#0a2433', textColor: '#ffffff', buttonColor: '#0ad688', borderRadius: 'rounded-xl', animation: 'fade-in' },
    about: { id: 'about', name: 'About Us', customTitle: 'Sowing the Seeds of Industrial Quality', paddingTop: 'py-16', paddingBottom: 'py-16', backgroundColor: '#f8fafc', textColor: '#1e293b', buttonColor: '#0ad688', borderRadius: 'rounded-xl', animation: 'fade-in' },
    products: { id: 'products', name: 'Our Machinery', customTitle: 'Premium Post-Harvest Machinery', paddingTop: 'py-16', paddingBottom: 'py-16', backgroundColor: '#ffffff', textColor: '#1e293b', buttonColor: '#0ad688', borderRadius: 'rounded-xl', animation: 'fade-in' },
    gallery: { id: 'gallery', name: 'Media Gallery', customTitle: 'Media Gallery & Ambala Works', paddingTop: 'py-16', paddingBottom: 'py-16', backgroundColor: '#f8fafc', textColor: '#1e293b', buttonColor: '#0ad688', borderRadius: 'rounded-xl', animation: 'fade-in' },
    factory: { id: 'factory', name: 'Advanced Fabrication', customTitle: 'Ambala Fabrication Process', paddingTop: 'py-16', paddingBottom: 'py-16', backgroundColor: '#ffffff', textColor: '#1e293b', buttonColor: '#0ad688', borderRadius: 'rounded-xl', animation: 'fade-in' },
    testimonials: { id: 'testimonials', name: 'Testimonials', customTitle: 'Trusted by Over 1,500 Farmers', paddingTop: 'py-16', paddingBottom: 'py-16', backgroundColor: '#f8fafc', textColor: '#1e293b', buttonColor: '#0ad688', borderRadius: 'rounded-xl', animation: 'fade-in' },
    faq: { id: 'faq', name: 'Static FAQs', customTitle: 'Frequently Answered Inquiries', paddingTop: 'py-16', paddingBottom: 'py-16', backgroundColor: '#ffffff', textColor: '#1e293b', buttonColor: '#0ad688', borderRadius: 'rounded-xl', animation: 'fade-in' },
    contact: { id: 'contact', name: 'Contact & Quote', customTitle: 'Connect with our Ambala Works', paddingTop: 'py-16', paddingBottom: 'py-16', backgroundColor: '#f8fafc', textColor: '#1e293b', buttonColor: '#0ad688', borderRadius: 'rounded-xl', animation: 'fade-in' },
    tutorial: { id: 'tutorial', name: 'Website Tutorial', customTitle: 'Website Tutorial & Product Demos', paddingTop: 'py-16', paddingBottom: 'py-16', backgroundColor: '#ffffff', textColor: '#1e293b', buttonColor: '#0ad688', borderRadius: 'rounded-xl', animation: 'fade-in' }
  },
  socialAccounts: [
    { id: '1', platform: 'facebook', customName: 'Dhiman Facebook', profileUrl: 'https://facebook.com/dhimanagrotech', color: '#1877f2', enabled: true, openInNewTab: true, noFollow: false, enableFollow: true, enableShare: true, displayPositions: ['header', 'footer', 'contact'] },
    { id: '2', platform: 'linkedin', customName: 'Dhiman LinkedIn', profileUrl: 'https://linkedin.com/company/dhimanagrotech', color: '#0a66c2', enabled: true, openInNewTab: true, noFollow: false, enableFollow: true, enableShare: true, displayPositions: ['header', 'footer', 'contact'] },
    { id: '3', platform: 'youtube', customName: 'Dhiman YouTube Channel', profileUrl: 'https://youtube.com/dhimanagrotech', color: '#ff0000', enabled: true, openInNewTab: true, noFollow: false, enableFollow: true, enableShare: false, displayPositions: ['footer', 'contact'] },
    { id: '4', platform: 'whatsapp', customName: 'Ambala Works Helpdesk', profileUrl: 'https://wa.me/919876543210', color: '#25d366', enabled: true, openInNewTab: true, noFollow: false, enableFollow: true, enableShare: true, displayPositions: ['header', 'floating', 'contact'] }
  ]
};
