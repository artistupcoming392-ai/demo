import { Leaf, Mail, Phone, MapPin, ArrowUp, Facebook, Twitter, Linkedin, Youtube } from 'lucide-react';
import React, { useState } from 'react';
import { CMSSettings } from '../data/cmsDefaults';
import { translateText } from '../data/translationEngine';

interface FooterProps {
  setActiveTab: (tab: string) => void;
  onSubscribe?: (email: string) => void;
  siteSettings: CMSSettings;
  currentLanguage?: string;
}

export default function Footer({ setActiveTab, onSubscribe, siteSettings, currentLanguage }: FooterProps) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const t = (text: string) => translateText(text, currentLanguage || 'en', siteSettings?.customTranslations);

  const contact = siteSettings.contact || {
    phone: "+91-98765-43210",
    email: "contact@dhimanagrotech.com",
    address: "Ambala Cantt, Haryana, 133001, India",
    copyrightText: "Dhiman Agro Tech Co. All Rights Reserved.",
    socialFacebook: "https://facebook.com",
    socialLinkedin: "https://linkedin.com",
    socialTwitter: "https://twitter.com",
    socialYoutube: "https://youtube.com"
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail.trim()) {
      if (onSubscribe) {
        onSubscribe(newsletterEmail.trim());
      }
      setIsSubscribed(true);
      setNewsletterEmail('');
      setTimeout(() => setIsSubscribed(false), 5000);
    }
  };

  const handleLinkClick = (tabId: string) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="main-footer" className="bg-steel-900 text-steel-200 border-t-4 border-brand-600 pt-16 pb-8">
      <div className="w-full max-w-[1400px] mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          
          {/* Column 1: Company Profile Info */}
          <div id="footer-col-profile" className="space-y-4">
            <div className="flex items-center space-x-2.5 cursor-pointer" onClick={() => handleLinkClick('home')}>
              {siteSettings.logoUrl ? (
                <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center overflow-hidden border border-steel-750 p-0.5">
                  <img src={siteSettings.logoUrl} alt={siteSettings.brandName} className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <div className="w-9 h-9 rounded-lg bg-brand-600 flex items-center justify-center text-white">
                  <Leaf className="w-5 h-5" />
                </div>
              )}
              <div>
                <span className="block font-display font-extrabold text-lg text-white leading-none tracking-tight">
                  {siteSettings.brandName}
                </span>
                <span className="block font-sans text-[10px] font-semibold text-brand-500 tracking-wider uppercase leading-none mt-1">
                  {siteSettings.tagline}
                </span>
              </div>
            </div>
            <p className="text-sm text-steel-400 font-normal leading-relaxed">
              {t("Engineering premium-grade seed grading, gravity separating, and custom agricultural machinery since")} {siteSettings.establishedYear || "2000"}. {t("Improving productivity and profitability globally.")}
            </p>
            <div className="pt-2 text-xs text-brand-500 font-semibold tracking-wide">
              {t("An ISO 9001:2015 Certified Enterprise")}
            </div>
          </div>

          {/* Column 2: Quick Navigation Links */}
          <div id="footer-col-nav" className="space-y-4">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-white border-l-2 border-brand-600 pl-2.5">
              {t("Quick Links")}
            </h3>
            <ul className="space-y-2.5 text-sm font-medium">
              {[
                { id: 'home', label: t('Home') },
                { id: 'about', label: t('About Us') },
                { id: 'products', label: t('Our Machinery') },
                { id: 'blog', label: t('Insights & Blog') },
                { id: 'faq', label: t('FAQs') },
                { id: 'contact', label: t('Contact Us') },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    onClick={() => handleLinkClick(link.id)}
                    className="text-steel-400 hover:text-white transition-colors duration-150 flex items-center space-x-1 cursor-pointer"
                  >
                    <span className="hover:underline">{link.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Core Products Manufactured */}
          <div id="footer-col-products" className="space-y-4">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-white border-l-2 border-brand-600 pl-2.5">
              {t("Our Products")}
            </h3>
            <ul className="space-y-2.5 text-sm text-steel-400">
              <li>
                <button onClick={() => handleLinkClick('products')} className="hover:text-white transition-colors text-left hover:underline cursor-pointer">
                  {t("Seed Grading Machine")}
                </button>
              </li>
              <li>
                <button onClick={() => handleLinkClick('products')} className="hover:text-white transition-colors text-left hover:underline cursor-pointer">
                  {t("Gravity Separator Machine")}
                </button>
              </li>
              <li>
                <button onClick={() => handleLinkClick('products')} className="hover:text-white transition-colors text-left hover:underline cursor-pointer">
                  {t("Apple Grading Machine")}
                </button>
              </li>
              <li>
                <button onClick={() => handleLinkClick('products')} className="hover:text-white transition-colors text-left hover:underline cursor-pointer">
                  {t("Conveyor Systems")}
                </button>
              </li>
              <li>
                <button onClick={() => handleLinkClick('products')} className="hover:text-white transition-colors text-left hover:underline cursor-pointer">
                  {t("Custom Agricultural Machinery")}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Newsletter */}
          <div id="footer-col-contact" className="space-y-4">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-white border-l-2 border-brand-600 pl-2.5">
              {t("Office & Works")}
            </h3>
            <ul className="space-y-3 text-sm text-steel-400">
              <li className="flex items-start space-x-2.5">
                <MapPin className="w-5 h-5 text-brand-500 shrink-0 mt-0.5" />
                <span 
                  data-cms-path="contact.address"
                  data-cms-label="Footer Address"
                >
                  {contact.address}
                </span>
              </li>
              <li className="flex items-center space-x-2.5">
                <Phone className="w-5 h-5 text-brand-500 shrink-0" />
                <a 
                  href={`tel:${contact.phone}`} 
                  className="hover:text-white hover:underline transition-colors"
                  data-cms-path="contact.phone"
                  data-cms-label="Footer Phone"
                >
                  {contact.phone}
                </a>
              </li>
              <li className="flex items-center space-x-2.5">
                <Mail className="w-5 h-5 text-brand-500 shrink-0" />
                <a 
                  href={`mailto:${contact.email}`} 
                  className="hover:text-white hover:underline transition-colors"
                  data-cms-path="contact.email"
                  data-cms-label="Footer Email"
                >
                  {contact.email}
                </a>
              </li>
            </ul>

            <div className="pt-4 space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-steel-300">
                {t("Subscribe for Catalog Updates")}
              </span>
              <form onSubmit={handleSubscribe} className="flex space-x-1.5">
                <input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  className="bg-steel-800 border border-steel-700 rounded px-3 py-1.5 text-xs text-white placeholder-steel-500 focus:outline-none focus:border-brand-500 w-full"
                />
                <button
                  type="submit"
                  className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-3 py-1.5 rounded transition-all active:scale-95 cursor-pointer"
                >
                  {t("Send")}
                </button>
              </form>
              {isSubscribed && (
                <span className="block text-[11px] text-brand-500 font-semibold animate-pulse">
                  {t("Thank you! Subscription successful.")}
                </span>
              )}
            </div>
          </div>

        </div>

        {/* Divider and Copyright */}
        <div className="mt-12 pt-8 border-t border-steel-800 flex flex-col md:flex-row items-center justify-between text-xs text-steel-500">
          <div className="text-center md:text-left space-y-1">
            <p 
              data-cms-path="contact.copyrightText"
              data-cms-label="Footer Copyright"
            >
              © 2026 {contact.copyrightText}
            </p>
            <p>{t("Designed with premium precision and Eco-Industrial aesthetics.")}</p>
          </div>
          
          {/* Social Icons links */}
          <div className="flex items-center space-x-3 mt-4 md:mt-0">
            {siteSettings.socialAccounts && siteSettings.socialAccounts.length > 0 ? (
              siteSettings.socialAccounts
                .filter(acc => acc.enabled && (acc.displayPositions || []).includes('footer'))
                .map((acc) => (
                  <a
                    key={acc.id}
                    href={acc.profileUrl}
                    target={acc.openInNewTab ? "_blank" : "_self"}
                    rel={acc.noFollow ? "nofollow noreferrer" : "noreferrer"}
                    className="p-1.5 bg-steel-800 hover:text-white rounded-lg transition-all flex items-center justify-center hover:scale-110"
                    style={{ '--hover-color': acc.color } as React.CSSProperties}
                    title={acc.customName || acc.platform}
                    onMouseEnter={(e) => {
                      if (acc.color) e.currentTarget.style.backgroundColor = acc.color;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '';
                    }}
                  >
                    {acc.customSvg ? (
                      <span 
                        dangerouslySetInnerHTML={{ __html: acc.customSvg }} 
                        className="w-4 h-4 flex items-center justify-center fill-current"
                      />
                    ) : (
                      <>
                        {acc.platform === 'facebook' && <Facebook className="w-4 h-4" />}
                        {acc.platform === 'twitter' && <Twitter className="w-4 h-4" />}
                        {acc.platform === 'linkedin' && <Linkedin className="w-4 h-4" />}
                        {acc.platform === 'youtube' && <Youtube className="w-4 h-4" />}
                        {!['facebook', 'twitter', 'linkedin', 'youtube'].includes(acc.platform) && (
                          <span className="text-[9px] uppercase font-bold px-1">{acc.platform.substring(0, 2)}</span>
                        )}
                      </>
                    )}
                  </a>
                ))
            ) : (
              <>
                {contact.socialFacebook && (
                  <a href={contact.socialFacebook} target="_blank" rel="noreferrer" className="p-1.5 bg-steel-800 hover:bg-brand-600 hover:text-white rounded-lg transition-colors">
                    <Facebook className="w-4 h-4" />
                  </a>
                )}
                {contact.socialTwitter && (
                  <a href={contact.socialTwitter} target="_blank" rel="noreferrer" className="p-1.5 bg-steel-800 hover:bg-brand-600 hover:text-white rounded-lg transition-colors">
                    <Twitter className="w-4 h-4" />
                  </a>
                )}
                {contact.socialLinkedin && (
                  <a href={contact.socialLinkedin} target="_blank" rel="noreferrer" className="p-1.5 bg-steel-800 hover:bg-brand-600 hover:text-white rounded-lg transition-colors">
                    <Linkedin className="w-4 h-4" />
                  </a>
                )}
                {contact.socialYoutube && (
                  <a href={contact.socialYoutube} target="_blank" rel="noreferrer" className="p-1.5 bg-steel-800 hover:bg-brand-600 hover:text-white rounded-lg transition-colors">
                    <Youtube className="w-4 h-4" />
                  </a>
                )}
              </>
            )}
            
            <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="hover:text-white flex items-center space-x-1 cursor-pointer pl-4 bg-transparent border-0 text-steel-400 text-xs font-semibold">
              <span>{t("Back to top")}</span>
              <ArrowUp className="w-4.5 h-4.5 text-brand-500" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
