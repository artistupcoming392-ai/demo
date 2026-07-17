import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Globe, MapPin, Coins, Search, Check, RefreshCw, Sparkles, ChevronDown } from 'lucide-react';
import { Language, Country, Currency, initialLanguages, initialCountries, initialCurrencies, autoDetectVisitorSettings } from '../data/translationEngine';

interface GlobalSelectorProps {
  currentLanguage: string;
  setCurrentLanguage: (lang: string) => void;
  currentCountry: string;
  setCurrentCountry: (country: string) => void;
  currentCurrency: string;
  setCurrentCurrency: (currency: string) => void;
  siteSettings: any;
  lightHeaderMode?: boolean; // Whether the header background is white/light or transparent/dark
}

export default function GlobalSelector({
  currentLanguage,
  setCurrentLanguage,
  currentCountry,
  setCurrentCountry,
  currentCurrency,
  setCurrentCurrency,
  siteSettings,
  lightHeaderMode = false
}: GlobalSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'lang' | 'country' | 'currency'>('lang');
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load from siteSettings or local defaults
  const enabledLanguages = (siteSettings?.languagesList || initialLanguages).filter((l: any) => l.enabled !== false);
  const enabledCountries = (siteSettings?.countriesList || initialCountries).filter((c: any) => c.enabled !== false);
  const enabledCurrencies = (siteSettings?.currenciesList || initialCurrencies).filter((c: any) => c.enabled !== false);

  const selectedLanguage = enabledLanguages.find((l: any) => l.code === currentLanguage) || enabledLanguages[0] || initialLanguages[0];
  const selectedCountry = enabledCountries.find((c: any) => c.code === currentCountry) || enabledCountries[0] || initialCountries[0];
  const selectedCurrency = enabledCurrencies.find((c: any) => c.code === currentCurrency) || enabledCurrencies[0] || initialCurrencies[0];

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAutoDetect = () => {
    const detected = autoDetectVisitorSettings();
    setCurrentLanguage(detected.language);
    setCurrentCountry(detected.country);
    setCurrentCurrency(detected.currency);
    setSearchQuery('');
  };

  // Filter lists based on search
  const filteredLanguages = enabledLanguages.filter((l: any) =>
    l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.nativeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredCountries = enabledCountries.filter((c: any) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.currency.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredCurrencies = enabledCurrencies.filter((c: any) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div id="global-localization-selector-root" className="relative font-sans shrink-0" ref={dropdownRef}>
      
      {/* TRIGGER BAR (🌐 Language | 🌍 Country | 💱 Currency) */}
      <button
        id="global-selector-trigger"
        onClick={() => {
          setIsOpen(!isOpen);
          setSearchQuery('');
        }}
        className={`flex items-center space-x-2 py-1.5 px-3 rounded-full border transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer text-[11px] font-bold shadow-xs ${
          isOpen
            ? 'bg-brand-600 border-brand-600 text-white'
            : lightHeaderMode
              ? 'bg-white border-steel-200 text-steel-700 hover:border-brand-500 hover:bg-brand-50/20'
              : 'bg-white/10 backdrop-blur-md border-white/10 text-white hover:bg-white/20 hover:border-white/30'
        }`}
      >
        <span className="flex items-center space-x-1">
          <span>{selectedLanguage.flag}</span>
          <span className="hidden sm:inline">{selectedLanguage.nativeName}</span>
          <span className="inline sm:hidden uppercase">{selectedLanguage.code}</span>
        </span>
        <span className="text-white/30 font-light">|</span>
        <span className="flex items-center space-x-1">
          <span>{selectedCountry.flag}</span>
          <span className="hidden md:inline">{selectedCountry.name}</span>
          <span className="inline md:hidden uppercase">{selectedCountry.code}</span>
        </span>
        <span className="text-white/30 font-light">|</span>
        <span className="flex items-center space-x-1">
          <Coins className="w-3 h-3 opacity-80" />
          <span>{selectedCurrency.symbol} {selectedCurrency.code}</span>
        </span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* PREMIUM DROPDOWN OVERLAY */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="global-selector-dropdown-panel"
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute right-0 mt-2 w-[340px] bg-white border border-steel-200 rounded-2xl shadow-2xl z-50 overflow-hidden flex flex-col"
          >
            {/* Header / Auto Detect banner */}
            <div className="bg-gradient-to-r from-steel-900 to-steel-800 text-white p-3.5 flex items-center justify-between">
              <div>
                <h4 className="font-display font-extrabold text-xs tracking-wider uppercase text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                  Global Localization
                </h4>
                <p className="text-[10px] text-steel-400 font-medium">Enterprise Smart Preferences</p>
              </div>
              <button
                onClick={handleAutoDetect}
                title="Auto-detect preferences using browser telemetry"
                className="flex items-center gap-1 text-[9px] font-bold bg-white/10 hover:bg-white/20 active:scale-95 text-white px-2 py-1.5 rounded-lg border border-white/5 transition-all"
              >
                <RefreshCw className="w-2.5 h-2.5 animate-spin-slow" />
                <span>Auto Detect</span>
              </button>
            </div>

            {/* TAB BUTTONS */}
            <div className="flex border-b border-steel-100 bg-steel-50/55 p-1 shrink-0">
              <button
                onClick={() => { setActiveTab('lang'); setSearchQuery(''); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold transition-all ${
                  activeTab === 'lang'
                    ? 'bg-white text-brand-700 shadow-xs border border-steel-150'
                    : 'text-steel-500 hover:text-steel-800'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Language ({enabledLanguages.length})</span>
              </button>
              <button
                onClick={() => { setActiveTab('country'); setSearchQuery(''); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold transition-all ${
                  activeTab === 'country'
                    ? 'bg-white text-brand-700 shadow-xs border border-steel-150'
                    : 'text-steel-500 hover:text-steel-800'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Country ({enabledCountries.length})</span>
              </button>
              <button
                onClick={() => { setActiveTab('currency'); setSearchQuery(''); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold transition-all ${
                  activeTab === 'currency'
                    ? 'bg-white text-brand-700 shadow-xs border border-steel-150'
                    : 'text-steel-500 hover:text-steel-800'
                }`}
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Currency ({enabledCurrencies.length})</span>
              </button>
            </div>

            {/* SEARCH INPUT */}
            <div className="p-2 border-b border-steel-100 bg-white relative shrink-0">
              <Search className="w-3.5 h-3.5 text-steel-400 absolute left-4.5 top-4.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${activeTab === 'lang' ? 'languages' : activeTab === 'country' ? 'countries' : 'currencies'}...`}
                className="w-full bg-steel-50 border border-steel-150 rounded-xl pl-9 pr-4 py-2 text-xs text-steel-800 focus:outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>

            {/* TAB CONENT PANELS */}
            <div className="max-h-[220px] overflow-y-auto p-1.5 bg-white space-y-0.5">
              
              {/* TAB 1: LANGUAGES */}
              {activeTab === 'lang' && (
                filteredLanguages.length > 0 ? (
                  filteredLanguages.map((l: any) => {
                    const isSelected = l.code === currentLanguage;
                    return (
                      <button
                        key={l.code}
                        onClick={() => {
                          setCurrentLanguage(l.code);
                          setIsOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-brand-50 text-brand-750 font-bold'
                            : 'hover:bg-steel-50 text-steel-700'
                        }`}
                      >
                        <span className="flex items-center space-x-2.5">
                          <span className="text-base leading-none">{l.flag}</span>
                          <span className="font-semibold">{l.name}</span>
                          <span className="text-[10px] text-steel-400">({l.nativeName})</span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" />}
                      </button>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-steel-400 text-xs font-medium">No languages found</div>
                )
              )}

              {/* TAB 2: COUNTRIES */}
              {activeTab === 'country' && (
                filteredCountries.length > 0 ? (
                  filteredCountries.map((c: any) => {
                    const isSelected = c.code === currentCountry;
                    return (
                      <button
                        key={c.code}
                        onClick={() => {
                          setCurrentCountry(c.code);
                          // Auto match country currency if supported
                          const countryCurrency = c.currency;
                          const hasCurrency = enabledCurrencies.some((curr: any) => curr.code === countryCurrency);
                          if (hasCurrency) {
                            setCurrentCurrency(countryCurrency);
                          }
                          setIsOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-brand-50 text-brand-750 font-bold'
                            : 'hover:bg-steel-50 text-steel-700'
                        }`}
                      >
                        <span className="flex items-center space-x-2.5">
                          <span className="text-base leading-none">{c.flag}</span>
                          <span className="font-semibold">{c.name}</span>
                          <span className="text-[10px] text-steel-400 font-mono">({c.phoneCode} | {c.currency})</span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" />}
                      </button>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-steel-400 text-xs font-medium">No countries found</div>
                )
              )}

              {/* TAB 3: CURRENCIES */}
              {activeTab === 'currency' && (
                filteredCurrencies.length > 0 ? (
                  filteredCurrencies.map((c: any) => {
                    const isSelected = c.code === currentCurrency;
                    return (
                      <button
                        key={c.code}
                        onClick={() => {
                          setCurrentCurrency(c.code);
                          setIsOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-brand-50 text-brand-750 font-bold'
                            : 'hover:bg-steel-50 text-steel-700'
                        }`}
                      >
                        <span className="flex items-center space-x-2.5">
                          <span className="w-7 text-center font-mono font-bold text-brand-600 bg-brand-50 border border-brand-100 rounded px-1 text-[10px] leading-relaxed">
                            {c.symbol}
                          </span>
                          <span className="font-semibold">{c.name}</span>
                          <span className="text-[10px] text-steel-400 uppercase font-mono">({c.code})</span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" />}
                      </button>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-steel-400 text-xs font-medium">No currencies found</div>
                )
              )}

            </div>

            {/* Footer indicator */}
            <div className="bg-steel-50/75 border-t border-steel-100 p-2.5 px-3.5 text-[9px] text-steel-400 flex items-center justify-between">
              <span>* Instant localization - page does not reload</span>
              <span className="font-mono uppercase">{currentLanguage}-{currentCountry}</span>
            </div>

          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
