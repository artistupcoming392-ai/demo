import { useState } from 'react';
import { Target, Eye, Star, Milestone, Users, ShieldAlert, Award } from 'lucide-react';
import { CMSSettings } from '../data/cmsDefaults';
import { translateText } from '../data/translationEngine';

interface AboutSectionProps {
  siteSettings: CMSSettings;
  currentLanguage?: string;
}

export default function AboutSection({ siteSettings, currentLanguage }: AboutSectionProps) {
  const [activeMilestone, setActiveMilestone] = useState(0);

  const t = (text: string) => translateText(text, currentLanguage || 'en', siteSettings?.customTranslations);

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

  const milestones = [
    { year: '2000', title: t('Company Founding'), desc: t(about.history) },
    { year: '2005', title: t('First Fine Seed Grader'), desc: t('Successfully design and fabricate our first high-accuracy multi-crop Seed Grading Machine, catering to grain mills and certified seed farmers across Punjab and Haryana.') },
    { year: '2011', title: t('Aerodynamic Gravity Decks'), desc: t('Introduce our multi-fan Gravity Separator Machine, implementing fluidization vibration physics to sort seed batches by density, which quickly becomes an industry standard.') },
    { year: '2017', title: t('Global Export Operations'), desc: t('Begin our international export division, shipping heavy-duty customized seed and fruit grading plant lines to buyers in Bangladesh, Nepal, and the Middle East.') },
    { year: '2022', title: t('Silicone Roller Tech'), desc: t('Launch our gentle fruit handling series, including Apple, Kiwi, and Citrus size grading machines equipped with food-grade silicone rollers to completely prevent skin bruising.') },
    { year: '2026', title: t('Eco-Industrial Modernization'), desc: t('Expand our Ambala fabrication facility to support CNC high-precision laser cutting, electrostatic powder baking tunnels, and custom-designed automated PLC plant integrations.') }
  ];

  const coreValues = [
    { title: t('Durability First'), desc: t('We build machines using premium steel and robust mechanical bearings because we know agricultural plants operate under intense continuous seasonal pressures.') },
    { title: t('Aerodynamic Precision'), desc: t('We integrate advanced fluidization and size screening designs to guarantee purity levels of over 99.8% on every seed lot.') },
    { title: t('Customer Alignment'), desc: t('No facility is identical. We customize every machine — capacity, size, voltage, motor brand, color — to fit your specific operational layout.') },
    { title: t('Integrity & Support'), desc: t('We guarantee lifetime spare parts availability and 24/7 video technician support to ensure your seasonal harvesting runs with zero downtime.') }
  ];

  return (
    <div id="about-section" className="space-y-20 pb-16 pt-32">
      
      {/* 1. COMPACT VISION & MISSION HERO */}
      <section id="about-hero" className="w-full max-w-[1400px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-6 space-y-6">
            <span 
              className="text-xs font-bold tracking-widest uppercase text-brand-600 bg-brand-50 px-3.5 py-1.5 rounded-full inline-block"
              data-cms-path="about.subheading"
              data-cms-label="About Subheading"
            >
              {about.subheading}
            </span>
            <h1 
              className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-steel-900 tracking-tight leading-tight"
              data-cms-path="about.heading"
              data-cms-label="About Main Title"
            >
              {about.heading}
            </h1>
            <p 
              className="text-steel-600 leading-relaxed text-sm sm:text-base font-normal"
              data-cms-path="about.paragraph1"
              data-cms-label="About Main Description"
            >
              {about.paragraph1}
            </p>
            
            <div className="border-l-4 border-brand-600 pl-4 py-1 bg-brand-50/40 rounded-r-xl">
              <p 
                className="text-sm font-semibold text-brand-900 italic leading-relaxed"
                data-cms-path="about.paragraph2"
                data-cms-label="About Highlight Statement"
              >
                {about.paragraph2}
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white border border-steel-200/70 p-6 rounded-2xl shadow-sm space-y-3.5 relative overflow-hidden group hover:border-brand-500/20">
              <div className="absolute top-0 right-0 w-16 h-16 bg-brand-50 rounded-full blur-xl pointer-events-none"></div>
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <Target className="w-5.5 h-5.5" />
              </div>
              <h3 className="font-bold text-lg text-steel-900 font-display">{t("Our Mission")}</h3>
              <p 
                className="text-xs sm:text-sm text-steel-600 font-normal leading-relaxed"
                data-cms-path="about.mission"
                data-cms-label="Our Mission Statement"
              >
                {about.mission}
              </p>
            </div>

            <div className="bg-white border border-steel-200/70 p-6 rounded-2xl shadow-sm space-y-3.5 relative overflow-hidden group hover:border-brand-500/20">
              <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-50 rounded-full blur-xl pointer-events-none"></div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Eye className="w-5.5 h-5.5" />
              </div>
              <h3 className="font-bold text-lg text-steel-900 font-display">{t("Our Vision")}</h3>
              <p 
                className="text-xs sm:text-sm text-steel-600 font-normal leading-relaxed"
                data-cms-path="about.vision"
                data-cms-label="Our Vision Statement"
              >
                {about.vision}
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* 2. EXECUTIVE BOARD DIRECTORY */}
      <section id="executive-board" className="w-full max-w-[1400px] mx-auto px-6 py-4">
        <div className="text-center space-y-4 mb-12">
          <span className="text-xs font-bold tracking-widest uppercase text-brand-600 bg-brand-50 px-3 py-1 rounded-full">
            {t("Corporate Leadership")}
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-steel-900 tracking-tight">
            {t("Board of Directors Messages")}
          </h2>
          <p className="text-steel-600 max-w-2xl mx-auto text-sm sm:text-base font-normal">
            {t("Direct communications from the founders guiding our Ambala-based engineering plant.")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Chairman card */}
          <div className="bg-white border border-steel-200 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-center md:items-start gap-6">
            <img
              src={about.chairmanImage}
              alt={`${about.chairmanName} - Chairman & Founder of Dhiman Agro Tech`}
              className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl object-cover border border-steel-200 shrink-0"
              referrerPolicy="no-referrer"
              loading="lazy"
              data-cms-path="about.chairmanImage"
              data-cms-type="image"
              data-cms-label="Chairman Headshot"
            />
            <div className="space-y-3 text-center md:text-left flex-1">
              <p 
                className="text-xs sm:text-sm text-steel-600 italic leading-relaxed"
                data-cms-path="about.chairmanMessage"
                data-cms-label="Chairman Message"
              >
                "{about.chairmanMessage}"
              </p>
              <div className="pt-2">
                <h4 
                  className="font-bold text-base text-steel-900"
                  data-cms-path="about.chairmanName"
                  data-cms-label="Chairman Name"
                >
                  {about.chairmanName}
                </h4>
                <span 
                  className="text-xs text-brand-600 font-bold uppercase tracking-wider block mt-0.5"
                  data-cms-path="about.chairmanTitle"
                  data-cms-label="Chairman Title"
                >
                  {about.chairmanTitle}
                </span>
              </div>
            </div>
          </div>

          {/* CEO card */}
          <div className="bg-white border border-steel-200 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-center md:items-start gap-6">
            <img
              src={about.ceoImage}
              alt={`${about.ceoName} - CEO of Dhiman Agro Tech Ambala`}
              className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl object-cover border border-steel-200 shrink-0"
              referrerPolicy="no-referrer"
              loading="lazy"
              data-cms-path="about.ceoImage"
              data-cms-type="image"
              data-cms-label="CEO Headshot"
            />
            <div className="space-y-3 text-center md:text-left flex-1">
              <p 
                className="text-xs sm:text-sm text-steel-600 italic leading-relaxed"
                data-cms-path="about.ceoMessage"
                data-cms-label="CEO Message"
              >
                "{about.ceoMessage}"
              </p>
              <div className="pt-2">
                <h4 
                  className="font-bold text-base text-steel-900"
                  data-cms-path="about.ceoName"
                  data-cms-label="CEO Name"
                >
                  {about.ceoName}
                </h4>
                <span 
                  className="text-xs text-emerald-600 font-bold uppercase tracking-wider block mt-0.5"
                  data-cms-path="about.ceoTitle"
                  data-cms-label="CEO Title"
                >
                  {about.ceoTitle}
                </span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. DYNAMIC TIMELINE OF MILESTONES */}
      <section id="milestones-timeline" className="bg-steel-100/70 border-y border-steel-200/60 py-20 px-4">
        <div className="w-full max-w-[1400px] mx-auto px-6">
          <div className="text-center space-y-4">
            <span className="text-xs font-bold tracking-widest uppercase text-brand-600 bg-brand-100/50 px-3 py-1 rounded-full">
              {t("Growth Timeline")}
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-steel-900 tracking-tight">
              {t("Our Historical Milestones")}
            </h2>
            <p className="text-steel-600 max-w-2xl mx-auto text-sm sm:text-base font-normal">
              {t("Click on each year to view the evolution of Dhiman Agro Tech Co. from a local engineering workshop to a global machinery exporter.")}
            </p>
          </div>

          {/* Timeline Node Selector */}
          <div className="mt-14 space-y-8">
            <div className="relative flex items-center justify-between max-w-4xl mx-auto">
              <div className="absolute left-0 right-0 h-1.5 bg-steel-200 top-1/2 -translate-y-1/2 z-0 rounded"></div>
              {milestones.map((milestone, idx) => {
                const isActive = activeMilestone === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => setActiveMilestone(idx)}
                    className="relative z-10 flex flex-col items-center group cursor-pointer"
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-xs shadow-md transition-all duration-200 ${
                        isActive
                          ? 'bg-brand-600 text-white ring-4 ring-brand-100 scale-110'
                          : 'bg-white text-steel-600 border border-steel-300 hover:border-brand-500 hover:text-brand-600'
                      }`}
                    >
                      {milestone.year}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Milestone Detail Display */}
            <div id="milestone-details" className="bg-white p-8 sm:p-10 rounded-2xl border border-steel-200/70 shadow-md max-w-4xl mx-auto relative overflow-hidden flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-8">
              <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <Milestone className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display font-bold text-xl text-steel-900">
                  {milestones[activeMilestone].year}: {milestones[activeMilestone].title}
                </h3>
                <p 
                  className="text-steel-600 text-sm sm:text-base leading-relaxed font-normal"
                  data-cms-path={activeMilestone === 0 ? "about.history" : undefined}
                  data-cms-label={activeMilestone === 0 ? "About History Paragraph" : undefined}
                >
                  {milestones[activeMilestone].desc}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. COMPANY CORE VALUES */}
      <section id="core-values" className="bg-steel-900 text-white py-20 px-4 rounded-3xl w-full max-w-[1400px] mx-auto px-6 relative overflow-hidden">
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-brand-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center space-y-4 max-w-2xl mx-auto">
            <span className="text-[10px] font-bold tracking-widest uppercase text-brand-400">
              {t("Our Principles")}
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold font-display tracking-tight text-white">
              {t("The Engineering Values We Uphold")}
            </h2>
            <p className="text-steel-300 text-sm font-light">
              {t("We operate under strict quality frameworks to ensure that partnering with Dhiman Agro Tech means securing long-term wealth, peace of mind, and processing efficiency.")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-14">
            {coreValues.map((val, idx) => (
              <div
                key={idx}
                className="bg-white/5 border border-white/10 p-7 rounded-2xl hover:bg-white/8 hover:border-brand-500/25 transition-all duration-200 flex items-start space-x-4"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-400 flex items-center justify-center shrink-0">
                  <Star className="w-5.5 h-5.5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-bold text-base sm:text-lg text-white font-display">
                    {val.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-steel-300 font-light leading-relaxed">
                    {val.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
