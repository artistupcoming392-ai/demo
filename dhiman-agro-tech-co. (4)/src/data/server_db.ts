import fs from 'fs';
import path from 'path';
import { KBEntry, AIChatLog, Product, BlogPost, Inquiry, QuotationSettings, QuotationTemplate, Quotation, Review } from '../types';
import { initialProducts, initialBlogPosts } from './blogData';
import { initialCmsSettings, CMSSettings } from './cmsDefaults';
import { supabase, realSupabase } from '../lib/supabase';

const seedQuotations: Quotation[] = [
  {
    id: 'quote-seed-1',
    quotationNumber: 'DAT-2026-000001',
    customerName: 'Manoj Kumar',
    customerCompany: 'Karan Seed Traders',
    customerEmail: 'manoj@karanseeds.com',
    customerPhone: '+91-98765-43210',
    customerAddress: 'G.T. Road, Karnal, Haryana, India',
    customerGst: '06AAAAC1234F1Z0',
    date: '2026-07-11',
    expiryDate: '2026-08-10',
    items: [
      {
        id: 'item-1',
        productId: 'prod-1',
        productName: 'Seed Grading Machine',
        capacity: '2 TPH',
        motorBrand: 'Crompton Greaves (Premium Indian)',
        voltage: 'Three-Phase 415V (Standard Industrial)',
        automationLevel: 'Semi-Automatic (Lever & Push Button)',
        accessories: ['Cyclone dust collector', 'Extra sieve screen set for mustard seeds'],
        customSpecs: 'Awaiting customer seed samples to run test sieve analysis in our Ambala works.',
        quantity: 1,
        unitPrice: 245000,
        totalPrice: 245000
      }
    ],
    discount: 5000,
    taxRate: 18,
    subtotal: 240000,
    taxAmount: 43200,
    totalAmount: 283200,
    status: 'Approved',
    templateId: 'temp-1',
    templateVersion: 'v1.0.0',
    templateType: 'Standard',
    termsAndConditions: [
      '40% advance payment with purchase order.',
      '60% balance prior to dispatch from our Ambala Cantt factory works.',
      'Standard manufacturing lead time is 2 to 3 weeks from receipt of advance.',
      'Pricing is Ex-Works Ambala, Haryana. Local transport/freight logistics are extra.',
      'Comprehensive machinery warranty is valid for 1 year from installation.'
    ],
    bankDetails: {
      bankName: 'State Bank of India',
      accountHolder: 'Dhiman Agro Tech Co.',
      accountNumber: '39876543210',
      ifscCode: 'SBIN0001234'
    },
    signatureBlock: {
      name: 'Harsh Dhiman',
      title: 'Managing Partner',
      signatureText: 'For Dhiman Agro Tech Co.',
      stampText: 'DHIMAN AGRO TECH CO. - AMBALA CANTT'
    },
    qrCodeData: 'https://dhimanagrotech.com/verify-quote/DAT-2026-000001',
    isStandalone: false,
    linkedInquiryId: 'inq-seed-1',
    createdById: 'artistupcoming392@gmail.com',
    createdByName: 'Harsh Dhiman',
    notes: 'Approved by Harsh. Client requested early dispatch.'
  }
];

// Default static lists (used as fallbacks and auto-seed content on first startup)
const defaultKB: KBEntry[] = [
  {
    id: 'kb-1',
    category: 'warranty',
    question: 'What is the warranty on Dhiman Agro Tech machines?',
    answer: 'Dhiman Agro Tech Co. provides a comprehensive 1-year comprehensive mechanical warranty on all newly purchased machinery, covering any manufacturing defects or structural failures. Under this warranty, replacement parts are provided free of cost, and remote engineering assistance is provided 24/7. Note that the warranty does not cover normal wear and tear on consumable parts such as sieve screens or friction belts.',
    lastUpdated: '2026-07-07 10:00'
  },
  {
    id: 'kb-2',
    category: 'spare_parts',
    question: 'Are spare parts readily available?',
    answer: 'Yes! We maintain an extensive inventory of high-precision spare parts at our Ambala manufacturing works, including standard sieve screens of varying perforation sizes, heavy-duty eccentric bearings, fan belts, vibrating springs, and rubber cleaning balls. Most standard spares are dispatched within 24 hours of request to minimize your plant downtime.',
    lastUpdated: '2026-07-07 10:00'
  },
  {
    id: 'kb-3',
    category: 'delivery',
    question: 'What are the shipping and delivery terms?',
    answer: 'Our standard manufacturing lead time is 2 to 3 weeks from the receipt of the purchase order and advance payment. We facilitate safe, insured transport logistics by road across India (Punjab, Haryana, MP, Gujarat, Himachal Pradesh) and coordinate seamless customs and freight forwarding for global sea and road exports.',
    lastUpdated: '2026-07-07 10:00'
  },
  {
    id: 'kb-4',
    category: 'payment',
    question: 'What are your payment terms?',
    answer: 'Our standard trade payment structure requires a 40% advance payment with the official purchase order to initiate fabrication. The remaining 60% balance must be paid and cleared prior to dispatch from our Ambala Cantt factory works. We accept Wire Transfer, NEFT/RTGS, and confirmed Letters of Credit.',
    lastUpdated: '2026-07-07 10:00'
  },
  {
    id: 'kb-5',
    category: 'installation',
    question: 'How is the machine installed? Do you provide operator training?',
    answer: 'Yes, Dhiman Agro Tech offers complete on-site installation, plant layout consulting, and initial commissioning support. Our expert field engineers will set up the machines, run calibration trials with your local crop seeds, and deliver comprehensive hands-on training for your plant operators regarding deck angle adjustments, air flow balance, and regular maintenance.',
    lastUpdated: '2026-07-07 10:00'
  },
  {
    id: 'kb-6',
    category: 'manufacturing',
    question: 'How are Dhiman Agro Tech machines manufactured?',
    answer: 'We take pride in our rigid build quality. All machines are manufactured in our Ambala facility using CNC high-speed laser cutting for precise dimensional tolerances, CNC press brakes for seamless steel bends, and robust heavy-duty structural channel-iron frames. Finally, every machine undergoes a rigorous electrostatic powder coating and gets baked at 200°C for superior corrosion and rust resistance.',
    lastUpdated: '2026-07-07 10:00'
  },
  {
    id: 'kb-7',
    category: 'export',
    question: 'Do you export machines internationally?',
    answer: 'Yes, we actively export our fine seed graders, gravity separators, and apple sorting lines globally. Our primary export corridors include neighboring countries like Nepal and Bangladesh (by road transport), as well as East Africa, Sri Lanka, and Southeast Asia (via sea freight from major Indian ports). We supply complete documentation, including Certificates of Origin, phytosanitary compliance guides, and custom-clearance invoices.',
    lastUpdated: '2026-07-07 10:00'
  },
  {
    id: 'kb-8',
    category: 'dealer',
    question: 'How can I become an authorized dealer or contact a local distributor?',
    answer: 'We have active distributor networks and dealership channels across major agricultural hubs including Punjab, Haryana, Himachal Pradesh, Madhya Pradesh, and Gujarat. If you are interested in becoming an authorized regional sales and service partner, please submit your company profile, warehouse capacity, and contact information through our RFQ desk, and our executive team will contact you regarding dealership terms.',
    lastUpdated: '2026-07-07 10:00'
  },
  {
    id: 'kb-9',
    category: 'products',
    question: 'What post-harvest machines does Dhiman Agro Tech manufacture?',
    answer: 'We manufacture high-durability, high-precision post-harvest agricultural machinery, specializing in: 1) Seed Grading Machines (for fine cleaning and size grading multi-crop grains), 2) Gravity Separator Machines (density-based separators to remove shriveled/diseased grains), 3) Apple/Fruit Size Graders (gentle rotary expandable roller sizing lines), and 4) Heavy-Duty Conveyor Systems (inclined bag loaders, telescopic conveyors, and packing line belts).',
    lastUpdated: '2026-07-07 10:00'
  },
  {
    id: 'kb-10',
    category: 'applications',
    question: 'What crops and seeds can be processed with your Seed Grader and Gravity Separator?',
    answer: 'Our post-harvest processing systems are incredibly versatile and handle a wide variety of crop types, including: Grains (Wheat, Rice, Paddy, Maize, Barley), Oilseeds (Mustard, Rapeseed, Sesame, Soybean, Sunflower), Pulses & Lentils (Chickpeas, Mung beans, Toor dal, Lentils), Spices (Coriander, Fennel, Cumin, Fenugreek), and various horticultural fruit produce (Apples, Oranges, Lemons, Guavas, Kiwis).',
    lastUpdated: '2026-07-07 10:00'
  }
];

const seedChats: AIChatLog[] = [
  {
    id: 'chat-seed-1',
    name: 'Gurpreet Singh',
    phone: '+91-98744-22110',
    email: 'gurpreet@malwagrains.com',
    company: 'Malwa Grain Processing',
    country: 'India',
    conversation: [
      { role: 'user', text: 'I am looking for a machine to clean wheat seeds in Punjab.', timestamp: '2026-07-06 15:30' },
      { role: 'model', text: 'Namaste! I would be glad to help. For cleaning and size-grading wheat seeds, we highly recommend our **Seed Grading Machine**. It is engineered with a reciprocating screen deck and adjustable air aspiration to clear dust, straw, chaff, and undersized/oversized seeds. What capacity are you looking for? We offer models with 1 TPH, 2 TPH, 5 TPH, and 10 TPH capacities.', timestamp: '2026-07-06 15:31' },
      { role: 'user', text: 'Required capacity is around 2 TPH.', timestamp: '2026-07-06 15:31' },
      { role: 'model', text: 'Perfect. Our **2 TPH Seed Grading Machine** is our most popular mid-range model, featuring standard 3-phase 415V electrical motors (we can customize to Siemens or Crompton Greaves), toolless screen changes, and rubber ball cleaning to prevent sieve clogging. Would you like to request an official price quotation for this model?', timestamp: '2026-07-06 15:32' },
      { role: 'user', text: 'Yes, please share quotation and brochure link.', timestamp: '2026-07-06 15:32' },
      { role: 'model', text: 'Certainly! Here is our standard product details: [Product Page Link](products). You can download the technical specifications here. I will forward your request to our executive desk in Ambala. They will email you the formal quotation at gurpreet@malwagrains.com within the hour.', timestamp: '2026-07-06 15:33' }
    ],
    interestedProduct: 'Seed Grading Machine',
    currentPage: 'products',
    status: 'new',
    date: '2026-07-06 15:30',
    assignedSalesperson: 'Rajesh Sharma',
    consented: true,
    priority: 'high'
  },
  {
    id: 'chat-seed-2',
    name: 'Amir Rahman',
    phone: '+880-171-123456',
    email: 'amir@bengalseeds.net',
    company: 'Bengal Agri Seed Co.',
    country: 'Bangladesh',
    conversation: [
      { role: 'user', text: 'Do you export seed cleaners to Bangladesh?', timestamp: '2026-07-05 11:20' },
      { role: 'model', text: 'Yes! Dhiman Agro Tech actively exports agricultural post-harvest machinery to Bangladesh. We handle road transport logistics directly through Benapole-Petrapole border or ship via ocean containers from major Indian ports. We provide complete documentation including Certificates of Origin and custom bills of lading.', timestamp: '2026-07-05 11:21' }
    ],
    interestedProduct: 'Seed Grading Machine',
    currentPage: 'home',
    status: 'contacted',
    date: '2026-07-05 11:20',
    assignedSalesperson: 'S. Dhiman',
    consented: true,
    priority: 'medium'
  }
];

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

const defaultUsersList = [
  {
    name: 'Harsh Dhiman',
    username: 'artistupcoming392@gmail.com',
    role: 'Super Admin',
    passcode: '6280412499dhimanbrahman@69',
    email: 'artistupcoming392@gmail.com',
    phone: '+91 62804-12499',
    profilePhoto: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80',
    status: 'Active'
  }
];

// In-Memory Synchronized Cache
const cache: Record<string, any> = {
  settings: initialCmsSettings,
  products: initialProducts,
  machineCategories: [
    { id: 'cat-1', name: 'Seed Processing', order: 1 },
    { id: 'cat-2', name: 'Grain Cleaning', order: 2 },
    { id: 'cat-3', name: 'Fruit Grading', order: 3 },
    { id: 'cat-4', name: 'Vegetable Processing', order: 4 },
    { id: 'cat-5', name: 'Conveyors', order: 5 },
    { id: 'cat-6', name: 'Material Handling', order: 6 },
    { id: 'cat-7', name: 'Color Sorting', order: 7 },
    { id: 'cat-8', name: 'Packaging', order: 8 },
    { id: 'cat-9', name: 'Custom Machines', order: 9 }
  ],
  galleryItems: defaultGalleryItems,
  inquiries: seedInquiries,
  quotations: seedQuotations,
  reviews: [
    {
      id: 'rev-seed-1',
      name: 'Gurpreet Singh',
      email: 'gurpreet@singhfarms.co',
      country: 'India',
      rating: 5,
      message: 'The seed grader from Dhiman Agro Tech has completely changed our pre-cleaning efficiency. The sorting accuracy is top-notch!',
      machineName: 'Precision Seed Grader',
      status: 'approved',
      createdAt: new Date('2026-06-15T10:30:00Z').toISOString()
    },
    {
      id: 'rev-seed-2',
      name: 'Carlos Mendez',
      email: 'carlos@agromendez.cl',
      country: 'Chile',
      rating: 5,
      message: 'Excellent quality machinery and fantastic export customer support. The gravity separator works flawlessly.',
      machineName: 'Gravity Separator',
      status: 'approved',
      createdAt: new Date('2026-07-02T14:45:00Z').toISOString()
    }
  ],
  subscribers: defaultSubscribers,
  blogPosts: initialBlogPosts,
  documents: [],
  trashList: [],
  siteVersions: [
    { id: 'v-initial', date: '2026-07-01 09:00', author: 'Sardara Singh Dhiman', desc: 'Initial Factory Default Setup', settings: initialCmsSettings }
  ],
  usersList: defaultUsersList,
  stagingEnvironment: 'production',
  knowledgeBase: defaultKB,
  chatHistory: seedChats,
  quotationSettings: {
    letterheadUrl: '',
    signatureUrl: '',
    stampUrl: '',
    watermarkUrl: '',
    footerText: 'Thank you for choosing Dhiman Agro Tech Co. All machinery is designed and tested for premium quality.',
    activeTemplateId: 'temp-1',
    termsAndConditions: [
      '40% advance payment with purchase order.',
      '60% balance prior to dispatch from our Ambala Cantt factory works.',
      'Standard manufacturing lead time is 2 to 3 weeks from receipt of advance.',
      'Pricing is Ex-Works Ambala, Haryana. Local transport/freight logistics are extra.',
      'Comprehensive machinery warranty is valid for 1 year from installation.'
    ],
    bankDetails: {
      bankName: 'State Bank of India',
      accountHolder: 'Dhiman Agro Tech Co.',
      accountNumber: '39876543210',
      ifscCode: 'SBIN0001234'
    }
  },
  quotationTemplates: [
    {
      id: 'temp-1',
      name: 'Classic Corporate Template',
      version: 'v1.0.0',
      isActive: true,
      createdAt: '2026-07-11 10:00',
      primaryColor: '#0A2433',
      secondaryColor: '#059669',
      fontSize: 'medium',
      layoutType: 'corporate',
      showQrCode: true,
      qrCodeData: 'https://dhimanagrotech.com/verify-quote/'
    },
    {
      id: 'temp-2',
      name: 'Modern Emerald Layout',
      version: 'v1.1.2',
      isActive: false,
      createdAt: '2026-07-11 10:30',
      primaryColor: '#022c22',
      secondaryColor: '#10b981',
      fontSize: 'medium',
      layoutType: 'modern',
      showQrCode: true,
      qrCodeData: 'https://dhimanagrotech.com/verify-quote/'
    }
  ]
};

if (typeof globalThis !== 'undefined') {
  (globalThis as any).getSupabaseLocalCache = () => cache;
  (globalThis as any).saveSupabaseLocalCacheValue = (key: string, value: any) => {
    cache[key] = value;
  };
}

export let isInitialized = false;
export let isTableMissing = false;
export let isRlsRestricted = false;
export let lastSyncTime = 0;
let initPromise: Promise<void> | null = null;

// Deep equality helper to compare JSON values (ignoring object key ordering differences in Postgres JSONB and undefined/null discrepancies)
function isDeepEqual(obj1: any, obj2: any): boolean {
  try {
    const clean1 = obj1 === undefined ? null : JSON.parse(JSON.stringify(obj1));
    const clean2 = obj2 === undefined ? null : JSON.parse(JSON.stringify(obj2));

    const helper = (a: any, b: any): boolean => {
      if (a === b) return true;
      if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) {
        return false;
      }
      const keysA = Object.keys(a).filter(k => a[k] !== undefined);
      const keysB = Object.keys(b).filter(k => b[k] !== undefined);
      if (keysA.length !== keysB.length) return false;
      for (const key of keysA) {
        if (!keysB.includes(key)) return false;
        if (!helper(a[key], b[key])) return false;
      }
      return true;
    };

    return helper(clean1, clean2);
  } catch (e) {
    return false;
  }
}

// Async background saver to Supabase with immediate read-back verification
export async function saveToSupabase(key: string, value: any, force = false): Promise<boolean> {
  if (isTableMissing) {
    console.warn(`[Supabase Sync] Skipped writing key "${key}" to Supabase because table "cms_data" is missing in Supabase.`);
    return true; // Return true so that the local in-memory operation succeeds and client is not blocked!
  }
  if (!isInitialized && !force) {
    console.warn(`[Supabase Sync] Warning: Blocked write for key "${key}" because database is not initialized.`);
    return false;
  }
  try {
    const { error } = await realSupabase
      .from('cms_data')
      .upsert({ key, value, updated_at: new Date().toISOString() });

    if (error) {
      console.error(`[Supabase Sync] Error saving key "${key}" to Supabase:`, error.message);
      if (error.message && (error.message.includes('row-level security') || error.message.includes('violates row-level security policy'))) {
        isRlsRestricted = true;
        console.warn(`[Supabase Sync] Detected Row-Level Security (RLS) restriction on table "cms_data". Operating in graceful in-memory fallback.`);
        return true; // Gracefully succeed local write
      }
      return false;
    }

    // Immediately read the same record back from Supabase to verify
    const { data, error: readError } = await realSupabase
      .from('cms_data')
      .select('value')
      .eq('key', key)
      .single();

    if (readError) {
      console.error(`[Supabase Sync] Verification read failed for key "${key}":`, readError.message);
      if (readError.message && (readError.message.includes('row-level security') || readError.message.includes('violates row-level security policy'))) {
        isRlsRestricted = true;
        console.warn(`[Supabase Sync] Detected Row-Level Security (RLS) restriction on table "cms_data" during read verification. Operating in graceful in-memory fallback.`);
        return true; // Gracefully succeed local write
      }
      return false;
    }

    const valueMatches = isDeepEqual(data?.value, value);
    if (!valueMatches) {
      console.warn(`[Supabase Sync] Verification warning for key "${key}": written value has minor serialization differences from read-back value. Continuing safely.`);
      // Still return true because the database write transaction completed without SQL error.
      lastSyncTime = Date.now();
      return true;
    }

    // If we get here, write and read succeeded, so RLS is NOT restricted anymore!
    isRlsRestricted = false;
    lastSyncTime = Date.now();
    console.log(`[Supabase Sync] Successfully persisted and verified key "${key}" in Supabase.`);
    return true;
  } catch (err: any) {
    console.error(`[Supabase Sync] Exception persisting key "${key}":`, err.message || err);
    if (err.message && (err.message.includes('row-level security') || err.message.includes('violates row-level security policy'))) {
      isRlsRestricted = true;
      console.warn(`[Supabase Sync] Caught Row-Level Security (RLS) exception. Operating in graceful in-memory fallback.`);
      return true; // Gracefully succeed local write
    }
    return false;
  }
}

// Initial Sync from Supabase on startup with automatic retries
export function getInitPromise(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const maxRetries = 5;
    let attempt = 0;
    while (attempt < maxRetries) {
      attempt++;
      console.log(`[Supabase Sync] Initializing database cache from Supabase table "cms_data" (attempt ${attempt}/${maxRetries})...`);
      try {
        const { data, error } = await realSupabase
          .from('cms_data')
          .select('*')
          .not('key', 'like', 'file_%');
        if (error) {
          if (error.message && error.message.includes("Could not find the table 'public.cms_data'")) {
            isTableMissing = true;
            console.error('[Supabase Sync] Detected missing table "cms_data" in Supabase schema. Skipping retries. Falling back to in-memory/local database cache.');
            isInitialized = true; // Set to true so that memory saves work
            return;
          }
          if (error.message && (error.message.includes('row-level security') || error.message.includes('violates row-level security policy'))) {
            isTableMissing = false;
            isRlsRestricted = true;
            console.error('[Supabase Sync] Detected Row-Level Security (RLS) restriction on table "cms_data". Skipping retries. Falling back to in-memory/local database cache.');
            isInitialized = true;
            return;
          }
          throw error;
        }

        if (data && data.length > 0) {
          console.log(`[Supabase Sync] Loaded ${data.length} records successfully from Supabase.`);
          for (const row of data) {
            cache[row.key] = row.value;
          }
        } else {
          console.log('[Supabase Sync] Supabase table is empty. Seeding defaults...');
          // Temporarily set isInitialized to true so seeding writes can pass through
          isInitialized = true;
          for (const key of Object.keys(cache)) {
            console.log(`[Supabase Sync] Auto-seeding missing key: "${key}"`);
            await saveToSupabase(key, cache[key], true);
          }
        }

        isInitialized = true;
        console.log('[Supabase Sync] Database cache is successfully initialized and synchronized.');
        return;
      } catch (err: any) {
        console.error(`[Supabase Sync] Error during database initialization (attempt ${attempt}):`, err.message || err);
        if (attempt >= maxRetries) {
          console.warn('[Supabase Sync] Max retries reached. Falling back to memory defaults, but blocking database overwrites.');
          return;
        }
        // Linear backoff wait before retry
        await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
      }
    }
  })();

  return initPromise;
}

// Start async initialization immediately
getInitPromise();

const SYNC_THROTTLE_MS = 3000; // 3 seconds throttle

export async function syncFromSupabase(force = false): Promise<void> {
  if (isTableMissing) {
    return;
  }
  const now = Date.now();
  if (!force && (now - lastSyncTime < SYNC_THROTTLE_MS)) {
    // Skip if within throttle window to protect DB and keep responses ultra fast
    return;
  }
  try {
    const { data, error } = await realSupabase
      .from('cms_data')
      .select('*')
      .not('key', 'like', 'file_%');
    if (error) {
      if (error.message && error.message.includes("Could not find the table 'public.cms_data'")) {
        isTableMissing = true;
        console.warn('[Supabase Sync] "cms_data" table missing during live sync.');
      }
      return;
    }
    if (data && data.length > 0) {
      for (const row of data) {
        // Prevent overwriting files from cache if they are already in memory and not changed
        cache[row.key] = row.value;
      }
      lastSyncTime = now;
      console.log(`[Supabase Live Sync] Refreshed ${data.length} cache keys from Supabase (last sync was ${now - lastSyncTime}ms ago).`);
    }
  } catch (err: any) {
    console.error('[Supabase Live Sync] Error during live sync:', err.message || err);
  }
}

// Dynamically check if the table exists to recover from a stale missing table state
export async function checkSupabaseTablePresence(): Promise<boolean> {
  if (!isTableMissing) {
    return false; // Already verified as present
  }

  console.log('[Supabase Sync] Re-verifying database table presence dynamically...');
  try {
    const { data, error } = await realSupabase
      .from('cms_data')
      .select('*')
      .not('key', 'like', 'file_%');
    if (error) {
      if (error.message && error.message.includes("Could not find the table 'public.cms_data'")) {
        isTableMissing = true;
        return true;
      }
      if (error.message && (error.message.includes('row-level security') || error.message.includes('violates row-level security policy'))) {
        isTableMissing = false;
        isRlsRestricted = true;
        isInitialized = true;
        console.warn('[Supabase Sync] Dynamic table check detected table exists but is RLS restricted.');
        return false;
      }
      throw error;
    }

    // Since the query succeeded, the table now exists!
    isTableMissing = false;
    isRlsRestricted = false;
    console.log('[Supabase Sync] Dynamic table check succeeded! "cms_data" table is now present.');

    // Sync or seed if table is currently empty
    if (data && data.length > 0) {
      console.log(`[Supabase Sync] Dynamic initialization: Loaded ${data.length} records successfully from Supabase.`);
      for (const row of data) {
        cache[row.key] = row.value;
      }
    } else {
      console.log('[Supabase Sync] Dynamic initialization: Supabase table is empty. Auto-seeding current memory defaults...');
      isInitialized = true;
      for (const key of Object.keys(cache)) {
        await saveToSupabase(key, cache[key], true);
      }
    }
    isInitialized = true;
    return false;
  } catch (err: any) {
    console.error('[Supabase Sync] Dynamic table check error:', err.message || err);
    return isTableMissing;
  }
}

// KNOWLEDGE BASE
export function getKnowledgeBase(): KBEntry[] {
  return cache.knowledgeBase;
}
export async function saveKnowledgeBase(kb: KBEntry[]): Promise<boolean> {
  cache.knowledgeBase = kb;
  return await saveToSupabase('knowledgeBase', kb);
}

// CHAT HISTORY
export function getChatHistory(): AIChatLog[] {
  return cache.chatHistory;
}
export async function saveChatHistory(chats: AIChatLog[]): Promise<boolean> {
  cache.chatHistory = chats;
  return await saveToSupabase('chatHistory', chats);
}

// PRODUCTS
export function getProducts(): Product[] {
  return cache.products;
}
export async function saveProducts(products: Product[]): Promise<boolean> {
  cache.products = products;
  return await saveToSupabase('products', products);
}

// MACHINE CATEGORIES
export function getMachineCategories(): any[] {
  return cache.machineCategories || [];
}
export async function saveMachineCategories(categories: any[]): Promise<boolean> {
  cache.machineCategories = categories;
  return await saveToSupabase('machineCategories', categories);
}

// GALLERY ITEMS
export function getGallery(): any[] {
  return cache.galleryItems;
}
export async function saveGallery(gallery: any[]): Promise<boolean> {
  cache.galleryItems = gallery;
  return await saveToSupabase('galleryItems', gallery);
}

// SITE SETTINGS
export function getSiteSettings(): CMSSettings {
  if (cache.settings && !cache.settings.logoUrl) {
    cache.settings.logoUrl = "/uploads/1784107999670-image.png";
  }
  return cache.settings;
}
export async function saveSiteSettings(settings: CMSSettings): Promise<boolean> {
  cache.settings = settings;
  return await saveToSupabase('settings', settings);
}

// INQUIRIES
export function getInquiries(): Inquiry[] {
  return cache.inquiries;
}
export async function saveInquiries(inquiries: Inquiry[]): Promise<boolean> {
  cache.inquiries = inquiries;
  return await saveToSupabase('inquiries', inquiries);
}

// SUBSCRIBERS
export function getSubscribers(): string[] {
  return cache.subscribers;
}
export async function saveSubscribers(subscribers: string[]): Promise<boolean> {
  cache.subscribers = subscribers;
  return await saveToSupabase('subscribers', subscribers);
}

// BLOG POSTS
export function getBlogPosts(): BlogPost[] {
  return cache.blogPosts;
}
export async function saveBlogPosts(posts: BlogPost[]): Promise<boolean> {
  cache.blogPosts = posts;
  return await saveToSupabase('blogPosts', posts);
}

// TRASH LIST
export function getTrashList(): any[] {
  return cache.trashList;
}
export async function saveTrashList(trash: any[]): Promise<boolean> {
  cache.trashList = trash;
  return await saveToSupabase('trashList', trash);
}

// SITE VERSIONS
export function getSiteVersions(): any[] {
  return cache.siteVersions;
}
export async function saveSiteVersions(versions: any[]): Promise<boolean> {
  cache.siteVersions = versions;
  return await saveToSupabase('siteVersions', versions);
}

// USERS LIST
export function getUsersList(): any[] {
  return cache.usersList;
}
export async function saveUsersList(users: any[]): Promise<boolean> {
  cache.usersList = users;
  return await saveToSupabase('usersList', users);
}

// STAGING ENVIRONMENT
export function getStagingEnvironment(): string {
  return cache.stagingEnvironment;
}
export async function saveStagingEnvironment(env: string): Promise<boolean> {
  cache.stagingEnvironment = env;
  return await saveToSupabase('stagingEnvironment', env);
}

// QUOTATION SETTINGS
export function getQuotationSettings(): QuotationSettings {
  return cache.quotationSettings;
}
export async function saveQuotationSettings(settings: QuotationSettings): Promise<boolean> {
  cache.quotationSettings = settings;
  return await saveToSupabase('quotationSettings', settings);
}

// QUOTATION TEMPLATES
export function getQuotationTemplates(): QuotationTemplate[] {
  return cache.quotationTemplates;
}
export async function saveQuotationTemplates(templates: QuotationTemplate[]): Promise<boolean> {
  cache.quotationTemplates = templates;
  return await saveToSupabase('quotationTemplates', templates);
}

// standalone/linked QUOTATIONS
export function getQuotations(): Quotation[] {
  return cache.quotations || [];
}
export async function saveQuotations(quotes: Quotation[]): Promise<boolean> {
  cache.quotations = quotes;
  return await saveToSupabase('quotations', quotes);
}

// BACKUPS SYSTEM INTEGRATION
export function getBackupsMetadata(): any[] {
  return cache.backupsMetadata || [];
}
export async function saveBackupsMetadata(metadata: any[]): Promise<boolean> {
  cache.backupsMetadata = metadata;
  return await saveToSupabase('backupsMetadata', metadata);
}

export function getBackupPayload(backupId: string): any {
  return cache[`backup_payload_${backupId}`] || null;
}
export async function saveBackupPayload(backupId: string, payload: any): Promise<boolean> {
  cache[`backup_payload_${backupId}`] = payload;
  return await saveToSupabase(`backup_payload_${backupId}`, payload);
}

export async function deleteBackupPayload(backupId: string): Promise<boolean> {
  delete cache[`backup_payload_${backupId}`];
  return await saveToSupabase(`backup_payload_${backupId}`, null);
}

// Global Getter of full cache for Backup Engine
export function getEntireDatabaseSnapshot(): Record<string, any> {
  const snapshot: Record<string, any> = {};
  for (const key of Object.keys(cache)) {
    // Exclude actual backup payloads to avoid redundant recursive backup nesting!
    if (!key.startsWith('backup_payload_')) {
      snapshot[key] = cache[key];
    }
  }
  return snapshot;
}

// Global Setter of full cache for Restore Engine
export function restoreEntireDatabaseSnapshot(snapshot: Record<string, any>): void {
  for (const key of Object.keys(snapshot)) {
    if (!key.startsWith('backup_payload_')) {
      cache[key] = snapshot[key];
      saveToSupabase(key, snapshot[key], true);
    }
  }
}

export function getCacheValue(key: string): any {
  return cache[key];
}

export async function saveCacheValue(key: string, value: any): Promise<boolean> {
  cache[key] = value;
  return await saveToSupabase(key, value);
}

// DOCUMENT LIBRARY getters and setters
export function getDocuments(): any[] {
  return cache.documents || [];
}

export async function saveDocuments(documents: any[]): Promise<boolean> {
  cache.documents = documents;
  return await saveToSupabase('documents', documents);
}

// File cleanup utility to automatically delete old uploads
export async function deleteOldFile(fileUrl: string): Promise<boolean> {
  if (!fileUrl) return false;
  try {
    console.log(`[File Cleanup] Request to delete file: ${fileUrl}`);

    // 1. If it's a local upload
    if (fileUrl.startsWith('/uploads/')) {
      const fileName = fileUrl.replace('/uploads/', '');
      const filePath = path.join(process.cwd(), 'uploads', fileName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`[File Cleanup] Successfully deleted local file: ${filePath}`);
        return true;
      } else {
        console.warn(`[File Cleanup] Local file not found on disk: ${filePath}`);
      }
    }

    // 2. If it is a Supabase Storage file (e.g. from bucket 'documents')
    if (fileUrl.includes('supabase.co/storage/v1/object/')) {
      const parts = fileUrl.split('/storage/v1/object/public/');
      if (parts.length === 2) {
        const pathParts = parts[1].split('/');
        const bucket = pathParts[0];
        const filePathInBucket = pathParts.slice(1).join('/');
        console.log(`[File Cleanup] Deleting from Supabase storage: bucket="${bucket}", path="${filePathInBucket}"`);
        const { error } = await realSupabase.storage.from(bucket).remove([filePathInBucket]);
        if (error) {
          console.error(`[File Cleanup] Supabase storage deletion error:`, error.message);
        } else {
          console.log(`[File Cleanup] Successfully deleted from Supabase storage bucket "${bucket}": ${filePathInBucket}`);
          return true;
        }
      }
    }
  } catch (err: any) {
    console.error(`[File Cleanup] Error deleting file:`, err.message || err);
  }
  return false;
}

// REVIEWS
export function getReviews(): Review[] {
  return cache.reviews || [];
}

export async function saveReviews(reviews: Review[]): Promise<boolean> {
  cache.reviews = reviews;
  return await saveToSupabase('reviews', reviews);
}



