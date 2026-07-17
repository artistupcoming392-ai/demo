import { useState, useMemo } from 'react';
import { initialFAQs } from '../data/blogData';
import { HelpCircle, ChevronDown, ChevronUp, Search, Info } from 'lucide-react';
import { CMSSettings } from '../data/cmsDefaults';
import { translateText } from '../data/translationEngine';

interface FAQSectionProps {
  siteSettings: CMSSettings;
  setActiveTab?: (tab: string) => void;
  currentLanguage?: string;
}

export default function FAQSection({ siteSettings, setActiveTab, currentLanguage = 'en' }: FAQSectionProps) {
  const [expandedFAQId, setExpandedFAQId] = useState<string | null>('faq-1');
  const [faqCategory, setFaqCategory] = useState<string>('All');
  const [faqSearch, setFaqSearch] = useState<string>('');

  const t = (text: string) => translateText(text, currentLanguage, siteSettings?.customTranslations);

  const categories = ['All', 'Customization', 'Export & Shipping', 'Warranty & Spares', 'Installation & Support', 'Quality & Process'];

  const faqList = siteSettings?.faq?.list || initialFAQs;
  const faqHeading = siteSettings?.faq?.heading || "Help, Warranty, & Support FAQs";
  const faqSubheading = siteSettings?.faq?.subheading || "Frequently Answered";

  const translatedFaqList = useMemo(() => {
    return faqList.map(faq => ({
      ...faq,
      question: t(faq.question),
      answer: t(faq.answer),
      category: t(faq.category)
    }));
  }, [faqList, currentLanguage, siteSettings?.customTranslations]);

  // Filter Logic
  const filteredFAQs = useMemo(() => {
    return translatedFaqList.filter((faq) => {
      const originalFaq = faqList.find(f => f.id === faq.id);
      const matchesCat = faqCategory === 'All' || originalFaq?.category === faqCategory;
      const matchesSearch = faq.question.toLowerCase().includes(faqSearch.toLowerCase()) ||
                            faq.answer.toLowerCase().includes(faqSearch.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [translatedFaqList, faqList, faqCategory, faqSearch]);

  const handleToggle = (id: string) => {
    setExpandedFAQId(expandedFAQId === id ? null : id);
  };

  return (
    <div id="faq-section" className="space-y-16 pb-16 pt-32 w-full max-w-[1400px] mx-auto px-6">
      
      {/* Title */}
      <div className="text-center space-y-4">
        <span 
          className="text-xs font-bold tracking-widest uppercase text-brand-600 bg-brand-50 px-3 py-1 rounded-full"
          data-cms-path="faq.subheading"
          data-cms-label="FAQ Subheading"
        >
          {t(faqSubheading)}
        </span>
        <h1 
          className="font-display font-bold text-3xl sm:text-4xl text-steel-900 tracking-tight"
          data-cms-path="faq.heading"
          data-cms-label="FAQ Main Heading"
        >
          {t(faqHeading)}
        </h1>
        <p className="text-steel-600 max-w-2xl mx-auto text-sm sm:text-base font-normal">
          {t("Got inquiries regarding steel thickness, customized voltages, or international logistics? Find answers instantly.")}
        </p>
      </div>

      {/* Filter Row */}
      <div className="space-y-4 border-b border-steel-200 pb-6 pt-4">
        {/* Search */}
        <div className="relative w-full max-w-md mx-auto">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-steel-400" />
          <input
            type="text"
            placeholder={t("Search questions or answers...")}
            value={faqSearch}
            onChange={(e) => setFaqSearch(e.target.value)}
            className="w-full bg-steel-50 border border-steel-200 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-steel-800 placeholder-steel-400 focus:outline-none focus:border-brand-500"
          />
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setFaqCategory(cat);
                setExpandedFAQId(null);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
                faqCategory === cat
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-steel-50 text-steel-600 hover:bg-steel-100 hover:text-brand-600'
              }`}
            >
              {t(cat)}
            </button>
          ))}
        </div>
      </div>

      {/* Accordion List */}
      <div className="space-y-4">
        {filteredFAQs.length > 0 ? (
          filteredFAQs.map((faq) => {
            const isExpanded = expandedFAQId === faq.id;
            const originalIndex = faqList.findIndex(item => item.id === faq.id);
            const pathPrefix = originalIndex !== -1 ? `faq.list.${originalIndex}` : '';
            return (
              <div
                key={faq.id}
                id={`faq-accordion-${faq.id}`}
                className={`border rounded-2xl overflow-hidden transition-all duration-200 bg-white ${
                  isExpanded 
                    ? 'border-brand-500 shadow-md ring-1 ring-brand-500' 
                    : 'border-steel-200 hover:border-brand-500/25'
                }`}
              >
                {/* Accordion Header Trigger */}
                <button
                  onClick={() => handleToggle(faq.id)}
                  className="w-full text-left px-6 py-4.5 flex items-center justify-between text-steel-800 hover:text-brand-700 transition-colors font-semibold text-sm sm:text-base font-display focus:outline-none cursor-pointer"
                >
                  <span 
                    className="pr-4"
                    data-cms-path={pathPrefix ? `${pathPrefix}.question` : undefined}
                    data-cms-label={`FAQ Question ${originalIndex + 1}`}
                  >
                    {faq.question}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-brand-600 shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-steel-400 shrink-0" />
                  )}
                </button>

                {/* Collapsible Answer Panel */}
                {isExpanded && (
                  <div className="px-6 pb-5 pt-1.5 text-xs sm:text-sm text-steel-600 leading-relaxed font-normal whitespace-pre-line border-t border-steel-100/60 bg-steel-50/50">
                    <div className="flex items-start space-x-2.5">
                      <HelpCircle className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
                      <span
                        data-cms-path={pathPrefix ? `${pathPrefix}.answer` : undefined}
                        data-cms-label={`FAQ Answer ${originalIndex + 1}`}
                      >
                        {faq.answer}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 bg-steel-50 border border-dashed border-steel-200 rounded-3xl">
            <p className="text-sm text-steel-400 font-normal">
              {t("No matching questions found. Try modifying your search query.")}
            </p>
          </div>
        )}
      </div>

      {/* Quick Call Out */}
      <div className="bg-brand-50 border border-brand-100 p-6 rounded-2xl flex items-center justify-between flex-col sm:flex-row gap-4">
        <div className="flex items-center space-x-3 text-xs sm:text-sm text-brand-900 font-medium">
          <Info className="w-5.5 h-5.5 text-brand-600 shrink-0" />
          <span>{t("Still have unanswered technical queries about our machines?")}</span>
        </div>
        <button
          onClick={() => {
            if (setActiveTab) {
              setActiveTab('contact');
            } else {
              const contactTabBtn = document.getElementById('nav-btn-contact') || document.getElementById('mobile-nav-btn-contact');
              if (contactTabBtn) contactTabBtn.click();
            }
          }}
          className="bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors cursor-pointer shrink-0 shadow"
        >
          {t("Ask Our Engineers")}
        </button>
      </div>

    </div>
  );
}
