import React, { useState } from 'react';
import { 
  CheckCircle, Globe, Settings, ShieldCheck, Factory, 
  ArrowRight, Users, ChevronRight, Zap, Target, HelpCircle, Star, Phone, MapPin, Mail,
  ArrowUp, ArrowDown, Edit2, Copy, Trash2, Eye, EyeOff, Play, Pause, Maximize
} from 'lucide-react';
import { CMSSettings } from '../data/cmsDefaults';
import { Product, BlogPost, Review } from '../types';
import RfqSection from './RfqSection';
import { translateText } from '../data/translationEngine';

interface HomeSectionProps {
  setActiveTab: (tab: string) => void;
  siteSettings: CMSSettings;
  products: Product[];
  galleryItems: any[];
  onOpenAdmin: () => void;
  isEditorMode?: boolean;
  onUpdateSiteSettings?: (settings: CMSSettings) => void;
  onSubmitInquiry?: (inquiry: any) => void;
  currentLanguage?: string;
  reviews?: Review[];
  onSubmitReview?: (review: Omit<Review, 'id' | 'status' | 'createdAt'>) => Promise<{ success: boolean; error?: string }>;
}

export default function HomeSection({ 
  setActiveTab, 
  siteSettings, 
  products, 
  galleryItems,
  onOpenAdmin,
  isEditorMode = false,
  onUpdateSiteSettings,
  onSubmitInquiry,
  currentLanguage = 'en',
  reviews = [],
  onSubmitReview
}: HomeSectionProps) {
  const t = (text: string) => translateText(text, currentLanguage, siteSettings?.customTranslations);
  const [activeStep, setActiveStep] = useState(0);

  // Website Tutorial section state
  const [activeTutorialTab, setActiveTutorialTab] = useState<'hi' | 'en'>(currentLanguage === 'hi' ? 'hi' : 'en');
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    setActiveTutorialTab(currentLanguage === 'hi' ? 'hi' : 'en');
  }, [currentLanguage]);

  // Customer Reviews Form State
  const [revName, setRevName] = useState('');
  const [revEmail, setRevEmail] = useState('');
  const [revCountry, setRevCountry] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revMessage, setRevMessage] = useState('');
  const [revMachine, setRevMachine] = useState('');
  const [revError, setRevError] = useState('');
  const [revSuccess, setRevSuccess] = useState('');
  const [isSubmittingRev, setIsSubmittingRev] = useState(false);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError('');
    setRevSuccess('');

    // Empty review check (duplicate of the server validation, keeping it fully bulletproof)
    if (!revName.trim() || !revEmail.trim() || !revCountry.trim() || !revMessage.trim() || !revRating) {
      setRevError('All fields marked with * (Name, Email, Country, Rating, and Review Message) are required.');
      return;
    }

    setIsSubmittingRev(true);
    try {
      if (onSubmitReview) {
        const res = await onSubmitReview({
          name: revName.trim(),
          email: revEmail.trim(),
          country: revCountry.trim(),
          rating: revRating,
          message: revMessage.trim(),
          machineName: revMachine.trim() || undefined
        });

        if (res.success) {
          setRevSuccess('Thank you! Your review has been submitted successfully and is now pending administrator approval.');
          setRevName('');
          setRevEmail('');
          setRevCountry('');
          setRevRating(5);
          setRevMessage('');
          setRevMachine('');
        } else {
          setRevError(res.error || 'Failed to submit review.');
        }
      } else {
        setRevError('Review submission is currently unavailable.');
      }
    } catch (err) {
      setRevError('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmittingRev(false);
    }
  };

  // Fallbacks
  const hero = siteSettings.hero || {
    tag: "25 Years of Engineering Excellence",
    heading: "Engineering Better Agriculture with Smart Grading Solutions",
    description: "Since 2000, Dhiman Agro Tech Co. has been manufacturing high-quality agricultural processing machinery designed to improve productivity, accuracy, and profitability for farmers, seed plants, traders, exporters, and food industries.",
    ctaPrimaryText: "Explore Machinery",
    ctaPrimaryTab: "products",
    ctaSecondaryText: "Configure & Quote",
    ctaSecondaryTab: "products",
    imageUrl: "/src/assets/images/dhiman_agro_hero_1783438096693.jpg",
    bullets: ["Seed & Grain Cleaning", "Aerodynamic Gravity Separators", "Gentle Fruit Rollers", "Custom Material Handling"],
    worksTitle: "Manufacturing Works",
    worksSubtitle: "State-of-the-Art Fabrication Plant, Ambala"
  };

  const about = siteSettings.about || {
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
  };

  const factory = siteSettings.factory || {
    heading: "A Glimpse Into Our Ambala Manufacturing Works",
    subheading: "Advanced Fabrication Process",
    steps: [],
    markets: []
  };

  const testimonials = siteSettings.testimonials || {
    heading: "Trusted by Over 1,500 Farmers and Mills Globally",
    subheading: "Client Reviews",
    list: []
  };

  const faq = siteSettings.faq || {
    heading: "Frequently Answered Manufacturing Inquiries",
    subheading: "Support Desk",
    list: []
  };

  const contact = siteSettings.contact || {
    heading: "Get a Customized Technical Configuration & Pricing Quote",
    subheading: "Connect with our Ambala Works",
    phone: "+91-98765-43210",
    whatsapp: "+91-98765-43210",
    email: "contact@dhimanagrotech.com",
    address: "Ambala Cantt, Haryana, 133001, India",
    gstNumber: "06AAAAA0000A1Z1",
    businessHours: "Monday - Saturday: 9:00 AM - 6:30 PM (IST)",
    bankName: "State Bank of India",
    bankAccount: "39876543210",
    bankIfsc: "SBIN0001234",
    copyrightText: "Dhiman Agro Tech Co. All Rights Reserved."
  };

  const rawSectionOrder = siteSettings.sectionOrder || ['hero', 'about', 'products', 'rfq', 'gallery', 'factory', 'testimonials', 'faq', 'contact', 'tutorial'];
  const sectionOrder = rawSectionOrder.includes('tutorial') ? rawSectionOrder : [...rawSectionOrder, 'tutorial'];
  const enabledSections = siteSettings.enabledSections || {};

  const getSectionBaseType = (sectionId: string) => {
    if (sectionId.startsWith('hero')) return 'hero';
    if (sectionId.startsWith('about')) return 'about';
    if (sectionId.startsWith('products')) return 'products';
    if (sectionId.startsWith('rfq')) return 'rfq';
    if (sectionId.startsWith('gallery')) return 'gallery';
    if (sectionId.startsWith('factory')) return 'factory';
    if (sectionId.startsWith('testimonials')) return 'testimonials';
    if (sectionId.startsWith('faq')) return 'faq';
    if (sectionId.startsWith('contact')) return 'contact';
    return sectionId;
  };

  const handleRenameSection = (sectionId: string) => {
    const config = (siteSettings.sectionConfigs || {})[sectionId] || { id: sectionId, name: sectionId };
    const newName = prompt("Enter new name for section:", config.customTitle || sectionId);
    if (newName !== null && onUpdateSiteSettings) {
      const allConfigs = { ...(siteSettings.sectionConfigs || {}) };
      allConfigs[sectionId] = { ...config, customTitle: newName };
      onUpdateSiteSettings({
        ...siteSettings,
        sectionConfigs: allConfigs
      });
    }
  };

  const handleMoveSection = (currentIndex: number, direction: 'up' | 'down') => {
    if (!onUpdateSiteSettings) return;
    const order = [...sectionOrder];
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex >= 0 && targetIndex < order.length) {
      const temp = order[currentIndex];
      order[currentIndex] = order[targetIndex];
      order[targetIndex] = temp;
      onUpdateSiteSettings({
        ...siteSettings,
        sectionOrder: order
      });
    }
  };

  const handleDuplicateSection = (sectionId: string) => {
    if (!onUpdateSiteSettings) return;
    const order = [...sectionOrder];
    const currentIndex = order.indexOf(sectionId);
    const dupId = `${sectionId}_copy_${Date.now().toString().slice(-4)}`;
    
    if (currentIndex !== -1) {
      order.splice(currentIndex + 1, 0, dupId);
    } else {
      order.push(dupId);
    }

    const config = (siteSettings.sectionConfigs || {})[sectionId] || { id: sectionId };
    const allConfigs = { ...(siteSettings.sectionConfigs || {}) };
    allConfigs[dupId] = {
      ...config,
      id: dupId,
      customTitle: `${config.customTitle || sectionId} (Copy)`
    };

    onUpdateSiteSettings({
      ...siteSettings,
      sectionOrder: order,
      sectionConfigs: allConfigs
    });
  };

  const handleToggleSectionVisibility = (sectionId: string) => {
    if (!onUpdateSiteSettings) return;
    const enabled = { ...enabledSections };
    enabled[sectionId] = enabled[sectionId] === false;
    onUpdateSiteSettings({
      ...siteSettings,
      enabledSections: enabled
    });
  };

  const handleDeleteSection = (sectionId: string) => {
    if (!onUpdateSiteSettings) return;
    if (confirm(`Are you sure you want to delete the ${sectionId} section?`)) {
      const order = sectionOrder.filter(id => id !== sectionId);
      onUpdateSiteSettings({
        ...siteSettings,
        sectionOrder: order
      });
    }
  };

  const handleOpenSectionStyling = (sectionId: string) => {
    alert(`To fully style this section with custom padding, background color/image/video, shadows, border radius, and entrance animations: Click the Palette icon next to "${sectionId}" under the "Layout" tab of the Visual Builder sidebar!`);
  };

  const getSectionStyles = (sectionId: string) => {
    const config = siteSettings.sectionConfigs?.[sectionId];
    const styles: React.CSSProperties = {};
    
    // In light mode, default non-hero sections to our signature off-white (#fcfdfd)
    const isHero = sectionId.startsWith('hero');
    const isDarkTheme = siteSettings.themeMode === 'dark';
    
    if (isHero) {
      styles.backgroundColor = '#0a2433';
      styles.color = '#ffffff';
    } else if (!isDarkTheme && !isHero) {
      styles.backgroundColor = '#fcfdfd';
      styles.color = '#1e293b';
    }

    if (config) {
      if (config.backgroundColor && !isHero) {
        if (config.backgroundColor.startsWith('#') || config.backgroundColor.startsWith('rgb')) {
          styles.backgroundColor = config.backgroundColor;
        }
      }
      if (config.textColor && !isHero) {
        if (config.textColor.startsWith('#') || config.textColor.startsWith('rgb')) {
          styles.color = config.textColor;
        }
      }
      if (config.bgImage) {
        styles.backgroundImage = `url(${config.bgImage})`;
        styles.backgroundSize = 'cover';
        styles.backgroundPosition = 'center';
      }
      if (config.fontFamily) {
        styles.fontFamily = config.fontFamily;
      }
      if (config.fontSize) {
        styles.fontSize = config.fontSize;
      }
      if (config.fontWeight) {
        styles.fontWeight = config.fontWeight;
      }
      if (config.lineHeight) {
        styles.lineHeight = config.lineHeight;
      }
      if (config.letterSpacing) {
        styles.letterSpacing = config.letterSpacing;
      }
      if (config.opacity !== undefined && config.opacity !== '') {
        styles.opacity = Number(config.opacity);
      }
      if (config.zIndex !== undefined && config.zIndex !== '') {
        styles.zIndex = Number(config.zIndex);
      }
      if (config.transform) {
        styles.transform = config.transform;
      }
    }
    
    const paddingTop = isHero ? 'pt-0' : (config?.paddingTop || 'py-16');
    const paddingBottom = isHero ? 'pb-0' : (config?.paddingBottom || 'py-16');
    
    const classes = [
      paddingTop,
      paddingBottom,
      config?.marginTop || '',
      config?.marginBottom || '',
      config?.borderRadius || '',
      config?.border || '',
      config?.shadow || '',
      config?.animation || '',
      config?.blur || '',
      config?.alignment || '',
      config?.backgroundColor && !config?.backgroundColor.startsWith('#') && !config?.backgroundColor.startsWith('rgb') ? config.backgroundColor : '',
      config?.textColor && !config?.textColor.startsWith('#') && !config?.textColor.startsWith('rgb') ? config.textColor : '',
      config?.visibilityMobile === 'hidden' ? 'max-sm:hidden' : '',
      config?.visibilityTablet === 'hidden' ? 'sm:max-md:hidden md:max-lg:hidden' : '',
      config?.visibilityDesktop === 'hidden' ? 'lg:hidden xl:hidden' : '',
    ].filter(Boolean).join(' ');

    return { styles, classes };
  };

  // Render individual CMS segments
  const renderCmsHero = () => (
    <section key="hero" id="hero" className="relative pt-28 pb-20 md:pb-28 lg:pt-44 lg:pb-36 xl:pt-52 xl:pb-44 overflow-hidden bg-[#0a2433] text-white">
      {/* Premium background design layers */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#112d3e_1px,transparent_1px),linear-gradient(to_bottom,#112d3e_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-35 z-0"></div>
      <div className="absolute top-1/4 right-0 w-[500px] h-[500px] bg-emerald-500/10 rounded-full ambient-glow z-0 pointer-events-none filter blur-[120px]"></div>
      <div className="absolute bottom-1/4 left-10 w-[500px] h-[500px] bg-sky-500/10 rounded-full ambient-glow z-0 pointer-events-none filter blur-[120px]"></div>
      <div className="absolute top-1/2 left-1/3 w-[600px] h-[600px] bg-teal-500/5 rounded-full ambient-glow z-0 pointer-events-none filter blur-[140px]"></div>

      <div className="w-full max-w-[1400px] mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-full text-emerald-400 text-xs font-bold uppercase tracking-wider shadow-sm">
              <ShieldCheck className="w-4 h-4 text-emerald-400 mr-1" />
              <span className="font-mono" data-cms-path="hero.tag" data-cms-label="Hero Badge Text">{hero.tag}</span>
            </div>
            
            <h1 
              className="font-display font-black text-4xl sm:text-5xl lg:text-6xl xl:text-6.5xl text-white tracking-tight leading-[1.1]"
              data-cms-path="hero.heading"
              data-cms-label="Hero Heading"
            >
              {hero.heading}
            </h1>
            
            <p 
              className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl font-light"
              data-cms-path="hero.description"
              data-cms-label="Hero Paragraph Text"
            >
              {hero.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-sm text-slate-200">
              {hero.bullets?.map((bullet, bidx) => (
                <div key={bidx} className="flex items-center space-x-3 bg-white/5 border border-white/5 px-4 py-2.5 rounded-xl backdrop-blur-sm hover:bg-white/8 transition-colors duration-200">
                  <CheckCircle className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
                  <span className="font-medium" data-cms-path={`hero.bullets.${bidx}`} data-cms-label={`Hero Bullet ${bidx+1}`}>{bullet}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4 pt-4">
              <button
                onClick={() => setActiveTab('products')}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider px-8 py-4.5 rounded-xl shadow-lg shadow-emerald-600/25 active:scale-98 transition-all flex items-center justify-center space-x-2.5 cursor-pointer hover:-translate-y-0.5 duration-200"
                data-cms-path="hero.ctaPrimaryText"
                data-cms-label="Hero Left Button Text"
              >
                <span>{hero.ctaPrimaryText}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => setActiveTab('rfq')}
                className="bg-white/5 hover:bg-white/10 border border-white/15 text-white font-bold text-xs uppercase tracking-wider px-8 py-4.5 rounded-xl active:scale-98 transition-all flex items-center justify-center space-x-2 cursor-pointer hover:border-white/30 duration-200"
                data-cms-path="hero.ctaSecondaryText"
                data-cms-label="Hero Right Button Text"
              >
                <span>{hero.ctaSecondaryText}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative group">
              <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-tr from-emerald-600 to-sky-500 opacity-20 blur-md group-hover:opacity-35 transition-opacity duration-300"></div>
              <div className="relative bg-slate-900/85 border border-white/10 rounded-2xl p-3 overflow-hidden shadow-2xl backdrop-blur-sm">
                <img
                  src={hero.imageUrl || "/src/assets/images/dhiman_agro_hero_1783438096693.jpg"}
                  alt="Dhiman Agro Tech Co. Factory"
                  className="rounded-xl w-full h-[320px] sm:h-[380px] lg:h-[340px] xl:h-[380px] object-cover filter brightness-[0.95]"
                  referrerPolicy="no-referrer"
                  data-cms-path="hero.imageUrl"
                  data-cms-type="image"
                  data-cms-label="Hero Section Image"
                />
                <div className="absolute inset-x-3 bottom-3 bg-gradient-to-t from-slate-950/95 via-slate-950/50 to-transparent p-6 rounded-b-xl">
                  <span 
                    className="block text-[10px] font-bold tracking-widest text-emerald-400 uppercase font-mono"
                    data-cms-path="hero.worksTitle"
                    data-cms-label="Hero Image Badge"
                  >
                    {hero.worksTitle}
                  </span>
                  <span 
                    className="block text-sm font-semibold text-white mt-1"
                    data-cms-path="hero.worksSubtitle"
                    data-cms-label="Hero Image Caption"
                  >
                    {hero.worksSubtitle}
                  </span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );

  const renderCmsAbout = () => (
    <section key="about" id="about" className="w-full max-w-[1400px] mx-auto px-6 py-12 md:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <div className="space-y-8">
          <div className="space-y-3">
            <span 
              className="text-xs font-bold tracking-widest uppercase text-emerald-600 bg-emerald-50 border border-emerald-100 px-3.5 py-1.5 rounded-full inline-block font-mono"
              data-cms-path="about.subheading"
              data-cms-label="About Subtitle"
            >
              {about.subheading}
            </span>
            <h2 
              className="text-3xl sm:text-4xl lg:text-4.5xl font-extrabold text-slate-900 tracking-tight leading-tight"
              data-cms-path="about.heading"
              data-cms-label="About Heading"
            >
              {about.heading}
            </h2>
          </div>

          <p 
            className="text-slate-600 text-sm sm:text-base leading-relaxed font-normal"
            data-cms-path="about.paragraph1"
            data-cms-label="About Paragraph 1"
          >
            {about.paragraph1}
          </p>

          <p 
            className="text-slate-500 text-sm leading-relaxed font-normal border-l-4 border-emerald-500 pl-4 py-1.5 bg-slate-50 rounded-r-xl"
            data-cms-path="about.paragraph2"
            data-cms-label="About Paragraph 2"
          >
            {about.paragraph2}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/70 shadow-sm relative overflow-hidden group hover:border-emerald-500/20 duration-300">
              <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-50/40 rounded-full blur-xl pointer-events-none"></div>
              <span className="block font-mono font-bold text-[10px] uppercase tracking-wider text-emerald-600 mb-2">{t("Our Mission")}</span>
              <p 
                className="text-xs text-slate-600 font-normal leading-relaxed"
                data-cms-path="about.mission"
                data-cms-label="About Corporate Mission"
              >
                {about.mission}
              </p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200/70 shadow-sm relative overflow-hidden group hover:border-sky-500/20 duration-300">
              <div className="absolute top-0 right-0 w-16 h-16 bg-sky-50/40 rounded-full blur-xl pointer-events-none"></div>
              <span className="block font-mono font-bold text-[10px] uppercase tracking-wider text-sky-600 mb-2">{t("Our Vision")}</span>
              <p 
                className="text-xs text-slate-600 font-normal leading-relaxed"
                data-cms-path="about.vision"
                data-cms-label="About Corporate Vision"
              >
                {about.vision}
              </p>
            </div>
          </div>
        </div>

        <div className="relative group">
          <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-emerald-500 to-sky-500 opacity-10 blur-xl group-hover:opacity-15 transition-opacity duration-300"></div>
          <div className="relative bg-white border border-slate-200 p-3 rounded-2xl shadow-xl">
            <img
              src={about.aboutImage || "/src/assets/images/dhiman_agro_hero_1783438096693.jpg"}
              alt="Dhiman Agro Tech Ambala manufacturing works facility factory layout"
              className="rounded-xl shadow-inner w-full object-cover h-[450px]"
              referrerPolicy="no-referrer"
              loading="lazy"
              data-cms-path="about.aboutImage"
              data-cms-type="image"
              data-cms-label="About Corporate Image"
            />
          </div>
        </div>
      </div>
    </section>
  );

  const renderCmsProducts = () => (
    <section key="products" id="products" className="w-full max-w-[1400px] mx-auto px-6 py-12 md:py-16">
      <div className="text-center space-y-4 mb-12">
        <span className="text-xs font-bold tracking-widest uppercase text-emerald-600 bg-emerald-50 border border-emerald-100 px-3.5 py-1.5 rounded-full inline-block font-mono">
          {t("Agricultural Catalog")}
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {t("Featured Machinery Works")}
        </h2>
        <p className="text-slate-500 max-w-2xl mx-auto text-sm sm:text-base font-light">
          {t("Click on any item below to load technical specs, sieve dimensions, motor configurations, and generate customized quotation sheets.")}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {products.slice(0, 3).map((prod) => {
          const prodIdx = products.indexOf(prod);
          return (
            <div
              key={prod.id}
              className="bg-white border border-slate-200/85 rounded-2xl shadow-sm hover:shadow-xl hover:border-emerald-500/20 transition-all duration-300 flex flex-col justify-between overflow-hidden group"
            >
              <div>
                <div className="relative aspect-video overflow-hidden bg-slate-50 border-b border-slate-100">
                  <img
                    src={prod.imageUrl}
                    alt={`${prod.name} - Featured Fine Seed Sorter and Post-Harvest Cleaner | Dhiman Agro Tech`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    data-cms-path={`products.${prodIdx}.imageUrl`}
                    data-cms-type="image"
                    data-cms-label={`Product ${prodIdx + 1} Image`}
                  />
                  <div className="absolute top-3 right-3 bg-emerald-600/90 backdrop-blur-sm text-white font-mono text-[9px] font-bold uppercase px-2.5 py-1.5 rounded-md tracking-wider shadow-sm">
                    {prod.options[0] || t('Premium Unit')}
                  </div>
                </div>
                <div className="p-6 space-y-3">
                  <h3 
                    className="text-lg font-bold text-slate-900 group-hover:text-emerald-600 transition-colors duration-200"
                    data-cms-path={`products.${prodIdx}.name`}
                    data-cms-label={`Product ${prodIdx + 1} Name`}
                  >
                    {prod.name}
                  </h3>
                  <p 
                    className="text-xs text-slate-500 leading-relaxed font-normal line-clamp-3"
                    data-cms-path={`products.${prodIdx}.description`}
                    data-cms-type="textarea"
                    data-cms-label={`Product ${prodIdx + 1} Description`}
                  >
                    {prod.description}
                  </p>
                </div>
              </div>

              <div className="p-6 pt-0 border-t border-slate-50 mt-4 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-mono">
                  {t("Custom Sieves included")}
                </span>
                <button
                  onClick={() => {
                    setActiveTab('products');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-emerald-600 hover:text-emerald-500 font-extrabold text-xs flex items-center space-x-1 hover:translate-x-1 transition-transform cursor-pointer"
                >
                  <span>{t("Configure Machinery")}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );

  const renderCmsGallery = () => (
    <section key="gallery" id="gallery" className="w-full max-w-[1400px] mx-auto px-6 py-12 md:py-16">
      <div className="text-center space-y-4 mb-12">
        <span className="text-xs font-bold tracking-widest uppercase text-emerald-600 bg-emerald-50 border border-emerald-100 px-3.5 py-1.5 rounded-full inline-block font-mono">
          {siteSettings.brandName || "Dhiman"} {t("Media Center")}
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {t("Visual Assembly & Factory Deployments")}
        </h2>
        <p className="text-slate-500 max-w-2xl mx-auto text-sm sm:text-base font-light">
          {t("High-definition factory logs, dispatch containers, and finished seed grading setups assembled at customer yards.")}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {galleryItems.slice(0, 4).map((item, idx) => (
          <div key={idx} className="relative group aspect-square rounded-2xl border border-slate-200 overflow-hidden shadow-md bg-slate-50">
            <img
              src={item.imageUrl}
              alt={`${item.title} - Dhiman Agro Tech Works gallery entry`}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              referrerPolicy="no-referrer"
              loading="lazy"
              data-cms-path={`galleryItems.${idx}.imageUrl`}
              data-cms-type="image"
              data-cms-label={`Gallery Item ${idx + 1} Image`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-5 flex flex-col justify-end">
              <span 
                className="text-[9px] font-mono text-emerald-400 uppercase tracking-widest font-bold"
                data-cms-path={`galleryItems.${idx}.category`}
                data-cms-label={`Gallery Item ${idx + 1} Category`}
              >
                {item.category}
              </span>
              <span 
                className="text-xs font-semibold text-white mt-1.5"
                data-cms-path={`galleryItems.${idx}.title`}
                data-cms-label={`Gallery Item ${idx + 1} Title`}
              >
                {item.title}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  const renderCmsFactory = () => {
    const steps = factory.steps?.length > 0 ? factory.steps : [
      { title: t('Design'), desc: t('Custom CAD engineering based on specific client crop and warehouse spacing dimensions.') },
      { title: t('Material Selection'), desc: t('Inspection of high-grade structural carbon steel, stainless steel, and food-grade silicone.') },
      { title: t('CNC Cutting'), desc: t('Ultra-precise CNC laser cutting of steel plates for perfect structural alignment and assembly.') },
      { title: t('Fabrication'), desc: t('Heavy-duty fabrication of chassis frames, fan ducts, screen decks, and intake hoppers.') }
    ];

    const markets = factory.markets?.length > 0 ? factory.markets : [
      { region: t('Americas & Europe'), countries: ['USA', 'Canada', 'United Kingdom', 'Germany', 'France', 'Italy', 'Netherlands', 'Poland'] }
    ];

    return (
      <section key="factory" id="factory" className="bg-slate-50 border-y border-slate-200/60 py-16 md:py-20 px-4">
        <div className="w-full max-w-[1400px] mx-auto px-6 space-y-12">
          
          <div className="text-center space-y-4">
            <span 
              className="text-xs font-bold tracking-widest uppercase text-emerald-600 bg-emerald-50 border border-emerald-100 px-3.5 py-1.5 rounded-full inline-block font-mono"
              data-cms-path="factory.subheading"
              data-cms-label="Factory Subtitle"
            >
              {factory.subheading}
            </span>
            <h2 
              className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight"
              data-cms-path="factory.heading"
              data-cms-label="Factory Heading"
            >
              {factory.heading}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-3">
              {steps.map((step, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveStep(idx)}
                  className={`px-5 py-4 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-300 text-left border flex items-center justify-between cursor-pointer ${
                    activeStep === idx
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/15'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500/30'
                  }`}
                  data-cms-path={`factory.steps.${idx}.title`}
                  data-cms-label={`Step ${idx+1} Title`}
                >
                  <span className="truncate">{`${idx + 1}. ${step.title}`}</span>
                  <ChevronRight className={`w-4 h-4 hidden lg:block ${activeStep === idx ? 'text-white' : 'text-slate-400'}`} />
                </button>
              ))}
            </div>

            <div className="lg:col-span-7 bg-white p-8 sm:p-10 rounded-2xl border border-slate-200/80 shadow-md min-h-[280px] flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50/40 rounded-full blur-2xl pointer-events-none"></div>
              
              <div className="space-y-4 relative z-10">
                <span className="font-mono text-xs font-bold text-emerald-600 tracking-widest uppercase block">
                  {t("Stage")} 0{activeStep + 1} {t("of")} {steps.length}
                </span>
                <h3 
                  className="text-2xl font-bold text-slate-900 font-display"
                  data-cms-path={`factory.steps.${activeStep}.title`}
                  data-cms-label={`Active Step ${activeStep+1} Title`}
                >
                  {steps[activeStep]?.title}
                </h3>
                <p 
                  className="text-slate-600 text-sm sm:text-base leading-relaxed font-light"
                  data-cms-path={`factory.steps.${activeStep}.desc`}
                  data-cms-label={`Active Step ${activeStep+1} Description`}
                >
                  {steps[activeStep]?.desc}
                </p>
              </div>

              <div className="pt-8 border-t border-slate-100 flex items-center justify-between mt-6 relative z-10">
                <div className="flex items-center space-x-2 text-xs text-slate-500 font-mono">
                  <Factory className="w-4 h-4 text-emerald-500" />
                  <span>{t("Dhiman Quality Engineering Works")}</span>
                </div>
                <div className="flex space-x-1.5">
                  <button
                    onClick={() => setActiveStep((prev) => (prev > 0 ? prev - 1 : steps.length - 1))}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-95 transition-all text-xs font-bold px-3.5 cursor-pointer"
                  >
                    {t("Prev")}
                  </button>
                  <button
                    onClick={() => setActiveStep((prev) => (prev < steps.length - 1 ? prev + 1 : 0))}
                    className="p-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95 transition-all text-xs font-bold px-3.5 cursor-pointer"
                  >
                    {t("Next")}
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>
    );
  };

  const renderCmsTestimonials = () => {
    const list = testimonials.list?.length > 0 ? testimonials.list : [
      {
        name: "Gurdev Singh Dhillon",
        role: t("Director, Dhillon Certified Seeds (Punjab)"),
        text: t("Dhiman Agro Tech grader has been a game-changer for our certified wheat seed business. The seed germination uniformity we achieve has helped us secure the Punjab State Cooperative contract three years in a row."),
        rating: 5,
        avatar: "https://picsum.photos/seed/gurdev/100/100"
      },
      {
        name: "Marc Vandermeer",
        role: t("Import Director, Organic Foods NV (Netherlands)"),
        text: t("Importing sesame cleaning machines from India was a logistical worry, but Dhiman's seaworthy wood packing, full export customs clearance coordination, and video manual support made it seamless. The gravity separator is running 24/7."),
        rating: 5,
        avatar: "https://picsum.photos/seed/marc/100/100"
      }
    ];

    const approvedReviews = reviews.filter(r => r.status === 'approved');

    return (
      <section key="testimonials" id="testimonials" className="w-full max-w-[1400px] mx-auto px-6 py-12 md:py-16 space-y-16">
        {/* Core Testimonials Heading */}
        <div className="text-center space-y-4">
          <span 
            className="text-xs font-bold tracking-widest uppercase text-emerald-600 bg-emerald-50 border border-emerald-100 px-3.5 py-1.5 rounded-full inline-block font-mono"
            data-cms-path="testimonials.subheading"
            data-cms-label="Testimonials Subtitle"
          >
            {testimonials.subheading}
          </span>
          <h2 
            className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight"
            data-cms-path="testimonials.heading"
            data-cms-label="Testimonials Heading"
          >
            {testimonials.heading}
          </h2>
        </div>

        {/* Static Testimonials Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {list.map((review, rIdx) => (
            <div 
              key={rIdx} 
              className="bg-white border border-slate-200/80 p-8 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 space-y-5 flex flex-col justify-between group hover:border-emerald-500/20"
            >
              <div className="space-y-4">
                <div className="flex gap-1 text-amber-500">
                  {[...Array(review.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-500 stroke-amber-500" />
                  ))}
                </div>
                <p 
                  className="text-slate-600 text-xs sm:text-sm font-light leading-relaxed italic"
                  data-cms-path={`testimonials.list.${rIdx}.text`}
                  data-cms-label={`Review ${rIdx+1} Text`}
                >
                  "{review.text}"
                </p>
              </div>

              <div className="flex items-center space-x-4 pt-4 border-t border-slate-100">
                <img
                  src={review.avatar}
                  alt={`${review.name} - Verified Dhiman Agro Tech Machinery Buyer`}
                  className="w-11 h-11 rounded-full object-cover border-2 border-slate-200 shadow-inner group-hover:border-emerald-500/30 duration-300"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  data-cms-path={`testimonials.list.${rIdx}.avatar`}
                  data-cms-type="image"
                  data-cms-label={`Review ${rIdx+1} Avatar`}
                />
                <div>
                  <h4 
                    className="font-bold text-sm text-slate-900 leading-snug"
                    data-cms-path={`testimonials.list.${rIdx}.name`}
                    data-cms-label={`Review ${rIdx+1} Author`}
                  >
                    {review.name}
                  </h4>
                  <span 
                    className="text-[11px] text-slate-500 leading-none block mt-0.5 font-medium"
                    data-cms-path={`testimonials.list.${rIdx}.role`}
                    data-cms-label={`Review ${rIdx+1} Title`}
                  >
                    {review.role}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Dynamic Verified Customer Reviews list & form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-8 border-t border-slate-150">
          
          {/* Left Column: Live Reviews Grid */}
          <div className="lg:col-span-7 space-y-6">
            <div className="border-b border-slate-200 pb-4">
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                Verified Customer Reviews
              </h3>
              <p className="text-slate-500 text-xs mt-1">
                Real-time reviews and experiences submitted by machinery buyers globally.
              </p>
            </div>

            {approvedReviews.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center space-y-2">
                <p className="text-slate-600 text-sm font-medium">No customer reviews yet.</p>
                <p className="text-slate-400 text-xs">Be the first to share your experience with our machinery below!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                {approvedReviews.map((rev) => (
                  <div key={rev.id} className="bg-slate-50/70 border border-slate-150 p-5 rounded-2xl space-y-3 relative hover:bg-slate-50 transition-colors">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h4 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                          {rev.name}
                          <span className="text-[10px] text-slate-400 font-normal">({rev.country})</span>
                        </h4>
                        {rev.machineName && (
                          <span className="inline-block bg-emerald-50 text-emerald-700 text-[10px] px-2 py-0.5 rounded-full font-semibold mt-1">
                            Model: {rev.machineName}
                          </span>
                        )}
                      </div>
                      <div className="flex gap-0.5 text-amber-400 shrink-0">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-amber-400 stroke-amber-400' : 'stroke-slate-300'}`} 
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-slate-600 text-xs sm:text-sm italic leading-relaxed">
                      "{rev.message}"
                    </p>
                    <div className="text-[10px] text-slate-400 font-medium">
                      Submitted on: {new Date(rev.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Write a Review Form */}
          <div className="lg:col-span-5 bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-emerald-600" />
                Submit Your Review
              </h3>
              <p className="text-slate-500 text-xs mt-0.5">
                Your feedback stays pending until approved by the administrator.
              </p>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-3.5 text-xs text-slate-700">
              {revError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl font-medium">
                  {revError}
                </div>
              )}
              {revSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl font-semibold">
                  {revSuccess}
                </div>
              )}

              {/* Name & Email Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-600">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="e.g. Sardar Singh"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-emerald-500 text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-bold text-slate-600">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={revEmail}
                    onChange={(e) => setRevEmail(e.target.value)}
                    placeholder="e.g. sardar@farms.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-emerald-500 text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Country & Optional Machine Name Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-600">Country *</label>
                  <input
                    type="text"
                    required
                    value={revCountry}
                    onChange={(e) => setRevCountry(e.target.value)}
                    placeholder="e.g. India"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-emerald-500 text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-bold text-slate-600">Machine Purchased <span className="text-slate-400 font-normal">(Optional)</span></label>
                  <input
                    type="text"
                    value={revMachine}
                    onChange={(e) => setRevMachine(e.target.value)}
                    placeholder="e.g. Gravity Separator"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-emerald-500 text-xs font-semibold"
                  />
                </div>
              </div>

              {/* 5-Star Rating Selector */}
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-600">Your Rating *</label>
                <div className="flex gap-2 items-center bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                  <div className="flex gap-1 text-amber-400">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRevRating(star)}
                        className="p-0.5 hover:scale-115 transition-transform cursor-pointer"
                      >
                        <Star 
                          className={`w-6 h-6 ${star <= revRating ? 'fill-amber-400 stroke-amber-400' : 'stroke-slate-300'}`} 
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 ml-2 uppercase tracking-wide">
                    {revRating} Star{revRating > 1 ? 's' : ''} Selected
                  </span>
                </div>
              </div>

              {/* Message */}
              <div className="space-y-1">
                <label className="block font-bold text-slate-600">Review Message *</label>
                <textarea
                  required
                  rows={4}
                  value={revMessage}
                  onChange={(e) => setRevMessage(e.target.value)}
                  placeholder="Share details about your experience with our machinery, quality, and service..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-emerald-500 text-xs font-semibold leading-relaxed"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingRev}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold p-3 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer text-xs"
              >
                <span>{isSubmittingRev ? 'Submitting Review...' : 'Submit Verified Review'}</span>
              </button>
            </form>
          </div>

        </div>
      </section>
    );
  };

  const renderCmsFAQ = () => {
    const list = faq.list?.length > 0 ? faq.list : [
      { id: '1', question: t("What is your machinery structural warranty policy?"), answer: t("We provide 12 months comprehensive structural warranty on steel chassis and laser welding cracks.") }
    ];

    return (
      <section key="faq" id="faq" className="w-full max-w-[1400px] mx-auto px-6 py-12 md:py-16">
        <div className="text-center space-y-4 mb-12">
          <span 
            className="text-xs font-bold tracking-widest uppercase text-emerald-600 bg-emerald-50 border border-emerald-100 px-3.5 py-1.5 rounded-full inline-block font-mono"
            data-cms-path="faq.subheading"
            data-cms-label="FAQ Subtitle"
          >
            {faq.subheading}
          </span>
          <h2 
            className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight"
            data-cms-path="faq.heading"
            data-cms-label="FAQ Heading"
          >
            {faq.heading}
          </h2>
        </div>

        <div className="max-w-3xl mx-auto space-y-4">
          {list.slice(0, 5).map((item, fIdx) => (
            <div key={item.id} className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-emerald-500/20 duration-300 space-y-3">
              <h3 
                className="font-bold text-sm sm:text-base text-slate-900 flex items-center space-x-3"
                data-cms-path={`faq.list.${fIdx}.question`}
                data-cms-label={`FAQ ${fIdx+1} Question`}
              >
                <HelpCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{item.question}</span>
              </h3>
              <p 
                className="text-xs sm:text-sm text-slate-600 font-light leading-relaxed pl-8"
                data-cms-path={`faq.list.${fIdx}.answer`}
                data-cms-label={`FAQ ${fIdx+1} Answer`}
              >
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderCmsContact = () => {
    return (
      <section key="contact" id="contact" className="w-full max-w-[1400px] mx-auto px-6 py-12 md:py-16">
        <div className="bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-lg grid grid-cols-1 lg:grid-cols-12 gap-0">
          
          <div className="lg:col-span-5 bg-gradient-to-br from-[#0a2433] to-[#12364c] text-white p-8 sm:p-10 relative flex flex-col justify-between">
            <div className="absolute inset-0 bg-emerald-500/5 pointer-events-none blur-3xl"></div>
            
            <div className="space-y-6 relative z-10">
              <span 
                className="text-[10px] font-bold tracking-widest text-emerald-400 uppercase font-mono"
                data-cms-path="contact.subheading"
                data-cms-label="Contact Subheading"
              >
                {contact.subheading}
              </span>
              <h3 
                className="text-2xl sm:text-3xl font-extrabold leading-tight"
                data-cms-path="contact.heading"
                data-cms-label="Contact Title"
              >
                {contact.heading}
              </h3>
              
              <div className="space-y-5 pt-4 text-slate-200">
                <div className="flex items-start space-x-3 text-xs">
                  <Phone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-slate-400 font-mono text-[10px] uppercase tracking-wider">{t("Phone & WhatsApp:")}</span>
                    <span 
                      className="font-bold text-white block mt-1 text-sm"
                      data-cms-path="contact.phone"
                      data-cms-label="Contact Phone"
                    >
                      {contact.phone}
                    </span>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-xs">
                  <Mail className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-slate-400 font-mono text-[10px] uppercase tracking-wider">{t("Technical Email:")}</span>
                    <span 
                      className="font-bold text-white block mt-1 text-sm"
                      data-cms-path="contact.email"
                      data-cms-label="Contact Email"
                    >
                      {contact.email}
                    </span>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-xs">
                  <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-slate-400 font-mono text-[10px] uppercase tracking-wider">{t("Manufacturing Works:")}</span>
                    <span 
                      className="text-white block mt-1 font-light leading-relaxed text-sm"
                      data-cms-path="contact.address"
                      data-cms-label="Contact Address"
                    >
                      {contact.address}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 text-[10px] text-slate-400 relative z-10 space-y-2">
              <div className="flex justify-between">
                <span>{t("GSTIN Regd:")}</span>
                <span className="font-mono text-white font-semibold" data-cms-path="contact.gstNumber" data-cms-label="GSTIN">{contact.gstNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>{t("Business Hours:")}</span>
                <span className="text-white font-semibold" data-cms-path="contact.businessHours" data-cms-label="Business Hours">{contact.businessHours}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 p-8 sm:p-10 bg-white flex flex-col justify-center">
            <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-widest block mb-1 font-mono">{t("Instant RFQ Configurator")}</span>
            <h3 className="text-2xl font-extrabold text-slate-900 mb-4 leading-snug">{t("Launch Interactive Machining Simulator")}</h3>
            <p className="text-sm text-slate-500 leading-relaxed mb-6 font-light">
              {t("Our live smart pricing calculator lets you drag and drop required grading meshes, hopper volumes, elevator motors, and safety enclosures to output structured quote drafts instantly!")}
            </p>
            <button
              onClick={() => setActiveTab('products')}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider px-7 py-4.5 rounded-xl flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/15 cursor-pointer duration-200 active:scale-98"
            >
              <span>{t("Build Machinery and Estimate Price")}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      </section>
    );
  };

  const renderCmsRFQ = () => (
    <section key="rfq" id="rfq" className="w-full">
      <RfqSection
        products={products}
        onSubmitInquiry={onSubmitInquiry || (() => {})}
        siteSettings={siteSettings}
        currentLanguage={currentLanguage}
      />
    </section>
  );

  const renderCmsTutorial = () => {
    const config = (siteSettings.sectionConfigs || {})['tutorial'] || { id: 'tutorial', customTitle: 'Website Tutorial & Product Demos' };
    const tutorialConfig = siteSettings.tutorialVideos || {
      hindiUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
      englishUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
      hindiType: "mp4",
      englishType: "mp4",
      hindiTitle: "Dhiman Seed Grader Demo (Hindi)",
      englishTitle: "Dhiman Seed Grader Demo (English)"
    };

    let displayUrl = activeTutorialTab === 'hi' ? tutorialConfig.hindiUrl : tutorialConfig.englishUrl;
    let displayType = activeTutorialTab === 'hi' ? tutorialConfig.hindiType : tutorialConfig.englishType;
    let displayTitle = activeTutorialTab === 'hi' ? tutorialConfig.hindiTitle : tutorialConfig.englishTitle;
    let isFallback = false;

    if (activeTutorialTab === 'hi' && !displayUrl) {
      displayUrl = tutorialConfig.englishUrl;
      displayType = tutorialConfig.englishType;
      displayTitle = tutorialConfig.englishTitle;
      isFallback = true;
    }

    // Determine type if not set
    if (displayUrl && !displayType) {
      const isYoutube = displayUrl.includes('youtube.com') || displayUrl.includes('youtu.be') || displayUrl.includes('youtube-nocookie.com');
      displayType = isYoutube ? 'youtube' : 'mp4';
    }

    const handleTogglePlay = () => {
      if (!videoRef.current) return;
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play().then(() => {
          setIsPlaying(true);
        }).catch(err => console.log('Video play error:', err));
      }
    };

    const handleFullScreen = () => {
      if (!videoRef.current) return;
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      } else if ((videoRef.current as any).webkitRequestFullscreen) {
        (videoRef.current as any).webkitRequestFullscreen();
      } else if ((videoRef.current as any).msRequestFullscreen) {
        (videoRef.current as any).msRequestFullscreen();
      }
    };

    const getYoutubeId = (url: string) => {
      if (!url) return null;
      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
      const match = url.match(regExp);
      return (match && match[2].length === 11) ? match[2] : null;
    };

    const youtubeId = displayUrl && displayType === 'youtube' ? getYoutubeId(displayUrl) : null;
    const embedUrl = youtubeId ? `https://www.youtube.com/embed/${youtubeId}?autoplay=0&rel=0` : null;

    return (
      <section key="tutorial" id="tutorial" className="w-full max-w-5xl mx-auto px-6 py-16 md:py-20">
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[10px] font-extrabold text-emerald-700 bg-emerald-50 uppercase tracking-widest font-mono border border-emerald-200/50">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
            {t("Interactive Video Workstation")}
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight font-display uppercase">
            {t(config.customTitle || "Website Tutorial & Product Demos")}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-light leading-relaxed max-w-2xl mx-auto">
            {t("Watch our cinematic operational tutorial. Learn how to configure grain sorting presets, operate aerodynamic airflow chambers, trigger real-time multi-currency quotes, and run our intelligent AI conversational bot.")}
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex justify-center mb-8">
          <div className="bg-slate-100 p-1 rounded-2xl flex space-x-1 border border-slate-200/80 shadow-sm">
            <button
              type="button"
              onClick={() => {
                setActiveTutorialTab('hi');
                setIsPlaying(false);
              }}
              className={`px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider duration-200 cursor-pointer border-0 flex items-center gap-2 ${
                activeTutorialTab === 'hi'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 bg-transparent'
              }`}
            >
              <span>🇮🇳</span>
              <span>हिन्दी (Hindi)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTutorialTab('en');
                setIsPlaying(false);
              }}
              className={`px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider duration-200 cursor-pointer border-0 flex items-center gap-2 ${
                activeTutorialTab === 'en'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 bg-transparent'
              }`}
            >
              <span>🇬🇧</span>
              <span>English</span>
            </button>
          </div>
        </div>

        {/* Video Player Display Container framed like a premium workstation */}
        <div className="bg-slate-900 rounded-3xl p-3 shadow-2xl border border-slate-800 relative max-w-4xl mx-auto">
          {/* Header Bar Mock Window Controls */}
          <div className="flex items-center justify-between px-4 pb-3 pt-1 border-b border-slate-800">
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block"></span>
              <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block"></span>
              <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block"></span>
            </div>
            <div className="text-[10px] font-mono text-slate-500 font-bold tracking-wide uppercase flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
              <span>{displayTitle || "Tutorial Video"}</span>
            </div>
            <div className="text-[9px] font-mono text-slate-600 bg-slate-950 px-2.5 py-0.5 rounded border border-slate-800">
              1080P HD
            </div>
          </div>

          <div className="bg-slate-950 rounded-2xl overflow-hidden aspect-video relative flex items-center justify-center mt-3 group/player">
            {displayUrl ? (
              displayType === 'youtube' && embedUrl ? (
                <iframe
                  src={embedUrl}
                  title={displayTitle || "Tutorial Video"}
                  className="w-full h-full border-0 absolute inset-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                ></iframe>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    src={displayUrl}
                    className="w-full h-full object-cover"
                    preload="metadata"
                    playsInline
                    onClick={handleTogglePlay}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                  />

                  {/* Custom Overlay Controls for MP4 video */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/40 flex flex-col justify-between p-4 opacity-0 group-hover/player:opacity-100 transition-opacity duration-300 pointer-events-none">
                    <div className="flex justify-between items-start">
                      <span className="text-white text-[10px] font-bold font-mono tracking-wide px-3 py-1 bg-black/60 backdrop-blur-md rounded-full border border-white/10">
                        {isFallback ? `${t("Fallback:")} ${displayTitle}` : displayTitle}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pointer-events-auto w-full">
                      <div className="flex items-center space-x-3">
                        <button
                          type="button"
                          onClick={handleTogglePlay}
                          className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center duration-200 shadow-md cursor-pointer border-0"
                          title={isPlaying ? "Pause" : "Play"}
                        >
                          {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleFullScreen}
                        className="w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md text-white flex items-center justify-center duration-200 cursor-pointer border-0 animate-fade-in"
                        title="Full Screen"
                      >
                        <Maximize className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Big play button in center if paused */}
                  {!isPlaying && (
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="absolute z-10 w-16 h-16 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-600/40 cursor-pointer duration-300 scale-100 hover:scale-110 border-0"
                    >
                      <Play className="w-6 h-6 fill-current ml-1 animate-pulse" />
                    </button>
                  )}
                </>
              )
            ) : (
              <div className="text-center text-slate-400 p-8">
                <p className="text-sm font-semibold">{t("No tutorial video available at this moment.")}</p>
                <p className="text-xs text-slate-500 mt-1">{t("Please contact our support desk for operational inquiries.")}</p>
              </div>
            )}
          </div>
        </div>

        {/* Feature grid below the video representing system benefits */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto mt-8">
          <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl flex flex-col items-center text-center space-y-1">
            <span className="text-emerald-600 font-extrabold text-xs font-mono">01 / {t("Bilingual")}</span>
            <h4 className="text-slate-800 font-bold text-xs">{t("Hindi & English")}</h4>
            <p className="text-slate-400 text-[10px]">{t("Switch languages instantly in one click")}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl flex flex-col items-center text-center space-y-1">
            <span className="text-emerald-600 font-extrabold text-xs font-mono">02 / {t("Precision")}</span>
            <h4 className="text-slate-800 font-bold text-xs">{t("99.8% Sorting Purity")}</h4>
            <p className="text-slate-400 text-[10px]">{t("Visualizing grading physics and aerodynamics")}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl flex flex-col items-center text-center space-y-1">
            <span className="text-emerald-600 font-extrabold text-xs font-mono">03 / {t("AI Guidance")}</span>
            <h4 className="text-slate-800 font-bold text-xs">{t("24/7 Smart Agent")}</h4>
            <p className="text-slate-400 text-[10px]">{t("Interactive help sidebar loaded on every view")}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl flex flex-col items-center text-center space-y-1">
            <span className="text-emerald-600 font-extrabold text-xs font-mono">04 / {t("Instant RFQ")}</span>
            <h4 className="text-slate-800 font-bold text-xs">{t("Commercial Pricing")}</h4>
            <p className="text-slate-400 text-[10px]">{t("Request quotation synchronized with global currency")}</p>
          </div>
        </div>
      </section>
    );
  };

  const sectionRenderers: Record<string, () => React.ReactNode> = {
    hero: renderCmsHero,
    about: renderCmsAbout,
    products: renderCmsProducts,
    rfq: renderCmsRFQ,
    gallery: renderCmsGallery,
    factory: renderCmsFactory,
    testimonials: renderCmsTestimonials,
    faq: renderCmsFAQ,
    contact: renderCmsContact,
    tutorial: renderCmsTutorial
  };

  return (
    <div id="home-section" className="pb-16">
      {sectionOrder.map((sectionId, index) => {
        const isEnabled = enabledSections[sectionId] !== false;
        if (!isEnabled && !isEditorMode) return null;

        const baseType = getSectionBaseType(sectionId);
        const renderer = sectionRenderers[baseType];
        if (!renderer) return null;

        const { styles, classes } = getSectionStyles(sectionId);
        const isHeroSection = sectionId.startsWith('hero');

        return (
          <div 
            key={sectionId} 
            className={`relative group/section transition-all duration-300 ${
              !isEnabled ? 'opacity-40 border-2 border-dashed border-rose-500/50 bg-rose-500/5 rounded-3xl p-2' : ''
            } ${isHeroSection ? 'bg-[#0a2433]' : ''}`}
            style={isHeroSection ? { backgroundColor: '#0a2433' } : undefined}
          >
            {/* Visual Builder Floating Hover controls for instant visual editing */}
            {isEditorMode && (
              <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 bg-steel-950/95 border border-brand-500 rounded-full px-4 py-1.5 flex items-center space-x-3 shadow-xl opacity-0 group-hover/section:opacity-100 transition-all duration-200 text-xs">
                <span className="text-[10px] font-bold text-brand-400 uppercase tracking-wide border-r border-steel-800 pr-2">
                  {(siteSettings.sectionConfigs?.[sectionId]?.customTitle) || sectionId.replace(/_copy_.*$/, '')}
                </span>

                <button
                  type="button"
                  onClick={() => handleRenameSection(sectionId)}
                  className="text-steel-400 hover:text-white transition-colors bg-transparent border-0 cursor-pointer p-0 flex items-center"
                  title="Rename"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleMoveSection(index, 'up')}
                  disabled={index === 0}
                  className="text-steel-400 hover:text-white transition-colors bg-transparent border-0 cursor-pointer p-0 flex items-center disabled:opacity-30 disabled:pointer-events-none"
                  title="Move Up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleMoveSection(index, 'down')}
                  disabled={index === sectionOrder.length - 1}
                  className="text-steel-400 hover:text-white transition-colors bg-transparent border-0 cursor-pointer p-0 flex items-center disabled:opacity-30 disabled:pointer-events-none"
                  title="Move Down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleDuplicateSection(sectionId)}
                  className="text-steel-400 hover:text-white transition-colors bg-transparent border-0 cursor-pointer p-0 flex items-center"
                  title="Duplicate"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleSectionVisibility(sectionId)}
                  className="text-steel-400 hover:text-white transition-colors bg-transparent border-0 cursor-pointer p-0 flex items-center"
                  title={isEnabled ? "Hide" : "Show"}
                >
                  {isEnabled ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenSectionStyling(sectionId)}
                  className="text-brand-400 hover:text-brand-300 transition-colors bg-transparent border-0 cursor-pointer p-0 flex items-center"
                  title="Style Settings"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteSection(sectionId)}
                  className="text-rose-400 hover:text-rose-300 transition-colors bg-transparent border-0 cursor-pointer p-0 flex items-center"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Hidden banner overlay */}
            {!isEnabled && isEditorMode && (
              <div className="absolute top-1 right-4 bg-rose-600 text-white text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full z-20 shadow-md">
                Hidden on Live Site
              </div>
            )}

            <div className={`${classes}`} style={styles}>
              {renderer()}
            </div>
          </div>
        );
      })}
    </div>
  );
}
