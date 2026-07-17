import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, X, Send, User, Phone, Mail, Building, Globe, 
  CheckCircle, ArrowRight, ShieldCheck, HelpCircle, PhoneCall, 
  Share2, MailCheck, AlertCircle, Sparkles, Clock,
  Volume2, VolumeX, Mic, MicOff
} from 'lucide-react';
import { AIChatMessage, AIChatLog, RfqItem } from '../types';
import { CMSSettings } from '../data/cmsDefaults';
import { translateText } from '../data/translationEngine';
import { runCompleteQuotationFlow } from '../lib/quotationEngine';
import { getNativeVoice, languageSpeechLocaleMap, detectLanguageFromText } from '../utils/voiceUtils';

interface AISalesAssistantProps {
  currentProduct?: string;
  currentPage?: string;
  siteSettings?: CMSSettings;
  onNewLeadLogged?: () => void; // Triggered when a confidence fail or lead is logged to sync CRM
  currentLanguage?: string;
  setCurrentLanguage?: (lang: string) => void;
  currentCurrency?: string;
  setActiveTab?: (tab: string) => void;
}

export default function AISalesAssistant({ 
  currentProduct = 'General Machinery', 
  currentPage = 'Home', 
  siteSettings, 
  onNewLeadLogged, 
  currentLanguage = 'en',
  setCurrentLanguage,
  currentCurrency = 'INR',
  setActiveTab
}: AISalesAssistantProps) {
  const t = (text: string) => translateText(text, currentLanguage, siteSettings?.customTranslations);

  const [isOpen, setIsOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Selector logic to fetch the correct active guide video based on current website language with fallback to English
  const getActiveGuideVideo = () => {
    const guides = siteSettings?.guideVideos || {};
    let guide = guides[currentLanguage];
    let isFallback = false;

    if (!guide || !guide.url) {
      guide = guides['en'] || {
        url: 'https://www.w3schools.com/html/mov_bbb.mp4',
        type: 'mp4',
        title: 'Website Video Guide'
      };
      isFallback = true;
    }

    return {
      url: guide.url || 'https://www.w3schools.com/html/mov_bbb.mp4',
      type: guide.type || 'mp4',
      title: guide.title || 'Website Video Guide',
      isFallback
    };
  };

  useEffect(() => {
    const handleOpenChat = () => setIsOpen(true);
    window.addEventListener('open-dhiman-ai-chat', handleOpenChat);
    return () => window.removeEventListener('open-dhiman-ai-chat', handleOpenChat);
  }, []);

  const [isVerified, setIsVerified] = useState(() => {
    return localStorage.getItem('dhiman_ai_verified') === 'true';
  });

  // Verification Form State
  const [customerInfo, setCustomerInfo] = useState(() => {
    const saved = localStorage.getItem('dhiman_ai_customer');
    return saved ? JSON.parse(saved) : {
      name: '',
      phone: '',
      email: '',
      company: '',
      country: 'India',
      requirement: ''
    };
  });
  const [consent, setConsent] = useState(false);
  const [validationError, setValidationError] = useState('');

  // Chat State
  const [chatId, setChatId] = useState(() => {
    const savedId = localStorage.getItem('dhiman_ai_chat_id');
    if (savedId) return savedId;
    const newId = `chat-${Date.now()}`;
    localStorage.setItem('dhiman_ai_chat_id', newId);
    return newId;
  });

  const [messages, setMessages] = useState<AIChatMessage[]>(() => {
    const saved = localStorage.getItem('dhiman_ai_messages');
    if (saved) return JSON.parse(saved);
    return [
      {
        role: 'model',
        text: 'Namaste! Welcome to Dhiman Agro Tech Co. I am your specialized Sales Team. How can I assist you with seed grading, specific gravity sorting, packing roller adjustments, or logistics conveyors today?',
        timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      }
    ];
  });

  const [inputMsg, setInputMsg] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [unresolvedQuery, setUnresolvedQuery] = useState<string | null>(null);
  const [showHandoverMenu, setShowHandoverMenu] = useState(false);

  // Callback request form inside handover
  const [showCallbackForm, setShowCallbackForm] = useState(false);
  const [callbackTime, setCallbackTime] = useState('');
  const [callbackCrop, setCallbackCrop] = useState('');
  const [callbackSubmitted, setCallbackSubmitted] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  // Persist messages & info
  useEffect(() => {
    localStorage.setItem('dhiman_ai_messages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('dhiman_ai_customer', JSON.stringify(customerInfo));
  }, [customerInfo]);

  // Voice integration settings and state
  const voiceEnabled = siteSettings?.voiceChatEnabled !== false;
  const [isSpeakEnabled, setIsSpeakEnabled] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('dhiman_ai_speak_enabled') !== 'false';
    }
    return true;
  });
  const [isListening, setIsListening] = useState(false);
  const [isSpeakActive, setIsSpeakActive] = useState(false);

  const recognitionRef = useRef<any>(null);
  const utteranceRef = useRef<any>(null);
  const lastSpokenMessageIndexRef = useRef<number>(-1);

  // Speak new model messages if speaker is enabled
  useEffect(() => {
    if (!voiceEnabled || !isSpeakEnabled || messages.length === 0) return;
    const lastIndex = messages.length - 1;
    const lastMsg = messages[lastIndex];
    if (lastMsg.role === 'model' && lastSpokenMessageIndexRef.current < lastIndex) {
      lastSpokenMessageIndexRef.current = lastIndex;
      speakText(lastMsg.text);
    }
  }, [messages, voiceEnabled, isSpeakEnabled]);

  // Clean up speech synthesis when drawer closes
  useEffect(() => {
    if (!isOpen && typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
      setIsSpeakActive(false);
      stopListening();
    }
  }, [isOpen]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    try {
      window.speechSynthesis.cancel();
    } catch (e) {
      console.warn('Synthesis cancel failed', e);
    }

    let cleanText = text
      .replace(/\[GENERATE_QUOTE:[^\]]*\]/gi, '') 
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1') 
      .replace(/[*#_`~]/g, '') 
      .trim();

    if (!cleanText) return;

    // Detect the exact language used in this reply to ensure the perfect voice accent is selected
    const detectedReplyLang = detectLanguageFromText(cleanText);

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utteranceRef.current = utterance;

    // Apply voice speed (rate) and pitch from global settings
    utterance.rate = siteSettings?.voiceSpeed ?? 1.0;
    utterance.pitch = siteSettings?.voicePitch ?? 1.0;

    const locale = languageSpeechLocaleMap[detectedReplyLang] || 'en-US';
    utterance.lang = locale;

    if (window.speechSynthesis) {
      const voices = window.speechSynthesis.getVoices();
      const nativeVoice = getNativeVoice(voices, detectedReplyLang, siteSettings?.voiceGender || 'female');
      if (nativeVoice) {
        utterance.voice = nativeVoice;
        utterance.lang = nativeVoice.lang;
      } else {
        const matchingVoice = voices.find(v => v.lang.startsWith(detectedReplyLang));
        if (matchingVoice) {
          utterance.voice = matchingVoice;
        }
      }
    }

    utterance.onstart = () => {
      setIsSpeakActive(true);
    };

    utterance.onend = () => {
      setIsSpeakActive(false);
    };

    utterance.onerror = (event: any) => {
      if (event && event.error !== 'interrupted' && event.error !== 'canceled') {
        console.warn('Speech synthesis debug:', event.error || event);
      }
      setIsSpeakActive(false);
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Failed to trigger speech synthesis:', err);
      setIsSpeakActive(false);
    }
  };

  const startListening = () => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice recognition is not supported in this browser. Automatically continuing with text.");
      return;
    }

    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeakActive(false);
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.continuous = false;
    recognition.interimResults = false;
    
    const locale = languageSpeechLocaleMap[currentLanguage] || 'en-US';
    recognition.lang = locale;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const speechToText = event.results[0][0].transcript;
      if (speechToText && speechToText.trim()) {
        submitVoiceInput(speechToText.trim());
      }
    };

    recognition.onerror = (event: any) => {
      if (event.error === 'not-allowed') {
        console.warn("Speech recognition access not-allowed/blocked inside this context. Continuing in text mode.");
      } else {
        console.warn("Speech recognition error:", event.error);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch (err) {
      console.error("Failed to start speech recognition:", err);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.warn('Stop recognition failed', e);
      }
    }
    setIsListening(false);
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const toggleSpeakingSetting = () => {
    const nextVal = !isSpeakEnabled;
    setIsSpeakEnabled(nextVal);
    localStorage.setItem('dhiman_ai_speak_enabled', nextVal ? 'true' : 'false');
    
    if (!nextVal && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
      setIsSpeakActive(false);
    }
  };

  // Validate Phone Format (Standard mobile, e.g. 10 digits or international format)
  const validatePhoneNumber = (phone: string) => {
    // Basic format check: length between 7 and 15, optional leading '+' or regional symbols
    const phoneRegex = /^\+?[0-9\s\-()]{7,15}$/;
    return phoneRegex.test(phone.trim());
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    if (!customerInfo.name.trim()) {
      setValidationError(t('Please enter your name.'));
      return;
    }
    if (!customerInfo.phone.trim()) {
      setValidationError(t('Please enter your mobile number.'));
      return;
    }
    if (!validatePhoneNumber(customerInfo.phone)) {
      setValidationError(t('Please enter a valid mobile number (e.g., 9876543210 or +91 98765-43210).'));
      return;
    }
    if (!consent) {
      setValidationError(t('You must consent to our privacy policy to initiate correspondence.'));
      return;
    }

    // Success
    setIsVerified(true);
    localStorage.setItem('dhiman_ai_verified', 'true');
    
    // Save lead start in server CRM
    syncChatLogWithServer();
  };

  // Sync complete chat state back to Server CRM
  const syncChatLogWithServer = async (customMessages = messages) => {
    try {
      const payload: any = {
        id: chatId,
        name: customerInfo.name,
        phone: customerInfo.phone,
        email: customerInfo.email,
        company: customerInfo.company,
        country: customerInfo.country || 'India',
        conversation: customMessages,
        interestedProduct: currentProduct,
        currentPage: currentPage,
        status: 'new',
        date: new Date().toISOString().replace('T', ' ').slice(0, 16),
        assignedSalesperson: 'Rajesh Sharma (Assigned)',
        consented: consent,
        priority: 'low',
        requirement: customerInfo.requirement || ''
      };

      await fetch('/api/chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (onNewLeadLogged) onNewLeadLogged();
    } catch (err) {
      console.error('Failed to sync chat state with CRM:', err);
    }
  };

  // Human Handover trigger (Confidence Fail or user requested)
  const handleHandoverLead = async (unresolvedQuery: string) => {
    try {
      const payload = {
        name: customerInfo.name,
        phone: customerInfo.phone,
        email: customerInfo.email,
        company: customerInfo.company,
        country: customerInfo.country || 'India',
        question: unresolvedQuery,
        currentPage: currentPage,
        currentProduct: currentProduct,
        conversation: messages,
        chatId: chatId
      };

      await fetch('/api/chats/notify-sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (onNewLeadLogged) onNewLeadLogged();
    } catch (err) {
      console.error('Failed to dispatch lead alerts:', err);
    }
  };

  const sendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isTyping) return;

    const timestamp = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const freshUserMsg: AIChatMessage = {
      role: 'user',
      text: textToSend,
      timestamp
    };

    const detectedLang = detectLanguageFromText(textToSend);
    let activeLanguage = currentLanguage;
    if (setCurrentLanguage && detectedLang !== currentLanguage) {
      setCurrentLanguage(detectedLang);
      activeLanguage = detectedLang;
    }

    const updatedMessages = [...messages, freshUserMsg];
    setMessages(updatedMessages);
    setIsTyping(true);

    try {
      // Sync user message to server
      await syncChatLogWithServer(updatedMessages);

      // Call API
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: updatedMessages.map(m => ({ role: m.role, text: m.text })),
          customerInfo,
          currentProduct,
          currentPage,
          language: activeLanguage,
          currency: currentCurrency,
          isVoiceActive: voiceEnabled && isSpeakEnabled
        })
      });

      const data = await response.json();
      if (!response.ok || !data || typeof data.text !== 'string') {
        throw new Error(data?.error || 'Failed to retrieve AI response from server');
      }
      let replyText = data.text;

      setIsTyping(false);

      // Check for [GENERATE_QUOTE: <json>] trigger
      const quoteRegex = /\[GENERATE_QUOTE:\s*({.*?})\]/i;
      const match = replyText.match(quoteRegex);
      if (match) {
        replyText = replyText.replace(quoteRegex, '').trim();
        
        try {
          const parsedQuote = JSON.parse(match[1]);
          setTimeout(async () => {
            try {
              const item: RfqItem = {
                id: `rfq-item-${Date.now()}`,
                productId: parsedQuote.productName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
                productName: parsedQuote.productName,
                capacity: parsedQuote.capacity,
                motorBrand: 'Crompton Greaves (Premium Indian)',
                voltage: 'Three-Phase 415V (Standard Industrial)',
                automationLevel: 'Semi-Automatic (Lever & Push Button)',
                accessories: [],
                customSpecs: 'AI Generated Quote requested via Chatbot interaction.',
                quantity: parsedQuote.quantity || 1,
                unitPrice: 125000,
                totalPrice: 125000 * (parsedQuote.quantity || 1)
              };

              await runCompleteQuotationFlow({
                customerName: customerInfo.name || 'AI Chat Customer',
                customerCompany: customerInfo.company || 'AI Chat Company',
                customerEmail: customerInfo.email || 'customer@dhiman.com',
                customerPhone: customerInfo.phone || '9999999999',
                customerAddress: customerInfo.country || 'India',
                customerGst: '',
                items: [item],
                templateType: 'Standard'
              });
            } catch (innerErr) {
              console.error('Failed generating PDF from chatbot trigger:', innerErr);
            }
          }, 500);
        } catch (parseErr) {
          console.error('Failed to parse quote JSON tag from chatbot:', parseErr);
        }
      }

      if (replyText.startsWith('CONFIDENCE_FAIL:')) {
        if (!unresolvedQuery) {
          setUnresolvedQuery(textToSend);
          const clarificationMsg = "Could you please clarify your requirements or provide more details (such as your target crop, required processing capacity, or destination city) so our Sales Team can assist you perfectly?";
          const freshModelMsg: AIChatMessage = {
            role: 'model',
            text: clarificationMsg,
            timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
          };
          const finalMessages = [...updatedMessages, freshModelMsg];
          setMessages(finalMessages);
          await syncChatLogWithServer(finalMessages);
        } else {
          await handleHandoverLead(`Unresolved query: ${unresolvedQuery} | Clarification details: ${textToSend}`);
          setUnresolvedQuery(null);

          const fallbackMsg = siteSettings?.fallbackText || 'Thank you for your question. Our technical sales team has received your request and will contact you shortly.';
          const freshModelMsg: AIChatMessage = {
            role: 'model',
            text: fallbackMsg,
            timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
          };
          const finalMessages = [...updatedMessages, freshModelMsg];
          setMessages(finalMessages);
          await syncChatLogWithServer(finalMessages);
        }
      } else {
        setUnresolvedQuery(null);
        const freshModelMsg: AIChatMessage = {
          role: 'model',
          text: replyText,
          timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        };

        const finalMessages = [...updatedMessages, freshModelMsg];
        setMessages(finalMessages);
        await syncChatLogWithServer(finalMessages);
      }

    } catch (err) {
      setIsTyping(false);
      console.error('Failed to chat:', err);
      await handleHandoverLead(`System network exception handling query: ${textToSend}`);
      setUnresolvedQuery(null);

      const fallbackMsg = siteSettings?.fallbackText || 'Thank you for your question. Our technical sales team has received your request and will contact you shortly.';
      setMessages(prev => [
        ...prev,
        {
          role: 'model',
          text: fallbackMsg,
          timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim() || isTyping) return;
    const txt = inputMsg;
    setInputMsg('');
    await sendMessage(txt);
  };

  const submitVoiceInput = async (spokenText: string) => {
    await sendMessage(spokenText);
  };

  const submitCallbackForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!callbackTime) return;

    try {
      // Log to server CRM as a specialized message
      const inquiryMessage = `REQUESTED CALLBACK: Preferred time is ${callbackTime}. Material processed: ${callbackCrop || 'Not specified'}.`;
      await handleHandoverLead(inquiryMessage);

      setCallbackSubmitted(true);
      setTimeout(() => {
        setShowCallbackForm(false);
        setCallbackSubmitted(false);
        setShowHandoverMenu(false);
      }, 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const clearChatHistory = () => {
    if (confirm('Are you sure you want to clear your conversation history?')) {
      const initial = [
        {
          role: 'model' as const,
          text: 'Namaste! Welcome back. I am your specialized Sales Team. How can I assist you today?',
          timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        }
      ];
      setMessages(initial);
      localStorage.setItem('dhiman_ai_messages', JSON.stringify(initial));
    }
  };

  return (
    <div id="ai-sales-assistant-root" className="fixed bottom-6 right-6 z-[100] font-sans">
      
      {/* 1. FLOATING CHAT BALL BUTTON */}
      <motion.button
        id="ai-floating-trigger"
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="w-14 h-14 bg-brand-600 hover:bg-brand-700 text-white rounded-full shadow-2xl flex items-center justify-center cursor-pointer relative group border border-white/20"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <X className="w-6 h-6" key="close" />
          ) : (
            <div className="relative" key="chat">
              <MessageSquare className="w-6 h-6" />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-amber-500 rounded-full border border-brand-600 animate-pulse" />
            </div>
          )}
        </AnimatePresence>
        
        {/* Hover Tooltip */}
        {!isOpen && (
          <span className="absolute right-16 bg-steel-900 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-md uppercase tracking-wider">
            Ask Sales Team
          </span>
        )}
      </motion.button>

      {/* 1.5. FLOATING HELP/TUTORIAL GUIDE ICON */}
      <motion.button
        id="ai-guide-trigger"
        onClick={() => setIsGuideOpen(!isGuideOpen)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-6 right-22 w-12 h-12 bg-white text-emerald-600 rounded-full shadow-2xl flex items-center justify-center cursor-pointer border border-steel-200 hover:bg-steel-50 hover:text-emerald-700 z-[100]"
        title="Website Video Guide"
      >
        <HelpCircle className="w-5.5 h-5.5" />
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
        </span>
      </motion.button>

      {/* 2. CHAT DRAWER CARD */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="ai-chat-drawer"
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="absolute bottom-18 right-0 w-[92vw] sm:w-[400px] h-[550px] bg-white border border-steel-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            
            {/* Header Block */}
            <header className="bg-gradient-to-r from-steel-900 to-steel-800 text-white p-4 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 bg-brand-600 rounded-xl flex items-center justify-center shadow-inner relative">
                  <Sparkles className="w-4.5 h-4.5 text-white" />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-steel-900" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-xs sm:text-sm tracking-wide text-white flex items-center gap-1">
                    Sales Team
                  </h3>
                  <p className="text-[10px] text-steel-400 font-medium">Dhiman Agro Tech Co.</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {isVerified && (
                  <button 
                    onClick={clearChatHistory}
                    title="Clear Chat History"
                    className="text-steel-400 hover:text-white p-1 rounded hover:bg-steel-700/50 text-[10px] font-semibold"
                  >
                    Clear History
                  </button>
                )}
                <button
                  onClick={() => setIsGuideOpen(!isGuideOpen)}
                  title="Website Guide Video"
                  className="text-steel-400 hover:text-white p-1 rounded-lg hover:bg-steel-700/50 cursor-pointer flex items-center justify-center bg-transparent border-0"
                >
                  <HelpCircle className="w-4.5 h-4.5 text-amber-400" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-steel-400 hover:text-white p-1 rounded-lg hover:bg-steel-700/50 cursor-pointer"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </header>

            {/* Content area */}
            <div className="flex-grow overflow-hidden relative flex flex-col bg-steel-50/40">
              
              {/* SCREEN A: VERIFICATION GATE */}
              {!isVerified ? (
                <div className="flex-grow p-5 overflow-y-auto space-y-4">
                  <div className="text-center space-y-1.5 pb-2">
                    <span className="inline-block bg-brand-50 text-brand-700 text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                      {t("Verification Desk")}
                    </span>
                    <h4 className="font-display font-bold text-steel-850 text-sm">{t("Professional Consult Registration")}</h4>
                    <p className="text-steel-500 text-xs font-normal max-w-xs mx-auto">
                      {t("Fill out this quick form to instantly start a chat with our automated Sales Team.")}
                    </p>
                  </div>

                  {validationError && (
                    <div className="bg-rose-50 text-rose-700 border border-rose-150 p-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{validationError}</span>
                    </div>
                  )}

                  <form onSubmit={handleVerify} className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-steel-400" />
                        {t("Full Name")} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={t("e.g. Manoj Kumar")}
                        value={customerInfo.name}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                        className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-steel-400" />
                        {t("Mobile Number")} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder={t("e.g. +91 98765-43210")}
                        value={customerInfo.phone}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                        className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-steel-400" />
                          {t("Email")}
                        </label>
                        <input
                          type="email"
                          placeholder={t("e.g. manoj@seeds.com")}
                          value={customerInfo.email}
                          onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                          className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-steel-400" />
                          {t("Country")}
                        </label>
                        <input
                          type="text"
                          placeholder={t("e.g. India")}
                          value={customerInfo.country}
                          onChange={(e) => setCustomerInfo({ ...customerInfo, country: e.target.value })}
                          className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-steel-400" />
                        {t("Company Name")}
                      </label>
                      <input
                        type="text"
                        placeholder={t("e.g. Karan Seed Traders")}
                        value={customerInfo.company}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, company: e.target.value })}
                        className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800"
                      />
                    </div>

                    <div className="pt-2 flex items-start space-x-2">
                      <input
                        type="checkbox"
                        id="ai-privacy-consent"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                        className="mt-0.5 rounded text-brand-600 focus:ring-brand-500 border-steel-300 cursor-pointer"
                      />
                      <label htmlFor="ai-privacy-consent" className="text-[10px] text-steel-500 font-medium leading-normal cursor-pointer">
                        {t("I hereby consent to securely share and save my credentials for CRM tracking and executive callbacks. Dhiman Agro Tech fully complies with standard privacy frameworks.")}
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-3.5 rounded-xl shadow-md cursor-pointer text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 pt-3"
                    >
                      <span>{t("Unlock AI Consult")}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              ) : (
                
                /* SCREEN B: CHAT INTERACTION VIEW */
                <div className="flex-grow flex flex-col h-full overflow-hidden">
                  
                  {/* Message Feed container */}
                  <div className="flex-grow p-4 overflow-y-auto space-y-3 flex flex-col">
                    {messages.map((msg, index) => {
                      const isWelcomeMsg = msg.role === 'model' && msg.text.startsWith('Namaste! Welcome');
                      const textToRender = isWelcomeMsg ? t(msg.text) : msg.text;
                      return (
                        <div
                          key={index}
                          className={`flex flex-col max-w-[82%] ${
                            msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
                          }`}
                        >
                          <div
                            className={`rounded-2xl px-3.5 py-2.5 text-xs font-normal leading-relaxed ${
                              msg.role === 'user'
                                ? 'bg-brand-600 text-white rounded-br-none shadow-md'
                                : 'bg-white text-steel-800 border border-steel-150 rounded-bl-none shadow-xs'
                            }`}
                          >
                            {textToRender.split('\n').map((para, pIdx) => {
                            // Basic link parsing [label](url)
                            const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
                            if (linkRegex.test(para)) {
                              const parts = [];
                              let lastIdx = 0;
                              let match;
                              linkRegex.lastIndex = 0;
                              
                              while ((match = linkRegex.exec(para)) !== null) {
                                if (match.index > lastIdx) {
                                  parts.push(para.substring(lastIdx, match.index));
                                }
                                const targetUrl = match[2];
                                parts.push(
                                  <a
                                    key={match.index}
                                    href={targetUrl === 'products' || targetUrl === 'rfq' ? '#' : targetUrl}
                                    className="text-brand-600 font-bold hover:underline"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      if ((targetUrl === 'products' || targetUrl === 'rfq') && setActiveTab) {
                                        setActiveTab(targetUrl);
                                        setIsOpen(false);
                                      }
                                    }}
                                  >
                                    {match[1]}
                                  </a>
                                );
                                lastIdx = linkRegex.lastIndex;
                              }
                              if (lastIdx < para.length) {
                                parts.push(para.substring(lastIdx));
                              }
                              return <p key={pIdx} className="mb-1">{parts}</p>;
                            }

                            // Strong text formatting **text**
                            const boldRegex = /\*\*([^*]+)\*\*/g;
                            if (boldRegex.test(para)) {
                              const parts = [];
                              let lastIdx = 0;
                              let match;
                              boldRegex.lastIndex = 0;
                              
                              while ((match = boldRegex.exec(para)) !== null) {
                                if (match.index > lastIdx) {
                                  parts.push(para.substring(lastIdx, match.index));
                                }
                                parts.push(<strong key={match.index} className="font-bold text-steel-950">{match[1]}</strong>);
                                lastIdx = boldRegex.lastIndex;
                              }
                              if (lastIdx < para.length) {
                                parts.push(para.substring(lastIdx));
                              }
                              return <p key={pIdx} className="mb-1">{parts}</p>;
                            }

                            return <p key={pIdx} className={pIdx > 0 ? 'mt-1.5' : ''}>{para}</p>;
                          })}
                        </div>
                        <span className="text-[9px] text-steel-400 mt-1 px-1 font-mono">{msg.timestamp}</span>
                      </div>
                    );
                    })}

                    {/* AI Typing Indicator */}
                    {isTyping && (
                      <div className="self-start max-w-[82%] flex flex-col items-start">
                        <div className="bg-white text-steel-800 border border-steel-150 rounded-2xl rounded-bl-none px-4 py-3 shadow-xs flex items-center space-x-1">
                          <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    )}

                    <div ref={messagesEndRef} />
                  </div>

                  {/* Active handover overlay or Callback Form overlay */}
                  <AnimatePresence>
                    {showHandoverMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute inset-x-0 bottom-14 bg-white border-t border-steel-200 p-4 shadow-xl space-y-3 z-10 rounded-t-2xl"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-display font-bold text-xs text-steel-900 flex items-center gap-1.5">
                            <PhoneCall className="w-4.5 h-4.5 text-brand-600" />
                            Direct Human Handover
                          </h4>
                          <button
                            onClick={() => {
                              setShowHandoverMenu(false);
                              setShowCallbackForm(false);
                            }}
                            className="text-steel-400 hover:text-steel-600 p-1"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {!showCallbackForm ? (
                          <div className="grid grid-cols-2 gap-2 pb-2">
                            <a
                              href={`https://wa.me/${(siteSettings?.whatsapp || '+91-98765-43210').replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              referrerPolicy="no-referrer"
                              onClick={() => handleHandoverLead('Clicked WhatsApp direct handover')}
                              className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-3 rounded-xl text-[11px] transition-all"
                            >
                              <Share2 className="w-4 h-4" />
                              <span>WhatsApp Chat</span>
                            </a>
                            <a
                              href={`tel:${siteSettings?.phone || '+91-98765-43210'}`}
                              onClick={() => handleHandoverLead('Clicked direct phone call handover')}
                              className="flex items-center justify-center gap-2 bg-steel-900 hover:bg-steel-800 text-white font-semibold py-2.5 px-3 rounded-xl text-[11px] transition-all"
                            >
                              <Phone className="w-4 h-4" />
                              <span>Call Ambala Desk</span>
                            </a>
                            <a
                              href={`mailto:${siteSettings?.email || 'contact@dhimanagrotech.com'}`}
                              onClick={() => handleHandoverLead('Clicked direct email handover')}
                              className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-3 rounded-xl text-[11px] transition-all"
                            >
                              <MailCheck className="w-4 h-4" />
                              <span>Email Support</span>
                            </a>
                            <button
                              onClick={() => setShowCallbackForm(true)}
                              className="flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-semibold py-2.5 px-3 rounded-xl text-[11px] transition-all cursor-pointer"
                            >
                              <Clock className="w-4 h-4" />
                              <span>Request Callback</span>
                            </button>
                          </div>
                        ) : (
                          <form onSubmit={submitCallbackForm} className="space-y-2.5 pb-2">
                            {callbackSubmitted ? (
                              <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 p-3 rounded-xl text-xs font-semibold text-center space-y-1">
                                <CheckCircle className="w-5 h-5 text-emerald-600 mx-auto" />
                                <p>Callback Request Received!</p>
                                <p className="text-[10px] text-emerald-600 font-normal">Our Ambala sales desk will phone you shortly.</p>
                              </div>
                            ) : (
                              <>
                                <div className="space-y-1">
                                  <label className="text-[9px] font-bold text-steel-500 uppercase tracking-wider block">Preferred Callback Time</label>
                                  <input
                                    type="text"
                                    required
                                    placeholder="e.g., Today at 4 PM, or Tomorrow morning"
                                    value={callbackTime}
                                    onChange={(e) => setCallbackTime(e.target.value)}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-1.5 text-xs text-steel-800 focus:outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[9px] font-bold text-steel-500 uppercase tracking-wider block">What material do you process?</label>
                                  <input
                                    type="text"
                                    placeholder="e.g., Wheat seeds, Soybean, Apple grading"
                                    value={callbackCrop}
                                    onChange={(e) => setCallbackCrop(e.target.value)}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-1.5 text-xs text-steel-800 focus:outline-none"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setShowCallbackForm(false)}
                                    className="border border-steel-200 hover:bg-steel-50 text-steel-600 font-bold py-2 rounded-xl text-[10px] uppercase tracking-wider cursor-pointer"
                                  >
                                    Back
                                  </button>
                                  <button
                                    type="submit"
                                    className="bg-brand-600 hover:bg-brand-700 text-white font-bold py-2 rounded-xl text-[10px] uppercase tracking-wider cursor-pointer"
                                  >
                                    Submit
                                  </button>
                                </div>
                              </>
                            )}
                          </form>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Message Input Form bar */}
                  <div className="p-3 border-t border-steel-150 bg-white flex flex-col shrink-0 gap-2">
                    
                    {/* Helper handover trigger */}
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                      <button
                        onClick={() => setShowHandoverMenu(!showHandoverMenu)}
                        className="text-brand-600 hover:text-brand-700 flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        Talk to Sales Executive
                      </button>
                      
                      {setActiveTab && (
                        <button
                          onClick={() => {
                            setActiveTab('rfq');
                            setIsOpen(false);
                          }}
                          className="text-emerald-600 hover:text-emerald-700 flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Configure RFQ
                        </button>
                      )}
                    </div>

                    <form onSubmit={handleSendMessage} className="flex items-center space-x-1.5">
                      {/* Speaker Output Toggle Button */}
                      {voiceEnabled && (
                        <button
                          type="button"
                          onClick={toggleSpeakingSetting}
                          title={isSpeakEnabled ? translateText("Disable voice response", currentLanguage) : translateText("Enable voice response", currentLanguage)}
                          className={`w-8 h-8 rounded-xl flex items-center justify-center border shrink-0 transition-all cursor-pointer ${
                            isSpeakEnabled 
                              ? 'bg-amber-50 border-amber-200 text-amber-600 hover:bg-amber-100' 
                              : 'bg-steel-50 border-steel-200 text-steel-400 hover:text-steel-600'
                          }`}
                        >
                          {isSpeakActive ? (
                            <span className="flex items-center gap-0.5 justify-center">
                              <span className="w-1 h-2.5 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                              <span className="w-1 h-3.5 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
                              <span className="w-1 h-2.5 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: '0.5s' }} />
                            </span>
                          ) : isSpeakEnabled ? (
                            <Volume2 className="w-4 h-4" />
                          ) : (
                            <VolumeX className="w-4 h-4" />
                          )}
                        </button>
                      )}

                      {/* Microphone Input Toggle Button */}
                      {voiceEnabled && (
                        <button
                          type="button"
                          onClick={toggleListening}
                          disabled={isTyping}
                          title={isListening ? translateText("Stop listening", currentLanguage) : translateText("Start voice input", currentLanguage)}
                          className={`w-8 h-8 rounded-xl flex items-center justify-center border shrink-0 transition-all cursor-pointer ${
                            isListening
                              ? 'bg-red-50 border-red-200 text-red-600 animate-pulse hover:bg-red-100'
                              : 'bg-steel-50 border-steel-200 text-steel-500 hover:text-steel-700'
                          }`}
                        >
                          {isListening ? (
                            <MicOff className="w-4 h-4" />
                          ) : (
                            <Mic className="w-4 h-4" />
                          )}
                        </button>
                      )}

                      <input
                        type="text"
                        placeholder={isListening ? translateText("Listening... Speak now.", currentLanguage) : translateText("Ask about specs, capacity, warranty...", currentLanguage)}
                        value={inputMsg}
                        onChange={(e) => setInputMsg(e.target.value)}
                        disabled={isTyping}
                        className="flex-1 bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={!inputMsg.trim() || isTyping}
                        className="w-8 h-8 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white rounded-xl flex items-center justify-center shadow-md cursor-pointer shrink-0 transition-colors"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>

                </div>
              )}

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. WEBSITE GUIDE VIDEO POPUP/MODAL */}
      <AnimatePresence>
        {isGuideOpen && (
          <motion.div
            id="ai-guide-popup"
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className={`fixed bottom-24 bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col z-[100] w-[92vw] sm:w-[460px] ${isOpen ? 'right-6 sm:right-[430px]' : 'right-6'}`}
          >
            {/* Header */}
            <header className="bg-slate-900 border-b border-slate-800 p-4 flex items-center justify-between shrink-0 text-white">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-emerald-600/20 text-emerald-400 rounded-lg flex items-center justify-center">
                  <HelpCircle className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-xs sm:text-xs tracking-wide uppercase text-white font-mono">
                    Website Guide
                  </h3>
                  <p className="text-[9px] text-slate-400 font-bold font-mono">
                    {getActiveGuideVideo().title} {getActiveGuideVideo().isFallback && " (English Fallback)"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsGuideOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer border-0 bg-transparent"
                title="Close Guide"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            {/* Video Player */}
            <div className="p-1 bg-black flex-grow">
              {(() => {
                const video = getActiveGuideVideo();
                if (!video.url) {
                  return (
                    <div className="h-48 bg-slate-950 flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                      <HelpCircle className="w-8 h-8 mb-2 text-slate-500 animate-pulse" />
                      <p className="text-[10px] font-bold">No active video guide loaded for this language.</p>
                    </div>
                  );
                }

                if (video.type === 'youtube') {
                  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
                  const match = video.url.match(regExp);
                  const videoId = (match && match[2].length === 11) ? match[2] : '';
                  return (
                    <div className="relative aspect-video w-full bg-black">
                      {videoId ? (
                        <iframe
                          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
                          title={video.title}
                          className="w-full h-full border-0 absolute inset-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        ></iframe>
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-rose-500 text-[10px]">
                          Invalid YouTube Link: {video.url}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div className="relative aspect-video w-full bg-black flex items-center justify-center font-sans">
                    <video
                      src={video.url}
                      className="w-full h-full object-contain"
                      controls
                      autoPlay
                      preload="auto"
                    />
                  </div>
                );
              })()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
