import { useState, useEffect } from 'react';
import { Menu, X, Leaf, HelpCircle, FileText, Phone, Settings, Info, Box, Image as ImageIcon, Search, MessageCircle, Sparkles, User } from 'lucide-react';
import { CMSSettings } from '../data/cmsDefaults';
import GlobalSelector from './GlobalSelector';
import { translateText } from '../data/translationEngine';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenAdmin: () => void;
  adminCount: number;
  siteSettings: CMSSettings;
  currentLanguage: string;
  setCurrentLanguage: (lang: string) => void;
  currentCountry: string;
  setCurrentCountry: (country: string) => void;
  currentCurrency: string;
  setCurrentCurrency: (currency: string) => void;
}

const iconMap: Record<string, any> = {
  home: Leaf,
  about: Info,
  products: Box,
  gallery: ImageIcon,
  blog: FileText,
  faq: HelpCircle,
  contact: Phone
};

export default function Header({ 
  activeTab, 
  setActiveTab, 
  onOpenAdmin, 
  adminCount, 
  siteSettings,
  currentLanguage,
  setCurrentLanguage,
  currentCountry,
  setCurrentCountry,
  currentCurrency,
  setCurrentCurrency
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTooltip, setActiveTooltip] = useState<{ text: string; top: number } | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const t = (text: string) => translateText(text, currentLanguage, siteSettings?.customTranslations);

  const rawMenuItems = siteSettings.header?.menuItems || [
    { label: "Home", tab: "home" },
    { label: "About Us", tab: "about" },
    { label: "Our Machinery", tab: "products" },
    { label: "Gallery", tab: "gallery" },
    { label: "Blog", tab: "blog" },
    { label: "FAQs", tab: "faq" },
    { label: "Contact Us", tab: "contact" }
  ];

  const menuItems = rawMenuItems.map(item => ({
    ...item,
    label: t(item.label)
  }));

  const logoText = t(siteSettings.header?.logoText || "Dhiman");
  const ctaText = t(siteSettings.header?.ctaText || "Request a Quote");

  const isTransparentTop = !isScrolled && activeTab === 'home';

  return (
    <>
      {/* ========================================================================= */}
      {/* DESKTOP VIEW: FLOATING BRAND CARD & VERTICAL STICKY NAVIGATION SIDEBAR    */}
      {/* ========================================================================= */}
      <div className="hidden lg:block">
        {/* Top-Left Floating Brand & Preferences Card */}
        <div
          id="header-brand-desktop"
          className={`fixed top-5 left-6 z-50 flex items-center space-x-4 backdrop-blur-md transition-all duration-300 px-4 py-2.5 rounded-2xl w-[499.679px] h-[56.8125px] ${
            isScrolled
              ? 'bg-white/95 border border-slate-200/50 shadow-xl'
              : 'bg-white/10 border border-white/15 shadow-none text-white'
          }`}
        >
          {/* Brand click triggers scroll to home */}
          <div
            className="flex items-center space-x-3 cursor-pointer group"
            onClick={() => handleNavClick('home')}
          >
            {siteSettings.logoUrl ? (
              <div className="w-14 h-14 flex items-center justify-center overflow-hidden shrink-0 transition-all duration-300">
                <img 
                  src={siteSettings.logoUrl} 
                  alt={logoText} 
                  className="max-w-full max-h-full object-contain transition-all duration-300 hover:scale-105" 
                  referrerPolicy="no-referrer" 
                />
              </div>
            ) : (
              <svg viewBox="0 0 100 100" className="w-14 h-14 shrink-0 transition-all duration-300 group-hover:scale-105" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M 46,68 C 30,68 15,55 15,45 C 28,40 45,52 46,68 Z"
                  className={isScrolled ? "fill-emerald-400 stroke-emerald-600" : "fill-emerald-400 stroke-white"}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M 49,68 C 52,48 74,28 85,25 C 80,45 68,68 49,71 Z"
                  className={isScrolled ? "fill-emerald-600 stroke-emerald-800" : "fill-emerald-500 stroke-white"}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M 49,68 C 60,50 72,36 85,25"
                  className={isScrolled ? "stroke-emerald-800" : "stroke-white"}
                  strokeWidth="2"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            )}
            <div className="flex flex-col justify-center">
              <span 
                className={`block font-black text-2xl tracking-tight leading-none transition-colors duration-300 ${
                  isScrolled ? 'text-slate-900' : 'text-white'
                }`}
                data-cms-path="header.logoText"
                data-cms-label="Logo Brand Name"
              >
                {logoText}
              </span>
              <span className={`block text-[10px] font-bold tracking-[0.2em] uppercase leading-none mt-1 transition-colors duration-300 ${
                isScrolled ? 'text-emerald-700' : 'text-emerald-300'
              }`}>
                {t(siteSettings.tagline || "Agro Tech Co")}
              </span>
            </div>
          </div>

          {/* Regional Selector inside the top-left brand card */}
          <div className={`h-8 w-[1px] transition-colors duration-300 ${isScrolled ? 'bg-slate-200' : 'bg-white/20'}`} />
          <GlobalSelector
            currentLanguage={currentLanguage}
            setCurrentLanguage={setCurrentLanguage}
            currentCountry={currentCountry}
            setCurrentCountry={setCurrentCountry}
            currentCurrency={currentCurrency}
            setCurrentCurrency={setCurrentCurrency}
            siteSettings={siteSettings}
            lightHeaderMode={isScrolled}
          />
        </div>

        {/* Inline styles for perfect spring-physics floating tooltip animations */}
        <style>{`
          @keyframes tooltip-fade-in {
            from {
              opacity: 0;
              transform: translateY(-50%) translateX(8px) scale(0.92);
            }
            to {
              opacity: 1;
              transform: translateY(-50%) translateX(0) scale(1);
            }
          }
          .animate-tooltip {
            animation: tooltip-fade-in 150ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
        `}</style>

        {/* Right-Side Vertical Sticky Slim Navigation Line / Rail */}
        <div 
          id="vertical-sticky-sidebar"
          className={`fixed right-6 top-1/2 -translate-y-1/2 z-50 flex flex-col items-center pt-[9px] pb-[12px] pr-[8px] pl-[11px] backdrop-blur-md rounded-[28.68435px] border-[0.8px] space-y-3 w-[55.6px] h-[542.55px] text-[9px] leading-[8px] max-h-[85vh] overflow-y-auto no-scrollbar transition-all duration-300 ${
            isScrolled
              ? 'bg-white/95 border-slate-200/60 shadow-2xl'
              : 'bg-white/10 border-white/15 shadow-none'
          }`}
        >
          {/* Main Navigation Menu Items */}
          {menuItems.map((item, idx) => {
            const Icon = iconMap[item.tab] || Info;
            const isActive = activeTab === item.tab;
            return (
              <div key={item.tab} className="relative flex items-center justify-end group">
                {/* Circular Nav Button */}
                <button
                  id={`nav-btn-${item.tab}`}
                  onClick={() => handleNavClick(item.tab)}
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setActiveTooltip({ text: item.label, top: rect.top + rect.height / 2 });
                  }}
                  onMouseLeave={() => setActiveTooltip(null)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-400 scale-110'
                      : isScrolled
                        ? 'bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 shadow-sm border border-slate-100'
                        : 'bg-white/5 hover:bg-white/15 text-white/90 hover:text-white border border-white/10'
                  }`}
                  data-cms-path={`header.menuItems.${idx}.label`}
                  data-cms-label={`Menu Item: ${item.label}`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </button>
              </div>
            );
          })}

          {/* Sleek Vertical Divider */}
          <div className={`w-8 h-[1px] my-1 transition-colors duration-300 ${isScrolled ? 'bg-slate-200' : 'bg-white/20'}`} />

          {/* Search Button */}
          <div className="relative flex items-center justify-end group">
            <button
              onClick={() => {
                const query = prompt(t("Enter search query:"));
                if (query) {
                  setActiveTab('products');
                  setTimeout(() => {
                    window.dispatchEvent(new CustomEvent('search-products', { detail: query }));
                  }, 150);
                }
              }}
              onMouseEnter={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setActiveTooltip({ text: t("Search Machinery"), top: rect.top + rect.height / 2 });
              }}
              onMouseLeave={() => setActiveTooltip(null)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer ${
                isScrolled
                  ? 'bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 shadow-sm border border-slate-100'
                  : 'bg-white/5 hover:bg-white/15 text-white/90 hover:text-white border border-white/10'
              }`}
            >
              <Search className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Call Button */}
          <div className="relative flex items-center justify-end group">
            <a
              href={`tel:${siteSettings.contact?.phone || '+91-98765-43210'}`}
              onMouseEnter={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setActiveTooltip({ text: t("Call Sales"), top: rect.top + rect.height / 2 });
              }}
              onMouseLeave={() => setActiveTooltip(null)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer ${
                isScrolled
                  ? 'bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 shadow-sm border border-slate-100'
                  : 'bg-white/5 hover:bg-white/15 text-white/90 hover:text-white border border-white/10'
              }`}
            >
              <Phone className="w-4.5 h-4.5" />
            </a>
          </div>

          {/* WhatsApp Button */}
          <div className="relative flex items-center justify-end group">
            <a
              href={`https://wa.me/${(siteSettings.contact?.whatsapp || '+919876543210').replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setActiveTooltip({ text: t("WhatsApp Chat"), top: rect.top + rect.height / 2 });
              }}
              onMouseLeave={() => setActiveTooltip(null)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer ${
                isScrolled
                  ? 'bg-emerald-50 hover:bg-emerald-600 text-emerald-600 hover:text-white shadow-sm border border-emerald-100'
                  : 'bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              <MessageCircle className="w-4.5 h-4.5" />
            </a>
          </div>

          {/* Request Quote Button */}
          <div className="relative flex items-center justify-end group">
            <button
              onClick={() => handleNavClick('rfq')}
              onMouseEnter={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setActiveTooltip({ text: ctaText, top: rect.top + rect.height / 2 });
              }}
              onMouseLeave={() => setActiveTooltip(null)}
              className="w-10 h-10 rounded-full flex items-center justify-center bg-brand-600 hover:bg-brand-700 text-white shadow-md shadow-brand-600/10 hover:shadow-brand-600/20 transition-all duration-300 cursor-pointer"
            >
              <FileText className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* AI Chat Button */}
          <div className="relative flex items-center justify-end group">
            <button
              onClick={() => {
                window.dispatchEvent(new Event('open-dhiman-ai-chat'));
              }}
              onMouseEnter={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setActiveTooltip({ text: t("AI Sales Assistant"), top: rect.top + rect.height / 2 });
              }}
              onMouseLeave={() => setActiveTooltip(null)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer ${
                isScrolled
                  ? 'bg-brand-50 hover:bg-brand-100 text-brand-700 shadow-sm border border-brand-100'
                  : 'bg-white/5 hover:bg-white/15 text-white border border-white/10'
              }`}
            >
              <Sparkles className="w-4.5 h-4.5 text-amber-500 animate-pulse" />
            </button>
          </div>
        </div>

        {/* Floating Custom Tooltip Rendered Outside the scroll container */}
        {activeTooltip && (
          <div
            style={{
              top: `${activeTooltip.top}px`,
              right: '84px'
            }}
            className="fixed -translate-y-1/2 z-[9999] px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md text-white text-[11px] font-bold tracking-wide shadow-lg border border-white/15 pointer-events-none whitespace-nowrap animate-tooltip"
          >
            {activeTooltip.text}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MOBILE VIEW: COMPACT HORIZONTAL FLOATING HEADER                           */}
      {/* ========================================================================= */}
      <header
        id="main-header"
        style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
        className={`lg:hidden fixed top-0 left-0 w-full z-40 transition-all duration-300 border-b ${
          isScrolled
            ? 'bg-white shadow-md border-slate-100 py-3'
            : 'bg-white/10 backdrop-blur-md border-white/10 py-4 text-white shadow-none'
        }`}
      >
        <div className="w-full max-w-[1400px] mx-auto px-4">
          <div className="flex items-center justify-between">
            {/* Logo Brand */}
            <div
              className="flex items-center space-x-3 cursor-pointer group"
              onClick={() => handleNavClick('home')}
            >
              {siteSettings.logoUrl ? (
                <div className="w-11 h-11 flex items-center justify-center overflow-hidden shrink-0 transition-colors duration-300">
                  <img 
                    src={siteSettings.logoUrl} 
                    alt={logoText} 
                    className="max-w-full max-h-full object-contain" 
                    referrerPolicy="no-referrer" 
                  />
                </div>
              ) : (
                <svg viewBox="0 0 100 100" className="w-11 h-11 shrink-0" xmlns="http://www.w3.org/2000/svg">
                  <path
                    d="M 46,68 C 30,68 15,55 15,45 C 28,40 45,52 46,68 Z"
                    className={`transition-all duration-300 ${isScrolled ? 'fill-emerald-400 stroke-emerald-600' : 'fill-emerald-400 stroke-white'}`}
                    strokeWidth="2.5"
                  />
                  <path
                    d="M 49,68 C 52,48 74,28 85,25 C 80,45 68,68 49,71 Z"
                    className={`transition-all duration-300 ${isScrolled ? 'fill-emerald-600 stroke-emerald-800' : 'fill-emerald-50 stroke-white'}`}
                    strokeWidth="2.5"
                  />
                </svg>
              )}
              <div className="flex flex-col justify-center">
                <span className={`block font-black text-lg tracking-tight leading-none transition-colors duration-300 ${isScrolled ? 'text-slate-900' : 'text-white'}`}>
                  {logoText}
                </span>
                <span className={`block text-[8px] font-bold tracking-[0.2em] uppercase leading-none mt-0.5 transition-colors duration-300 ${isScrolled ? 'text-emerald-700' : 'text-emerald-300'}`}>
                  {t(siteSettings.tagline || "Agro Tech Co")}
                </span>
              </div>
            </div>

            {/* Mobile Menu Toggle Button */}
            <button
              id="mobile-menu-toggle"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`p-2 rounded-lg transition-colors ${isScrolled ? 'text-slate-700 hover:bg-slate-50' : 'text-white hover:bg-white/10'}`}
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div id="mobile-nav-drawer" className="absolute top-full left-0 w-full bg-white shadow-xl border-t border-slate-100 py-4 px-4 space-y-3 animate-in fade-in slide-in-from-top-5 duration-200">
            {/* Global selector inside mobile drawer */}
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-2">{t("Regional Preferences")}</label>
              <GlobalSelector
                currentLanguage={currentLanguage}
                setCurrentLanguage={setCurrentLanguage}
                currentCountry={currentCountry}
                setCurrentCountry={setCurrentCountry}
                currentCurrency={currentCurrency}
                setCurrentCurrency={setCurrentCurrency}
                siteSettings={siteSettings}
                lightHeaderMode={true}
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5 py-2">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  const query = prompt(t("Enter search query:"));
                  if (query) {
                    setActiveTab('products');
                    setTimeout(() => {
                      window.dispatchEvent(new CustomEvent('search-products', { detail: query }));
                    }, 150);
                  }
                }}
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-50 hover:bg-brand-50 hover:text-brand-600 text-slate-600 transition-all"
              >
                <Search className="w-5 h-5 mb-1" />
                <span className="text-[9px] font-medium">{t("Search")}</span>
              </button>

              <a
                href={`tel:${siteSettings.contact?.phone || '+91-98765-43210'}`}
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-50 hover:bg-brand-50 hover:text-brand-600 text-slate-600 transition-all"
              >
                <Phone className="w-5 h-5 mb-1" />
                <span className="text-[9px] font-medium">{t("Call")}</span>
              </a>

              <a
                href={`https://wa.me/${(siteSettings.contact?.whatsapp || '+919876543210').replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:text-emerald-600 text-slate-600 transition-all"
              >
                <span className="text-[11px] font-black tracking-wider text-emerald-500 mb-1">WH</span>
                <span className="text-[9px] font-medium">{t("WhatsApp")}</span>
              </a>

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  window.dispatchEvent(new Event('open-dhiman-ai-chat'));
                }}
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 transition-all"
              >
                <span className="text-[11px] font-black tracking-wider text-amber-500 mb-1">AI</span>
                <span className="text-[9px] font-bold">{t("AI Chat")}</span>
              </button>
            </div>

            <div className="space-y-1">
              {menuItems.map((item) => (
                <button
                  key={item.tab}
                  onClick={() => handleNavClick(item.tab)}
                  className={`w-full text-left px-4 py-3 rounded-lg text-sm font-semibold flex items-center transition-colors duration-200 ${
                    activeTab === item.tab
                      ? 'bg-brand-50 text-brand-700 border-l-4 border-brand-600'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-brand-600'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 mt-2 px-4">
              <button
                onClick={() => handleNavClick('rfq')}
                className="w-full bg-brand-600 hover:bg-brand-700 text-white text-center py-2.5 rounded-lg text-sm font-semibold shadow-md"
              >
                {ctaText}
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
