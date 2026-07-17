import { useState } from 'react';
import { 
  FileDown, Search, Filter, Globe, Info, Download, Eye, FileText, 
  HelpCircle, ChevronRight, FileArchive, Layers
} from 'lucide-react';
import { translateText } from '../data/translationEngine';

interface ResourcesSectionProps {
  siteSettings: any;
  currentLanguage: string;
  documents?: any[];
}

const CATEGORIES_LIST = [
  'All',
  'Company Brochures',
  'Product Catalogs',
  'Pamphlets',
  'Flyers',
  'Visiting Cards',
  'Company Profile',
  'Product Manuals',
  'Technical Datasheets',
  'Certificates',
  'Price Lists'
];

export default function ResourcesSection({ siteSettings, currentLanguage, documents = [] }: ResourcesSectionProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [activePreviewUrl, setActivePreviewUrl] = useState<string | null>(null);

  const t = (text: string) => translateText(text, currentLanguage, siteSettings?.customTranslations);

  // Map public documents from the Document Library to the brochure schema
  const libraryPublicDocuments = (documents || [])
    .filter((doc: any) => doc.isPublic)
    .map((doc: any) => ({
      id: doc.id || `doc-${Date.now()}-${Math.random()}`,
      title: doc.name,
      category: doc.category || 'Company Brochures',
      description: `Version: ${doc.version || 'v1.0'} • Uploaded: ${doc.uploadDate ? new Date(doc.uploadDate).toLocaleDateString() : 'Recent'}`,
      language: 'English',
      fileSize: doc.fileSize || 'N/A',
      fileUrl: doc.fileUrl,
      thumbnailUrl: ''
    }));

  const brochures = [...(siteSettings.brochures || []), ...libraryPublicDocuments];

  // Filter brochures
  const filteredBrochures = brochures.filter((bro: any) => {
    const matchesSearch = 
      bro.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (bro.description && bro.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
      bro.category.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = selectedCategory === 'All' || bro.category === selectedCategory;
    
    const matchesLanguage = selectedLanguage === 'All' || bro.language.toLowerCase() === selectedLanguage.toLowerCase();

    return matchesSearch && matchesCategory && matchesLanguage;
  });

  // Unique languages for filter list
  const availableLanguages = ['All', ...Array.from(new Set(brochures.map((b: any) => b.language)))];

  const getFileIcon = (url: string) => {
    const ext = url.split('.').pop()?.toLowerCase() || '';
    if (ext === 'pdf') return FileText;
    if (ext === 'zip' || ext === 'rar') return FileArchive;
    return FileText;
  };

  return (
    <div id="resources-section" className="space-y-12 pb-16 pt-32 w-full max-w-[1400px] mx-auto px-6">
      
      {/* Header and Introduction */}
      <div className="text-center space-y-4">
        <span className="text-xs font-bold tracking-widest uppercase text-brand-600 bg-brand-50 px-3 py-1 rounded-full">
          {t("Enterprise Knowledge & Media Library")}
        </span>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-steel-900 tracking-tight">
          {t("Resources & Download Center")}
        </h1>
        <p className="text-steel-600 max-w-2xl mx-auto text-sm sm:text-base font-normal">
          {t("Access full-resolution corporate brochures, product specifications, catalogues, operation manuals, ex-works price lists and plant certifications directly from Dhiman Agro Tech Co.")}
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-steel-200/80 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-steel-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={t("Search by title, description or tag...")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-steel-50 border border-steel-200 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-steel-800 focus:outline-none focus:border-brand-500 placeholder-steel-400 font-medium"
            />
          </div>

          {/* Category Quick Select */}
          <div className="relative">
            <Layers className="w-4 h-4 text-steel-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-steel-50 border border-steel-200 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-steel-800 focus:outline-none focus:border-brand-500 cursor-pointer font-bold"
            >
              <option value="All">{t("All Categories")}</option>
              {CATEGORIES_LIST.slice(1).map(cat => (
                <option key={cat} value={cat}>{t(cat)}</option>
              ))}
            </select>
          </div>

          {/* Language Quick Select */}
          <div className="relative">
            <Globe className="w-4 h-4 text-steel-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full bg-steel-50 border border-steel-200 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-steel-800 focus:outline-none focus:border-brand-500 cursor-pointer font-bold"
            >
              <option value="All">{t("All Languages")}</option>
              {availableLanguages.slice(1).map((lang: any) => (
                <option key={lang} value={lang}>{t(lang)}</option>
              ))}
            </select>
          </div>

        </div>

        {/* Category Pills Slider */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {CATEGORIES_LIST.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-steel-50 text-steel-600 hover:bg-steel-100 hover:text-brand-600 border border-steel-150'
              }`}
            >
              {t(cat)}
            </button>
          ))}
        </div>
      </div>

      {/* Resource Grid list */}
      {filteredBrochures.length === 0 ? (
        <div className="bg-steel-50 rounded-2xl border-2 border-dashed border-steel-200 p-12 text-center space-y-3">
          <Info className="w-10 h-10 text-brand-600 mx-auto" />
          <h3 className="font-display font-bold text-base text-steel-800">
            {t("No matches found for active filters")}
          </h3>
          <p className="text-xs text-steel-500 max-w-md mx-auto">
            {t("Try widening your searches, clearing the text query filters, or selecting 'All' in the dropdown controllers.")}
          </p>
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('All');
              setSelectedLanguage('All');
            }}
            className="text-xs font-bold text-brand-600 hover:text-brand-700 underline"
          >
            {t("Reset Search Filters")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredBrochures.map((bro: any) => {
            const IconComponent = getFileIcon(bro.fileUrl);
            return (
              <div
                key={bro.id}
                id={`brochure-card-${bro.id}`}
                className="bg-white border border-steel-200/80 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group"
              >
                {/* Visual Cover/Thumbnail */}
                <div className="relative h-44 bg-gradient-to-br from-brand-50 to-steel-100 flex items-center justify-center border-b border-steel-100 p-5 overflow-hidden shrink-0">
                  {bro.thumbnailUrl ? (
                    <img 
                      src={bro.thumbnailUrl} 
                      alt={bro.title} 
                      className="w-24 h-32 object-cover rounded shadow-md group-hover:scale-105 transition-transform duration-300 border border-steel-200" 
                    />
                  ) : (
                    <div className="w-24 h-32 bg-white rounded shadow-md border border-steel-150 flex flex-col justify-between p-3 group-hover:scale-105 transition-all duration-300">
                      <div className="flex justify-between items-start">
                        <IconComponent className="w-6 h-6 text-brand-600" />
                        <span className="text-[8px] font-bold text-steel-400 font-mono uppercase bg-steel-50 px-1 py-0.5 rounded border">
                          {bro.fileUrl.split('.').pop()?.slice(0, 3) || 'DOC'}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="w-full h-1.5 bg-brand-200/50 rounded-full" />
                        <div className="w-4/5 h-1.5 bg-steel-100 rounded-full" />
                        <div className="w-3/5 h-1.5 bg-steel-100 rounded-full" />
                      </div>
                      <span className="text-[7px] font-bold tracking-widest text-brand-700 uppercase leading-none block font-display">
                        DHIMAN AGRO
                      </span>
                    </div>
                  )}

                  {/* Absolute category tag */}
                  <span className="absolute bottom-3 left-3 bg-brand-600 text-white text-[9px] font-extrabold px-2.5 py-0.5 rounded-md uppercase tracking-wider">
                    {t(bro.category)}
                  </span>

                  {/* Absolute size tag */}
                  <span className="absolute bottom-3 right-3 bg-white/95 text-steel-600 text-[9px] font-bold px-2 py-0.5 rounded border border-steel-150 font-mono">
                    {bro.fileSize}
                  </span>
                </div>

                {/* Card Content block */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[10px] text-brand-700 font-bold">
                      <Globe className="w-3.5 h-3.5" />
                      <span>{t(bro.language)} {t("Language Edition")}</span>
                    </div>
                    <h3 className="font-display font-bold text-sm sm:text-base text-steel-900 group-hover:text-brand-700 transition-colors line-clamp-1">
                      {bro.title}
                    </h3>
                    <p className="text-xs text-steel-500 leading-relaxed font-normal line-clamp-2">
                      {bro.description || t("No description supplied for this enterprise asset catalog documentation file.")}
                    </p>
                  </div>

                  {/* CTAs */}
                  <div className="flex gap-2 pt-2 text-xs">
                    <a
                      href={bro.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 bg-brand-600 hover:bg-brand-700 text-white font-bold py-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-brand-500/10 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>{t("Download File")}</span>
                    </a>
                    <button
                      onClick={() => setActivePreviewUrl(bro.fileUrl)}
                      className="px-3 bg-steel-50 hover:bg-steel-100 text-steel-600 border border-steel-200 font-bold py-2 rounded-xl flex items-center justify-center cursor-pointer transition-colors"
                      title={t("Preview Document")}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PDF / Document Preview Iframe Modal Overlay */}
      {activePreviewUrl && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-4xl h-[85vh] rounded-2xl overflow-hidden shadow-2xl flex flex-col border border-steel-200">
            <div className="bg-steel-50 border-b border-steel-200 px-5 py-3 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-brand-600" />
                <span className="font-display font-bold text-xs sm:text-sm text-steel-800 uppercase tracking-wider">{t("Document Preview Frame")}</span>
              </div>
              <button 
                onClick={() => setActivePreviewUrl(null)}
                className="text-steel-400 hover:text-steel-600 font-extrabold text-lg cursor-pointer bg-steel-100 hover:bg-steel-200 w-8 h-8 rounded-full flex items-center justify-center transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="flex-grow bg-steel-100 relative">
              {activePreviewUrl.endsWith('.pdf') || activePreviewUrl.includes('pdf') ? (
                <iframe
                  src={`https://docs.google.com/gview?url=${encodeURIComponent(activePreviewUrl)}&embedded=true`}
                  className="w-full h-full border-none"
                  title="Document Preview"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 space-y-3">
                  <FileText className="w-12 h-12 text-brand-600 animate-pulse" />
                  <h4 className="font-bold text-steel-800 text-sm sm:text-base">{t("Dynamic Document Preview")}</h4>
                  <p className="text-xs text-steel-500 max-w-sm">
                    {t("The selected resource document cannot be dynamically embedded within browser iframes. Please proceed to download it directly or open it in a secondary tab.")}
                  </p>
                  <div className="flex gap-2 pt-2">
                    <a
                      href={activePreviewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-xl"
                    >
                      {t("Open in New Tab")}
                    </a>
                    <button
                      onClick={() => setActivePreviewUrl(null)}
                      className="bg-steel-200 hover:bg-steel-300 text-steel-600 font-bold text-xs px-4 py-2 rounded-xl"
                    >
                      {t("Close Preview")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Support FAQ & Custom Quote section */}
      <div className="bg-gradient-to-br from-[#1b8058]/5 to-brand-50 rounded-3xl p-8 sm:p-10 border border-[#1b8058]/10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl text-center md:text-left">
          <h3 className="font-display font-extrabold text-base sm:text-lg text-steel-900 uppercase tracking-wide">
            {t("Looking for Custom Mill Engineering layouts?")}
          </h3>
          <p className="text-xs sm:text-sm text-steel-600 leading-relaxed font-normal">
            {t("If you require customized machine schematics, mill CAD drawings, ex-works prices or tailored equipment brochures for your upcoming grading installations, our Ambala works desk is ready to help.")}
          </p>
        </div>
        <button
          onClick={() => {
            // Find and click contact button/tab
            const btn = document.getElementById('nav-btn-contact');
            if (btn) btn.click();
            else window.location.hash = 'contact';
          }}
          className="bg-[#1b8058] hover:bg-[#146344] text-white font-extrabold text-xs px-6 py-3 rounded-xl shadow-md cursor-pointer transition-all shrink-0 uppercase tracking-wider flex items-center gap-1.5"
        >
          <span>{t("Contact Ambala Works")}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
}
