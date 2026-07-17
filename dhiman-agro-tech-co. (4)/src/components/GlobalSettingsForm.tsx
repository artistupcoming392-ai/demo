import React, { useState } from 'react';
import { 
  Building2, Image as ImageIcon, Phone, Mail, MapPin, 
  Clock, Landmark, CreditCard, Sparkles, Palette, Type, 
  Globe, Check, AlertCircle, Save, Info, RefreshCw, Volume2, ShieldCheck, Link2,
  Trash2, Plus, ArrowUp, ArrowDown, Search
} from 'lucide-react';
import { initialLanguages } from '../data/translationEngine';
import { TRANSLATION_FILES } from '../data/translations/index';

interface GlobalSettingsFormProps {
  siteSettings: any;
  onSave: (updatedSettings: any) => void;
  isViewer: boolean;
  checkViewerActionBlock: () => boolean;
}

const GOOGLE_FONTS_LIST = [
  { value: 'Inter', label: 'Inter (Clean & Professional)' },
  { value: 'Space Grotesk', label: 'Space Grotesk (Tech & Punchy)' },
  { value: 'Outfit', label: 'Outfit (Modern & Minimalist)' },
  { value: 'Playfair Display', label: 'Playfair Display (Elegant Editorial)' },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Sleek Geometric)' },
  { value: 'Montserrat', label: 'Montserrat (Classic Sans)' },
  { value: 'Roboto', label: 'Roboto (Neutral & Friendly)' },
  { value: 'JetBrains Mono', label: 'JetBrains Mono (Technical Industrial)' }
];

export default function GlobalSettingsForm({ 
  siteSettings, 
  onSave, 
  isViewer, 
  checkViewerActionBlock 
}: GlobalSettingsFormProps) {
  const [activeTab, setActiveTab] = useState<'brand' | 'contact' | 'ops' | 'social' | 'styling' | 'seo' | 'polish' | 'translations'>('brand');
  const [isSavedAlert, setIsSavedAlert] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleDirectFileUpload = (file: File, onSuccess: (url: string) => void) => {
    setIsUploading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const b64 = reader.result as string;
      try {
        const response = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, base64Data: b64 })
        });
        
        const responseText = await response.text();
        let result: any;
        try {
          result = JSON.parse(responseText);
        } catch (jsonErr) {
          throw new Error(responseText.substring(0, 120) || 'Server returned invalid or non-JSON response');
        }

        if (result.success && result.url) {
          onSuccess(result.url);
        } else {
          alert('Upload failed: ' + (result.error || 'Unknown error'));
        }
      } catch (err: any) {
        console.error('Direct upload failed:', err);
        alert('Upload failed: ' + err.message);
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Multilingual custom translation states
  const [customTranslations, setCustomTranslations] = useState<Record<string, Record<string, string>>>(siteSettings.customTranslations || {});
  const [selectedEditLang, setSelectedEditLang] = useState('hi');
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [translationSearch, setTranslationSearch] = useState('');

  // Flat states initialized from siteSettings with fallback defaults
  const [brandName, setBrandName] = useState(siteSettings.brandName || '');
  const [tagline, setTagline] = useState(siteSettings.tagline || '');
  const [logoUrl, setLogoUrl] = useState(siteSettings.logoUrl || '');
  const [faviconUrl, setFaviconUrl] = useState(siteSettings.faviconUrl || '');
  const [establishedYear, setEstablishedYear] = useState(siteSettings.establishedYear || '2000');
  
  const [phone, setPhone] = useState(siteSettings.contact?.phone || siteSettings.phone || '');
  const [whatsapp, setWhatsapp] = useState(siteSettings.contact?.whatsapp || siteSettings.whatsapp || '');
  const [email, setEmail] = useState(siteSettings.contact?.email || siteSettings.email || '');
  const [address, setAddress] = useState(siteSettings.contact?.address || siteSettings.address || '');
  const [googleMapsUrl, setGoogleMapsUrl] = useState(siteSettings.googleMapsUrl || '');

  const [businessHours, setBusinessHours] = useState(siteSettings.contact?.businessHours || siteSettings.businessHours || '');
  const [gstNumber, setGstNumber] = useState(siteSettings.contact?.gstNumber || '');
  const [bankName, setBankName] = useState(siteSettings.contact?.bankName || '');
  const [bankAccount, setBankAccount] = useState(siteSettings.contact?.bankAccount || '');
  const [bankIfsc, setBankIfsc] = useState(siteSettings.contact?.bankIfsc || '');
  const [copyrightText, setCopyrightText] = useState(siteSettings.contact?.copyrightText || '');

  const [socialFacebook, setSocialFacebook] = useState(siteSettings.contact?.socialFacebook || '');
  const [socialTwitter, setSocialTwitter] = useState(siteSettings.contact?.socialTwitter || '');
  const [socialLinkedin, setSocialLinkedin] = useState(siteSettings.contact?.socialLinkedin || '');
  const [socialYoutube, setSocialYoutube] = useState(siteSettings.contact?.socialYoutube || '');
  const [socialAccounts, setSocialAccounts] = useState<any[]>(siteSettings.socialAccounts || []);

  const [primaryColor, setPrimaryColor] = useState(siteSettings.primaryColor || '#0ad688');
  const [secondaryColor, setSecondaryColor] = useState(siteSettings.secondaryColor || '#10b981');
  const [fontFamily, setFontFamily] = useState(siteSettings.fontFamily || 'Inter');

  const [googleAnalyticsId, setGoogleAnalyticsId] = useState(siteSettings.googleAnalyticsId || 'G-XXXXXXXXXX');
  const [seoTitle, setSeoTitle] = useState(siteSettings.seoTitle || siteSettings.seo?.home?.title || '');
  const [seoDescription, setSeoDescription] = useState(siteSettings.seoDescription || siteSettings.seo?.home?.description || '');
  const [seoKeywords, setSeoKeywords] = useState(siteSettings.seoKeywords || siteSettings.seo?.home?.keywords || '');
  const [seoOgImage, setSeoOgImage] = useState(siteSettings.seoOgImage || siteSettings.seo?.home?.ogImage || '');
  const [seoCanonicalUrl, setSeoCanonicalUrl] = useState(siteSettings.seoCanonicalUrl || siteSettings.seo?.home?.canonicalUrl || '');

  const [websiteLoaderEnabled, setWebsiteLoaderEnabled] = useState(siteSettings.websiteLoaderEnabled !== false);
  const [websiteLoaderType, setWebsiteLoaderType] = useState(siteSettings.websiteLoaderType || 'spinner');

  const [announcementEnabled, setAnnouncementEnabled] = useState(siteSettings.announcementBar?.enabled !== false);
  const [announcementText, setAnnouncementText] = useState(siteSettings.announcementBar?.text || '');
  const [announcementLink, setAnnouncementLink] = useState(siteSettings.announcementBar?.link || '');
  const [announcementBg, setAnnouncementBg] = useState(siteSettings.announcementBar?.backgroundColor || '#059669');
  const [announcementTextCol, setAnnouncementTextCol] = useState(siteSettings.announcementBar?.textColor || '#ffffff');

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock()) return;

    // Build the updated configuration payload
    const updatedSettings = {
      ...siteSettings,
      brandName,
      tagline,
      logoUrl,
      faviconUrl,
      establishedYear,
      primaryColor,
      secondaryColor,
      fontFamily,
      googleMapsUrl,
      googleAnalyticsId,
      websiteLoaderEnabled,
      websiteLoaderType,
      seoTitle, // default page-by-page SEO title
      seoDescription,
      seoKeywords,
      seoOgImage,
      seoCanonicalUrl,
      customTranslations, // Save custom translation dictionary
      
      announcementBar: {
        enabled: announcementEnabled,
        text: announcementText,
        link: announcementLink,
        backgroundColor: announcementBg,
        textColor: announcementTextCol
      },

      // Update both top-level flat overrides AND structured child segments to ensure compatibility
      phone,
      email,
      address,
      whatsapp,
      businessHours,

      header: {
        ...(siteSettings.header || {}),
        logoText: brandName,
        phone,
        email,
      },

      contact: {
        ...(siteSettings.contact || {}),
        phone,
        whatsapp,
        email,
        address,
        businessHours,
        gstNumber,
        bankName,
        bankAccount,
        bankIfsc,
        copyrightText,
        socialFacebook: socialAccounts.find(s => s.platform === 'facebook' && s.enabled)?.profileUrl || '',
        socialTwitter: socialAccounts.find(s => s.platform === 'twitter' && s.enabled)?.profileUrl || '',
        socialLinkedin: socialAccounts.find(s => s.platform === 'linkedin' && s.enabled)?.profileUrl || '',
        socialYoutube: socialAccounts.find(s => s.platform === 'youtube' && s.enabled)?.profileUrl || '',
      },

      // Update socialAccounts array dynamically
      socialAccounts: socialAccounts
    };

    onSave(updatedSettings);
    setIsSavedAlert(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      setIsSavedAlert(false);
    }, 4000);
  };

  const syncDefaultsToForm = () => {
    if (confirm("Restore fields to initial site settings? Unsaved changes in this form will be discarded.")) {
      setBrandName(siteSettings.brandName || '');
      setTagline(siteSettings.tagline || '');
      setLogoUrl(siteSettings.logoUrl || '');
      setFaviconUrl(siteSettings.faviconUrl || '');
      setEstablishedYear(siteSettings.establishedYear || '2000');
      setPhone(siteSettings.contact?.phone || siteSettings.phone || '');
      setWhatsapp(siteSettings.contact?.whatsapp || siteSettings.whatsapp || '');
      setEmail(siteSettings.contact?.email || siteSettings.email || '');
      setAddress(siteSettings.contact?.address || siteSettings.address || '');
      setGoogleMapsUrl(siteSettings.googleMapsUrl || '');
      setBusinessHours(siteSettings.contact?.businessHours || siteSettings.businessHours || '');
      setGstNumber(siteSettings.contact?.gstNumber || '');
      setBankName(siteSettings.contact?.bankName || '');
      setBankAccount(siteSettings.contact?.bankAccount || '');
      setBankIfsc(siteSettings.contact?.bankIfsc || '');
      setCopyrightText(siteSettings.contact?.copyrightText || '');
      setSocialFacebook(siteSettings.contact?.socialFacebook || '');
      setSocialTwitter(siteSettings.contact?.socialTwitter || '');
      setSocialLinkedin(siteSettings.contact?.socialLinkedin || '');
      setSocialYoutube(siteSettings.contact?.socialYoutube || '');
      setSocialAccounts(siteSettings.socialAccounts || []);
      setPrimaryColor(siteSettings.primaryColor || '#0ad688');
      setSecondaryColor(siteSettings.secondaryColor || '#10b981');
      setFontFamily(siteSettings.fontFamily || 'Inter');
      setGoogleAnalyticsId(siteSettings.googleAnalyticsId || 'G-XXXXXXXXXX');
      setSeoTitle(siteSettings.seoTitle || siteSettings.seo?.home?.title || '');
      setSeoDescription(siteSettings.seoDescription || siteSettings.seo?.home?.description || '');
      setSeoKeywords(siteSettings.seoKeywords || siteSettings.seo?.home?.keywords || '');
      setSeoOgImage(siteSettings.seoOgImage || siteSettings.seo?.home?.ogImage || '');
      setSeoCanonicalUrl(siteSettings.seoCanonicalUrl || siteSettings.seo?.home?.canonicalUrl || '');
      setWebsiteLoaderEnabled(siteSettings.websiteLoaderEnabled !== false);
      setWebsiteLoaderType(siteSettings.websiteLoaderType || 'spinner');
      setAnnouncementEnabled(siteSettings.announcementBar?.enabled !== false);
      setAnnouncementText(siteSettings.announcementBar?.text || '');
      setAnnouncementLink(siteSettings.announcementBar?.link || '');
      setAnnouncementBg(siteSettings.announcementBar?.backgroundColor || '#059669');
      setAnnouncementTextCol(siteSettings.announcementBar?.textColor || '#ffffff');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Dynamic Save Confirmation Banner */}
      {isSavedAlert && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-4.5 rounded-2xl shadow-md text-xs font-bold animate-in fade-in slide-in-from-top-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 animate-bounce" />
            <div>
              <span>Global Settings Updated!</span>
              <p className="text-[10px] text-emerald-600 font-normal mt-0.5">
                All changes have been successfully written and propagated site-wide across all views and panels.
              </p>
            </div>
          </div>
          <button 
            onClick={() => setIsSavedAlert(false)} 
            className="text-[10px] text-emerald-500 hover:text-emerald-700 underline font-extrabold uppercase shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tabs Layout Navigation */}
      <div className="flex items-center gap-1 bg-steel-100/80 p-1 rounded-xl shrink-0 overflow-x-auto text-[10px] font-bold text-steel-500">
        {[
          { id: 'brand', label: 'Brand & Logo', icon: Building2 },
          { id: 'contact', label: 'Contact details', icon: Phone },
          { id: 'ops', label: 'Operations & Gst', icon: Clock },
          { id: 'social', label: 'Social channels', icon: Link2 },
          { id: 'styling', label: 'Visual Theme', icon: Palette },
          { id: 'seo', label: 'Meta & Analytics', icon: Globe },
          { id: 'polish', label: 'Polishing/Announcement', icon: Sparkles },
          { id: 'translations', label: 'Translations (Multilingual)', icon: Globe },
        ].map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                isSelected 
                  ? 'bg-white text-brand-700 shadow-sm border border-steel-200/50' 
                  : 'hover:text-steel-800 hover:bg-white/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Form Submission Container */}
      <form onSubmit={handleFormSubmit} className="space-y-6">
        
        {/* TAB 1: BRAND IDENTITY & CREDENTIALS */}
        {activeTab === 'brand' && (
          <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
            <div className="border-b border-steel-100 pb-2">
              <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-brand-600" />
                <span>Brand Identity Credentials</span>
              </h4>
              <p className="text-steel-400 text-[10px] mt-0.5">Define your company's name, slogans, favicons, and copyright footers.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Company Name *</label>
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800 font-bold"
                  placeholder="e.g. Dhiman Agro Tech Co."
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Slogan / Tagline</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800"
                  placeholder="e.g. Leading Post-Harvest Machinery Manufacturers"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Established Year</label>
                <input
                  type="text"
                  required
                  value={establishedYear}
                  onChange={(e) => setEstablishedYear(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800 font-bold"
                  placeholder="e.g. 2000"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center w-full">
                  <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Logo Image URL</label>
                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleDirectFileUpload(file, (url) => setLogoUrl(url));
                        }
                      }}
                    />
                    <span>{isUploading ? 'Uploading...' : '📁 Upload Logo'}</span>
                  </label>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className="flex-1 bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800"
                    placeholder="e.g. https://picsum.photos/200/50"
                  />
                  {logoUrl && (
                    <div className="w-10 h-10 border border-steel-200 rounded-xl overflow-hidden shrink-0 bg-slate-50 flex items-center justify-center p-1">
                      <img src={logoUrl} alt="Logo preview" className="max-w-full max-h-full object-contain" onError={(e) => { (e.target as any).style.display='none'; }} />
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-steel-400 block font-normal">Leave empty to use our default eco-industrial green Leaf icon logo.</span>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center w-full">
                  <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Favicon Shortcut URL</label>
                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                    <input
                      type="file"
                      accept="image/*,image/x-icon"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleDirectFileUpload(file, (url) => setFaviconUrl(url));
                        }
                      }}
                    />
                    <span>{isUploading ? 'Uploading...' : '📁 Upload Favicon'}</span>
                  </label>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={faviconUrl}
                    onChange={(e) => setFaviconUrl(e.target.value)}
                    className="flex-1 bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800"
                    placeholder="e.g. https://example.com/favicon.ico"
                  />
                  {faviconUrl && (
                    <div className="w-10 h-10 border border-steel-200 rounded-xl overflow-hidden shrink-0 bg-slate-50 flex items-center justify-center p-1">
                      <img src={faviconUrl} alt="Favicon preview" className="w-5 h-5 object-contain" onError={(e) => { (e.target as any).style.display='none'; }} />
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-steel-400 block font-normal">Updates your dynamic browser tab favicon reference.</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Footer Copyright Notice</label>
              <input
                type="text"
                value={copyrightText}
                onChange={(e) => setCopyrightText(e.target.value)}
                className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800"
                placeholder="e.g. Dhiman Agro Tech Co. All Rights Reserved."
              />
            </div>
          </div>
        )}

        {/* TAB 2: CONTACT DETAILS & GEOLOCATION MAP */}
        {activeTab === 'contact' && (
          <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
            <div className="border-b border-steel-100 pb-2">
              <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-brand-600" />
                <span>Contact Details & Google Maps Embed</span>
              </h4>
              <p className="text-steel-400 text-[10px] mt-0.5">Control communications, hotlines, and interactive factory map coordinates.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Primary Call Hotline *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800 font-semibold"
                  placeholder="e.g. +91-98765-43210"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">WhatsApp Business Link Number *</label>
                <input
                  type="text"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800 font-semibold"
                  placeholder="e.g. +91-98765-43210"
                />
                <span className="text-[9px] text-steel-400 block font-normal">Floating helpdesk & quick chat triggers resolve using this.</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Support Correspondence Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800"
                placeholder="e.g. contact@dhimanagrotech.com"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Physical Works Address *</label>
              <textarea
                required
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-3 text-xs focus:outline-none focus:border-brand-500 text-steel-800 font-medium leading-relaxed"
                placeholder="e.g. Ambala Cantt, Haryana, 133001, India"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Google Maps Iframe Embed Source URL</label>
              <input
                type="text"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800 font-mono"
                placeholder="e.g. https://www.google.com/maps/embed?..."
              />
              <span className="text-[9px] text-steel-400 block font-normal leading-relaxed">
                Provide the direct source link (`src="..."` attribute) from Google Maps share to embed panel. Instantly overrides maps across all panels.
              </span>
            </div>
          </div>
        )}

        {/* TAB 3: OPERATIONS, HOURS & GST */}
        {activeTab === 'ops' && (
          <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
            <div className="border-b border-steel-100 pb-2">
              <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-brand-600" />
                <span>Operations, Banking & GST Parameters</span>
              </h4>
              <p className="text-steel-400 text-[10px] mt-0.5">Maintain fiscal parameters, company operating windows, and direct payment details.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Business Operating Hours</label>
                <input
                  type="text"
                  value={businessHours}
                  onChange={(e) => setBusinessHours(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800"
                  placeholder="e.g. Monday - Saturday: 9:00 AM - 6:30 PM (IST)"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">GSTIN Number (Tax Registration)</label>
                <input
                  type="text"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800 font-mono font-bold uppercase"
                  placeholder="e.g. 06AAAAA0000A1Z1"
                />
              </div>
            </div>

            <div className="bg-steel-50 p-4.5 rounded-xl border border-steel-150 space-y-3">
              <span className="text-[10px] font-extrabold text-steel-500 uppercase tracking-wider block flex items-center gap-1">
                <Landmark className="w-3.5 h-3.5 text-brand-600" />
                <span>Simulated Billing Bank Ledger Coordinates</span>
              </span>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-steel-400 uppercase tracking-widest block">Bank Corporate Name</label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full bg-white border border-steel-200 rounded-lg p-1.5 text-xs text-steel-800 font-bold"
                    placeholder="State Bank of India"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-steel-400 uppercase tracking-widest block">Current Account Number</label>
                  <input
                    type="text"
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value)}
                    className="w-full bg-white border border-steel-200 rounded-lg p-1.5 text-xs text-steel-800 font-mono"
                    placeholder="39876543210"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-steel-400 uppercase tracking-widest block">IFSC Wire Code</label>
                  <input
                    type="text"
                    value={bankIfsc}
                    onChange={(e) => setBankIfsc(e.target.value)}
                    className="w-full bg-white border border-steel-200 rounded-lg p-1.5 text-xs text-steel-800 font-mono uppercase font-bold"
                    placeholder="SBIN0001234"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SOCIAL CHANNELS */}
        {activeTab === 'social' && (
          <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-6">
            <div className="border-b border-steel-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-brand-600" />
                  <span>Unlimited Social Media Accounts Manager</span>
                </h4>
                <p className="text-steel-400 text-[10px] mt-0.5 font-semibold">
                  Add, customize, and configure layout-level visibility for unlimited corporate social handles.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const newAcc = {
                    id: `social-${Date.now()}`,
                    platform: 'facebook',
                    customName: 'My Brand Link',
                    profileUrl: 'https://',
                    color: '#059669',
                    enabled: true,
                    openInNewTab: true,
                    noFollow: false,
                    enableFollow: true,
                    enableShare: true,
                    displayPositions: ['footer', 'contact']
                  };
                  setSocialAccounts(prev => [...prev, newAcc]);
                }}
                className="self-start sm:self-center bg-brand-600 hover:bg-brand-700 text-white font-bold text-[10px] px-3 py-1.5 rounded-lg flex items-center gap-1 uppercase tracking-wider transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Social Account</span>
              </button>
            </div>

            {socialAccounts.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-dashed border-steel-200 rounded-xl text-steel-400 text-xs font-semibold">
                No active social handles configured. Click "Add Social Account" above to link a channel.
              </div>
            ) : (
              <div className="space-y-4">
                {socialAccounts.map((account, idx) => (
                  <div 
                    key={account.id} 
                    className="p-4 bg-slate-50 border border-steel-200 rounded-xl space-y-3 relative transition-all hover:shadow-xs"
                  >
                    {/* Top Row: Title, Platform Selector, Delete and Order Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-steel-200/60 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          required
                          value={account.customName || ''}
                          onChange={(e) => {
                            const copy = [...socialAccounts];
                            copy[idx] = { ...copy[idx], customName: e.target.value };
                            setSocialAccounts(copy);
                          }}
                          className="bg-transparent border-b border-dashed border-steel-300 focus:border-brand-500 font-bold text-xs text-steel-800 p-0 focus:outline-none max-w-[150px] sm:max-w-[200px]"
                          placeholder="Link Custom Label"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Move Up */}
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            if (idx === 0) return;
                            const copy = [...socialAccounts];
                            const temp = copy[idx];
                            copy[idx] = copy[idx - 1];
                            copy[idx - 1] = temp;
                            setSocialAccounts(copy);
                          }}
                          className="p-1 bg-white hover:bg-steel-100 rounded border border-steel-200 disabled:opacity-40 text-steel-500 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>

                        {/* Move Down */}
                        <button
                          type="button"
                          disabled={idx === socialAccounts.length - 1}
                          onClick={() => {
                            if (idx === socialAccounts.length - 1) return;
                            const copy = [...socialAccounts];
                            const temp = copy[idx];
                            copy[idx] = copy[idx + 1];
                            copy[idx + 1] = temp;
                            setSocialAccounts(copy);
                          }}
                          className="p-1 bg-white hover:bg-steel-100 rounded border border-steel-200 disabled:opacity-40 text-steel-500 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>

                        {/* Enabled Switch */}
                        <label className="flex items-center space-x-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!account.enabled}
                            onChange={(e) => {
                              const copy = [...socialAccounts];
                              copy[idx] = { ...copy[idx], enabled: e.target.checked };
                              setSocialAccounts(copy);
                            }}
                            className="rounded text-brand-600 w-3.5 h-3.5 cursor-pointer"
                          />
                          <span className="text-[10px] font-bold text-steel-500">Active</span>
                        </label>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Remove this social handle (${account.customName || account.platform})?`)) {
                              setSocialAccounts(socialAccounts.filter((_, i) => i !== idx));
                            }
                          }}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded border border-rose-200 transition-colors cursor-pointer"
                          title="Remove Handle"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Inputs Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-steel-400 uppercase tracking-wider block">Platform Type</label>
                        <select
                          value={account.platform}
                          onChange={(e) => {
                            const copy = [...socialAccounts];
                            const defaultColors: Record<string, string> = {
                              facebook: '#1877f2',
                              twitter: '#1da1f2',
                              linkedin: '#0a66c2',
                              youtube: '#ff0000',
                              whatsapp: '#25d366',
                              instagram: '#e1306c',
                              pinterest: '#bd081c',
                              tiktok: '#000000',
                              custom: '#059669'
                            };
                            const plat = e.target.value;
                            copy[idx] = { 
                              ...copy[idx], 
                              platform: plat,
                              color: defaultColors[plat] || '#059669'
                            };
                            setSocialAccounts(copy);
                          }}
                          className="w-full bg-white border border-steel-200 rounded-lg p-1.5 text-xs text-steel-750 font-bold cursor-pointer"
                        >
                          <option value="facebook">Facebook</option>
                          <option value="twitter">Twitter / X</option>
                          <option value="linkedin">LinkedIn</option>
                          <option value="youtube">YouTube</option>
                          <option value="whatsapp">WhatsApp</option>
                          <option value="instagram">Instagram</option>
                          <option value="pinterest">Pinterest</option>
                          <option value="tiktok">TikTok</option>
                          <option value="custom">Custom Site</option>
                        </select>
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[9px] font-bold text-steel-400 uppercase tracking-wider block">Profile / Link URL</label>
                        <input
                          type="text"
                          required
                          value={account.profileUrl || ''}
                          onChange={(e) => {
                            const copy = [...socialAccounts];
                            copy[idx] = { ...copy[idx], profileUrl: e.target.value };
                            setSocialAccounts(copy);
                          }}
                          className="w-full bg-white border border-steel-200 rounded-lg p-1.5 text-xs text-steel-700"
                          placeholder="e.g. https://instagram.com/mybrand"
                        />
                      </div>
                    </div>

                    {/* Bottom row: hover brand color and display positions */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-steel-400 uppercase tracking-wider block">Brand Color Hex</label>
                        <div className="flex gap-1.5">
                          <input
                            type="color"
                            value={account.color || '#059669'}
                            onChange={(e) => {
                              const copy = [...socialAccounts];
                              copy[idx] = { ...copy[idx], color: e.target.value };
                              setSocialAccounts(copy);
                            }}
                            className="w-6 h-6 rounded bg-transparent border border-steel-200 cursor-pointer p-0 shrink-0"
                          />
                          <input
                            type="text"
                            value={account.color || '#059669'}
                            onChange={(e) => {
                              const copy = [...socialAccounts];
                              copy[idx] = { ...copy[idx], color: e.target.value };
                              setSocialAccounts(copy);
                            }}
                            className="w-full bg-white border border-steel-200 rounded-lg p-1 text-[10px] font-mono"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[9px] font-bold text-steel-400 uppercase tracking-wider block">Display Positions</label>
                        <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5">
                          {['header', 'footer', 'floating', 'contact'].map((pos) => {
                            const hasPos = (account.displayPositions || []).includes(pos);
                            return (
                              <label key={pos} className="flex items-center space-x-1 cursor-pointer text-[10px] font-semibold text-steel-600">
                                <input
                                  type="checkbox"
                                  checked={hasPos}
                                  onChange={(e) => {
                                    const copy = [...socialAccounts];
                                    let positions = [...(account.displayPositions || [])];
                                    if (e.target.checked) {
                                      if (!positions.includes(pos)) positions.push(pos);
                                    } else {
                                      positions = positions.filter(p => p !== pos);
                                    }
                                    copy[idx] = { ...copy[idx], displayPositions: positions };
                                    setSocialAccounts(copy);
                                  }}
                                  className="rounded text-brand-600 w-3 h-3 cursor-pointer"
                                />
                                <span className="capitalize">{pos}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: VISUAL PALETTE & THEME DESIGN */}
        {activeTab === 'styling' && (
          <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
            <div className="border-b border-steel-100 pb-2">
              <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-brand-600" />
                <span>Visual Palette & Typography Design</span>
              </h4>
              <p className="text-steel-400 text-[10px] mt-0.5">Apply customized company styling. Edits take effect immediately site-wide.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Primary Theme Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-10 h-8 rounded-lg bg-transparent border border-steel-200 cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="flex-1 bg-steel-50 border border-steel-200 rounded-xl px-2 py-1.5 text-xs text-steel-800 font-mono"
                    placeholder="#000000"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Secondary Theme Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="w-10 h-8 rounded-lg bg-transparent border border-steel-200 cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="flex-1 bg-steel-50 border border-steel-200 rounded-xl px-2 py-1.5 text-xs text-steel-800 font-mono"
                    placeholder="#000000"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Primary Site Typography Font</label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800 font-bold cursor-pointer"
                >
                  {GOOGLE_FONTS_LIST.map((font) => (
                    <option key={font.value} value={font.value}>{font.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex gap-3 text-[11px] text-steel-500 font-normal leading-relaxed">
              <Info className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-steel-800">Dynamic Google Fonts Loading Engine</span>
                <p className="mt-0.5">
                  Selecting a custom font instantly loads the specific weights from Google Fonts servers and injects deep `:root` CSS variables over the entire application DOM on render. No page-by-page editing required!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: GOOGLE ANALYTICS & DEFAULT METAS */}
        {activeTab === 'seo' && (
          <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
            <div className="border-b border-steel-100 pb-2">
              <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-brand-600" />
                <span>Google Analytics & SEO Metas</span>
              </h4>
              <p className="text-steel-400 text-[10px] mt-0.5">Control indexing, tags, and default title fallback values used by search engines.</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-steel-600 uppercase tracking-wider">Google Analytics Tracking ID (GTag)</label>
              <input
                type="text"
                value={googleAnalyticsId}
                onChange={(e) => setGoogleAnalyticsId(e.target.value)}
                className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-brand-500 text-steel-800 font-mono font-bold"
                placeholder="e.g. G-XXXXXXXXXX"
              />
              <span className="text-[9px] text-steel-400 block font-normal">Loads corresponding asynchronous Google Analytics scripts safely behind the scenes.</span>
            </div>

            <div className="bg-steel-50 p-4.5 rounded-xl border border-steel-150 space-y-3">
              <span className="text-[10px] font-extrabold text-steel-600 uppercase tracking-wider block">Global Default Metadata Fallbacks</span>
              
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-steel-400 uppercase tracking-widest block">Default Meta Title</label>
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    className="w-full bg-white border border-steel-200 rounded-lg p-2 text-xs font-bold text-steel-750"
                    placeholder="Dhiman Agro Tech Co. | Leading Post-Harvest Machinery Manufacturers"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-steel-400 uppercase tracking-widest block">Default Meta Description</label>
                  <textarea
                    rows={2}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    className="w-full bg-white border border-steel-200 rounded-lg p-2 text-xs text-steel-600 leading-relaxed font-medium"
                    placeholder="Since 2000, Dhiman Agro Tech has manufactured high-durability Fine Seed Grader, Gravity Separator, and Apple Size Graders in Ambala."
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-steel-400 uppercase tracking-widest block">Default SEO Keywords</label>
                  <input
                    type="text"
                    value={seoKeywords}
                    onChange={(e) => setSeoKeywords(e.target.value)}
                    className="w-full bg-white border border-steel-200 rounded-lg p-2 text-xs text-steel-700"
                    placeholder="seed grader, gravity separator, agricultural machinery, apple grader, conveyors, ambala"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-steel-400 uppercase tracking-widest block">Default Open Graph Image (OG Image URL)</label>
                  <input
                    type="text"
                    value={seoOgImage}
                    onChange={(e) => setSeoOgImage(e.target.value)}
                    className="w-full bg-white border border-steel-200 rounded-lg p-2 text-xs text-steel-700"
                    placeholder="e.g. https://dhimanagrotech.com/og-image.jpg"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-steel-400 uppercase tracking-widest block">Default Canonical URL</label>
                  <input
                    type="text"
                    value={seoCanonicalUrl}
                    onChange={(e) => setSeoCanonicalUrl(e.target.value)}
                    className="w-full bg-white border border-steel-200 rounded-lg p-2 text-xs text-steel-700"
                    placeholder="e.g. https://dhimanagrotech.com/"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: WEBSITE LOADER & ANNOUNCEMENT BAR */}
        {activeTab === 'polish' && (
          <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
            <div className="border-b border-steel-100 pb-2">
              <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-brand-600" />
                <span>Polish Features: Loader & Announcement Bar</span>
              </h4>
              <p className="text-steel-400 text-[10px] mt-0.5">Toggle immersive entry loaders and customizable header marketing bars.</p>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-steel-800 font-bold block text-xs">Immersive Entry Website Loader</span>
                  <p className="text-[9px] text-steel-400 font-normal mt-0.5">Displays a polished logo loader transition when a user first enters the app.</p>
                </div>
                <input
                  type="checkbox"
                  checked={websiteLoaderEnabled}
                  onChange={(e) => setWebsiteLoaderEnabled(e.target.checked)}
                  className="rounded text-brand-600 w-4.5 h-4.5 cursor-pointer"
                />
              </div>

              {websiteLoaderEnabled && (
                <div className="space-y-1 animate-in fade-in duration-150">
                  <label className="text-[9px] font-bold text-steel-500 uppercase tracking-widest block">Website Loader Graphic Theme</label>
                  <select
                    value={websiteLoaderType}
                    onChange={(e) => setWebsiteLoaderType(e.target.value as any)}
                    className="bg-white border border-steel-200 rounded-lg p-1.5 text-xs text-steel-750 font-semibold cursor-pointer w-full max-w-xs"
                  >
                    <option value="spinner">Circular Kinetic Spinner</option>
                    <option value="pulse">Double Soft Glow Pulse</option>
                    <option value="progress">Linear Loading Bar</option>
                    <option value="gear">Spinning Industrial Sieve Gear</option>
                  </select>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-steel-800 font-bold block text-xs">Website Announcement Header Bar</span>
                  <p className="text-[9px] text-steel-400 font-normal mt-0.5">Renders an elegant sticky informational ticker above the header navigation.</p>
                </div>
                <input
                  type="checkbox"
                  checked={announcementEnabled}
                  onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                  className="rounded text-brand-600 w-4.5 h-4.5 cursor-pointer"
                />
              </div>

              {announcementEnabled && (
                <div className="space-y-3 animate-in fade-in duration-150 border-t border-steel-200/50 pt-3">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-steel-500 uppercase tracking-widest block">Announcement Ticker Text</label>
                    <input
                      type="text"
                      value={announcementText}
                      onChange={(e) => setAnnouncementText(e.target.value)}
                      className="w-full bg-white border border-steel-200 rounded-lg p-2 text-xs text-steel-800"
                      placeholder="e.g. 🔥 HOT RELEASE: New post-harvest grading lines now active..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-steel-500 uppercase tracking-widest block">Announcement Link Anchor</label>
                      <input
                        type="text"
                        value={announcementLink}
                        onChange={(e) => setAnnouncementLink(e.target.value)}
                        className="w-full bg-white border border-steel-200 rounded-lg p-1.5 text-xs text-brand-600 font-medium"
                        placeholder="e.g. #products"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-steel-500 uppercase tracking-widest block">Bar Background HEX</label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={announcementBg}
                          onChange={(e) => setAnnouncementBg(e.target.value)}
                          className="w-8 h-8 rounded bg-transparent border border-steel-200 cursor-pointer p-0"
                        />
                        <input
                          type="text"
                          value={announcementBg}
                          onChange={(e) => setAnnouncementBg(e.target.value)}
                          className="flex-1 bg-white border border-steel-200 rounded-lg p-1 text-xs font-mono"
                          placeholder="#000000"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-steel-500 uppercase tracking-widest block">Bar Text HEX</label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={announcementTextCol}
                          onChange={(e) => setAnnouncementTextCol(e.target.value)}
                          className="w-8 h-8 rounded bg-transparent border border-steel-200 cursor-pointer p-0"
                        />
                        <input
                          type="text"
                          value={announcementTextCol}
                          onChange={(e) => setAnnouncementTextCol(e.target.value)}
                          className="flex-1 bg-white border border-steel-200 rounded-lg p-1 text-xs font-mono"
                          placeholder="#ffffff"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 8: MULTILINGUAL TRANSLATIONS */}
        {activeTab === 'translations' && (
          <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-6">
            <div className="border-b border-steel-100 pb-3 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-brand-600" />
                  <span>Multilingual Translation Manager</span>
                </h4>
                <p className="text-steel-400 text-[10px] mt-0.5">Edit, override, or add translations for all website sections instantly.</p>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-steel-500 uppercase">Edit Language:</span>
                <select
                  value={selectedEditLang}
                  onChange={(e) => setSelectedEditLang(e.target.value)}
                  className="bg-steel-50 border border-steel-200 rounded-lg px-2.5 py-1 text-xs font-bold text-steel-800 focus:outline-none focus:border-brand-500 cursor-pointer"
                >
                  {initialLanguages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.name} ({lang.code.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Helper Banner */}
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-[11px] text-steel-600 leading-relaxed space-y-1">
              <span className="font-bold text-steel-800 block">How to edit translations:</span>
              <p>
                1. Select your target language from the dropdown above.<br />
                2. Search for any English term/phrase used on the website.<br />
                3. Type your custom translated value. It will instantly override defaults on the live site upon saving.<br />
                4. To translate a sentence not in the list, use the <strong>Add Custom Translation Key</strong> form below!
              </p>
            </div>

            {/* Search and Filter */}
            <div className="flex items-center gap-2 bg-steel-50 border border-steel-200 rounded-xl px-3 py-1.5">
              <Search className="w-4 h-4 text-steel-400" />
              <input
                type="text"
                placeholder="Search English keys or existing translations..."
                value={translationSearch}
                onChange={(e) => setTranslationSearch(e.target.value)}
                className="bg-transparent border-none text-xs text-steel-800 placeholder-steel-400 w-full focus:outline-none font-medium"
              />
            </div>

            {/* Grid of keys */}
            <div className="space-y-3.5 max-h-[400px] overflow-y-auto pr-2">
              {(() => {
                const preKeys = [
                  "Home", "About Us", "Our Machinery", "Media Gallery", "Insights & Blog", "FAQs", "Contact Us", "Request a Quote", "Configure & Quote",
                  "Submit Inquiry", "Full Name", "Email", "Mobile Number", "Company Name", "Message", "Our Location", "Get Quote", "Ask Sales Team",
                  "Seed Grading Machine", "Gravity Separator Machine", "Apple Grading Machine", "Conveyor Systems", "Custom Agricultural Machinery",
                  "Download Catalog", "Download Brochure", "Download Technical Sheet", "Namaste!", "25 Years of Engineering Excellence",
                  "Engineering Better Agriculture with Smart Grading Solutions", "Sowing the Seeds of Industrial Quality Since 2000", "Who We Are",
                  "Customization Level", "Required Motor Brand", "Required Electrical Voltage", "Additional Custom Requirements"
                ];
                
                const customKeysForLang = Object.keys(customTranslations[selectedEditLang] || {});
                const staticKeysForLang = Object.keys(TRANSLATION_FILES[selectedEditLang] || {});
                
                const allUniqueKeys = Array.from(new Set([...preKeys, ...customKeysForLang, ...staticKeysForLang]))
                  .filter(key => {
                    if (!translationSearch) return true;
                    const searchLower = translationSearch.toLowerCase();
                    const val = customTranslations[selectedEditLang]?.[key] || TRANSLATION_FILES[selectedEditLang]?.[key] || "";
                    return key.toLowerCase().includes(searchLower) || val.toLowerCase().includes(searchLower);
                  });

                if (allUniqueKeys.length === 0) {
                  return (
                    <div className="text-center py-8 text-xs text-steel-400 font-medium bg-steel-25 rounded-xl border border-dashed border-steel-250">
                      No matching translation keys found. Use the form below to add a new phrase!
                    </div>
                  );
                }

                return allUniqueKeys.map((key) => {
                  const defaultValue = TRANSLATION_FILES[selectedEditLang]?.[key] || "";
                  const currentValue = customTranslations[selectedEditLang]?.[key] !== undefined 
                    ? customTranslations[selectedEditLang][key] 
                    : defaultValue;

                  return (
                    <div key={key} className="p-3 bg-steel-25 border border-steel-150 rounded-xl space-y-1.5 flex flex-col sm:flex-row sm:items-center sm:gap-4 justify-between">
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-bold text-steel-400 uppercase tracking-wider block">English (Source)</span>
                        <span className="text-xs font-bold text-steel-800 break-words">{key}</span>
                        {defaultValue && (
                          <span className="text-[9px] text-steel-400 block mt-0.5">
                            Default fallback: <span className="italic">"{defaultValue}"</span>
                          </span>
                        )}
                      </div>
                      <div className="flex-1">
                        <span className="text-[10px] font-bold text-brand-600 uppercase tracking-wider block sm:text-right">
                          {initialLanguages.find(l => l.code === selectedEditLang)?.name || selectedEditLang} Translation
                        </span>
                        <input
                          type="text"
                          value={currentValue}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCustomTranslations(prev => ({
                              ...prev,
                              [selectedEditLang]: {
                                ...(prev[selectedEditLang] || {}),
                                [key]: val
                              }
                            }));
                          }}
                          placeholder={`Enter translation for: ${key}`}
                          className="w-full mt-1 bg-white border border-steel-200 rounded-lg px-2.5 py-1.5 text-xs text-steel-800 focus:outline-none focus:border-brand-500 font-bold"
                        />
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            {/* Add Custom Translation Pair Form */}
            <div className="bg-brand-25 border border-brand-100 p-4.5 rounded-2xl space-y-3">
              <span className="text-[10px] font-bold text-brand-700 uppercase tracking-wider flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Translation Key</span>
              </span>
              <p className="text-[10px] text-brand-600">
                Found a phrase on the website that isn't translated yet? Enter its exact English text as the source, and enter its translation.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-steel-500 uppercase tracking-widest block">English Source Key</label>
                  <input
                    type="text"
                    value={newKey}
                    onChange={(e) => setNewKey(e.target.value)}
                    placeholder="e.g. Request a Quote"
                    className="w-full bg-white border border-steel-200 rounded-lg p-2 text-xs text-steel-800 font-medium focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-steel-500 uppercase tracking-widest block">
                    {initialLanguages.find(l => l.code === selectedEditLang)?.name || selectedEditLang} Translation
                  </label>
                  <input
                    type="text"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    placeholder="Enter translation here..."
                    className="w-full bg-white border border-steel-200 rounded-lg p-2 text-xs text-steel-800 font-bold focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!newKey.trim()) return alert("Please enter an English source key.");
                    setCustomTranslations(prev => ({
                      ...prev,
                      [selectedEditLang]: {
                        ...(prev[selectedEditLang] || {}),
                        [newKey.trim()]: newValue
                      }
                    }));
                    setNewKey('');
                    setNewValue('');
                  }}
                  className="px-4 py-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-[10px] uppercase tracking-wider transition-all cursor-pointer"
                >
                  Add Key-Value Translation
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CTA Form Control Action Bar */}
        <div className="flex items-center justify-between border-t border-steel-100 pt-5">
          <button
            type="button"
            onClick={syncDefaultsToForm}
            className="px-4 py-2.5 bg-steel-100 hover:bg-steel-200 text-steel-600 font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Discard & Sync Defaults</span>
          </button>

          <button
            type="submit"
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shadow-md shadow-emerald-950/10"
          >
            <Save className="w-4 h-4" />
            <span>Apply Global Settings</span>
          </button>
        </div>

      </form>
    </div>
  );
}
