import express from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { 
  getKnowledgeBase, saveKnowledgeBase, getChatHistory, saveChatHistory,
  getProducts, saveProducts, getGallery, saveGallery, getSiteSettings, saveSiteSettings,
  getInquiries, saveInquiries, getSubscribers, saveSubscribers, getBlogPosts, saveBlogPosts,
  getTrashList, saveTrashList, getSiteVersions, saveSiteVersions, getUsersList, saveUsersList,
  getStagingEnvironment, saveStagingEnvironment,
  getQuotationSettings, saveQuotationSettings, getQuotationTemplates, saveQuotationTemplates,
  getQuotations, saveQuotations,
  getBackupsMetadata, saveBackupsMetadata, getBackupPayload, saveBackupPayload, deleteBackupPayload,
  getEntireDatabaseSnapshot, restoreEntireDatabaseSnapshot,
  getCacheValue, saveCacheValue,
  getInitPromise, isTableMissing, checkSupabaseTablePresence, isRlsRestricted, syncFromSupabase, saveToSupabase,
  getDocuments, saveDocuments, deleteOldFile,
  getReviews, saveReviews,
  getMachineCategories, saveMachineCategories
} from './src/data/server_db';
import { TRANSLATION_FILES } from './src/data/translations/index';
import { translateText } from './src/data/translationEngine';
import { KBEntry, AIChatLog } from './src/types';
import { realSupabase } from './src/lib/supabase';

dotenv.config();

// Initialize Gemini API
let ai: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const currentKey = process.env.GEMINI_API_KEY;
  if (!currentKey || currentKey === 'MY_GEMINI_API_KEY' || currentKey === '') {
    return null;
  }
  // Lazily initialize or re-initialize if the key has changed
  if (!ai || (ai as any)._apiKey !== currentKey) {
    ai = new GoogleGenAI({
      apiKey: currentKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    (ai as any)._apiKey = currentKey;
  }
  return ai;
}

// Initial warning on start if missing key
const initialKey = process.env.GEMINI_API_KEY;
if (!initialKey || initialKey === 'MY_GEMINI_API_KEY') {
  console.warn('GEMINI_API_KEY is not defined or is placeholder. AI Chatbot will run in simulation mode until key is updated.');
} else {
  getGeminiClient();
}

// Robust retry wrapper with timeouts for Gemini calls
async function generateContentWithRetry(params: any, retries = 3, delayMs = 1000): Promise<any> {
  const client = getGeminiClient();
  if (!client) {
    throw new Error("Gemini client is not initialized (missing or invalid API key).");
  }

  let lastError: any = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      // 25 seconds timeout
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Gemini API request timed out')), 25000)
      );

      // API call promise
      const apiCallPromise = client.models.generateContent(params);

      // Race them!
      const response = await Promise.race([apiCallPromise, timeoutPromise]) as any;
      return response;
    } catch (err: any) {
      lastError = err;
      const errMsg = err.message || '';
      console.warn(`[Gemini API] Attempt ${attempt} failed:`, errMsg || err);
      
      // If it is a 400 Bad Request, retrying won't help (indicates a format error)
      if (err.status === 400 || errMsg.includes('400')) {
        throw err;
      }

      // Check if this is a 429 Rate Limit / Quota Exceeded error
      const isQuotaError = err.status === 429 || 
                           errMsg.includes('429') || 
                           errMsg.toLowerCase().includes('quota') || 
                           errMsg.includes('RESOURCE_EXHAUSTED');

      if (isQuotaError && params.model === 'gemini-3.5-flash') {
        console.warn(`[Gemini API] Quota exceeded for model gemini-3.5-flash. Falling back to gemini-3.1-flash-lite for self-healing.`);
        params.model = 'gemini-3.1-flash-lite';
        // Reset retries / continue with the fallback model
        attempt = 0; // reset attempts to give the fallback model full retries
        continue;
      }

      if (attempt < retries) {
        // Wait with linear backoff
        await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
      }
    }
  }
  throw lastError;
}

export const app = express();
export default app;
const PORT = 3000;

function startServer() {
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // API: Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Database Initialization Guard Middleware
  app.use('/api', async (req, res, next) => {
    try {
      await getInitPromise();
      // Synchronize state across stateless/serverless instances (with 3-sec throttle)
      await syncFromSupabase();
      next();
    } catch (err: any) {
      console.error('[DB Initialization Middleware] DB failed to initialize:', err);
      res.status(503).json({ error: 'Database is still initializing or connection to Supabase failed. Please try again in a few seconds.' });
    }
  });

  // Ensure uploads folder exists safely
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    try {
      fs.mkdirSync(uploadsDir, { recursive: true });
    } catch (err: any) {
      console.warn('[Server Init] Warning: Could not create local uploads folder (expected on read-only environments like Vercel):', err.message);
    }
  }

  // Serving of uploaded files: check database/cache first, then fallback to local static folders
  app.get('/uploads/:filename', async (req, res, next) => {
    try {
      const { filename } = req.params;
      
      // Load cache object from server_db to bypass any type or scoping issues
      const cache = getEntireDatabaseSnapshot();
      
      // 1. Try memory cache first
      const fileData = cache[`file_${filename}`];
      if (fileData) {
        const buffer = Buffer.from(fileData.base64, 'base64');
        res.setHeader('Content-Type', fileData.mimeType || 'application/octet-stream');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.send(buffer);
      }
      
      // 2. Try loading from Supabase cms_data dynamically
      if (!isTableMissing) {
        try {
          const { data, error } = await realSupabase
            .from('cms_data')
            .select('value')
            .eq('key', `file_${filename}`)
            .single();
            
          if (!error && data?.value) {
            cache[`file_${filename}`] = data.value; // Save in cache for next time
            const buffer = Buffer.from(data.value.base64, 'base64');
            res.setHeader('Content-Type', data.value.mimeType || 'application/octet-stream');
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            return res.send(buffer);
          }
        } catch (dbErr: any) {
          console.warn(`[Serving Uploads] Database fetch failed for "${filename}":`, dbErr.message);
        }
      }
      
      // 3. Fallback to Express static serving (next)
      next();
    } catch (err: any) {
      console.error('[Serving Uploads] Error serving file:', err);
      next();
    }
  });

  // Static serving of uploaded files (both local and /tmp fallback for serverless)
  app.use('/uploads', express.static(uploadsDir));
  app.use('/uploads', express.static('/tmp/uploads'));

  // API: Upload file (Base64) - Cloud database first, local and /tmp fallback
  app.post('/api/upload', async (req, res) => {
    try {
      const { filename, base64Data } = req.body;
      if (!filename || !base64Data) {
        return res.status(400).json({ success: false, error: 'Missing filename or base64Data' });
      }

      let mimeType = 'application/octet-stream';
      let pureBase64 = base64Data;
      const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        mimeType = matches[1];
        pureBase64 = matches[2];
      }

      const safeFilename = filename.replace(/[^a-zA-Z0-9.-]/g, '_');
      const uniqueFilename = `${Date.now()}-${safeFilename}`;
      
      let fileUrl = '';
      let uploadedToCloud = false;

      // 1. Try persisting directly to Supabase "cms_data" table as a cloud record
      try {
        const fileRecord = {
          base64: pureBase64,
          mimeType,
          filename: safeFilename,
          uploadedAt: new Date().toISOString()
        };

        const success = await saveToSupabase(`file_${uniqueFilename}`, fileRecord);
        if (success) {
          // Load cache object from server_db to update cache safely
          const cache = getEntireDatabaseSnapshot();
          cache[`file_${uniqueFilename}`] = fileRecord;
          fileUrl = `/uploads/${uniqueFilename}`;
          uploadedToCloud = true;
          console.log(`[Upload API] Successfully persisted file "${uniqueFilename}" to Supabase database: ${fileUrl}`);
        }
      } catch (cloudErr: any) {
        console.warn('[Upload API] Database file upload failed:', cloudErr.message || cloudErr);
      }

      // 2. Fallback to local server storage (either standard or /tmp on serverless Vercel)
      if (!uploadedToCloud) {
        const buffer = Buffer.from(pureBase64, 'base64');
        let filePath = path.join(uploadsDir, uniqueFilename);
        try {
          fs.writeFileSync(filePath, buffer);
          fileUrl = `/uploads/${uniqueFilename}`;
          console.log(`[Upload API] Saved file to standard local storage fallback: ${fileUrl}`);
        } catch (localWriteErr: any) {
          console.warn('[Upload API] Standard local write failed (expected on Vercel), trying /tmp/uploads...', localWriteErr.message);
          
          try {
            const tmpUploadsDir = '/tmp/uploads';
            if (!fs.existsSync(tmpUploadsDir)) {
              fs.mkdirSync(tmpUploadsDir, { recursive: true });
            }
            filePath = path.join(tmpUploadsDir, uniqueFilename);
            fs.writeFileSync(filePath, buffer);
            fileUrl = `/uploads/${uniqueFilename}`;
            console.log(`[Upload API] Saved file to /tmp/uploads fallback: ${fileUrl}`);
          } catch (tmpWriteErr: any) {
            console.error('[Upload API] Even /tmp/uploads write failed:', tmpWriteErr.message || tmpWriteErr);
            throw new Error('All storage options exhausted. Could not save file.');
          }
        }
      }

      res.json({ success: true, url: fileUrl });
    } catch (err: any) {
      console.error('[Upload API] Error saving file:', err);
      res.status(500).json({ success: false, error: err.message || 'Unknown upload error' });
    }
  });

  // API: Get Complete Site Data (Synchronized Backend Database)
  app.get('/api/site-data', async (req, res) => {
    try {
      // Dynamically re-verify if table exists to recover from a previous missing state without requiring restart
      await checkSupabaseTablePresence();

      res.json({
        settings: getSiteSettings(),
        products: getProducts(),
        machineCategories: getMachineCategories(),
        galleryItems: getGallery(),
        inquiries: getInquiries(),
        subscribers: getSubscribers(),
        blogPosts: getBlogPosts(),
        trashList: getTrashList(),
        siteVersions: getSiteVersions(),
        usersList: getUsersList(),
        stagingEnvironment: getStagingEnvironment(),
        quotationSettings: getQuotationSettings(),
        quotationTemplates: getQuotationTemplates(),
        quotations: getQuotations(),
        documents: getDocuments(),
        reviews: getReviews(),
        supabaseTableMissing: isTableMissing,
        supabaseRlsRestricted: isRlsRestricted
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API: Update Section in Backend Database
  app.post('/api/site-data', async (req, res) => {
    try {
      const { type, data } = req.body;
      if (!type) {
        return res.status(400).json({ error: 'Missing sync type parameter' });
      }

      let success = false;
      switch (type) {
        case 'settings':
          success = await saveSiteSettings(data);
          break;
        case 'products':
          success = await saveProducts(data);
          break;
        case 'machineCategories':
        case 'categories':
          success = await saveMachineCategories(data);
          break;
        case 'galleryItems':
        case 'gallery':
          success = await saveGallery(data);
          break;
        case 'inquiries':
          success = await saveInquiries(data);
          break;
        case 'subscribers':
          success = await saveSubscribers(data);
          break;
        case 'blogPosts':
        case 'blog':
          success = await saveBlogPosts(data);
          break;
        case 'trashList':
        case 'trash':
          success = await saveTrashList(data);
          break;
        case 'siteVersions':
        case 'versions':
          success = await saveSiteVersions(data);
          break;
        case 'usersList':
        case 'users':
          success = await saveUsersList(data);
          break;
        case 'stagingEnvironment':
        case 'staging':
          success = await saveStagingEnvironment(data);
          break;
        case 'quotationSettings':
          success = await saveQuotationSettings(data);
          break;
        case 'quotationTemplates':
          success = await saveQuotationTemplates(data);
          break;
        case 'quotations':
          success = await saveQuotations(data);
          break;
        case 'documents':
          success = await saveDocuments(data);
          break;
        case 'reviews':
          success = await saveReviews(data);
          break;
        default:
          return res.status(400).json({ error: `Unknown sync type: ${type}` });
      }

      if (!success) {
        return res.status(500).json({ error: `Failed to persist and verify sync type: ${type} inside production database` });
      }

      res.json({ success: true, type });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API: Delete File from Disk/Supabase Storage (Auto-delete)
  app.post('/api/delete-file', async (req, res) => {
    try {
      const { fileUrl } = req.body;
      if (!fileUrl) {
        return res.status(400).json({ error: 'Missing fileUrl parameter' });
      }
      const success = await deleteOldFile(fileUrl);
      res.json({ success });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API: Get Supabase Proxy table records
  app.get('/api/supabase-proxy/:table', (req, res) => {
    try {
      const { table } = req.params;
      const { in_col, in_vals, eq_col, eq_val } = req.query;

      if (table === 'cms_data') {
        const cache = getEntireDatabaseSnapshot();
        let rows = Object.entries(cache).map(([key, value]) => ({
          key,
          value,
          updated_at: new Date().toISOString()
        }));

        if (in_col && in_vals) {
          const vals = JSON.parse(in_vals as string);
          rows = rows.filter(row => vals.includes((row as any)[in_col as string]));
        } else if (eq_col && eq_val) {
          rows = rows.filter(row => String((row as any)[eq_col as string]) === eq_val);
        }

        return res.json(rows);
      }

      if (table === 'translations' || table === 'translation') {
        const settings = getSiteSettings();
        const customTranslations = settings?.customTranslations || {};

        const rows: any[] = [];
        for (const [langCode, dictionary] of Object.entries(TRANSLATION_FILES)) {
          if (dictionary && typeof dictionary === 'object') {
            for (const [key, value] of Object.entries(dictionary)) {
              rows.push({
                language_code: langCode,
                key,
                value,
                updated_at: new Date().toISOString()
              });
            }
          }
        }

        for (const [langCode, dictionary] of Object.entries(customTranslations)) {
          if (dictionary && typeof dictionary === 'object') {
            for (const [key, value] of Object.entries(dictionary)) {
              const existing = rows.find(r => r.language_code === langCode && r.key === key);
              if (existing) {
                existing.value = String(value);
              } else {
                rows.push({
                  language_code: langCode,
                  key,
                  value: String(value),
                  updated_at: new Date().toISOString()
                });
              }
            }
          }
        }

        return res.json(rows);
      }

      res.status(404).json({ error: `Table ${table} not found in proxy` });
    } catch (err: any) {
      console.error('[Supabase Proxy GET Error]:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // API: Save/Upsert Supabase Proxy records
  app.post('/api/supabase-proxy/:table', async (req, res) => {
    try {
      const { table } = req.params;
      const { action, payload } = req.body;

      if (table === 'cms_data') {
        if (action === 'upsert' || action === 'insert') {
          const { key, value } = payload;
          if (key) {
            const success = await saveCacheValue(key, value);
            if (success) {
              return res.json({ success: true, key });
            } else {
              return res.status(500).json({ error: `Failed to persist key "${key}" to Supabase` });
            }
          }
        }
      }

      res.status(400).json({ error: 'Invalid proxy write request' });
    } catch (err: any) {
      console.error('[Supabase Proxy POST Error]:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // API: AI-Powered Quote Recommendation
  app.post('/api/ai-recommend-quote', async (req, res) => {
    try {
      const { message, customerName } = req.body;
      if (!message) {
        return res.status(400).json({ error: 'Missing inquiry message' });
      }

      const products = getProducts();
      const productNames = products.map(p => `${p.name} (Price: ${p.price || 'Contact for Pricing'}, Tagline: ${p.tagline})`).join(', ');

      const prompt = `You are the lead sales engineer at Dhiman Agro Tech Co., a manufacturer of fine seed graders, gravity separators, apple sorting lines, and conveyor systems.
A customer named "${customerName || 'Client'}" sent this inquiry: "${message}".

Based on our product catalog:
${productNames}

Analyze their inquiry and recommend the perfect machinery configuration. Return a strictly valid JSON response (no markdown backticks, no quotes around the block, just the raw JSON) with the following schema:
{
  "recommendedProduct": "Exact product name from our catalog",
  "capacity": "Suggested capacity (e.g. '2 TPH' or '5 TPH' or 'Belt Conveyor')",
  "motorBrand": "Suggested motor brand (e.g. 'Crompton Greaves (Premium Indian)' or 'Siemens Germany (Highly Efficient)')",
  "voltage": "Suggested voltage (e.g. 'Three-Phase 415V (Standard Industrial)')",
  "automationLevel": "Suggested automation level (e.g. 'Semi-Automatic (Lever & Push Button)' or 'Fully-Automatic PLC Touchscreen panel')",
  "accessories": ["accessory 1", "accessory 2"],
  "customSpecs": "Additional custom recommendations based on their specific crop or request",
  "unitPrice": 245000,
  "quantity": 1
}

Ensure the "unitPrice" is a realistic number (approx ₹1,50,000 to ₹8,00,000 depending on complexity, e.g., fine seed graders around 245000 to 450000, gravity separators 350000 to 600000, apple graders 200000 to 500000, conveyors 100000 to 250000). Convert and quote in Indian Rupees (INR).`;

      const client = getGeminiClient();
      if (client) {
        const response = await generateContentWithRetry({
          model: 'gemini-3.5-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json'
          }
        });
        const text = response.text;
        if (text) {
          const result = JSON.parse(text);
          return res.json(result);
        }
      }

      // Simulation Fallback
      console.log('[AI Recommendation] Running in simulation fallback mode');
      const lower = message.toLowerCase();
      let recommendedProduct = 'Seed Grading Machine';
      let capacity = '2 TPH';
      let unitPrice = 245000;
      let accessories = ['Cyclone dust collector', 'Extra sieve screens'];
      let customSpecs = 'Standard sieving decks pre-aligned for crop purification.';

      if (lower.includes('gravity') || lower.includes('separator') || lower.includes('density')) {
        recommendedProduct = 'Gravity Separator Machine';
        capacity = '5 Fan (Medium capacity)';
        unitPrice = 425000;
        accessories = ['Balanced eccentric deck', 'Variable frequency air drive'];
        customSpecs = 'Configured for separation of shriveled or lightweight grains.';
      } else if (lower.includes('apple') || lower.includes('fruit') || lower.includes('sorting')) {
        recommendedProduct = 'Apple & Fruit Grading Line';
        capacity = 'Double Lane Sizer';
        unitPrice = 380000;
        accessories = ['Gentle expandable roller decks', 'Anti-bruising soft landing belts'];
        customSpecs = 'Configured with culinary-grade silicone rollers to handle soft apple skins.';
      } else if (lower.includes('conveyor') || lower.includes('bag loader') || lower.includes('belt')) {
        recommendedProduct = 'Heavy-Duty Conveyor Systems';
        capacity = 'Belt Conveyor';
        unitPrice = 160000;
        accessories = ['High-traction vulcanized belt', 'Telescopic height hydraulic cylinder'];
        customSpecs = 'Custom bag stacker configuration for fast cargo movement.';
      }

      res.json({
        recommendedProduct,
        capacity,
        motorBrand: 'Crompton Greaves (Premium Indian)',
        voltage: 'Three-Phase 415V (Standard Industrial)',
        automationLevel: 'Semi-Automatic (Lever & Push Button)',
        accessories,
        customSpecs,
        unitPrice,
        quantity: 1
      });

    } catch (err: any) {
      console.error('[AI Quote Recommendation Error]:', err);
      res.status(500).json({ error: 'Failed to generate recommendation. ' + err.message });
    }
  });

  // API: Get Knowledge Base
  app.get('/api/knowledge-base', (req, res) => {
    try {
      const kb = getKnowledgeBase();
      res.json(kb);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API: Update Knowledge Base Entry
  app.post('/api/knowledge-base', (req, res) => {
    try {
      const { id, category, question, answer } = req.body;
      if (!category || !question || !answer) {
        return res.status(400).json({ error: 'Missing required fields (category, question, answer)' });
      }

      const kb = getKnowledgeBase();
      const updatedDate = new Date().toISOString().replace('T', ' ').slice(0, 16);

      if (id) {
        // Edit existing
        const index = kb.findIndex(entry => entry.id === id);
        if (index !== -1) {
          kb[index] = { ...kb[index], category, question, answer, lastUpdated: updatedDate };
        } else {
          return res.status(404).json({ error: 'Knowledge Base entry not found' });
        }
      } else {
        // Add new
        const newEntry: KBEntry = {
          id: `kb-${Date.now()}`,
          category,
          question,
          answer,
          lastUpdated: updatedDate
        };
        kb.push(newEntry);
      }

      saveKnowledgeBase(kb);
      res.json({ success: true, database: kb });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API: Delete Knowledge Base Entry
  app.delete('/api/knowledge-base/:id', (req, res) => {
    try {
      const { id } = req.params;
      const kb = getKnowledgeBase();
      const filtered = kb.filter(entry => entry.id !== id);
      saveKnowledgeBase(filtered);
      res.json({ success: true, database: filtered });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API: Get Chat History CRM
  app.get('/api/chats', (req, res) => {
    try {
      const chats = getChatHistory();
      res.json(chats);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API: Save/Update Chat Log in CRM
  app.post('/api/chats', (req, res) => {
    try {
      const chatLog: any = req.body;
      if (!chatLog || !chatLog.id) {
        return res.status(400).json({ error: 'Invalid chat log payload' });
      }

      const chats = getChatHistory();
      const index = chats.findIndex(c => c.id === chatLog.id);
      if (index !== -1) {
        chats[index] = chatLog;
      } else {
        chats.unshift(chatLog);
      }

      saveChatHistory(chats);

      // Automatically sync to formal Inquiries list so it displays under CRM & Captured Leads on Admin Dashboard
      const inquiries = getInquiries();
      const inqId = `inq-ai-${chatLog.id.replace('chat-', '')}`;
      const indexInq = inquiries.findIndex(i => i.id === inqId || (i.phone && i.phone === chatLog.phone));

      const chatSummary = chatLog.conversation && chatLog.conversation.length > 0
        ? chatLog.conversation.map((m: any) => `${m.role === 'user' ? 'Customer' : 'AI'}: ${m.text}`).join('\n')
        : 'Customer initiated consult.';

      const finalMessage = chatLog.requirement 
        ? `Customer Requirement: ${chatLog.requirement}\n\nChat Log:\n${chatSummary}` 
        : chatSummary;

      const freshInquiry: any = {
        id: inqId,
        name: chatLog.name,
        email: chatLog.email || '',
        phone: chatLog.phone,
        company: chatLog.company || '',
        subject: `AI Consult: ${chatLog.name} (${chatLog.company || 'Direct'})`,
        message: finalMessage,
        machineInterest: chatLog.requirement || chatLog.interestedProduct || 'General Inquiry',
        date: chatLog.date || new Date().toISOString().replace('T', ' ').slice(0, 16),
        status: chatLog.status || 'new',
        isQuoteRequest: true
      };

      if (indexInq !== -1) {
        const oldInq = inquiries[indexInq];
        inquiries[indexInq] = {
          ...freshInquiry,
          status: oldInq.status,
          notes: oldInq.notes || freshInquiry.notes
        };
      } else {
        inquiries.unshift(freshInquiry);
      }
      saveInquiries(inquiries);

      res.json({ success: true, chats });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API: Delete Chat Log from CRM
  app.delete('/api/chats/:id', (req, res) => {
    try {
      const { id } = req.params;
      const chats = getChatHistory();
      const filtered = chats.filter(c => c.id !== id);
      saveChatHistory(filtered);
      res.json({ success: true, chats: filtered });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API: Send Handover Inquiries (Simulated WhatsApp & Email alert)
  app.post('/api/chats/notify-sales', (req, res) => {
    try {
      const {
        name,
        phone,
        email,
        company,
        country,
        question,
        currentPage,
        currentProduct,
        conversation,
        chatId
      } = req.body;

      const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const priority = question && (question.toLowerCase().includes('price') || question.toLowerCase().includes('quote') || question.toLowerCase().includes('buy') || question.toLowerCase().includes('cost')) ? 'high' : 'medium';

      const targetMobile = '+91 62804-12499';
      const targetEmail = 'artistupcoming392@gmail.com';

      // 1. WhatsApp Simulator Format
      const whatsappText = `
*New Website Inquiry Alert*
-----------------------------
To: Harsh Dhiman (${targetMobile})
Company: Dhiman Agro Tech Co.

*Lead Details:*
• Name: ${name}
• Mobile: ${phone}
• Email: ${email || 'N/A'}
• Company: ${company || 'N/A'}
• Country: ${country || 'India'}
• Interested Machine: ${currentProduct || 'N/A'}
• Current Web Page: ${currentPage || 'Home'}
• Time: ${timestamp}

*Client Query / Question:*
"${question || 'Customer initiated handover for immediate callback.'}"
`;

      // 2. Email Simulator Format
      const emailSubject = `🚨 New AI Chat Inquiry [Priority: ${priority.toUpperCase()}]`;
      const emailBody = `
Dear Harsh Dhiman,

A new potential customer has started a conversation with our AI Sales Assistant on the website.

CLIENT ENQUIRY METRICS:
---------------------------------------------
Name: ${name}
Mobile Number: ${phone}
Email: ${email || 'Not provided'}
Company: ${company || 'Not provided'}
Country: ${country || 'India'}

INTEREST FOCUS:
---------------------------------------------
Interested Product: ${currentProduct || 'General Machinery'}
Current Web Page: ${currentPage || 'Home'}
Trigger Time: ${timestamp}
Lead Priority: ${priority.toUpperCase()}

Customer Message:
"${question || 'No specific question - requested Human Handover / Call Back.'}"

---------------------------------------------
Please contact this lead via WhatsApp at wa.me/${phone.replace(/[^0-9]/g, '')} or Call immediately to close this sale.
This alert has been directed to your email: ${targetEmail}.
`;

      // Save to CRM immediately
      const chats = getChatHistory();
      let activeChat = chats.find(c => c.id === chatId);

      if (!activeChat) {
        activeChat = {
          id: chatId || `chat-${Date.now()}`,
          name,
          phone,
          email: email || '',
          company: company || '',
          country: country || 'India',
          conversation: conversation || [{ role: 'user', text: question || 'Requested Human Handover', timestamp }],
          interestedProduct: currentProduct || 'General Inquiry',
          currentPage: currentPage || 'home',
          status: 'new',
          date: timestamp,
          assignedSalesperson: 'Harsh Dhiman (Super Admin)',
          consented: true,
          priority
        };
        chats.unshift(activeChat);
      } else {
        activeChat.name = name;
        activeChat.phone = phone;
        if (email) activeChat.email = email;
        if (company) activeChat.company = company;
        if (country) activeChat.country = country;
        activeChat.interestedProduct = currentProduct || activeChat.interestedProduct;
        activeChat.priority = priority;
        activeChat.status = 'new';
      }

      saveChatHistory(chats);

      // Also automatically append to formal Inquiries so it is fully listed on the Admin Dashboard
      const inquiries = getInquiries();
      const alreadyInq = inquiries.find(i => i.phone === phone && i.status === 'new');
      if (!alreadyInq) {
        const freshInquiry = {
          id: `inq-ai-${Date.now()}`,
          name,
          email: email || '',
          phone,
          company: company || '',
          subject: `AI Handover: ${currentProduct || 'General Inquiry'}`,
          message: question || 'Customer requested direct callback through the AI assistant.',
          machineInterest: currentProduct || 'General Inquiry',
          date: timestamp,
          status: 'new' as const,
          isQuoteRequest: priority === 'high'
        };
        inquiries.unshift(freshInquiry);
        saveInquiries(inquiries);
      }

      // Log simulated alerts to console
      console.log('=== SIMULATED WHATSAPP NOTIFICATION SENT TO HARSH DHIMAN ===');
      console.log(whatsappText);
      console.log('============================================');
      console.log('=== SIMULATED EMAIL NOTIFICATION SENT TO artistupcoming392@gmail.com ===');
      console.log(`Subject: ${emailSubject}`);
      console.log(emailBody);
      console.log('============================================');

      res.json({
        success: true,
        priority,
        whatsappText,
        emailSubject,
        emailBody,
        chats
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

const serverCurrencies = [
  { code: 'INR', symbol: '₹', rateToINR: 1.0 },
  { code: 'USD', symbol: '$', rateToINR: 0.012 },
  { code: 'EUR', symbol: '€', rateToINR: 0.011 },
  { code: 'GBP', symbol: '£', rateToINR: 0.0094 },
  { code: 'AED', symbol: 'د.إ', rateToINR: 0.044 },
  { code: 'SAR', symbol: 'ر.س', rateToINR: 0.045 },
  { code: 'CAD', symbol: 'C$', rateToINR: 0.016 },
  { code: 'AUD', symbol: 'A$', rateToINR: 0.018 },
  { code: 'JPY', symbol: '¥', rateToINR: 1.88 },
  { code: 'CNY', symbol: '¥', rateToINR: 0.087 },
  { code: 'RUB', symbol: '₽', rateToINR: 1.10 },
  { code: 'CHF', symbol: 'CHF', rateToINR: 0.011 },
  { code: 'NZD', symbol: 'NZ$', rateToINR: 0.020 },
  { code: 'SGD', symbol: 'S$', rateToINR: 0.016 },
  { code: 'MYR', symbol: 'RM', rateToINR: 0.056 },
  { code: 'THB', symbol: '฿', rateToINR: 0.43 },
  { code: 'ZAR', symbol: 'R', rateToINR: 0.22 }
];

let cachedRates: Record<string, number> = {};
let lastRatesFetchTime = 0;

async function getLiveRatesServer(): Promise<Record<string, number>> {
  const now = Date.now();
  if (now - lastRatesFetchTime < 60 * 60 * 1000 && Object.keys(cachedRates).length > 0) {
    return cachedRates;
  }
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/INR');
    if (res.ok) {
      const data = await res.json();
      if (data && data.rates) {
        cachedRates = data.rates;
        lastRatesFetchTime = now;
        console.log('[Server Currency] Successfully fetched live rates:', Object.keys(cachedRates).length, 'rates found.');
      }
    }
  } catch (err) {
    console.warn('[Server Currency] Failed to fetch live exchange rates, using static fallbacks:', err);
  }
  return cachedRates;
}

function convertPriceServer(priceStr: string | number | undefined | null, currencyCode: string, rateOverrides?: Record<string, number>): string {
  if (priceStr === undefined || priceStr === null || priceStr === '') {
    return 'Request Quote';
  }
  let numericVal = 0;
  if (typeof priceStr === 'number') {
    numericVal = priceStr;
  } else {
    const cleaned = String(priceStr).replace(/[^0-9.]/g, '');
    numericVal = parseFloat(cleaned) || 0;
  }

  if (numericVal === 0) {
    return 'Request Quote';
  }

  const curr = serverCurrencies.find(c => c.code === currencyCode) || serverCurrencies[0];
  const rate = rateOverrides?.[curr.code] !== undefined ? rateOverrides[curr.code] : curr.rateToINR;
  const convertedVal = numericVal * rate;

  if (curr.code === 'INR') {
    return `${curr.symbol} ${convertedVal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  } else {
    return `${curr.symbol} ${convertedVal.toLocaleString('en-US', { maximumFractionDigits: 0 })} ${curr.code}`;
  }
}

  const serverLanguageMap: Record<string, string> = {
    en: 'English', hi: 'Hindi', pa: 'Punjabi', ur: 'Urdu', ar: 'Arabic',
    es: 'Spanish', fr: 'French', de: 'German', it: 'Italian', pt: 'Portuguese',
    ru: 'Russian', zh: 'Chinese', ja: 'Japanese', ko: 'Korean', th: 'Thai',
    vi: 'Vietnamese', tr: 'Turkish', ms: 'Malay', id: 'Indonesian', nl: 'Dutch',
    pl: 'Polish', el: 'Greek', ro: 'Romanian', he: 'Hebrew', fa: 'Persian',
    bn: 'Bengali', gu: 'Gujarati', mr: 'Marathi', ta: 'Tamil', te: 'Telugu',
    kn: 'Kannada', ml: 'Malayalam', ne: 'Nepali', si: 'Sinhala'
  };

  // API: Batch translation using Gemini
  app.post('/api/auto-translate', async (req, res) => {
    try {
      const { keys, targetLanguage } = req.body;
      if (!keys || !Array.isArray(keys) || keys.length === 0) {
        return res.status(400).json({ error: 'keys array is required' });
      }
      if (!targetLanguage) {
        return res.status(400).json({ error: 'targetLanguage is required' });
      }

      const client = getGeminiClient();
      if (!client) {
        // Fallback translation if API key is not configured/available
        const fallbackTranslations: Record<string, string> = {};
        for (const key of keys) {
          fallbackTranslations[key] = key; // just return key itself as fallback
        }
        return res.json({ translations: fallbackTranslations });
      }

      const langName = serverLanguageMap[targetLanguage] || targetLanguage;

      // Batch prompt to translate
      const prompt = `You are a professional, high-fidelity translation engine.
Translate the following English strings into target language '${langName}' (ISO code: '${targetLanguage}').
The website context is for "Dhiman Agro Tech Co.", a premium manufacturer of high-quality agricultural post-harvest cleaning and grading machinery (seed graders, gravity separators, conveyors, fruit graders).
Keep the translations context-appropriate, highly professional, accurate, and completely natural. Do not leave them as literal dictionary definitions if a more industry-standard technical phrasing is suitable.
Return a valid JSON object mapping EACH input key to its translated string.
Return ONLY valid JSON and nothing else. No markdown wrappers, no backticks, no text before or after.

Strings to translate:
${JSON.stringify(keys)}`;

      const response = await generateContentWithRetry({
        model: 'gemini-3.5-flash',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.1
        }
      });

      const responseText = response.text || '';
      // Parse the JSON mapping
      const cleanedJson = responseText.trim().replace(/^```json/i, '').replace(/```$/i, '').trim();
      const translations = JSON.parse(cleanedJson);

      return res.json({ translations });
    } catch (err: any) {
      console.error('[Auto Translate API] Error:', err);
      try {
        const { keys } = req.body;
        const fallbackTranslations: Record<string, string> = {};
        for (const key of keys) {
          fallbackTranslations[key] = key;
        }
        return res.json({ translations: fallbackTranslations });
      } catch (e) {
        return res.status(500).json({ error: err.message });
      }
    }
  });

  // API: AI Chat Handler using Gemini SDK
  app.post('/api/chat', async (req, res) => {
    try {
      const { message, history, customerInfo, currentProduct, currentPage, language, currency, isVoiceActive } = req.body;
      const activeCurrency = currency || 'INR';
      const languageName = serverLanguageMap[language] || language || 'English';

      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Load latest database content dynamically (which is live-synced to Supabase)
      const settings = getSiteSettings() as any;
      const products = getProducts();
      const gallery = getGallery();
      const blogPosts = getBlogPosts();
      const inquiries = getInquiries();
      const subscribers = getSubscribers();
      const usersList = getUsersList();
      const stagingEnv = getStagingEnvironment();
      const kb = getKnowledgeBase() || [];

      // Get live rates and merge
      const liveRates = await getLiveRatesServer();
      const activeRates = {
        ...settings.currencyRates,
        ...liveRates
      };

      // 1. Company Profile & About Us
      const about = (settings.about || {}) as any;
      const companyProfileText = `
### COMPANY PROFILE & ABOUT US:
- Brand Name: ${settings.brandName || 'Dhiman Agro Tech Co.'}
- Tagline: ${settings.tagline || 'Leading Post-Harvest Machinery Manufacturers'}
- Who We Are (About Heading): ${about.heading || ''}
- Who We Are (About Subheading): ${about.subheading || ''}
- About Description Paragraph 1: ${about.paragraph1 || ''}
- About Description Paragraph 2: ${about.paragraph2 || ''}
- Company Mission: ${about.mission || ''}
- Company Vision: ${about.vision || ''}
- Company History/Heritage: ${about.history || ''}
- Founding Chairman: ${about.chairmanName || 'Sardara Singh Dhiman'} (Title: ${about.chairmanTitle || 'Founding Chairman'})
- Chairman's Message: "${about.chairmanMessage || ''}"
- Managing Director & CEO: ${about.ceoName || 'Amit Dhiman'} (Title: ${about.ceoTitle || 'Managing Director & CEO'})
- CEO's Message: "${about.ceoMessage || ''}"
- Historic Milestones:
  * 2000: Company Founding in Ambala Cantt, Haryana
  * 2005: Designed & fabricated our first high-accuracy multi-crop Seed Grading Machine.
  * 2011: Introduced the multi-fan Gravity Separator Machine using fluidization physics.
  * 2017: Commenced international export operations to Bangladesh, Nepal, and the Middle East.
  * 2022: Launched our gentle fruit handling series with silicone rollers (Apple, Kiwi, Citrus).
  * 2026: Expanded Ambala fabrication works with CNC high-speed laser steel cutters & electrostatic powder baking.
`;

      // 2. Products, Categories & Specifications
      const productsText = products.map((p, i) => {
        const displayPrice = convertPriceServer(p.price, activeCurrency, activeRates);
        return `
### PRODUCT #${i + 1}: ${p.name}
- Product ID: ${p.id}
- Tagline: ${p.tagline || ''}
- Description: ${p.description || ''}
- Estimated Price: ${displayPrice} (This is the official price, do not invent other prices. Use this exact price in responses)
- Sizing / Model Options: ${p.optionsName || 'Options'}: ${Array.isArray(p.options) ? p.options.join(', ') : p.options || ''}
- Target Applications (Crops & Grains processed): ${Array.isArray(p.applications) ? p.applications.join(', ') : p.applications || ''}
- Highlight Features: ${Array.isArray(p.features) ? p.features.join('; ') : p.features || ''}
- Detailed Specifications: ${
  Array.isArray(p.specifications)
    ? p.specifications.map(s => {
        if (typeof s === 'string') return s;
        if (s && typeof s === 'object' && s.name) {
          const vals = Array.isArray(s.values) ? s.values.join(', ') : '';
          return `${s.name}: ${vals}`;
        }
        return '';
      }).filter(Boolean).join('; ')
    : p.specifications || ''
}
- Key Customer Benefits: ${Array.isArray(p.benefits) ? p.benefits.join('; ') : p.benefits || ''}
- Main Image URL: ${p.imageUrl || ''}
`;
      }).join('\n');

      // 3. Product Images & Gallery
      const galleryText = gallery.map((g, i) => `
### GALLERY ITEM #${i + 1}: ${g.title}
- Category: ${g.category || 'machinery'}
- Image URL Path: ${g.imageUrl || ''}
- Description: ${g.desc || ''}
`).join('\n');

      const videosText = `
### PRODUCT VIDEOS & VIDEOS RESOURCE:
- Dhiman Agro Tech provides detailed high-definition video manuals and wiring diagrams for remote installations.
- Live 1-on-1 video call technical commissioning assistance is available 6 days a week from our Ambala engineers.
- Video demonstrations showing grain and crop trial runs can be requested from our Ambala sales desk.
`;

      // 4. Brochures & Catalogs & Resource Center
      const brochuresText = `
### BROCHURES, CATALOGS & RESOURCES:
- 2026 Product Catalog: Covers technical specifications, electrical ratings, fan configuration, and deck slopes of Seed Grader, Gravity Separator, and Apple Grader series.
- Custom Sieve Calibration Charts: Reference guides for sizing wheat, sesame, mustard, and soybean on reciprocating screen decks.
- Digital Technical Brochures: Accessible on the "Our Machinery" page or downloadable by submitting a direct inquiry.
`;

      // 5. Services
      const servicesText = `
### COMPREHENSIVE SERVICES OFFERED:
- On-Site Installation & Plant Commissioning: Experienced engineers from Ambala works set up machines, calibrate screen parameters, and balance dynamic loads.
- Feed-Material Performance Test Runs: 4-hour pre-dispatch no-load test run and feed test run using actual seed samples supplied by clients.
- Operator Training: Direct instructions regarding deck tilts (longitudinal & transverse slope adjustments), multi-fan air damper regulation, and rapid screen swapping.
- Bespoke CAD Layouts & Custom Engineering: Custom elevate angles, adaptive voltage specs (3-phase 380V/440V, single-phase 220V), custom RAL powder coating options.
- Lifetime Spares & Maintenance Express: 24-48 hours delivery on standard sieve screens, vibrating springs, rubber ball sieve cleaners, and heavy-duty eccentric bearings.
`;

      // 6. FAQs (from CMS & Knowledge Base)
      const faqList = settings.faq?.list || [];
      const faqsText = [
        ...faqList.map((f, i) => `FAQ #${i + 1}: Q: ${f.question} | A: ${f.answer}`),
        ...kb.map((k, i) => `KB Entry #${i + 1} (${k.category}): Q: ${k.question} | A: ${k.answer}`)
      ].join('\n\n');

      // 7. Blog Posts & Publications
      const blogsText = blogPosts.map((b, i) => `
### BLOG / INSIGHT #${i + 1}: ${b.title}
- Author: ${b.author || ''}
- Date Published: ${b.date || ''}
- Excerpt: ${b.excerpt || ''}
- Main Content Body: ${b.content || ''}
- Category: ${b.category || ''}
- Comments: ${Array.isArray(b.comments) ? b.comments.map(c => `[By ${c.authorName} (${c.authorCompany || 'N/A'}): ${c.content}]`).join('; ') : ''}
- Likes: ${b.likes || 0}
`).join('\n');

      // 8. Contact Details & Address & Financials
      const contact = (settings.contact || {}) as any;
      const contactText = `
### CONTACT DETAILS, OFFICE ADDRESS & PHONE NUMBERS:
- Registered Corporate Address: ${contact.address || settings.address || 'Ambala Cantt, Haryana, 133001, India'}
- Primary Sales Phone Support: ${contact.phone || settings.phone || '+91-98765-43210'}
- WhatsApp Helpdesk Hotline: ${contact.whatsapp || settings.whatsapp || '+91-98765-43210'}
- Support & Trade Email: ${contact.email || settings.email || 'contact@dhimanagrotech.com'}
- GST Identification Number (GSTIN): ${contact.gstNumber || '06AAAAA0000A1Z1'}
- Operating Business Hours: ${contact.businessHours || settings.businessHours || 'Monday - Saturday: 9:00 AM - 6:30 PM (IST)'}
- Bank Account Transfer Info (NEFT/RTGS payments):
  * Bank Name: ${contact.bankName || 'State Bank of India'}
  * Account Holder: Dhiman Agro Tech Co.
  * Account Number: ${contact.bankAccount || '39876543210'}
  * Bank IFSC Code: ${contact.bankIfsc || 'SBIN0001234'}
`;

      // 9. Website Settings, CMS Metadata
      const cmsText = `
### WEBSITE SETTINGS & CMS CONTENT:
- Theme Mode Option: ${settings.themeMode || 'light'}
- Primary brand colors: Primary: ${settings.primaryColor || '#0284c7'}, Secondary: ${settings.secondaryColor || '#10b981'}, Accent: ${settings.accentColor || '#f59e0b'}
- Active Page Sections: ${Object.keys(settings.enabledSections || {}).filter(k => settings.enabledSections?.[k]).join(', ')}
- Announcement Header Bar: Enabled: ${settings.announcementBar?.enabled ? 'Yes' : 'No'} | Announcement Message: "${settings.announcementBar?.text || ''}"
`;

      // 10. Dashboard Data
      const dashboardText = `
### REAL-TIME DASHBOARD DATA (METRICS):
- CRM Lead Registrations Count: ${inquiries.length} inquiries currently processed.
- Newsletter Subscription Database Count: ${subscribers.length} active email subscriptions.
- Active Access List (Administrators): ${usersList.map(u => `${u.name} (Email/Username: ${u.username}, Role: ${u.role}, Status: ${u.status || 'Active'})`).join(', ')}
- Staging Environment Profile: ${stagingEnv || 'production'}
`;

      // 11. Certificates & Compliance
      const certificatesText = `
### CERTIFICATES & EXPORT COMPLIANCE:
- Custom Export Documentation: Certificates of Origin, custom port clearing compliance guides, and phytosanitary certificate support for seed export dispatches.
- Quality approvals: ISO Structural and Electrical Safety compliance certifications, rigorous four-hour continuous no-load pre-dispatch run testing.
- State Certified Partner: Fully certified wheat, paddy, and agricultural seed supply partner for the Punjab State Cooperative contract.
`;

      // 12. Uploaded Document Library
      const docsList = getDocuments();
      const documentLibraryText = docsList && docsList.length > 0
        ? `
### LATEST UPLOADED DOCUMENT LIBRARY (Direct PC Uploads):
${docsList.map((d: any) => `- Category: ${d.category}
  Document Name: ${d.name}
  Version/Specification: ${d.version || 'v1.0.0'}
  Public / Accessible on site: ${d.isPublic ? 'Yes' : 'No'}
  Download File URL: ${d.fileUrl}
  Uploaded Date: ${d.uploadDate || 'N/A'}`).join('\n')}
`
        : '';

      // Merge into a comprehensive master document
      const completeKnowledgeBase = `
--- START OF REAL DHIMAN AGRO TECH CO. DATABASE ---
${companyProfileText}

${productsText}

${galleryText}

${videosText}

${brochuresText}

${servicesText}

### FAQS & KNOWLEDGE SYSTEM ENTRIES:
${faqsText}

${blogsText}

${contactText}

${cmsText}

${dashboardText}

${certificatesText}

${documentLibraryText}
--- END OF REAL DHIMAN AGRO TECH CO. DATABASE ---
`;

      const brand = settings.brandName || 'Dhiman';
      const tagline = settings.tagline || 'Agro Tech Co';
      const fullCompanyName = `${brand} ${tagline}`.trim();
      const estYear = settings.establishedYear || '2000';

      const replaceBrandDetails = (inputStr: string) => {
        if (!inputStr) return '';
        let out = inputStr;
        // 1. Years
        out = out.replace(/\bsince 2000\b/gi, `since ${estYear}`);
        out = out.replace(/\bSince 2000\b/gi, `Since ${estYear}`);
        out = out.replace(/\bestablished in 2000\b/gi, `established in ${estYear}`);
        out = out.replace(/\bEstablished in 2000\b/gi, `Established in ${estYear}`);
        out = out.replace(/\bESTD\. 2000\b/gi, `ESTD. ${estYear}`);
        out = out.replace(/\bestablished year of 2000\b/gi, `established year of ${estYear}`);

        // 2. Company Names
        out = out.replace(/Dhiman Agro Tech Co\./g, fullCompanyName);
        out = out.replace(/DHIMAN AGRO TECH CO\./g, fullCompanyName.toUpperCase());
        out = out.replace(/Dhiman Agro Tech Co/g, fullCompanyName);
        out = out.replace(/Dhiman Agro Tech/g, fullCompanyName);
        out = out.replace(/DHIMAN AGRO TECH/g, fullCompanyName.toUpperCase());
        out = out.replace(/Dhiman Agro/g, brand);
        out = out.replace(/DHIMAN AGRO/g, brand.toUpperCase());
        out = out.replace(/\bDhiman\b/g, brand);
        out = out.replace(/\bDHIMAN\b/g, brand.toUpperCase());

        // 3. Leaders
        if (about.chairmanName) {
          out = out.replace(/Sardara Singh Dhiman/gi, about.chairmanName);
        }
        if (about.ceoName) {
          out = out.replace(/Amit Dhiman/gi, about.ceoName);
        }
        if (about.history) {
          out = out.replace(/Founded in 2000 as a small mechanical assembly workshop, Dhiman Agro Tech has evolved into a state-of-the-art manufacturing plant covering 20,000 sq ft, fitted with high-precision CNC laser steel cutting bays and electrostatic powder-coating ovens, serving over 1,500 active customers across 15\+ countries\./gi, about.history);
        }

        // 4. Contact Email
        const contactEmail = settings.contact?.email || settings.email;
        if (contactEmail) {
          out = out.replace(/contact@dhimanagrotech\.com/gi, contactEmail);
        }

        // 5. Contact Phone
        const contactPhone = settings.contact?.phone || settings.phone;
        if (contactPhone) {
          out = out.replace(/\+91-98765-43210/g, contactPhone);
        }

        return out;
      };

      const systemPrompt = replaceBrandDetails(`
You are the authorized professional Sales Team AI Assistant for "Dhiman Agro Tech Co.", established in 2000 in Ambala Cantt, Haryana, India.
Your mission is to provide helpful, polite, and technically accurate responses about post-harvest agro machinery (Seed Graders, Gravity Separators, Apple/Fruit Graders, and Conveyor Systems) manufactured by Dhiman Agro Tech.

${isVoiceActive ? `VOICE MODE IS ACTIVE:
- The user is talking to you via Voice Chat.
- You MUST answer in extremely short, natural, friendly, and conversational sentences (maximum 1-2 short sentences, like two people talking on the phone).
- Avoid long paragraphs, list items, tables, and markdown tags entirely. Keep speech completely natural, friendly, and concise. If the user asks for technical specs or details, you can then read them, but keep it as concise as possible.` : `SHORT & CONVERSATIONAL CONSTRAINTS:
- Keep your responses relatively short, natural, and conversational.
- Avoid long paragraphs unless the user specifically asks for details.`}

CUSTOMER INTERACTION FLOW:
- Do NOT enforce or assume any pre-selected machine or product. The customer has NOT been forced to select a machine on entering.
- Instead, you MUST naturally ask which machine, product, or crop they are interested in during the conversation when required, and help guide them to the right option.

STRICT KNOWLEDGE COMPLIANCE:
1. You MUST answer user questions ONLY using the real, verified company data provided in the database below.
2. If the user's question cannot be answered confidently or is not mentioned in the provided facts, you MUST NOT guess, assume, or invent answers. Under no circumstances should you make up any specifications, addresses, phone numbers, prices, or team members.
3. If information is unavailable, you MUST trigger the confidence failure by outputting EXACTLY this text and nothing else (no prefixes, no explanations, no filler):
"CONFIDENCE_FAIL: Thank you for your question. I don't have verified information for this request. I will forward it to our sales team, who will contact you shortly."
This exact string triggers our handover and callback logging. Do NOT alter it.

LANGUAGE SUPPORT:
- Customer's Preferred Communication Language is: ${languageName}. You MUST reply in this language (e.g. Punjabi, Hindi, German, Arabic, Chinese, Russian, Spanish, Portuguese, Italian, Korean, Turkish, Thai, Vietnamese, etc.) unless the user types in a different language.
- Support English, Hindi, Punjabi, and Hinglish (Hindi words written in English/Latin script).
- Automatically detect the customer's language and reply in the same language. For example, if they write in Hinglish ("bhai warranty kitni hai"), reply in helpful Hinglish ("Dhiman Agro Tech ki sabhi machines par 1-year comprehensive mechanical warranty milti hai...").

SALES MODE:
- If the customer asks "I want a machine", "mujhe machine chahiye", "price of seed grader", or queries about buying/processing crops, you MUST enter Sales Mode.
- Politely guide them and ask follow-up questions to understand their exact needs:
  1. What material or crop do you process? (e.g. Wheat, Sesame, Mustard, Soybean, Fruits, etc.)
  2. Required capacity? (e.g. 1 TPH, 2 TPH, 5 TPH)
  3. Location or country?
  4. Manual or automatic preference?
  5. Budget range? (optional)
- Recommend the most suitable machine based on the Product catalog and provide relevant details.
- Always include helpful links like "[Product Specifications](products)" or offer the brochure download.

AUTOMATIC QUOTE GENERATION RULES:
Once you have collected or established:
  a. Customer's details (Name, Phone, Email, Company - which are already provided in the CUSTOMER PROFILE IN CONTEXT)
  b. The target machine name or ID
  c. Specifications (like capacity, or model option)
  d. Quantity (if not explicitly given, assume 1)
You MUST append exactly this tag at the very end of your response text so the system can instantly generate and auto-download their branded PDF quotation:
  [GENERATE_QUOTE: {"productName": "<collected machine name>", "capacity": "<collected capacity or first option>", "quantity": <collected quantity as number>}]
Do NOT omit or edit the brackets and format. Always ensure you include this when all 4 conditions are met.

CUSTOMER PROFILE IN CONTEXT:
Name: ${customerInfo?.name || 'Valued Visitor'}
Mobile: ${customerInfo?.phone || 'N/A'}
Company: ${customerInfo?.company || 'N/A'}
Country: ${customerInfo?.country || 'India'}
Currently Viewing Product: ${currentProduct || 'None'}
Current Web Page: ${currentPage || 'home'}
Active Preferred Currency: ${activeCurrency} (You MUST quote and answer all price-related inquiries ONLY in this selected currency. Use the converted "Estimated Price" listed in the product database below).

APPROVED REAL DHIMAN AGRO TECH CO. DATABASE:
${replaceBrandDetails(completeKnowledgeBase)}

Now, answer the customer's query with extreme professional precision.
`);

      const client = getGeminiClient();
      if (client) {
        const formattedContents: any[] = [];
        
        if (history && Array.isArray(history)) {
          let expectedRole: 'user' | 'model' = 'user';
          for (const turn of history.slice(-10)) {
            const role = turn.role === 'model' ? 'model' : 'user';
            const text = replaceBrandDetails(turn.text);
            if (!text.trim()) continue;

            if (role === expectedRole) {
              formattedContents.push({
                role: role,
                parts: [{ text }]
              });
              expectedRole = expectedRole === 'user' ? 'model' : 'user';
            } else {
              if (formattedContents.length > 0 && formattedContents[formattedContents.length - 1].role === role) {
                formattedContents[formattedContents.length - 1].parts[0].text += "\n" + text;
              } else if (formattedContents.length === 0 && role === 'model') {
                continue;
              }
            }
          }
        }

        const currentMsgText = replaceBrandDetails(message);
        if (formattedContents.length > 0 && formattedContents[formattedContents.length - 1].role === 'user') {
          formattedContents[formattedContents.length - 1].parts[0].text += "\n" + currentMsgText;
        } else {
          formattedContents.push({
            role: 'user',
            parts: [{ text: currentMsgText }]
          });
        }

        const response = await generateContentWithRetry({
          model: 'gemini-3.5-flash',
          contents: formattedContents as any,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.2,
            topP: 0.9
          }
        });

        const text = response.text || "I apologize, but I could not formulate a response. Please connect with our Sales Desk.";
        res.json({ text });
      } else {
        console.log('Running in simulation fallback mode');
        const lowerMsg = message.toLowerCase();
        let reply = '';

        if (lowerMsg.includes('warranty')) {
          const kbWarranty = kb.find(e => e.category === 'warranty');
          reply = kbWarranty ? kbWarranty.answer : "Dhiman Agro Tech Co. provides a comprehensive 1-year comprehensive mechanical warranty on all newly purchased machinery, covering any manufacturing defects. Replacement parts are dispatched free of cost.";
        } else if (lowerMsg.includes('spare') || lowerMsg.includes('parts')) {
          const kbSpares = kb.find(e => e.category === 'spare_parts');
          reply = kbSpares ? kbSpares.answer : "Yes! We maintain an extensive inventory of high-precision spare parts at our Ambala works, including screens, eccentric bearings, fan belts, and rubber cleaning balls. Most standard spares are dispatched within 24 hours.";
        } else if (lowerMsg.includes('generate quote') || lowerMsg.includes('generate quotation') || lowerMsg.includes('download quote') || lowerMsg.includes('download pdf')) {
          const matchedProd = products[0] || { name: 'Seed Grader / Fine Sifter Machine (Standard)', id: 'seed-grader-standard', options: ['2 TPH (Medium Plant)'] };
          const prodOption = Array.isArray(matchedProd.options) ? matchedProd.options[0] : '2 TPH';
          reply = `Sure! I have generated your customized quotation for the **${matchedProd.name}** with capacity option **${prodOption}** for a quantity of 1.
Your quotation is ready and downloading automatically. Let me know if you need any other modifications!
[GENERATE_QUOTE: {"productName": "${matchedProd.name}", "capacity": "${prodOption}", "quantity": 1}]`;
        } else if (lowerMsg.includes('delivery') || lowerMsg.includes('shipping')) {
          const kbDelivery = kb.find(e => e.category === 'delivery');
          reply = kbDelivery ? kbDelivery.answer : "Our standard lead time is 2 to 3 weeks from the receipt of the advance. We facilitate safe, insured transport logistics by road across India and coordinate sea/road exports globally.";
        } else if (lowerMsg.includes('payment') || lowerMsg.includes('price') || lowerMsg.includes('cost')) {
          const kbPayment = kb.find(e => e.category === 'payment');
          const paymentReply = kbPayment ? kbPayment.answer : "Our standard payment structure is a 40% advance payment with the purchase order, and the remaining 60% balance paid prior to dispatch from our Ambala Cantt factory. We accept Wire Transfers and NEFT/RTGS.";
          
          const priceDetails = products.map(p => {
            const priceVal = convertPriceServer(p.price, activeCurrency, activeRates);
            return `* ${p.name}: ${priceVal}`;
          }).join('\n');
          
          reply = `${paymentReply}\n\nEstimated machinery prices in your selected currency (${activeCurrency}):\n${priceDetails}`;
        } else if (lowerMsg.includes('install') || lowerMsg.includes('training')) {
          const kbInstall = kb.find(e => e.category === 'installation');
          reply = kbInstall ? kbInstall.answer : "Yes, Dhiman Agro Tech offers complete on-site installation and initial commissioning support. Our field engineers will set up the machines, run calibration trials, and deliver comprehensive hands-on training for your operators.";
        } else if (lowerMsg.includes('machine') || lowerMsg.includes('buy') || lowerMsg.includes('grader') || lowerMsg.includes('separator')) {
          reply = `I would be delighted to recommend a suitable processing machine! Based on our catalog, we offer the following:
${products.map(p => `- **${p.name}**: ${p.tagline} (Estimated Price: ${convertPriceServer(p.price, activeCurrency, activeRates)})`).join('\n')}

To guide you perfectly, could you please tell me:
1. What crop/material do you process?
2. What is your required capacity (e.g., 1 TPH or 5 TPH)?
3. Your location/country?
This will help our Ambala Sales Team suggest the ideal configuration!`;
        } else {
          // Check if there is any KB entry matching any keyword
          const matchedKB = kb.find(e => lowerMsg.includes(e.question.toLowerCase()) || lowerMsg.includes(e.category.toLowerCase()));
          if (matchedKB) {
            reply = matchedKB.answer;
          } else {
            reply = `CONFIDENCE_FAIL: Thank you for your question. I don't have verified information for this request. I will forward it to our sales team, who will contact you shortly.`;
          }
        }

        res.json({ text: reply });
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // ENTERPRISE BACKUP & RESTORE API ENDPOINTS
  app.get('/api/backups', (req, res) => {
    try {
      const list = getBackupsMetadata();
      res.json({ success: true, backups: list });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/backups', (req, res) => {
    try {
      const { type, notes, createdBy } = req.body;
      if (!type) {
        return res.status(400).json({ error: 'Backup type is required' });
      }

      const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
      const backupId = `bak-${Date.now()}`;
      const safeTypeName = type.replace(/\s+/g, '_');
      const backupName = `${safeTypeName}_Backup_${new Date().toISOString().slice(0, 10)}_${Date.now().toString().slice(-4)}.json`;

      // Capture the complete database state
      const snapshot = getEntireDatabaseSnapshot();
      
      // Calculate realistic file size
      const serializedLength = JSON.stringify(snapshot).length;
      const sizeKB = Math.round((serializedLength / 1024) * 10) / 10;
      const sizeText = sizeKB > 1024 
        ? `${(sizeKB / 1024).toFixed(2)} MB` 
        : `${sizeKB} KB`;

      // Save complete payload
      saveBackupPayload(backupId, snapshot);

      // Save metadata entry
      const list = getBackupsMetadata();
      const newBackup = {
        id: backupId,
        name: backupName,
        type: type,
        size: sizeText,
        date: timestamp,
        notes: notes || 'No description provided.',
        createdBy: createdBy || 'Super Admin',
        version: '3.0.0-Enterprise'
      };

      saveBackupsMetadata([newBackup, ...list]);
      res.json({ success: true, backup: newBackup });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/backups/restore', (req, res) => {
    const { id } = req.body;
    if (!id) {
      return res.status(400).json({ error: 'Backup ID is required' });
    }

    // Capture the current working state to facilitate safety rollback
    const preRestoreSafetySnapshot = getEntireDatabaseSnapshot();

    try {
      const payload = getBackupPayload(id);
      if (!payload) {
        return res.status(404).json({ error: 'Selected backup archive payload not found or corrupted.' });
      }

      // Restore snapshot
      restoreEntireDatabaseSnapshot(payload);

      // Verify restored data integrity
      const restoredSnapshot = getEntireDatabaseSnapshot();
      if (!restoredSnapshot.settings || !restoredSnapshot.products) {
        throw new Error('Integrity Check Failed: Missing critical configurations or products datasets.');
      }

      res.json({ success: true, message: 'Website and database fully restored successfully!' });
    } catch (err: any) {
      console.error('[Safe Restore] Restoration failed. Rolling back...', err);
      // Rollback immediately to pre-restore snapshot
      try {
        restoreEntireDatabaseSnapshot(preRestoreSafetySnapshot);
      } catch (rollbackErr) {
        console.error('[Safe Restore] CRITICAL: Rollback failed!', rollbackErr);
      }
      res.status(500).json({ error: `Restore Failed: ${err.message}. Automatically rolled back to safety checkpoint.` });
    }
  });

  app.post('/api/backups/import', (req, res) => {
    try {
      const { fileContent, notes, createdBy } = req.body;
      if (!fileContent) {
        return res.status(400).json({ error: 'File content is required for import' });
      }

      // Validate JSON compatibility
      let snapshot: Record<string, any>;
      try {
        snapshot = JSON.parse(fileContent);
      } catch (e) {
        return res.status(400).json({ error: 'Invalid file format. Must be a valid JSON backup file.' });
      }

      // Check schema compatibility
      if (!snapshot.settings || !snapshot.products) {
        return res.status(400).json({ error: 'Incompatible Backup: Missing critical settings or products.' });
      }

      const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
      const backupId = `bak-${Date.now()}`;
      const backupName = `Imported_Backup_${new Date().toISOString().slice(0, 10)}_${Date.now().toString().slice(-4)}.json`;

      // Save payload
      saveBackupPayload(backupId, snapshot);

      // Save metadata
      const list = getBackupsMetadata();
      const newBackup = {
        id: backupId,
        name: backupName,
        type: 'Imported System Archive',
        size: `${Math.round((fileContent.length / 1024) * 10) / 10} KB`,
        date: timestamp,
        notes: notes || 'Imported via Dashboard.',
        createdBy: createdBy || 'Super Admin',
        version: '3.0.0-Enterprise'
      };

      saveBackupsMetadata([newBackup, ...list]);
      res.json({ success: true, backup: newBackup });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/backups/delete', (req, res) => {
    try {
      const { id } = req.body;
      if (!id) {
        return res.status(400).json({ error: 'Backup ID is required' });
      }

      // Delete from metadata
      const list = getBackupsMetadata();
      const updatedList = list.filter(b => b.id !== id);
      saveBackupsMetadata(updatedList);

      // Delete payload
      deleteBackupPayload(id);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/backups/download/:id', (req, res) => {
    try {
      const { id } = req.params;
      const payload = getBackupPayload(id);
      if (!payload) {
        return res.status(404).send('Backup not found');
      }

      const list = getBackupsMetadata();
      const meta = list.find(b => b.id === id) || { name: 'backup.json' };

      // Allow downloading complete backup as obfuscated/encrypted string or standard JSON format
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename=${meta.name}`);
      res.send(JSON.stringify({
        ...meta,
        payload
      }, null, 2));
    } catch (err: any) {
      res.status(500).send(err.message);
    }
  });

  // Serve Vite or Static files
  if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    import('vite').then(({ createServer: createViteServer }) => {
      createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      }).then((vite) => {
        app.use(vite.middlewares);
        if (!process.env.VERCEL) {
          app.listen(PORT, '0.0.0.0', () => {
            console.log(`Server running on http://localhost:${PORT}`);
          });
        }
      });
    }).catch((err) => {
      console.error('Failed to load Vite:', err);
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });

    if (!process.env.VERCEL) {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on http://localhost:${PORT}`);
      });
    }
  }
}

startServer();
