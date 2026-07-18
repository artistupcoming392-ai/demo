import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { getKnowledgeBase, saveKnowledgeBase, getChatHistory, saveChatHistory } from './src/data/server_db';
import { KBEntry, AIChatLog } from './src/types';

dotenv.config();

// Initialize Gemini API
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn('GEMINI_API_KEY is not defined or is placeholder. AI Chatbot will run in simulation mode.');
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API: Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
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
      const chatLog: AIChatLog = req.body;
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

      // 1. WhatsApp Simulator Format
      const whatsappText = `
*New Website Inquiry*

*Name:* ${name}
*Phone:* ${phone}
*Company:* ${company || 'N/A'}
*Country:* ${country || 'India'}
*Interested Product:* ${currentProduct || 'N/A'}
*Question:* ${question || 'Customer requested human sales executive.'}
*Website Page:* ${currentPage || 'Home'}
*Time:* ${timestamp}
`;

      // 2. Email Simulator Format
      const emailSubject = `New AI Chat Inquiry [Priority: ${priority.toUpperCase()}]`;
      const emailBody = `
Dear Sales Team,

A new high-priority client has requested assistance through our website AI Sales Assistant.

CLIENT PROFILE:
-----------------------
Name: ${name}
Phone: ${phone}
Email: ${email || 'Not provided'}
Company: ${company || 'Not provided'}
Country: ${country || 'India'}

INQUIRY DETAILS:
-----------------------
Interested Product: ${currentProduct || 'General Machinery'}
Current Web Page: ${currentPage || 'Home'}
Trigger Time: ${timestamp}
Lead Priority: ${priority.toUpperCase()}

Customer Query:
"${question || 'No specific question - requested Human Handover / Call Back.'}"

-----------------------
This is an automated prompt triggered by the Dhiman Agro Tech Co. Smart Lead Engine. Please follow up on this lead via Phone or WhatsApp within 15 minutes.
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
          assignedSalesperson: 'Rajesh Sharma (Assigned)',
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

      // Log simulated alerts to console
      console.log('=== SIMULATED WHATSAPP NOTIFICATION SENT ===');
      console.log(whatsappText);
      console.log('============================================');
      console.log('=== SIMULATED EMAIL NOTIFICATION SENT ===');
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

  // API: AI Chat Handler using Gemini SDK
  app.post('/api/chat', async (req, res) => {
    try {
      const { message, history, customerInfo, currentProduct, currentPage } = req.body;

      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Load latest knowledge base
      const kb = getKnowledgeBase();
      const kbContext = kb.map(entry => `Category: ${entry.category}\nQuestion: ${entry.question}\nAnswer: ${entry.answer}`).join('\n\n');

      const systemPrompt = `
You are the authorized professional Sales Engineer AI Assistant for "Dhiman Agro Tech Co.", established in 2000 in Ambala Cantt, Haryana, India.
Your mission is to provide helpful, polite, and technically accurate responses about post-harvest agro machinery (Seed Graders, Gravity Separators, Apple/Fruit Graders, and Conveyor Systems) manufactured by Dhiman Agro Tech.

STRICT KNOWLEDGE COMPLIANCE:
1. Answer questions ONLY from the approved company Knowledge Base or Product list provided below.
2. If the user's question cannot be answered confidently or is not mentioned in the provided facts, you MUST NOT guess or invent answers. Instead, you MUST output exactly this text:
"CONFIDENCE_FAIL: Thank you for your question. I don't have verified information for this request. I will forward it to our sales team, who will contact you shortly."
Do NOT add any other prefixes or explanations if you fail to answer. Just return this exact sentence.

LANGUAGE SUPPORT:
- Support English, Hindi, and Hinglish (Hindi words written in English/Latin script).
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

CUSTOMER PROFILE IN CONTEXT:
Name: ${customerInfo?.name || 'Valued Visitor'}
Mobile: ${customerInfo?.phone || 'N/A'}
Company: ${customerInfo?.company || 'N/A'}
Country: ${customerInfo?.country || 'India'}
Currently Viewing Product: ${currentProduct || 'None'}
Current Web Page: ${currentPage || 'home'}

APPROVED KNOWLEDGE BASE FACTS:
------------------------------------------
${kbContext}
------------------------------------------

PRODUCT DATABASE SUMMARY:
1. Seed Grading Machine: Perfect for Wheat, Paddy, Mustard, Maize, Soybean, Pulses, Vegetable seeds. Features: high grading accuracy, reciprocating screens, rubber ball sieve cleaning. Options: 1 TPH, 2 TPH, 5 TPH, 10 TPH.
2. Gravity Separator Machine: Density sorting for Sesame, Coffee beans, Soybeans, Corn, Pulses. Removes hollow, insect-bitten, or sprouted seeds. Options: 3 Fan, 5 Fan, 7 Fan.
3. Apple Grading Machine: Gentle fruit handling with expandable silicone/stainless steel sizing rollers. Handles apples, oranges, kiwis, lemons, pears. Options: 15", 24", 32" configurations.
4. Conveyor Systems: Flat or chevron bag loading conveyors, roller conveyors, inclined lifts for warehouses. Highly durable.
5. Custom Agricultural Machinery: Bespoke layouts, voltage adaptation (3-phase 380V/440V or single-phase 220V), custom RAL powder coatings.

Now, answer the customer's query with extreme professional precision.
`;

      if (ai) {
        // Formulate standard contents with past conversation history
        const formattedContents = [];
        
        // Add chat history for contextual coherence
        if (history && Array.isArray(history)) {
          for (const turn of history.slice(-6)) { // keep last 6 turns for context
            formattedContents.push({
              role: turn.role === 'model' ? 'model' : 'user',
              parts: [{ text: turn.text }]
            });
          }
        }
        
        // Append current user message
        formattedContents.push({
          role: 'user',
          parts: [{ text: message }]
        });

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: formattedContents as any,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.2, // low temperature for high compliance
            topP: 0.9
          }
        });

        const text = response.text || "I apologize, but I could not formulate a response. Please connect with our Sales Desk.";
        res.json({ text });
      } else {
        // Mock fallback simulation if Gemini API key is missing
        console.log('Running in simulation fallback mode');
        const lowerMsg = message.toLowerCase();
        let reply = '';

        if (lowerMsg.includes('warranty')) {
          reply = "Dhiman Agro Tech Co. provides a comprehensive 1-year comprehensive mechanical warranty on all newly purchased machinery, covering any manufacturing defects. replacement parts are dispatched free of cost.";
        } else if (lowerMsg.includes('spare') || lowerMsg.includes('parts')) {
          reply = "Yes! We maintain an extensive inventory of high-precision spare parts at our Ambala works, including screens, eccentric bearings, fan belts, and rubber cleaning balls. Most standard spares are dispatched within 24 hours.";
        } else if (lowerMsg.includes('delivery') || lowerMsg.includes('shipping')) {
          reply = "Our standard lead time is 2 to 3 weeks from the receipt of the advance. We facilitate safe, insured transport logistics by road across India and coordinate sea/road exports globally.";
        } else if (lowerMsg.includes('payment') || lowerMsg.includes('price') || lowerMsg.includes('cost')) {
          reply = "Our standard payment structure is a 40% advance payment with the purchase order, and the remaining 60% balance paid prior to dispatch from our Ambala Cantt factory. We accept Wire Transfers and NEFT/RTGS.";
        } else if (lowerMsg.includes('install') || lowerMsg.includes('training')) {
          reply = "Yes, Dhiman Agro Tech offers complete on-site installation and initial commissioning support. Our field engineers will set up the machines, run calibration trials, and deliver comprehensive hands-on training for your operators.";
        } else if (lowerMsg.includes('machine') || lowerMsg.includes('buy') || lowerMsg.includes('grader') || lowerMsg.includes('separator')) {
          reply = "I would be delighted to recommend a suitable processing machine! To guide you perfectly, could you please tell me: 1. What crop/material do you process? 2. What is your required capacity (e.g. 1 TPH or 5 TPH)? 3. Your location/country? This will help me suggest the best Seed Grader or Gravity Separator configuration.";
        } else {
          // Trigger handover simulation if unknown
          reply = `CONFIDENCE_FAIL: Thank you for your question. I don't have verified information for this request. I will forward it to our sales team, who will contact you shortly.`;
        }

        res.json({ text: reply });
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Serve Vite or Static files
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
