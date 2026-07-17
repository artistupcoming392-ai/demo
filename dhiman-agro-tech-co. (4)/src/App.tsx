import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Header from './components/Header';
import Footer from './components/Footer';
import HomeSection from './components/HomeSection';
import AboutSection from './components/AboutSection';
import ProductsSection from './components/ProductsSection';
import GallerySection from './components/GallerySection';
import BlogSection from './components/BlogSection';
import FAQSection from './components/FAQSection';
import ContactSection from './components/ContactSection';
import ResourcesSection from './components/ResourcesSection';
import RfqSection from './components/RfqSection';
import AdminDashboard from './components/AdminDashboard';
import AISalesAssistant from './components/AISalesAssistant';
import VisualBuilder from './components/VisualBuilder';
import { initialCmsSettings, CMSSettings } from './data/cmsDefaults';
import { BlogPost, Inquiry, BlogComment, Product, Review } from './types';
import { initialBlogPosts, initialProducts } from './data/blogData';
import { autoDetectVisitorSettings, translateSettingsObject, convertPrice, translateText, setActiveSiteSettings } from './data/translationEngine';
import { supabase } from './lib/supabase';

const defaultGalleryItems = [
  {
    title: 'Heavy-Duty Seed Grader Assembly',
    category: 'machinery',
    imageUrl: '/src/assets/images/seed_grading_machine_1783438110120.jpg',
    desc: 'Precision sieving decks configured for multi-crop grain processing.'
  },
  {
    title: '7-Fan Aerodynamic Gravity separator',
    category: 'machinery',
    imageUrl: '/src/assets/images/gravity_separator_machine_1783438123813.jpg',
    desc: 'Balanced eccentric deck for high-density separation.'
  },
  {
    title: 'Gentle Fruit Roller Conveyor',
    category: 'machinery',
    imageUrl: '/src/assets/images/apple_grading_machine_1783438137636.jpg',
    desc: 'Food-grade silicone rollers designed to prevent skin bruising.'
  },
  {
    title: 'State-Of-The-Art Fabrication Bay',
    category: 'facility',
    imageUrl: '/src/assets/images/dhiman_agro_hero_1783438096693.jpg',
    desc: 'Modern factory workspace equipped with CNC cutting machinery.'
  },
  {
    title: 'Electrostatic Powder Coating Bake',
    category: 'facility',
    imageUrl: 'https://picsum.photos/seed/powdercoating/600/450',
    desc: 'Durable anti-corrosion RAL finishes baked at 200°C.'
  },
  {
    title: 'High-Speed CNC Laser Steel Cutting',
    category: 'facility',
    imageUrl: 'https://picsum.photos/seed/lasercutting/600/450',
    desc: 'CNC guided dimensional precision cuts for structural panels.'
  },
  {
    title: '2 TPH Seed Plant Deployment, Punjab',
    category: 'deployments',
    imageUrl: 'https://picsum.photos/seed/plantdep1/600/450',
    desc: 'Continuous pre-cleaning and seed grading assembly line.'
  },
  {
    title: 'FPO Fruit Packing Line, Himachal Pradesh',
    category: 'deployments',
    imageUrl: 'https://picsum.photos/seed/fruitpacking/600/450',
    desc: 'Double-lane apple sizing sorting rollers for local orchards.'
  },
  {
    title: 'Integrated Conveyor Logistics, Gujarat',
    category: 'deployments',
    imageUrl: 'https://picsum.photos/seed/conveydep/600/450',
    desc: 'Heavy-duty loading conveyor stacks for massive warehouses.'
  }
];

// Mock seed database to populate the Admin Simulator with active operations
const seedInquiries: Inquiry[] = [
  {
    id: 'inq-seed-1',
    name: 'Manoj Kumar',
    email: 'manoj@karanseeds.com',
    phone: '+91-98765-43210',
    company: 'Karan Seed Traders',
    subject: 'RFQ: 2 TPH Seed Grading Machine',
    message: 'We are expanding our certified wheat seeds cleaning capacity in Karnal. Requesting pricing for a standard 2 TPH Seed Grader with a cyclone dust collector and an extra sieve screen set for mustard seeds.',
    machineInterest: 'Seed Grading Machine',
    capacityInterest: '2 TPH',
    customization: {
      voltage: 'Three-Phase 415V (Standard Industrial)',
      motorBrand: 'Crompton Greaves (Premium Indian)',
      automationLevel: 'Semi-Automatic (Lever & Push Button)'
    },
    date: '2026-07-06 14:35',
    status: 'new',
    isQuoteRequest: true,
    notes: 'Awaiting customer seed samples to run test sieve analysis in our Ambala works.'
  },
  {
    id: 'inq-seed-2',
    name: 'Suresh Patel',
    email: 'suresh@narmadaseeds.org',
    phone: '+91-94250-88123',
    company: 'Narmada Bio-Seeds FPO',
    subject: 'Request: Gravity Separator 5-Fan Pricing',
    message: 'We are looking for distributor terms and ex-works pricing for a 5-Fan Gravity Separator Machine. Need to clean inner-bitten soybean hulls. Do you support installation training in Madhya Pradesh?',
    machineInterest: 'Gravity Separator Machine',
    capacityInterest: '5 Fan (Medium capacity)',
    customization: {
      voltage: 'Three-Phase 415V (Standard Industrial)',
      motorBrand: 'Siemens Germany (Highly Efficient)',
      automationLevel: 'Fully-Automatic PLC Touchscreen panel'
    },
    date: '2026-07-04 11:20',
    status: 'quoted',
    isQuoteRequest: true,
    notes: 'Quotation sent. Offered standard 1-year mechanical warranty. Follow up next Tuesday.'
  },
  {
    id: 'inq-seed-3',
    name: 'Harvinder Singh',
    email: 'h.singh@khalsagrains.com',
    phone: '+91-98140-55443',
    company: 'Khalsa Grain Agency',
    subject: 'Delivery logistics for Loading Conveyor',
    message: 'Need to inquire about immediate dispatch timelines of a 30 Feet Inclined Bag Loading Conveyor. Harvesting season peaks in 3 weeks. Please call.',
    machineInterest: 'Conveyor Systems',
    capacityInterest: 'Belt Conveyor',
    date: '2026-07-01 09:15',
    status: 'completed',
    isQuoteRequest: false,
    notes: 'Machine completed QA stress test and dispatched via Ambala transport. Tracking ID provided.'
  }
];

const defaultSubscribers = [
  'contact@karanseeds.com',
  'suresh@narmadaseeds.org',
  'h.singh@khalsagrains.com',
  'viren.patel@agrocorp.in'
];

function deepMerge<T extends object>(target: T, source: any): T {
  const result = { ...target } as any;
  if (!source || typeof source !== 'object') return result;
  
  for (const key of Object.keys(target) as Array<keyof T>) {
    const targetVal = target[key];
    const sourceVal = source[key];
    
    if (sourceVal !== undefined) {
      if (targetVal && typeof targetVal === 'object' && !Array.isArray(targetVal)) {
        if (sourceVal && typeof sourceVal === 'object' && !Array.isArray(sourceVal)) {
          result[key] = deepMerge(targetVal as any, sourceVal);
        } else {
          result[key] = sourceVal;
        }
      } else {
        result[key] = sourceVal;
      }
    }
  }
  return result;
}

export default function App() {
  const lastSyncedValues = useRef<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<string>('home');
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);

  // Visitor localization state
  const [currentLanguage, setCurrentLanguage] = useState(() => {
    const saved = localStorage.getItem('dhiman_visitor_lang');
    if (saved) return saved;
    try {
      return autoDetectVisitorSettings().language;
    } catch (e) {
      return 'en';
    }
  });

  const [currentCountry, setCurrentCountry] = useState(() => {
    const saved = localStorage.getItem('dhiman_visitor_country');
    if (saved) return saved;
    try {
      return autoDetectVisitorSettings().country;
    } catch (e) {
      return 'IN';
    }
  });

  const [currentCurrency, setCurrentCurrency] = useState(() => {
    const saved = localStorage.getItem('dhiman_visitor_currency');
    if (saved) return saved;
    try {
      return autoDetectVisitorSettings().currency;
    } catch (e) {
      return 'INR';
    }
  });

  useEffect(() => {
    localStorage.setItem('dhiman_visitor_lang', currentLanguage);
  }, [currentLanguage]);

  useEffect(() => {
    localStorage.setItem('dhiman_visitor_country', currentCountry);
  }, [currentCountry]);

  useEffect(() => {
    localStorage.setItem('dhiman_visitor_currency', currentCurrency);
  }, [currentCurrency]);

  // Custom SPA client-side routing
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  const [preSelectedProductId, setPreSelectedProductId] = useState<string | null>(null);

  const [dbDataLoaded, setDbDataLoaded] = useState<boolean>(false);
  const [isSupabaseTableMissing, setIsSupabaseTableMissing] = useState<boolean>(false);
  const [isSupabaseRlsRestricted, setIsSupabaseRlsRestricted] = useState<boolean>(false);

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [machineCategories, setMachineCategories] = useState<any[]>([]);

  const [documents, setDocuments] = useState<any[]>([]);

  const [galleryItems, setGalleryItems] = useState<any[]>(defaultGalleryItems);

  const [isVisualBuilderActive, setIsVisualBuilderActive] = useState<boolean>(false);

  const [siteSettings, setSiteSettings] = useState<CMSSettings>(initialCmsSettings);

  const [isSiteLoading, setIsSiteLoading] = useState(true);

  useEffect(() => {
    if (siteSettings.websiteLoaderEnabled !== false) {
      setIsSiteLoading(true);
      const timer = setTimeout(() => {
        setIsSiteLoading(false);
      }, 1200); // Elegant speed load transition
      return () => clearTimeout(timer);
    } else {
      setIsSiteLoading(false);
    }
  }, [siteSettings.websiteLoaderEnabled, siteSettings.websiteLoaderType]);

  const [inquiries, setInquiries] = useState<Inquiry[]>(seedInquiries);

  const [reviews, setReviews] = useState<Review[]>([]);

  const [subscribers, setSubscribers] = useState<string[]>(defaultSubscribers);

  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(initialBlogPosts);

  // Global Trash Bin
  const [trashList, setTrashList] = useState<any[]>([]);

  // Staging Environment Mode
  const [stagingEnvironment, setStagingEnvironment] = useState<'production' | 'staging' | 'development' | 'preview'>('production');

  // Version History Ledger
  const [siteVersions, setSiteVersions] = useState<any[]>(() => [
    { id: 'v-initial', date: '2026-07-01 09:00', author: 'Sardara Singh Dhiman', desc: 'Initial Factory Default Setup', settings: initialCmsSettings }
  ]);

  // Personnel User List
  const [usersList, setUsersList] = useState<any[]>([]);

  // Role-based authenticated administrator
  const [authenticatedUser, setAuthenticatedUser] = useState<any>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [revocationMessage, setRevocationMessage] = useState<string | null>(null);

  // Sync Supabase Auth State
  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then((res: any) => {
      const session = res?.data?.session;
      const user = session?.user ?? null;
      if (user) {
        const matched = usersList.find(u => u?.email?.toLowerCase() === user.email?.toLowerCase());
        setAuthenticatedUser(matched || {
          name: user.user_metadata?.name || user.email?.split('@')[0] || 'Admin',
          email: user.email || '',
          role: 'Super Admin',
          status: 'Active'
        });
      } else {
        setAuthenticatedUser(null);
      }
      setIsAuthLoading(false);
    }).catch((err: any) => {
      console.warn('[App] getSession initial check failed:', err);
      setIsAuthLoading(false);
    });

    // Listen to changes
    const result = supabase.auth.onAuthStateChange((event, session) => {
      const user = session?.user ?? null;
      if (event === 'PASSWORD_RECOVERY') {
        setIsResettingPassword(true);
      }
      if (user) {
        const matched = usersList.find(u => u?.email?.toLowerCase() === user.email?.toLowerCase());
        setAuthenticatedUser(matched || {
          name: user.user_metadata?.name || user.email?.split('@')[0] || 'Admin',
          email: user.email || '',
          role: 'Super Admin',
          status: 'Active'
        });
      } else {
        setAuthenticatedUser(null);
      }
      setIsAuthLoading(false);
    });

    const subscription = result?.data?.subscription;

    return () => {
      if (subscription && typeof subscription.unsubscribe === 'function') {
        subscription.unsubscribe();
      }
    };
  }, [usersList]);

  useEffect(() => {
    if (isAuthLoading) return; // Wait for Firebase Auth to initialize before redirecting

    const adminPaths = ['/admin', '/control-room', '/dashboard', '/settings', '/cms', '/secure-dashboard'];
    const isTargetingAdmin = adminPaths.some(p => currentPath === p || currentPath.startsWith(p + '/'));

    if (isTargetingAdmin && !authenticatedUser) {
      if (currentPath !== '/control-room/login') {
        window.history.replaceState({}, '', '/control-room/login');
        setCurrentPath('/control-room/login');
      }
    } else if (currentPath === '/control-room/login' && authenticatedUser) {
      window.history.replaceState({}, '', '/control-room');
      setCurrentPath('/control-room');
    }
  }, [currentPath, authenticatedUser, isAuthLoading]);

  const handleRevokeSession = async (reason: string) => {
    await supabase.auth.signOut();
    setAuthenticatedUser(null);
    setRevocationMessage(reason);
    window.history.replaceState({}, '', '/control-room/login');
    setCurrentPath('/control-room/login');
  };

  // Real-time Dashboard Session Security Validation
  useEffect(() => {
    if (!dbDataLoaded || isAuthLoading || !authenticatedUser) {
      return;
    }

    // Try to find the user in the synchronized users list
    const matched = usersList.find(u => u.email?.toLowerCase() === authenticatedUser.email?.toLowerCase());

    // 1. Check if user is deleted from the users list
    if (!matched) {
      // If the list is loaded and not empty, but we can't find them, they were deleted!
      if (usersList.length > 0) {
        handleRevokeSession("Your dashboard access has been revoked. Please contact the administrator.");
      }
      return;
    }

    // 2. Check if user is disabled or revoked
    if (matched.status === 'Disabled' || matched.status === 'revoked') {
      handleRevokeSession("Your dashboard access has been revoked. Please contact the administrator.");
      return;
    }

    // 3. Check if user role or permissions have changed
    if (matched.role !== authenticatedUser.role) {
      handleRevokeSession("Your dashboard access has been revoked. Please contact the administrator.");
      return;
    }

    // 4. Check if passcode (password) changed from another device
    if (matched.passcode !== authenticatedUser.passcode) {
      handleRevokeSession("Your dashboard access has been revoked. Please contact the administrator.");
      return;
    }
  }, [authenticatedUser, usersList, dbDataLoaded, isAuthLoading]);

  // Periodically check if the session is still valid or signed out from another device
  useEffect(() => {
    if (!authenticatedUser) return;

    const interval = setInterval(async () => {
      try {
        const res = await supabase.auth.getSession();
        const session = res?.data?.session;
        if (!session) {
          // They were signed out from another device!
          handleRevokeSession("Your dashboard access has been revoked. Please contact the administrator.");
        }
      } catch (err) {
        console.warn('[App] Error in session validity interval check:', err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [authenticatedUser]);

  // 1. Initial Load of Complete Site Data from Server Database
  useEffect(() => {
    async function fetchSiteData() {
      try {
        const response = await fetch('/api/site-data');
        if (!response.ok) {
          throw new Error('Failed to fetch persistent data');
        }
        const data = await response.json();
        Object.entries(data).forEach(([key, val]) => {
          lastSyncedValues.current[key] = JSON.stringify(val);
        });
        if (data.settings) setSiteSettings(data.settings);
        if (Array.isArray(data.machineCategories)) setMachineCategories(data.machineCategories);
        if (Array.isArray(data.products)) setProducts(data.products);
        if (Array.isArray(data.documents)) setDocuments(data.documents);
        if (Array.isArray(data.galleryItems)) setGalleryItems(data.galleryItems);
        if (Array.isArray(data.inquiries)) setInquiries(data.inquiries);
        if (Array.isArray(data.subscribers)) setSubscribers(data.subscribers);
        if (Array.isArray(data.blogPosts)) setBlogPosts(data.blogPosts);
        if (Array.isArray(data.reviews)) setReviews(data.reviews);
        if (data.trashList) setTrashList(data.trashList);
        if (Array.isArray(data.siteVersions)) setSiteVersions(data.siteVersions);
        if (Array.isArray(data.usersList)) setUsersList(data.usersList);
        if (data.stagingEnvironment) setStagingEnvironment(data.stagingEnvironment);
        if (data.supabaseTableMissing !== undefined) {
          setIsSupabaseTableMissing(data.supabaseTableMissing);
        }
        if (data.supabaseRlsRestricted !== undefined) {
          setIsSupabaseRlsRestricted(data.supabaseRlsRestricted);
        }
        setDbDataLoaded(true);
      } catch (err) {
        console.error('Could not load persistent database from server API:', err);
        // Do NOT set dbDataLoaded to true if fetching failed. This prevents the client
        // from syncing default values back to the server and overwriting existing database entries.
      }
    }
    fetchSiteData();
  }, []);

  // 2. Real-time Synchronization from Supabase Database
  useEffect(() => {
    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cms_data'
        },
        (payload) => {
          const { key, value } = payload.new as { key: string; value: any };
          if (!key) return;

          lastSyncedValues.current[key] = JSON.stringify(value);
          if (key === 'categories') lastSyncedValues.current['machineCategories'] = JSON.stringify(value);
          if (key === 'machineCategories') lastSyncedValues.current['categories'] = JSON.stringify(value);

          const updateStateIfDifferent = (setter: React.Dispatch<React.SetStateAction<any>>, newValue: any) => {
            setter((prev: any) => {
              try {
                if (JSON.stringify(prev) === JSON.stringify(newValue)) {
                  return prev;
                }
              } catch (e) {
                // Fallback
              }
              return newValue;
            });
          };

          if (key === 'settings') updateStateIfDifferent(setSiteSettings, value);
          else if (key === 'machineCategories' || key === 'categories') updateStateIfDifferent(setMachineCategories, value);
          else if (key === 'products') updateStateIfDifferent(setProducts, value);
          else if (key === 'documents') updateStateIfDifferent(setDocuments, value);
          else if (key === 'galleryItems') updateStateIfDifferent(setGalleryItems, value);
          else if (key === 'inquiries') updateStateIfDifferent(setInquiries, value);
          else if (key === 'reviews') updateStateIfDifferent(setReviews, value);
          else if (key === 'subscribers') updateStateIfDifferent(setSubscribers, value);
          else if (key === 'blogPosts') updateStateIfDifferent(setBlogPosts, value);
          else if (key === 'trashList') updateStateIfDifferent(setTrashList, value);
          else if (key === 'siteVersions') updateStateIfDifferent(setSiteVersions, value);
          else if (key === 'usersList') updateStateIfDifferent(setUsersList, value);
          else if (key === 'stagingEnvironment') updateStateIfDifferent(setStagingEnvironment, value);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // 3. Generic Synchronization handler
  const syncWithBackend = async (type: string, data: any) => {
    // Only allow specific public tables to be modified by visitors
    const isPublicType = ['inquiries', 'subscribers', 'chatHistory', 'chats', 'reviews'].includes(type);
    if (!authenticatedUser && !isPublicType) {
      return;
    }

    // Check if the data is identical to the last synced/fetched value to prevent redundant writes or infinite feedback loops
    const dataStr = JSON.stringify(data);
    if (lastSyncedValues.current[type] === dataStr) {
      return;
    }

    // Update lastSyncedValues immediately to prevent double submission
    lastSyncedValues.current[type] = dataStr;

    try {
      const res = await fetch('/api/site-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, data })
      });
      if (!res.ok) {
        delete lastSyncedValues.current[type];
      }
    } catch (err) {
      delete lastSyncedValues.current[type];
      console.error(`Failed to sync type "${type}" to backend:`, err);
    }
  };

  // 4. Automated State triggers to keep backend in sync
  useEffect(() => {
    setActiveSiteSettings(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('settings', siteSettings);
    }
  }, [siteSettings, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('machineCategories', machineCategories);
    }
  }, [machineCategories, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('products', products);
    }
  }, [products, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('galleryItems', galleryItems);
    }
  }, [galleryItems, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('inquiries', inquiries);
    }
  }, [inquiries, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('reviews', reviews);
    }
  }, [reviews, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('subscribers', subscribers);
    }
  }, [subscribers, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('blogPosts', blogPosts);
    }
  }, [blogPosts, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('trashList', trashList);
    }
  }, [trashList, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('stagingEnvironment', stagingEnvironment);
    }
  }, [stagingEnvironment, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('documents', documents);
    }
  }, [documents, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('siteVersions', siteVersions);
    }
  }, [siteVersions, dbDataLoaded]);

  useEffect(() => {
    if (dbDataLoaded) {
      syncWithBackend('usersList', usersList);
    }
  }, [usersList, dbDataLoaded]);

  const captureVersion = (desc: string, currentSettings: any) => {
    const authorName = authenticatedUser ? authenticatedUser.name : 'Harsh Dhiman';
    const freshVersion = {
      id: `v-${Date.now()}`,
      date: new Date().toISOString().replace('T', ' ').slice(0, 16),
      author: authorName,
      desc,
      settings: JSON.parse(JSON.stringify(currentSettings))
    };
    setSiteVersions(prev => [freshVersion, ...prev].slice(0, 30));
  };

  // Dynamic SEO, Color, Typography, Favicon & Google Analytics Synchronization
  useEffect(() => {
    // 1. Set metadata
    const rawTitle = siteSettings.seoTitle || siteSettings.seo?.home?.title || "Dhiman Agro Tech Co. | Leading Post-Harvest Machinery Manufacturers";
    document.title = translateText(rawTitle, currentLanguage, siteSettings?.customTranslations);
    
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    const rawDesc = siteSettings.seoDescription || siteSettings.seo?.home?.description || "Since 2000, Dhiman Agro Tech has manufactured high-durability fine Seed Grader, Gravity Separator, Apple Size Grader, and Conveyors from Ambala.";
    metaDesc.setAttribute('content', translateText(rawDesc, currentLanguage, siteSettings?.customTranslations));

    let metaKey = document.querySelector('meta[name="keywords"]');
    if (!metaKey) {
      metaKey = document.createElement('meta');
      metaKey.setAttribute('name', 'keywords');
      document.head.appendChild(metaKey);
    }
    const rawKey = siteSettings.seoKeywords || siteSettings.seo?.home?.keywords || "seed grader, gravity separator, agricultural machinery, apple grader, conveyors, ambala";
    metaKey.setAttribute('content', translateText(rawKey, currentLanguage, siteSettings?.customTranslations));

    // 2. Load Font Family dynamically
    const font = siteSettings.fontFamily || 'Inter';
    const fontId = 'dynamic-google-font';
    let linkEl = document.getElementById(fontId) as HTMLLinkElement;
    if (!linkEl) {
      linkEl = document.createElement('link');
      linkEl.id = fontId;
      linkEl.rel = 'stylesheet';
      document.head.appendChild(linkEl);
    }
    const fontUrlParam = font.replace(/\s+/g, '+');
    linkEl.href = `https://fonts.googleapis.com/css2?family=${fontUrlParam}:wght@300;400;500;600;700;800&display=swap`;

    // 3. Inject Primary Color palette override
    const styleId = 'dynamic-brand-colors';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    const primary = siteSettings.primaryColor || '#0ad688';
    
    const adjustBrightness = (hex: string, percent: number) => {
      const num = parseInt(hex.replace('#',''), 16),
            amt = Math.round(2.55 * percent),
            R = (num >> 16) + amt,
            G = (num >> 8 & 0x00FF) + amt,
            B = (num & 0x0000FF) + amt;
      const rClamped = Math.max(0, Math.min(255, R));
      const gClamped = Math.max(0, Math.min(255, G));
      const bClamped = Math.max(0, Math.min(255, B));
      return '#' + (0x1000000 + rClamped * 0x10000 + gClamped * 0x100 + bClamped).toString(16).slice(1);
    };

    styleEl.innerHTML = `
      :root {
        --font-sans: '${font}', ui-sans-serif, system-ui, sans-serif !important;
        --color-brand-50: ${adjustBrightness(primary, 85)} !important;
        --color-brand-100: ${adjustBrightness(primary, 70)} !important;
        --color-brand-200: ${adjustBrightness(primary, 50)} !important;
        --color-brand-500: ${primary} !important;
        --color-brand-600: ${adjustBrightness(primary, -15)} !important;
        --color-brand-700: ${adjustBrightness(primary, -25)} !important;
        --color-brand-800: ${adjustBrightness(primary, -35)} !important;
        --color-brand-900: ${adjustBrightness(primary, -45)} !important;
      }
      body {
        font-family: '${font}', ui-sans-serif, system-ui, sans-serif !important;
      }
    `;

    // 4. Inject Google Analytics dynamically
    if (siteSettings.googleAnalyticsId && siteSettings.googleAnalyticsId !== 'G-XXXXXXXXXX') {
      const gaId = siteSettings.googleAnalyticsId;
      const scriptId1 = 'google-analytics-gtag';
      const scriptId2 = 'google-analytics-init';
      
      document.getElementById(scriptId1)?.remove();
      document.getElementById(scriptId2)?.remove();

      const script1 = document.createElement('script');
      script1.id = scriptId1;
      script1.async = true;
      script1.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
      document.head.appendChild(script1);

      const script2 = document.createElement('script');
      script2.id = scriptId2;
      script2.innerHTML = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${gaId}');
      `;
      document.head.appendChild(script2);
    }

    // 5. Inject Favicon dynamically
    if (siteSettings.faviconUrl) {
      let favEl = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
      if (!favEl) {
        favEl = document.createElement('link');
        favEl.rel = 'icon';
        document.head.appendChild(favEl);
      }
      favEl.href = siteSettings.faviconUrl;
    }
  }, [
    siteSettings.seoTitle, 
    siteSettings.seoDescription, 
    siteSettings.seoKeywords, 
    siteSettings.fontFamily, 
    siteSettings.primaryColor, 
    siteSettings.googleAnalyticsId, 
    siteSettings.faviconUrl,
    siteSettings.seo,
    currentLanguage,
    siteSettings.customTranslations
  ]);

  // Clean, high-performance styling updates synchronizer
  const refreshInquiries = async () => {
    try {
      const response = await fetch('/api/site-data');
      if (response.ok) {
        const data = await response.json();
        if (data.inquiries && data.inquiries.length > 0) {
          setInquiries(data.inquiries);
        }
      }
    } catch (err) {
      console.error('Failed to refresh inquiries:', err);
    }
  };

  // CRM Handlers
  const handleAddInquiry = (newInq: Omit<Inquiry, 'id' | 'date' | 'status'>) => {
    const freshInquiry: Inquiry = {
      ...newInq,
      id: `inq-${Date.now()}`,
      date: new Date().toISOString().replace('T', ' ').slice(0, 16),
      status: 'new'
    };
    setInquiries(prev => [freshInquiry, ...prev]);
  };

  const handleUpdateStatus = (id: string, status: Inquiry['status']) => {
    setInquiries(prev => prev.map(inq => inq.id === id ? { ...inq, status } : inq));
  };

  const handleUpdateNotes = (id: string, notes: string) => {
    setInquiries(prev => prev.map(inq => inq.id === id ? { ...inq, notes } : inq));
  };

  const handleDeleteInquiry = (id: string) => {
    setInquiries(prev => prev.filter(inq => inq.id !== id));
  };

  const handleAddReview = async (newReviewData: Omit<Review, 'id' | 'status' | 'createdAt'>) => {
    if (!newReviewData.name.trim() || !newReviewData.email.trim() || !newReviewData.country.trim() || !newReviewData.message.trim() || !newReviewData.rating) {
      return { success: false, error: 'All fields (Name, Email, Country, Rating, and Review Message) are required.' };
    }

    const emailExists = reviews.some(r => r.email.toLowerCase() === newReviewData.email.trim().toLowerCase());
    if (emailExists) {
      return { success: false, error: 'You have already submitted a review with this email address.' };
    }

    const freshReview: Review = {
      ...newReviewData,
      id: `rev-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    setReviews(prev => [freshReview, ...prev]);
    return { success: true };
  };

  const handleUpdateSiteSettings = (newSettings: any) => {
    setSiteSettings(prev => {
      const updated = { ...prev, ...newSettings };
      updated.contact = {
        ...prev.contact,
        phone: newSettings.phone ?? prev.contact.phone,
        email: newSettings.email ?? prev.contact.email,
        address: newSettings.address ?? prev.contact.address,
        whatsapp: newSettings.whatsapp ?? prev.contact.whatsapp,
        businessHours: newSettings.businessHours ?? prev.contact.businessHours,
        fallbackText: newSettings.fallbackText ?? prev.contact.fallbackText,
      };
      return updated;
    });
  };

  // Subscriber Handler
  const handleAddSubscriber = (email: string) => {
    if (!subscribers.includes(email)) {
      setSubscribers(prev => [...prev, email]);
    }
  };

  // Blog Handlers
  const handleAddComment = (postId: string, comment: Omit<BlogComment, 'id' | 'date'>) => {
    setBlogPosts(prev => prev.map(post => {
      if (post.id === postId) {
        const freshComment: BlogComment = {
          id: `comment-${Date.now()}`,
          ...comment,
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        };
        return {
          ...post,
          comments: [...post.comments, freshComment]
        };
      }
      return post;
    }));
  };

  const handleLikePost = (postId: string) => {
    setBlogPosts(prev => prev.map(post => {
      if (post.id === postId) {
        return { ...post, likes: post.likes + 1 };
      }
      return post;
    }));
  };

  // Reset Simulation State
  const handleResetData = () => {
    setInquiries(seedInquiries);
    setBlogPosts(initialBlogPosts);
    setSubscribers(defaultSubscribers);
    setProducts(initialProducts);
    setGalleryItems(defaultGalleryItems);
    setSiteSettings(initialCmsSettings);
    setSelectedInquiryIdNull();
  };

  const setSelectedInquiryIdNull = () => {
    // Assist reset
  };

  const newInquiriesCount = inquiries.filter(i => i.status === 'new').length;

  // Selected Image Paths from Assets for strict correctness
  const heroBannerUrl = '/src/assets/images/dhiman_agro_hero_1783438096693.jpg';

  // Strict enterprise filtering based on current active environment
  const visibleProducts = stagingEnvironment === 'production'
    ? products.filter(p => p.status !== 'draft')
    : products;

  const visibleBlogPosts = stagingEnvironment === 'production'
    ? blogPosts.filter(p => p.status !== 'draft')
    : blogPosts;

  // Live Localization Translation pipeline
  setActiveSiteSettings(siteSettings);
  const translatedSettings = translateSettingsObject(siteSettings, currentLanguage, siteSettings?.customTranslations);

  const localizedProducts = visibleProducts.map(p => {
    const transProduct = translateSettingsObject(p, currentLanguage, siteSettings?.customTranslations);
    const { formatted } = convertPrice(p.price, currentCurrency, siteSettings?.currencyRates);
    return {
      ...transProduct,
      price: formatted
    };
  });

  const localizedBlogPosts = visibleBlogPosts.map(post => translateSettingsObject(post, currentLanguage, siteSettings?.customTranslations));
  const localizedGalleryItems = galleryItems.map(item => translateSettingsObject(item, currentLanguage, siteSettings?.customTranslations));

  const renderSection = () => {
    switch (activeTab) {
      case 'home':
        return (
          <HomeSection 
            setActiveTab={setActiveTab} 
            siteSettings={translatedSettings} 
            products={localizedProducts}
            galleryItems={localizedGalleryItems}
            onOpenAdmin={() => navigateTo('/admin/login')}
            onSubmitInquiry={handleAddInquiry}
            currentLanguage={currentLanguage}
            reviews={reviews}
            onSubmitReview={handleAddReview}
          />
        );
      case 'about':
        return <AboutSection siteSettings={translatedSettings} />;
      case 'products':
        return (
          <ProductsSection 
            setActiveTab={setActiveTab}
            onSubmitInquiry={handleAddInquiry} 
            preSelectedProductId={preSelectedProductId}
            setPreSelectedProductId={setPreSelectedProductId}
            products={localizedProducts}
            machineCategories={machineCategories}
            currentLanguage={currentLanguage}
            siteSettings={translatedSettings}
            documents={documents}
          />
        );
      case 'gallery':
        return <GallerySection galleryItems={localizedGalleryItems} siteSettings={translatedSettings} />;
      case 'blog':
        return (
          <BlogSection 
            posts={localizedBlogPosts} 
            onAddComment={handleAddComment} 
            onLikePost={handleLikePost} 
            currentLanguage={currentLanguage}
            siteSettings={translatedSettings}
          />
        );
      case 'faq':
        return <FAQSection setActiveTab={setActiveTab} siteSettings={translatedSettings} currentLanguage={currentLanguage} />;
      case 'resources':
        return (
          <ResourcesSection 
            siteSettings={translatedSettings}
            currentLanguage={currentLanguage}
            documents={documents}
          />
        );
      case 'contact':
        return (
          <ContactSection 
            onSubmitInquiry={handleAddInquiry} 
            siteSettings={translatedSettings}
            currentLanguage={currentLanguage}
          />
        );
      case 'rfq':
        return (
          <RfqSection 
            products={localizedProducts}
            onSubmitInquiry={handleAddInquiry}
            siteSettings={translatedSettings}
            currentLanguage={currentLanguage}
          />
        );
      default:
        return (
          <HomeSection 
            setActiveTab={setActiveTab} 
            siteSettings={translatedSettings} 
            products={localizedProducts}
            galleryItems={localizedGalleryItems}
            onOpenAdmin={() => navigateTo('/control-room/login')}
            onSubmitInquiry={handleAddInquiry}
            currentLanguage={currentLanguage}
            reviews={reviews}
            onSubmitReview={handleAddReview}
          />
        );
    }
  };

  const isAdminPath = currentPath.startsWith('/control-room') || currentPath.startsWith('/admin') || currentPath.startsWith('/secure-dashboard') || currentPath === '/dashboard' || currentPath === '/settings' || currentPath === '/cms';

  if (isAdminPath) {
    return (
      <AdminDashboard 
        isOpen={true} 
        onClose={() => navigateTo('/')}
        currentUser={authenticatedUser}
        onLogin={(user) => {
          setAuthenticatedUser(user);
          setRevocationMessage(null);
          navigateTo('/control-room');
        }}
        onLogout={async () => {
          await supabase.auth.signOut();
          setAuthenticatedUser(null);
          setRevocationMessage(null);
          navigateTo('/control-room/login');
        }}
        revocationMessage={revocationMessage}
        isResettingPassword={isResettingPassword}
        onPasswordResetComplete={() => setIsResettingPassword(false)}
        inquiries={inquiries}
        onUpdateStatus={handleUpdateStatus}
        onUpdateNotes={handleUpdateNotes}
        onDeleteInquiry={handleDeleteInquiry}
        subscribers={subscribers}
        posts={blogPosts}
        onUpdateBlogPosts={setBlogPosts}
        onResetData={handleResetData}
        products={products}
        onUpdateProducts={setProducts}
        machineCategories={machineCategories}
        onUpdateMachineCategories={setMachineCategories}
        documents={documents}
        onUpdateDocuments={setDocuments}
        galleryItems={galleryItems}
        onUpdateGallery={setGalleryItems}
        siteSettings={siteSettings}
        onUpdateSiteSettings={handleUpdateSiteSettings}
        trashList={trashList}
        onUpdateTrashList={setTrashList}
        stagingEnvironment={stagingEnvironment}
        onUpdateStagingEnvironment={setStagingEnvironment}
        siteVersions={siteVersions}
        onUpdateSiteVersions={setSiteVersions}
        onCaptureVersion={captureVersion}
        onOpenPageBuilder={() => {
          setIsVisualBuilderActive(true);
          navigateTo('/');
        }}
        currentPath={currentPath}
        onNavigate={navigateTo}
        usersList={usersList}
        onUpdateUsersList={setUsersList}
        reviews={reviews}
        onUpdateReviews={setReviews}
        isSupabaseTableMissing={isSupabaseTableMissing}
        isSupabaseRlsRestricted={isSupabaseRlsRestricted}
      />
    );
  }

  if (isSiteLoading && siteSettings.websiteLoaderEnabled !== false) {
    const loaderType = siteSettings.websiteLoaderType || 'spinner';
    return (
      <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center z-50 text-white font-sans selection:bg-brand-500">
        <div className="space-y-6 text-center max-w-sm px-6">
          
          {/* Circular Spinner theme */}
          {loaderType === 'spinner' && (
            <div className="relative w-16 h-16 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-white/10"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-brand-500 border-r-brand-500 animate-spin"></div>
            </div>
          )}

          {/* Double soft glow pulse theme */}
          {loaderType === 'pulse' && (
            <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
              <div className="absolute w-12 h-12 rounded-full bg-brand-500/20 animate-ping"></div>
              <div className="absolute w-12 h-12 rounded-full bg-brand-500/30 animate-pulse"></div>
              <div className="w-8 h-8 rounded-full bg-brand-500 shadow-lg shadow-brand-500/40"></div>
            </div>
          )}

          {/* Progress loader theme */}
          {loaderType === 'progress' && (
            <div className="w-48 h-1.5 bg-white/10 rounded-full overflow-hidden mx-auto">
              <div className="h-full bg-brand-500 rounded-full animate-pulse" style={{ width: '100%' }}></div>
            </div>
          )}

          {/* Spinning Industrial Sieve Gear theme */}
          {loaderType === 'gear' && (
            <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
              <div className="w-14 h-14 border-4 border-dashed border-brand-500 rounded-full animate-spin"></div>
              <div className="absolute w-6 h-6 rounded-full border-2 border-white/20"></div>
            </div>
          )}

          <div className="space-y-2">
            <h2 className="font-display font-extrabold text-lg uppercase tracking-widest text-slate-100">
              {siteSettings.brandName}
            </h2>
            <p className="text-[10px] text-brand-400 font-bold uppercase tracking-widest leading-none">
              {siteSettings.tagline || "Precision Engineering Specialists"}
            </p>
          </div>

          <p className="text-[11px] text-slate-500 font-mono animate-pulse">Loading manufacturing systems...</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      id="dhiman-root-container" 
      className={`flex flex-col min-h-screen selection:bg-brand-100 selection:text-brand-900 ${
        isVisualBuilderActive ? 'cms-builder-active pl-80 transition-all duration-300' : 'transition-all duration-300'
      }`}
      style={{
        fontFamily: siteSettings.fontFamily === 'Inter' ? 'var(--font-sans)' : siteSettings.fontFamily === 'Space Grotesk' ? 'var(--font-display)' : 'sans-serif',
        backgroundColor: siteSettings.themeMode === 'dark' ? '#0f172a' : (activeTab === 'home' ? '#0A2433' : '#fcfdfd'),
        color: siteSettings.themeMode === 'dark' ? '#cbd5e1' : '#1e293b'
      }}
    >
      
      {/* Header Navigation */}
      <Header 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onOpenAdmin={() => navigateTo('/admin/login')}
        adminCount={newInquiriesCount}
        siteSettings={translatedSettings}
        currentLanguage={currentLanguage}
        setCurrentLanguage={setCurrentLanguage}
        currentCountry={currentCountry}
        setCurrentCountry={setCurrentCountry}
        currentCurrency={currentCurrency}
        setCurrentCurrency={setCurrentCurrency}
      />

      {/* Main Sections Body with Staggered Transition */}
      <main id="dhiman-main-view" className="flex-grow">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
          >
            {activeTab === 'home' ? (
              <HomeSection 
                setActiveTab={setActiveTab} 
                siteSettings={translatedSettings} 
                products={localizedProducts}
                galleryItems={localizedGalleryItems}
                onOpenAdmin={() => navigateTo('/admin/login')}
                isEditorMode={isVisualBuilderActive}
                onUpdateSiteSettings={handleUpdateSiteSettings}
                onSubmitInquiry={handleAddInquiry}
                currentLanguage={currentLanguage}
                reviews={reviews}
                onSubmitReview={handleAddReview}
              />
            ) : renderSection()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer Block */}
      <Footer 
        setActiveTab={setActiveTab} 
        onSubscribe={handleAddSubscriber} 
        siteSettings={translatedSettings}
        currentLanguage={currentLanguage}
      />

      {/* Visual Page Builder Elementor Sidebar */}
      <VisualBuilder
        isOpen={isVisualBuilderActive && !!authenticatedUser}
        onClose={() => setIsVisualBuilderActive(false)}
        siteSettings={siteSettings}
        onUpdateSiteSettings={setSiteSettings}
        products={products}
        onUpdateProducts={setProducts}
        blogPosts={blogPosts}
        onUpdateBlogPosts={setBlogPosts}
        kbEntries={[]}
        onUpdateKBEntries={() => {}}
        galleryItems={galleryItems}
        onUpdateGallery={setGalleryItems}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <AISalesAssistant
        currentProduct={activeTab === 'products' && preSelectedProductId ? (products.find(p => p.id === preSelectedProductId)?.name || 'General Machinery') : 'General Machinery'}
        currentPage={activeTab.toUpperCase()}
        siteSettings={translatedSettings}
        currentLanguage={currentLanguage}
        setCurrentLanguage={setCurrentLanguage}
        currentCurrency={currentCurrency}
        onNewLeadLogged={refreshInquiries}
        setActiveTab={setActiveTab}
      />

    </div>
  );
}
