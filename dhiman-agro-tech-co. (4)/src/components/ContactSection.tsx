import React, { useState } from 'react';
import { Inquiry } from '../types';
import { 
  Mail, Phone, MapPin, Check, Info, 
  Send, Clock, AlertCircle 
} from 'lucide-react';
import { translateText } from '../data/translationEngine';

interface ContactSectionProps {
  onSubmitInquiry: (inquiry: Omit<Inquiry, 'id' | 'date' | 'status'>) => void;
  siteSettings: any;
  currentLanguage?: string;
}

export default function ContactSection({ onSubmitInquiry, siteSettings, currentLanguage = 'en' }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneState, setPhoneState] = useState('');
  const [company, setCompany] = useState('');
  const [machineInterest, setMachineInterest] = useState('Seed Grading Machine');
  const [isQuote, setIsQuote] = useState(true);
  const [subject, setSubject] = useState('General Machinery Inquiry');
  const [message, setMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const t = (text: string) => translateText(text, currentLanguage, siteSettings?.customTranslations);

  const contact = siteSettings?.contact || {};
  const displayPhone = contact.phone || siteSettings?.phone || "+91-98765-43210";
  const displayEmail = contact.email || siteSettings?.email || "contact@dhimanagrotech.com";
  const displayAddress = contact.address || siteSettings?.address || "Ambala Cantt, Haryana, 133001, India";
  const displayHours = contact.businessHours || "Monday - Saturday: 09:00 AM - 06:30 PM (IST)";
  const googleMapsUrl = siteSettings?.googleMapsUrl || "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d13745.228581691384!2d76.81604555!3d30.3279185!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390fb64239846b0d%3A0x67db2368c74a362c!2sAmbala%20Cantt%2C%20Haryana!5e0!3m2!1sen!2sin!4v1783438100000!5m2!1sen!2sin";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !phoneState) return;

    onSubmitInquiry({
      name,
      email,
      phone: phoneState,
      company,
      subject: isQuote ? `Quote Request: ${machineInterest}` : subject,
      message: message || `Hello, I am interested in ${machineInterest}. Please contact me.`,
      machineInterest,
      isQuoteRequest: isQuote,
      notes: isQuote ? 'Requested via primary contact form.' : 'General inquiry submit.'
    });

    setIsSubmitted(true);
    // Reset after some time
    setTimeout(() => {
      setIsSubmitted(false);
      setName('');
      setEmail('');
      setPhoneState('');
      setCompany('');
      setMessage('');
    }, 5000);
  };

  return (
    <div id="contact-section" className="space-y-24 pb-20 pt-32">
      
      {/* 1. INTRO INTENSITY */}
      <section id="contact-intro" className="w-full max-w-[1400px] mx-auto px-6">
        <div className="text-center space-y-4">
          <span className="text-xs font-bold tracking-widest uppercase text-brand-600 bg-brand-50 px-3.5 py-1.5 rounded-full inline-block">
            {t("Inquire Now")}
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-steel-900 tracking-tight leading-tight">
            {t("Connect with Our Engineering Desk")}
          </h1>
          <p className="text-steel-600 max-w-2xl mx-auto text-sm sm:text-base font-normal leading-relaxed">
            {t("Ready to upgrade your processing speed? Send us your crop specifications or layout space constraints for an immediate structural callback.")}
          </p>
        </div>
      </section>

      {/* 2. FORM & INFO SPLIT CONTAINER */}
      <section id="contact-split-grid" className="w-full max-w-[1400px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          
          {/* Left Column: Fast Contact Cards */}
          <div className="lg:col-span-5 space-y-8 flex flex-col justify-between">
            
            <div className="space-y-6">
              <h2 className="font-display font-bold text-xl sm:text-2xl text-steel-900">
                {t("Official Head Office & Works")}
              </h2>
              <p className="text-steel-600 text-sm font-normal leading-relaxed">
                {t("Dhiman Agro Tech Co. is located in the key industrial hub of Haryana, connecting us directly to major transport railways and global shipping ports.")}
              </p>

              {/* Contact Information Points */}
              <div className="space-y-4">
                
                {/* Location card */}
                <div className="bg-white border border-steel-200/80 p-5 rounded-2xl flex items-start space-x-4">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-5.5 h-5.5" />
                  </div>
                  <div className="space-y-0.5 text-sm">
                    <h4 className="font-bold text-steel-800 uppercase tracking-wider text-xs">{t("Our Location")}</h4>
                    <p className="text-steel-600 font-normal" data-cms-path="contact.address">{t(displayAddress)}</p>
                  </div>
                </div>

                {/* Email card */}
                <div className="bg-white border border-steel-200/80 p-5 rounded-2xl flex items-start space-x-4">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                    <Mail className="w-5.5 h-5.5" />
                  </div>
                  <div className="space-y-0.5 text-sm">
                    <h4 className="font-bold text-steel-800 uppercase tracking-wider text-xs">{t("Email Correspondence")}</h4>
                    <a href={`mailto:${displayEmail}`} className="text-brand-600 hover:text-brand-700 hover:underline font-semibold block" data-cms-path="contact.email">
                      {displayEmail}
                    </a>
                  </div>
                </div>

                {/* Phone card */}
                <div className="bg-white border border-steel-200/80 p-5 rounded-2xl flex items-start space-x-4">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                    <Phone className="w-5.5 h-5.5" />
                  </div>
                  <div className="space-y-0.5 text-sm">
                    <h4 className="font-bold text-steel-800 uppercase tracking-wider text-xs">{t("Phone Call Desk")}</h4>
                    <a href={`tel:${displayPhone}`} className="text-steel-850 hover:text-brand-700 hover:underline font-bold block" data-cms-path="contact.phone">
                      {displayPhone}
                    </a>
                  </div>
                </div>

              </div>
            </div>

            {/* Industrial Operating Hours card */}
            <div className="bg-steel-50 border border-steel-200/80 p-6 rounded-2xl space-y-3">
              <h3 className="font-display font-bold text-sm text-steel-800 uppercase tracking-wider flex items-center space-x-2">
                <Clock className="w-4.5 h-4.5 text-brand-600" />
                <span>{t("Operating Hours")}</span>
              </h3>
              <div className="text-xs text-steel-600 space-y-1.5 font-medium">
                <div className="flex justify-between border-b border-steel-200/40 pb-1">
                  <span>{t("Factory Operating Window:")}</span>
                  <span className="text-steel-900 font-bold" data-cms-path="contact.businessHours">{t(displayHours)}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span>{t("Sunday:")}</span>
                  <span className="text-brand-600 font-semibold">{t("Closed for maintenance")}</span>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Full-featured Contact Form */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-steel-200 shadow-md flex flex-col justify-between">
            <div className="space-y-6">
              <div className="border-b border-steel-100 pb-4">
                <h2 className="font-display font-bold text-xl text-steel-900">
                  {t("Send Your Technical Inquiry")}
                </h2>
                <p className="text-xs sm:text-sm text-steel-500 font-normal mt-1">
                  {t("Fields marked with * are required. We guarantee response within 24 operational hours.")}
                </p>
              </div>

              <form id="primary-contact-form" onSubmit={handleSubmit} className="space-y-4">
                
                {/* Form type Selector toggles */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsQuote(true)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all border ${
                      isQuote 
                        ? 'bg-brand-50 border-brand-500 text-brand-800 shadow-xs' 
                        : 'bg-white border-steel-200 text-steel-600 hover:bg-steel-50'
                    }`}
                  >
                    {t("Request a Quote")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsQuote(false)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all border ${
                      !isQuote 
                        ? 'bg-brand-50 border-brand-500 text-brand-800 shadow-xs' 
                        : 'bg-white border-steel-200 text-steel-600 hover:bg-steel-50'
                    }`}
                  >
                    {t("General Inquiry")}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                      {t("Your Full Name *")}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={t("e.g. Ramesh Dhiman")}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                      {t("Company / Farm Name")}
                    </label>
                    <input
                      type="text"
                      placeholder={t("e.g. Kisan Seed Growers Cooperative")}
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                      {t("Email Address *")}
                    </label>
                    <input
                      type="email"
                      required
                      placeholder={t("e.g. ramesh@kisanseeds.com")}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                      {t("Mobile / Phone *")}
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder={t("e.g. +91 99999 XXXXX")}
                      value={phoneState}
                      onChange={(e) => setPhoneState(e.target.value)}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                    />
                  </div>
                </div>

                {isQuote ? (
                  <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                    <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                      {t("Select Machine Model of Interest")}
                    </label>
                    <select
                      value={machineInterest}
                      onChange={(e) => setMachineInterest(e.target.value)}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2.5 text-xs text-steel-700 focus:outline-none"
                    >
                      <option value="Seed Grading Machine">{t("Seed Grading Machine")}</option>
                      <option value="Gravity Separator Machine">{t("Gravity Separator Machine")}</option>
                      <option value="Apple Grading Machine">{t("Apple Grading Machine")}</option>
                      <option value="Conveyor Systems">{t("Conveyor Systems")}</option>
                      <option value="Custom Agricultural Machinery">{t("Custom Agricultural Machinery")}</option>
                    </select>
                  </div>
                ) : (
                  <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                    <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                      {t("Inquiry Subject")}
                    </label>
                    <input
                      type="text"
                      placeholder={t("e.g. Requesting spare sieves catalog")}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                    {t("Message / Spec Details")}
                  </label>
                  <textarea
                    required
                    placeholder={t("Specify target crops, daily tonnage capacity demands, regional power constraints, or location details...")}
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-3.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                  ></textarea>
                </div>

                {isSubmitted ? (
                  <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl p-5 text-center text-xs font-bold animate-pulse flex items-center justify-center space-x-1">
                    <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>{t("Inquiry logged successfully! View submission status inside the Admin Portal.")}</span>
                  </div>
                ) : (
                  <button
                    type="submit"
                    className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-brand-600/10 active:scale-98 transition-all text-xs uppercase tracking-wider cursor-pointer flex items-center justify-center space-x-1.5"
                  >
                    <span>{t("Send Technical Message")}</span>
                    <Send className="w-4.5 h-4.5" />
                  </button>
                )}

              </form>
            </div>

            <div className="border-t border-steel-100 pt-5 mt-6 flex items-start space-x-2 text-[11px] text-steel-500 font-normal leading-relaxed">
              <AlertCircle className="w-4 h-4 text-brand-600 shrink-0" />
              <span>{t("We value data privacy. Submitted inquiry details are stored securely in local app states and are reviewable under our simulated Admin Dashboard.")}</span>
            </div>
          </div>

        </div>
      </section>

      {/* 3. INTERACTIVE MAP SECTION */}
      <section id="contact-interactive-map" className="w-full max-w-[1400px] mx-auto px-6">
        <div className="bg-white border border-steel-200 p-2 rounded-3xl shadow-md overflow-hidden h-[400px] relative">
          <iframe
            src={googleMapsUrl}
            className="w-full h-full border-0 rounded-2xl"
            allowFullScreen={false}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="Dhiman Agro Tech Works Map"
          ></iframe>
        </div>
      </section>

    </div>
  );
}
