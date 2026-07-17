import React, { useState, useEffect } from 'react';
import { Inquiry, Product, Quotation, QuotationSettings, QuotationTemplate, RfqItem } from '../types';
import { jsPDF } from 'jspdf';
import { 
  Building, Database, CheckCircle, Settings, Plus, Trash2, Edit2, 
  Search, Calendar, ChevronRight, Sparkles, ClipboardList, Info, Layers, 
  FileDown, Download, BarChart3, ArrowUp, ArrowDown, HelpCircle, Filter,
  Eye, FileImage, Upload, ShieldAlert
} from 'lucide-react';
import { createQuotationPdf } from '../lib/quotationEngine';

interface QuotationManagerProps {
  currentUser: { name: string; role: string; email?: string };
  inquiries: Inquiry[];
  products: Product[];
  quotationSettings: any;
  setQuotationSettings: React.Dispatch<React.SetStateAction<any>>;
  quotationTemplates: QuotationTemplate[];
  setQuotationTemplates: React.Dispatch<React.SetStateAction<QuotationTemplate[]>>;
  quotations: Quotation[];
  setQuotations: (quotes: Quotation[]) => void;
  fetchQuotations: () => void;
  checkViewerActionBlock: () => boolean;
  logActivity: (user: string, role: string, action: string, details: string) => void;
  siteSettings: any;
}

export default function QuotationManager({
  currentUser,
  inquiries,
  products,
  quotationSettings,
  setQuotationSettings,
  quotationTemplates,
  setQuotationTemplates,
  quotations,
  setQuotations,
  fetchQuotations,
  checkViewerActionBlock,
  logActivity,
  siteSettings
}: QuotationManagerProps) {
  
  const [activeQuotationSubView, setActiveQuotationSubView] = useState<'pipeline' | 'designer' | 'settings'>('pipeline');
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);
  const [isAILoading, setIsAILoading] = useState(false);
  const [isQuotationSaved, setIsQuotationSaved] = useState(false);

  // Search, filter, and sort states for Quotation Pipeline
  const [quoteSearch, setQuoteSearch] = useState('');
  const [quoteFilterStatus, setQuoteFilterStatus] = useState('all');
  const [quoteFilterType, setQuoteFilterType] = useState('all');
  const [quoteSortKey, setQuoteSortKey] = useState<string>('date'); // 'date', 'amount', 'number'
  const [quoteSortOrder, setQuoteSortOrder] = useState<'asc' | 'desc'>('desc');
  const [quotePage, setQuotePage] = useState(1);
  const itemsPerPage = 8;

  // Designer Form States
  const [designerForm, setDesignerForm] = useState<any>({
    id: '',
    customerName: '',
    customerCompany: '',
    customerEmail: '',
    customerPhone: '',
    customerAddress: '',
    customerGst: '',
    date: new Date().toISOString().slice(0, 10),
    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    items: [],
    discount: 0,
    taxRate: 18,
    templateType: 'Standard',
    notes: '',
    linkedInquiryId: '',
  });

  // Current item being configured in Designer
  const [designerItemForm, setDesignerItemForm] = useState<any>({
    productId: '',
    capacity: '',
    motorBrand: 'Crompton Greaves (Premium Indian)',
    voltage: 'Three-Phase 415V (Standard Industrial)',
    automationLevel: 'Semi-Automatic (Lever & Push Button)',
    accessories: [],
    customSpecs: '',
    quantity: 1,
    unitPrice: 0,
  });

  const isSuperAdmin = currentUser.role === 'Super Admin';
  const isViewer = currentUser.role === 'Viewer';
  const [samplePdfUrl, setSamplePdfUrl] = useState<string | null>(null);
  const [designerPdfUrl, setDesignerPdfUrl] = useState<string | null>(null);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [previewQuote, setPreviewQuote] = useState<Quotation | null>(null);
  const [designerRightTab, setDesignerRightTab] = useState<'basket' | 'preview'>('basket');
  const [isUploadingBranding, setIsUploadingBranding] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let activeUrl: string | null = null;
    if (activeQuotationSubView === 'designer') {
      try {
        const subtotal = (designerForm.items || []).reduce((sum: number, item: any) => sum + ((item.unitPrice || 0) * (item.quantity || 1)), 0);
        const taxAmount = Math.round((subtotal - (designerForm.discount || 0)) * ((designerForm.taxRate || 18) / 100));
        const totalAmount = subtotal - (designerForm.discount || 0) + taxAmount;

        const currentQuote: Quotation = {
          id: designerForm.id || 'draft-quote',
          quotationNumber: designerForm.quotationNumber || 'DAT-DRAFT-PREVIEW',
          customerName: designerForm.customerName || 'Draft Customer',
          customerCompany: designerForm.customerCompany || 'Draft Company',
          customerEmail: designerForm.customerEmail || 'draft@example.com',
          customerPhone: designerForm.customerPhone || '+91 98765-43210',
          customerAddress: designerForm.customerAddress || 'Draft Address',
          customerGst: designerForm.customerGst || '06AAAAA0000A1Z1',
          date: designerForm.date || new Date().toISOString().slice(0, 10),
          expiryDate: designerForm.expiryDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          items: designerForm.items || [],
          discount: Number(designerForm.discount) || 0,
          taxRate: Number(designerForm.taxRate) || 18,
          subtotal,
          taxAmount,
          totalAmount,
          status: designerForm.status || 'Draft',
          templateId: quotationSettings.activeTemplateId || 'temp-1',
          templateVersion: 'v1.0.0',
          templateType: designerForm.templateType || 'Standard',
          termsAndConditions: quotationSettings.termsAndConditions || [],
          bankDetails: quotationSettings.bankDetails || {},
          signatureBlock: quotationSettings.signatureBlock || {}
        };

        const doc = createQuotationPdf(currentQuote, { ...quotationSettings, siteSettings: siteSettings } as any, products);
        const blob = doc.output('blob');
        activeUrl = URL.createObjectURL(blob);
        setDesignerPdfUrl(activeUrl);
      } catch (err) {
        console.error("Error generating designer live PDF:", err);
      }
    } else {
      setDesignerPdfUrl(null);
    }
    return () => {
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [designerForm, quotationSettings, activeQuotationSubView, siteSettings, products]);

  useEffect(() => {
    let activeUrl: string | null = null;
    if (previewQuote) {
      try {
        const doc = createQuotationPdf(previewQuote, { ...quotationSettings, siteSettings: siteSettings } as any, products);
        const blob = doc.output('blob');
        activeUrl = URL.createObjectURL(blob);
        setPreviewPdfUrl(activeUrl);
      } catch (err) {
        console.error("Error generating preview PDF:", err);
      }
    } else {
      setPreviewPdfUrl(null);
    }
    return () => {
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [previewQuote, quotationSettings, siteSettings, products]);

  useEffect(() => {
    handleGenerateSamplePdf();
  }, [quotationSettings, siteSettings, products]);

  const handleUploadBranding = async (key: 'letterhead' | 'signature' | 'stamp' | 'footer', file: File) => {
    setIsUploadingBranding(prev => ({ ...prev, [key]: true }));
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
          const updatedBranding = {
            ...(quotationSettings.branding || {}),
            [key]: result.url
          };
          const updatedSettings = {
            ...quotationSettings,
            branding: updatedBranding
          };
          setQuotationSettings(updatedSettings);

          await fetch('/api/site-data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'quotationSettings', data: updatedSettings })
          });
        } else {
          alert('Upload failed: ' + (result.error || 'Unknown error'));
        }
      } catch (err: any) {
        console.error('Branding upload failed:', err);
        alert('Upload failed: ' + err.message);
      } finally {
        setIsUploadingBranding(prev => ({ ...prev, [key]: false }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteBranding = async (key: 'letterhead' | 'signature' | 'stamp' | 'footer') => {
    const updatedBranding = {
      ...(quotationSettings.branding || {})
    };
    delete updatedBranding[key];

    const updatedSettings = {
      ...quotationSettings,
      branding: updatedBranding
    };
    setQuotationSettings(updatedSettings);

    await fetch('/api/site-data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'quotationSettings', data: updatedSettings })
    });
  };

  const handleGenerateSamplePdf = () => {
    const mockQuote: Quotation = {
      id: 'mock-quote-123',
      quotationNumber: 'DAT-SAMPLE-000001',
      customerName: 'Samir Patel',
      customerCompany: 'Apex Agro Industries Ltd.',
      customerEmail: 'samir@apexagro.com',
      customerPhone: '+91 99887-76655',
      customerAddress: 'G.I.D.C. Estate, Nadiad, Gujarat, India',
      customerGst: '24AAAAP1234A1Z0',
      date: new Date().toISOString().slice(0, 10),
      expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      items: [
        {
          id: 'item-1',
          productId: 'prod-1',
          productName: 'Gravity Separator Machine (DAT-Sieve-60)',
          capacity: '5 TPH Commercial Grade',
          motorBrand: 'Siemens Germany (Premium)',
          voltage: 'Three-Phase 415V (Industrial)',
          automationLevel: 'Fully-Automatic PLC Touchscreen',
          accessories: ['Cyclone Dust Collector', 'Extra Sieve screens', 'Magnetic separator head'],
          customSpecs: 'Configured for high-moisture baseline soybean cleaning.',
          quantity: 1,
          unitPrice: 420000,
          totalPrice: 420000
        },
        {
          id: 'item-2',
          productId: 'prod-2',
          productName: 'Double Lane Sorting Conveyor Belt',
          capacity: 'Double Lane Belt System',
          motorBrand: 'Crompton Greaves (Premium Indian)',
          voltage: 'Three-Phase 415V (Industrial)',
          automationLevel: 'Semi-Automatic',
          accessories: ['Variable speed pulley'],
          customSpecs: 'Custom custom-height side guides.',
          quantity: 2,
          unitPrice: 125000,
          totalPrice: 250000
        }
      ],
      discount: 20000,
      taxRate: 18,
      subtotal: 670000,
      taxAmount: 117000,
      totalAmount: 767000,
      status: 'Approved',
      templateId: quotationSettings.activeTemplateId || 'temp-1',
      templateVersion: 'v1.0.0',
      templateType: 'Standard',
      termsAndConditions: quotationSettings.termsAndConditions || [],
      bankDetails: quotationSettings.bankDetails || {},
      signatureBlock: quotationSettings.signatureBlock || {}
    };

    const doc = createQuotationPdf(mockQuote, { ...quotationSettings, siteSettings } as any, products);
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    setSamplePdfUrl(url);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Auto Quotation Number Generator
  const generateAutoQuotationNumber = (customerName: string, currentQuotesList = quotations) => {
    const year = new Date().getFullYear();
    const prefix = `DAT-${year}-`;
    const matchingQuotes = currentQuotesList.filter(q => q.quotationNumber.startsWith(prefix));
    
    let nextSeq = 1;
    if (matchingQuotes.length > 0) {
      const seqs = matchingQuotes.map(q => {
        const parts = q.quotationNumber.split('-');
        if (parts.length >= 3) {
          const num = parseInt(parts[2], 10);
          return isNaN(num) ? 0 : num;
        }
        return 0;
      });
      nextSeq = Math.max(...seqs) + 1;
    }
    const paddedSeq = String(nextSeq).padStart(6, '0');
    
    // Customer initials internally
    const nameParts = customerName.trim().split(/\s+/);
    let initials = '';
    if (nameParts.length > 0 && nameParts[0]) {
      initials += nameParts[0][0].toUpperCase();
      if (nameParts.length > 1 && nameParts[nameParts.length - 1]) {
        initials += nameParts[nameParts.length - 1][0].toUpperCase();
      }
    }
    initials = initials ? `-${initials}` : '';
    
    return `${prefix}${paddedSeq}${initials}`;
  };

  const saveQuotationsList = async (newList: Quotation[]) => {
    setQuotations(newList);
    try {
      await fetch('/api/site-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'quotations', data: newList })
      });
    } catch (err) {
      console.error('Error saving quotations list:', err);
    }
  };

  // AI sales Assistant smart filler
  const handleAISmartFill = async (inquiryId: string) => {
    if (!inquiryId) return;
    const inquiry = inquiries.find(i => i.id === inquiryId);
    if (!inquiry) return;

    setIsAILoading(true);
    try {
      const res = await fetch('/api/ai-recommend-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inquiry.message,
          customerName: inquiry.name
        })
      });

      if (res.ok) {
        const aiRec = await res.json();
        const matchedProduct = products.find(p => p.name === aiRec.recommendedProduct) || products[0];
        
        // Add recommended item to form
        const newItem: RfqItem = {
          id: 'item-' + Date.now(),
          productId: matchedProduct?.id || 'prod-1',
          productName: matchedProduct?.name || aiRec.recommendedProduct,
          capacity: aiRec.capacity,
          motorBrand: aiRec.motorBrand,
          voltage: aiRec.voltage,
          automationLevel: aiRec.automationLevel,
          accessories: aiRec.accessories || [],
          customSpecs: aiRec.customSpecs || '',
          quantity: aiRec.quantity || 1,
          unitPrice: aiRec.unitPrice || 245000,
          totalPrice: (aiRec.unitPrice || 245000) * (aiRec.quantity || 1)
        };

        setDesignerForm((prev: any) => ({
          ...prev,
          customerName: inquiry.name,
          customerCompany: inquiry.company || '',
          customerEmail: inquiry.email,
          customerPhone: inquiry.phone,
          customerAddress: `${inquiry.companyAddress || ''} ${inquiry.companyCity || ''} ${inquiry.companyState || ''} ${inquiry.companyCountry || ''}`.trim(),
          customerGst: inquiry.companyGst || '',
          items: [...prev.items, newItem]
        }));

        alert(`💡 AI Sales Assistant: Successfully loaded crop RFQ context. Recommended "${matchedProduct.name}" config.`);
      } else {
        alert("AI Assistant recommendation failed. Loading standard template fallback.");
      }
    } catch (err) {
      console.error(err);
      alert("Network exception connecting to AI Assistant.");
    } finally {
      setIsAILoading(false);
    }
  };

  const handleSaveQuotation = async (status: Quotation['status']) => {
    if (checkViewerActionBlock()) return;
    
    if (!designerForm.customerName.trim() || !designerForm.customerEmail.trim()) {
      alert("Please enter customer name and email.");
      return;
    }

    if (designerForm.items.length === 0) {
      alert("Please add at least one machinery item to configure this quotation.");
      return;
    }

    // Compute totals
    const subtotal = designerForm.items.reduce((sum: number, item: any) => sum + (item.unitPrice * item.quantity), 0);
    const taxAmount = Math.round((subtotal - designerForm.discount) * (designerForm.taxRate / 100));
    const totalAmount = subtotal - designerForm.discount + taxAmount;

    let updatedList = [...quotations];
    let activeQuote = { ...designerForm };

    if (activeQuote.id) {
      // Editing existing quote
      const idx = updatedList.findIndex(q => q.id === activeQuote.id);
      if (idx !== -1) {
        activeQuote.status = status;
        activeQuote.subtotal = subtotal;
        activeQuote.taxAmount = taxAmount;
        activeQuote.totalAmount = totalAmount;
        activeQuote.termsAndConditions = quotationSettings.termsAndConditions || [];
        activeQuote.bankDetails = quotationSettings.bankDetails;
        activeQuote.signatureBlock = quotationSettings.signatureBlock;
        activeQuote.templateId = quotationSettings.activeTemplateId || 'temp-1';
        activeQuote.templateVersion = 'v1.0.0';
        updatedList[idx] = activeQuote;
        logActivity(currentUser.name, currentUser.role, 'Quotation Revised', `Revised quote number ${activeQuote.quotationNumber}`);
      }
    } else {
      // Creating new quote
      const generatedNo = generateAutoQuotationNumber(activeQuote.customerName, updatedList);
      activeQuote.id = 'quote-' + Date.now();
      activeQuote.quotationNumber = generatedNo;
      activeQuote.status = status;
      activeQuote.subtotal = subtotal;
      activeQuote.taxAmount = taxAmount;
      activeQuote.totalAmount = totalAmount;
      activeQuote.termsAndConditions = quotationSettings.termsAndConditions || [];
      activeQuote.bankDetails = quotationSettings.bankDetails;
      activeQuote.signatureBlock = quotationSettings.signatureBlock;
      activeQuote.templateId = quotationSettings.activeTemplateId || 'temp-1';
      activeQuote.templateVersion = 'v1.0.0';
      activeQuote.createdById = currentUser.email || 'system@dhiman.com';
      activeQuote.createdByName = currentUser.name;
      activeQuote.qrCodeData = `https://dhimanagrotech.com/verify-quote/${generatedNo}`;
      
      updatedList.unshift(activeQuote);
      logActivity(currentUser.name, currentUser.role, 'Quotation Created', `Created quote ${generatedNo} for ${activeQuote.customerName}`);
    }

    await saveQuotationsList(updatedList);
    setIsQuotationSaved(true);
    setTimeout(() => setIsQuotationSaved(false), 3000);
    setActiveQuotationSubView('pipeline');
  };

  const handleDeleteQuotation = async (id: string, quoteNo: string) => {
    if (checkViewerActionBlock()) return;
    if (!isSuperAdmin) {
      alert("403 Access Denied: Only Super Admins can permanently delete quotations from Supabase.");
      return;
    }

    if (confirm(`Are you absolutely sure you want to permanently delete quotation ${quoteNo}? This action is irreversible.`)) {
      const filtered = quotations.filter(q => q.id !== id);
      await saveQuotationsList(filtered);
      logActivity(currentUser.name, currentUser.role, 'Quotation Deleted', `Permanently deleted quotation ${quoteNo}`);
      alert("Quotation successfully deleted.");
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: Quotation['status']) => {
    if (checkViewerActionBlock()) return;
    const updated = quotations.map(q => {
      if (q.id === id) {
        return { ...q, status: newStatus };
      }
      return q;
    });
    await saveQuotationsList(updated);
    alert(`Status updated to: ${newStatus}`);
  };

  const handleEditQuoteClick = (quote: Quotation) => {
    setDesignerForm({ ...quote });
    setActiveQuotationSubView('designer');
  };

  // jsPDF generation logic
  const handleDownloadPdf = (quote: Quotation) => {
    const doc = createQuotationPdf(quote, { ...quotationSettings, siteSettings: siteSettings } as any, products);
    doc.save(`Quotation_${quote.quotationNumber}.pdf`);
  };

  const handleDownloadPdfOldUnused = (quote: Quotation) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryColor = '#0A2433';
    const secondaryColor = '#059669';

    const hexToRgb = (hex: string) => {
      const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
      const fullHex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
      return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      } : { r: 10, g: 36, b: 51 };
    };

    const pRGB = hexToRgb(primaryColor);
    const sRGB = hexToRgb(secondaryColor);

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;

    // Watermark
    const drawWatermark = () => {
      doc.saveGraphicsState();
      doc.setTextColor(238, 242, 246);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(48);
      doc.text("DHIMAN AGRO TECH", pageWidth / 2, pageHeight / 2, { align: 'center', angle: 45 });
      doc.setFontSize(20);
      doc.text("COMMERCIAL QUOTATION", pageWidth / 2, pageHeight / 2 + 12, { align: 'center', angle: 45 });
      doc.restoreGraphicsState();
    };

    // Borders
    const drawPageBorders = (pageNo: number, totalPages: number) => {
      doc.setFillColor(254, 255, 255);
      doc.rect(0, 0, pageWidth, pageHeight, 'F');
      drawWatermark();

      doc.setDrawColor(215, 225, 230);
      doc.setLineWidth(0.3);
      doc.rect(margin - 2, margin - 2, pageWidth - 2 * margin + 4, pageHeight - 2 * margin + 4);

      // Standard Letterhead
      doc.setFillColor(pRGB.r, pRGB.g, pRGB.b);
      doc.rect(margin, margin, pageWidth - 2 * margin, 3.5, 'F');

      doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text(quotationSettings.letterhead?.companyName || "DHIMAN AGRO TECH CO.", margin + 2, margin + 12);

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(sRGB.r, sRGB.g, sRGB.b);
      doc.text("ESTD. 2000 | AN ISO 9001:2015 CERTIFIED MACHINERY PLANT", margin + 2, margin + 16);

      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      const rxX = pageWidth - margin - 2;
      doc.text(quotationSettings.letterhead?.address || "Works: Segti Road, Ambala Cantt, Haryana, India", rxX, margin + 10, { align: 'right' });
      doc.text(`Hotline: ${quotationSettings.letterhead?.phone || '+91-98765-43210'} | Email: ${quotationSettings.letterhead?.email || 'contact@dhimanagrotech.com'}`, rxX, margin + 13.5, { align: 'right' });
      doc.text(`GSTIN: ${quotationSettings.letterhead?.gstNumber || '06AAAAA0000A1Z1'} | Web: www.dhimanagrotech.com`, rxX, margin + 17, { align: 'right' });

      // Footer
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
      doc.text(quotationSettings.footerText || "Thank you for choosing Dhiman Agro Tech Co.", margin, pageHeight - 10);
      doc.text(`Page ${pageNo} of ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
    };

    drawPageBorders(1, 1);

    // Title Band
    doc.setFillColor(240, 244, 248);
    doc.rect(margin, margin + 22, pageWidth - 2 * margin, 10, 'F');
    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`PROFORMA TAX INVOICE & QUOTATION (TYPE: ${quote.templateType.toUpperCase()})`, pageWidth / 2, margin + 28, { align: 'center' });

    // Client/Quote Info
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);

    // Left Box
    doc.setFont('helvetica', 'bold');
    doc.text("BILL TO / CLIENT DETAILS:", margin + 2, margin + 38);
    doc.setFont('helvetica', 'normal');
    doc.text(`Name: ${quote.customerName}`, margin + 2, margin + 43);
    doc.text(`Company: ${quote.customerCompany || 'N/A'}`, margin + 2, margin + 47);
    doc.text(`GSTIN: ${quote.customerGst || 'N/A'}`, margin + 2, margin + 51);
    doc.text(`Contact: ${quote.customerPhone} | ${quote.customerEmail}`, margin + 2, margin + 55);
    doc.text(`Address: ${quote.customerAddress || 'N/A'}`, margin + 2, margin + 59);

    // Right Box
    const rx = pageWidth - margin - 45;
    doc.setFont('helvetica', 'bold');
    doc.text("DOCUMENT DETAILS:", rx, margin + 38);
    doc.setFont('helvetica', 'normal');
    doc.text(`Quote Ref No: ${quote.quotationNumber}`, rx, margin + 43);
    doc.text(`Date of Issue: ${quote.date}`, rx, margin + 47);
    doc.text(`Date of Expiry: ${quote.expiryDate}`, rx, margin + 51);
    doc.text(`Template: Classic ${quote.templateVersion}`, rx, margin + 55);
    doc.text(`Status: ${quote.status.toUpperCase()}`, rx, margin + 59);

    doc.line(margin, margin + 63, pageWidth - margin, margin + 63);

    // Items Header
    doc.setFillColor(pRGB.r, pRGB.g, pRGB.b);
    doc.rect(margin, margin + 66, pageWidth - 2 * margin, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text("S.No", margin + 2, margin + 71);
    doc.text("Machinery Configuration Description", margin + 12, margin + 71);
    doc.text("Qty", margin + 118, margin + 71);
    doc.text("Unit Price (INR)", margin + 130, margin + 71);
    doc.text("Total Ex.Tax", margin + 160, margin + 71);

    let cy = margin + 78;
    quote.items.forEach((item, idx) => {
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text(`${idx + 1}`, margin + 3, cy);
      doc.text(`${item.productName} — ${item.capacity}`, margin + 12, cy);

      // technical configuration
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(60, 60, 60);
      doc.text(`Motor: ${item.motorBrand} | Mains: ${item.voltage} | UI: ${item.automationLevel}`, margin + 12, cy + 4);
      
      if (item.accessories && item.accessories.length > 0) {
        doc.text(`Acc: ${item.accessories.join(', ')}`, margin + 12, cy + 7);
      }
      if (item.customSpecs) {
        doc.text(`Custom Specifications: ${item.customSpecs}`, margin + 12, cy + 10);
      }

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(8);
      doc.text(`${item.quantity}`, margin + 119, cy);
      doc.text(`${formatCurrency(item.unitPrice || 0)}`, margin + 130, cy);
      doc.text(`${formatCurrency((item.unitPrice || 0) * item.quantity)}`, margin + 160, cy);

      cy += 14;
    });

    // Totals Block
    doc.line(margin, cy, pageWidth - margin, cy);
    cy += 5;
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`Subtotal: ${formatCurrency(quote.subtotal)}`, rx + 5, cy);
    cy += 4.5;
    doc.text(`Trade Discount: ${formatCurrency(quote.discount)}`, rx + 5, cy);
    cy += 4.5;
    doc.text(`GST State & Central Tax (${quote.taxRate}%): ${formatCurrency(quote.taxAmount)}`, rx + 5, cy);
    cy += 5;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    doc.text(`Net Payable Total: ${formatCurrency(quote.totalAmount)}`, rx + 5, cy);

    // Terms & Conditions block
    cy += 10;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text("STANDARD COMMERCIAL TRADE TERMS:", margin + 2, cy);
    cy += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    const terms = quote.termsAndConditions || quotationSettings.termsAndConditions || [];
    terms.forEach((term, idx) => {
      doc.text(`${idx + 1}. ${term}`, margin + 2, cy);
      cy += 3.8;
    });

    // Bank account
    cy += 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text("DIRECT WIRE BANK DETAILS:", margin + 2, cy);
    cy += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    const bank = quote.bankDetails || quotationSettings.bankDetails || {};
    doc.text(`Banker: ${bank.bankName || 'State Bank of India'} | Account Holder: ${bank.accountHolder || 'Dhiman Agro Tech Co.'}`, margin + 2, cy);
    cy += 3.8;
    doc.text(`A/C Number: ${bank.accountNumber || '39876543210'} | IFSC RTGS/NEFT: ${bank.ifscCode || 'SBIN0001234'}`, margin + 2, cy);

    // Signature Block right aligned
    cy += 8;
    const sig = quote.signatureBlock || quotationSettings.signatureBlock || {};
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(sig.signatureText || "For Dhiman Agro Tech Co.", rx + 10, cy);
    cy += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(sig.name || "Harsh Dhiman", rx + 10, cy);
    doc.setFontSize(7.5);
    doc.text(sig.title || "Managing Partner", rx + 10, cy + 3.5);

    doc.setFontSize(6.5);
    doc.setTextColor(150, 150, 150);
    doc.text(`Digital Verification Hash: DAT-PRO-QA-${quote.quotationNumber}-VERIFIED`, margin + 2, pageHeight - 18);

    doc.save(`Quotation_${quote.quotationNumber}.pdf`);
  };

  // Pipeline Filtering
  const filteredQuotations = quotations.filter(q => {
    const searchStr = `${q.quotationNumber} ${q.customerName} ${q.customerCompany} ${q.customerEmail}`.toLowerCase();
    const matchesSearch = searchStr.includes(quoteSearch.toLowerCase());
    const matchesStatus = quoteFilterStatus === 'all' || q.status === quoteFilterStatus;
    const matchesType = quoteFilterType === 'all' || q.templateType === quoteFilterType;
    return matchesSearch && matchesStatus && matchesType;
  });

  const sortedQuotations = [...filteredQuotations].sort((a, b) => {
    let compA: any = a.date;
    let compB: any = b.date;

    if (quoteSortKey === 'amount') {
      compA = a.totalAmount;
      compB = b.totalAmount;
    } else if (quoteSortKey === 'number') {
      compA = a.quotationNumber;
      compB = b.quotationNumber;
    }

    if (quoteSortOrder === 'asc') {
      return compA > compB ? 1 : -1;
    } else {
      return compA < compB ? 1 : -1;
    }
  });

  const totalPages = Math.ceil(sortedQuotations.length / itemsPerPage) || 1;
  const paginatedQuotes = sortedQuotations.slice((quotePage - 1) * itemsPerPage, quotePage * itemsPerPage);

  // Stats Counters
  const totalValueApproved = quotations
    .filter(q => ['Approved', 'Sent', 'Accepted'].includes(q.status))
    .reduce((sum, q) => sum + q.totalAmount, 0);

  const pendingCount = quotations.filter(q => ['Draft', 'Revised'].includes(q.status)).length;
  const acceptedCount = quotations.filter(q => q.status === 'Accepted').length;

  return (
    <div className="space-y-6 text-xs font-sans max-w-6xl mx-auto h-[80vh] overflow-y-auto pr-2 pb-8">
      
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-steel-850 to-steel-950 text-white p-5 rounded-2xl shadow-lg relative overflow-hidden shrink-0">
        <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center justify-center p-6 pointer-events-none">
          <ClipboardList className="w-32 h-32" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="bg-brand-600 text-white font-bold text-[9px] uppercase tracking-wider px-2.5 py-1 rounded-full">
              Sales Ledger Module
            </span>
            <h3 className="font-display font-black text-lg tracking-tight text-white uppercase">
              Enterprise RFQ & AI Quotation Management
            </h3>
            <p className="text-steel-300 text-[10.5px] font-normal max-w-2xl leading-relaxed">
              Generate fully detailed machinery quotation specifications. Manage drafts, approve commercial proformas, link inquiries, and activate real-time sales pipelines in multiple currencies.
            </p>
          </div>

          <div className="flex bg-steel-800/80 p-1 rounded-xl self-start md:self-center border border-white/5">
            <button
              onClick={() => setActiveQuotationSubView('pipeline')}
              className={`px-3.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${activeQuotationSubView === 'pipeline' ? 'bg-brand-600 text-white shadow' : 'text-steel-300 hover:text-white'}`}
            >
              📋 Sales Pipeline
            </button>
            <button
              onClick={() => {
                setDesignerForm({
                  id: '',
                  customerName: '',
                  customerCompany: '',
                  customerEmail: '',
                  customerPhone: '',
                  customerAddress: '',
                  customerGst: '',
                  date: new Date().toISOString().slice(0, 10),
                  expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
                  items: [],
                  discount: 0,
                  taxRate: 18,
                  templateType: 'Standard',
                  notes: '',
                  linkedInquiryId: '',
                });
                setActiveQuotationSubView('designer');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${activeQuotationSubView === 'designer' ? 'bg-brand-600 text-white shadow' : 'text-steel-300 hover:text-white'}`}
            >
              ✨ Visual Designer
            </button>
            <button
              onClick={() => setActiveQuotationSubView('settings')}
              className={`px-3.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${activeQuotationSubView === 'settings' ? 'bg-brand-600 text-white shadow' : 'text-steel-300 hover:text-white'}`}
            >
              ⚙️ PDF Settings
            </button>
          </div>
        </div>
      </div>

      {/* 2. SUB VIEW: PIPELINE */}
      {activeQuotationSubView === 'pipeline' && (
        <div className="space-y-6">
          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white border border-steel-200 p-4 rounded-xl flex items-center space-x-3.5 shadow-sm">
              <div className="p-2.5 bg-brand-50 text-brand-600 rounded-lg"><ClipboardList className="w-5 h-5" /></div>
              <div>
                <p className="text-[10px] text-steel-400 font-bold uppercase tracking-wider">Total Quotes</p>
                <h4 className="font-display font-black text-sm text-steel-800">{quotations.length} Issued</h4>
              </div>
            </div>
            <div className="bg-white border border-steel-200 p-4 rounded-xl flex items-center space-x-3.5 shadow-sm">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg"><BarChart3 className="w-5 h-5" /></div>
              <div>
                <p className="text-[10px] text-steel-400 font-bold uppercase tracking-wider">Pipeline Value</p>
                <h4 className="font-display font-black text-sm text-emerald-700">{formatCurrency(totalValueApproved)}</h4>
              </div>
            </div>
            <div className="bg-white border border-steel-200 p-4 rounded-xl flex items-center space-x-3.5 shadow-sm">
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg"><CheckCircle className="w-5 h-5" /></div>
              <div>
                <p className="text-[10px] text-steel-400 font-bold uppercase tracking-wider">Closed Deals</p>
                <h4 className="font-display font-black text-sm text-indigo-700">{acceptedCount} Accepted</h4>
              </div>
            </div>
            <div className="bg-white border border-steel-200 p-4 rounded-xl flex items-center space-x-3.5 shadow-sm">
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg"><Settings className="w-5 h-5" /></div>
              <div>
                <p className="text-[10px] text-steel-400 font-bold uppercase tracking-wider">Drafts/Pending</p>
                <h4 className="font-display font-black text-sm text-amber-700">{pendingCount} Awaiting</h4>
              </div>
            </div>
          </div>

          {/* Filters Control Panel */}
          <div className="bg-white border border-steel-200 p-4 rounded-xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
            <div className="flex flex-1 flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-steel-450 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search client, company name, phone, quote number..."
                  value={quoteSearch}
                  onChange={(e) => { setQuoteSearch(e.target.value); setQuotePage(1); }}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold"
                />
              </div>

              <div className="flex gap-2">
                <select
                  value={quoteFilterStatus}
                  onChange={(e) => { setQuoteFilterStatus(e.target.value); setQuotePage(1); }}
                  className="bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs font-bold text-steel-700 cursor-pointer"
                >
                  <option value="all">🚦 Status: All</option>
                  <option value="Draft">Draft</option>
                  <option value="Approved">Approved</option>
                  <option value="Sent">Sent</option>
                  <option value="Expired">Expired</option>
                  <option value="Accepted">Accepted</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Revised">Revised</option>
                </select>

                <select
                  value={quoteFilterType}
                  onChange={(e) => { setQuoteFilterType(e.target.value); setQuotePage(1); }}
                  className="bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs font-bold text-steel-700 cursor-pointer"
                >
                  <option value="all">🎨 Layout: All</option>
                  <option value="Standard">Standard</option>
                  <option value="Export">Export</option>
                  <option value="Domestic">Domestic</option>
                  <option value="Dealer">Dealer</option>
                  <option value="OEM">OEM</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] text-steel-400 font-bold uppercase">Sort:</span>
              <button
                onClick={() => setQuoteSortKey(quoteSortKey === 'date' ? 'amount' : quoteSortKey === 'amount' ? 'number' : 'date')}
                className="bg-steel-100 hover:bg-steel-200 text-steel-700 font-bold px-3 py-2 rounded-xl text-[11px]"
              >
                Sort By {quoteSortKey.toUpperCase()}
              </button>
              <button
                onClick={() => setQuoteSortOrder(quoteSortOrder === 'asc' ? 'desc' : 'asc')}
                className="bg-steel-100 hover:bg-steel-200 text-steel-700 font-bold p-2 rounded-xl"
              >
                {quoteSortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Quotations List */}
          <div className="bg-white border border-steel-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-steel-50 text-steel-400 font-extrabold text-[10px] uppercase tracking-wider border-b border-steel-150">
                    <th className="p-4">Quote Number</th>
                    <th className="p-4">Client / Company</th>
                    <th className="p-4">Issue / Expiry Date</th>
                    <th className="p-4">Items Count</th>
                    <th className="p-4">Total Value</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-center">Pipeline Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-steel-100 font-semibold text-steel-700">
                  {paginatedQuotes.length > 0 ? (
                    paginatedQuotes.map((quote) => {
                      const statusColors: Record<string, string> = {
                        Draft: 'bg-steel-100 text-steel-600 border-steel-200',
                        Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                        Sent: 'bg-blue-50 text-blue-700 border-blue-200',
                        Expired: 'bg-rose-50 text-rose-600 border-rose-200',
                        Accepted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                        Rejected: 'bg-stone-100 text-stone-500 border-stone-200',
                        Revised: 'bg-amber-50 text-amber-700 border-amber-200'
                      };

                      return (
                        <tr key={quote.id} className="hover:bg-steel-50/50 transition-colors">
                          <td className="p-4 font-mono text-brand-700 font-black tracking-tight">{quote.quotationNumber}</td>
                          <td className="p-4">
                            <p className="font-extrabold text-steel-900">{quote.customerName}</p>
                            <p className="text-[10px] text-steel-400">{quote.customerCompany || 'No Company'}</p>
                          </td>
                          <td className="p-4">
                            <p className="text-steel-800">{quote.date}</p>
                            <p className="text-[10px] text-rose-500">Exp: {quote.expiryDate}</p>
                          </td>
                          <td className="p-4 text-center">
                            <span className="bg-steel-100 px-2.5 py-0.5 rounded-full font-bold text-[10px]">{quote.items?.length || 0} items</span>
                          </td>
                          <td className="p-4 font-extrabold text-steel-900">{formatCurrency(quote.totalAmount)}</td>
                          <td className="p-4">
                            <span className={`border px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusColors[quote.status] || 'bg-gray-100'}`}>
                              {quote.status}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center justify-center space-x-1.5">
                              {/* View Live PDF Preview */}
                              <button
                                type="button"
                                onClick={() => setPreviewQuote(quote)}
                                title="View Live PDF Preview"
                                className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 p-2 rounded-xl transition-colors cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Direct Download PDF */}
                              <button
                                type="button"
                                onClick={() => handleDownloadPdf(quote)}
                                title="Download PDF Quotation Document"
                                className="bg-brand-50 hover:bg-brand-100 text-brand-700 p-2 rounded-xl transition-colors cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>

                              {/* Edit Quotation */}
                              <button
                                type="button"
                                onClick={() => handleEditQuoteClick(quote)}
                                title="Edit/Revise Technical Configuration"
                                className="bg-steel-100 hover:bg-steel-200 text-steel-700 p-2 rounded-xl transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {/* Status dropdown */}
                              <select
                                value={quote.status}
                                onChange={(e) => handleUpdateStatus(quote.id, e.target.value as any)}
                                className="bg-steel-50 border border-steel-200 rounded-xl px-2 py-1.5 text-[10px] font-bold cursor-pointer text-steel-750"
                              >
                                <option value="Draft">Draft</option>
                                <option value="Approved">Approved</option>
                                <option value="Sent">Sent</option>
                                <option value="Expired">Expired</option>
                                <option value="Accepted">Accepted</option>
                                <option value="Rejected">Rejected</option>
                                <option value="Revised">Revised</option>
                              </select>

                              {/* Delete Quotation - Super Admin Only */}
                              {isSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteQuotation(quote.id, quote.quotationNumber)}
                                  title="Permanently Delete Quotation from Supabase"
                                  className="bg-rose-50 hover:bg-rose-100 text-rose-600 p-2 rounded-xl transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-steel-400 font-bold">
                        No matching quotations found. Modify filters or click "Visual Designer" to issue a new machine quotation.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination footer */}
            <div className="bg-steel-50 px-4 py-3 flex items-center justify-between border-t border-steel-150 shrink-0">
              <span className="text-[10px] text-steel-400 font-bold uppercase">Showing page {quotePage} of {totalPages} ({filteredQuotations.length} total entries)</span>
              <div className="flex space-x-1">
                <button
                  disabled={quotePage === 1}
                  onClick={() => setQuotePage(prev => Math.max(prev - 1, 1))}
                  className="bg-white border border-steel-200 rounded-lg px-2.5 py-1 text-[10px] font-bold text-steel-600 hover:bg-steel-50 disabled:opacity-50 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  disabled={quotePage === totalPages}
                  onClick={() => setQuotePage(prev => Math.min(prev + 1, totalPages))}
                  className="bg-white border border-steel-200 rounded-lg px-2.5 py-1 text-[10px] font-bold text-steel-600 hover:bg-steel-50 disabled:opacity-50 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. SUB VIEW: VISUAL DESIGNER */}
      {activeQuotationSubView === 'designer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Configurator form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-steel-200 p-5 rounded-2xl shadow-sm space-y-4">
              
              <div className="border-b border-steel-100 pb-3 flex justify-between items-center">
                <div>
                  <h4 className="font-display font-black text-xs text-steel-900 uppercase tracking-tight flex items-center gap-1.5">
                    <Building className="w-4 h-4 text-brand-600" />
                    <span>Customer & RFQ Linkage Details</span>
                  </h4>
                  <p className="text-steel-400 text-[10px] mt-0.5">
                    Link active inquiries from CRM to auto-fill details or Ask the AI Assistant for configuration suggestions.
                  </p>
                </div>
              </div>

              {/* CRM Linker & AI Trigger */}
              <div className="bg-steel-50 border border-steel-150 p-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <div className="flex-1">
                  <label className="text-[9px] font-black text-steel-450 uppercase tracking-wider block mb-1">Link CRM Inquiry</label>
                  <select
                    value={designerForm.linkedInquiryId || ''}
                    onChange={(e) => {
                      const inqId = e.target.value;
                      if (inqId) {
                        const matched = inquiries.find(i => i.id === inqId);
                        if (matched) {
                          setDesignerForm({
                            ...designerForm,
                            linkedInquiryId: inqId,
                            customerName: matched.name,
                            customerCompany: matched.company || '',
                            customerEmail: matched.email,
                            customerPhone: matched.phone,
                            customerAddress: `${matched.companyAddress || ''} ${matched.companyCity || ''} ${matched.companyState || ''} ${matched.companyCountry || ''}`.trim(),
                            customerGst: matched.companyGst || ''
                          });
                        }
                      } else {
                        setDesignerForm((prev: any) => ({ ...prev, linkedInquiryId: '' }));
                      }
                    }}
                    className="w-full bg-white border border-steel-200 rounded-lg px-2.5 py-1.5 font-bold text-steel-750 cursor-pointer"
                  >
                    <option value="">-- Standalone (No Link) --</option>
                    {inquiries.filter(i => i.isQuoteRequest).map(i => (
                      <option key={i.id} value={i.id}>{i.name} ({i.company || 'Private Orchard'}) - {i.machineInterest}</option>
                    ))}
                  </select>
                </div>

                {designerForm.linkedInquiryId && (
                  <button
                    type="button"
                    disabled={isAILoading}
                    onClick={() => handleAISmartFill(designerForm.linkedInquiryId)}
                    className="bg-brand-600 hover:bg-brand-700 text-white font-extrabold px-3 py-2 rounded-xl transition-all shadow flex items-center gap-1 cursor-pointer self-end shrink-0"
                  >
                    {isAILoading ? (
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-brand-200" />
                    )}
                    <span>💡 Ask AI Sales Advisor</span>
                  </button>
                )}
              </div>

              {/* Main Fields Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Customer Full Name*</label>
                  <input
                    type="text"
                    value={designerForm.customerName}
                    onChange={(e) => setDesignerForm({ ...designerForm, customerName: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Customer Company</label>
                  <input
                    type="text"
                    value={designerForm.customerCompany}
                    onChange={(e) => setDesignerForm({ ...designerForm, customerCompany: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Customer Email*</label>
                  <input
                    type="email"
                    value={designerForm.customerEmail}
                    onChange={(e) => setDesignerForm({ ...designerForm, customerEmail: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Customer Contact Phone</label>
                  <input
                    type="text"
                    value={designerForm.customerPhone}
                    onChange={(e) => setDesignerForm({ ...designerForm, customerPhone: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Delivery & Installation Address</label>
                  <input
                    type="text"
                    value={designerForm.customerAddress}
                    onChange={(e) => setDesignerForm({ ...designerForm, customerAddress: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Customer GSTIN / Tax ID</label>
                  <input
                    type="text"
                    value={designerForm.customerGst}
                    onChange={(e) => setDesignerForm({ ...designerForm, customerGst: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold text-upper"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Quotation Layout Color Theme</label>
                  <select
                    value={designerForm.templateType}
                    onChange={(e) => setDesignerForm({ ...designerForm, templateType: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs font-bold text-steel-750 cursor-pointer"
                  >
                    <option value="Standard">Standard Corporate Teal</option>
                    <option value="Export">Global Export Layout</option>
                    <option value="Domestic">Indian Domestic Layout</option>
                    <option value="Dealer">Authorized Dealer Price List</option>
                    <option value="OEM">Industrial OEM Specifications</option>
                    <option value="Custom">Custom Private Label Branding</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Quotation Date</label>
                  <input
                    type="date"
                    value={designerForm.date}
                    onChange={(e) => setDesignerForm({ ...designerForm, date: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs font-bold text-steel-750"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Quotation Valid Until</label>
                  <input
                    type="date"
                    value={designerForm.expiryDate}
                    onChange={(e) => setDesignerForm({ ...designerForm, expiryDate: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs font-bold text-steel-750"
                  />
                </div>
              </div>
            </div>

            {/* Configurator Form: Add Machinery Card */}
            <div className="bg-white border border-steel-200 p-5 rounded-2xl shadow-sm space-y-4">
              <div className="border-b border-steel-100 pb-3">
                <h4 className="font-display font-black text-xs text-steel-900 uppercase tracking-tight flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  <span>Configure Machinery Line Item</span>
                </h4>
                <p className="text-steel-400 text-[10px] mt-0.5">
                  Select a product to auto-fill its default specifications and suggested price, then adjust customized mechanics.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Select Base Machinery</label>
                  <select
                    value={designerItemForm.productId}
                    onChange={(e) => {
                      const pId = e.target.value;
                      const matched = products.find(p => p.id === pId);
                      if (matched) {
                        setDesignerItemForm({
                          ...designerItemForm,
                          productId: pId,
                          productName: matched.name,
                          capacity: matched.options?.[0] || '2 TPH',
                          unitPrice: matched.price ? (parseInt(matched.price, 10) || 245000) : 245000,
                          accessories: matched.features ? matched.features.slice(0, 3) : []
                        });
                      }
                    }}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs font-bold text-steel-750 cursor-pointer"
                  >
                    <option value="">-- Choose Machine --</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.price ? formatCurrency(parseInt(p.price, 10) || 0) : 'Contact'})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Model Capacity / Sizing</label>
                  <select
                    value={designerItemForm.capacity}
                    onChange={(e) => setDesignerItemForm({ ...designerItemForm, capacity: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs font-bold text-steel-750 cursor-pointer"
                  >
                    <option value="1 TPH (Mini grading setup)">1 TPH (Mini grading setup)</option>
                    <option value="2 TPH (Popular processing model)">2 TPH (Popular processing model)</option>
                    <option value="5 TPH (High-efficiency commercial line)">5 TPH (High-efficiency commercial line)</option>
                    <option value="10 TPH (Heavy industrial plant works)">10 TPH (Heavy industrial plant works)</option>
                    <option value="Double Lane Grading Belt">Double Lane Grading Belt</option>
                    <option value="Belt Conveyor">Belt Conveyor</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Electric Motor Brand</label>
                  <select
                    value={designerItemForm.motorBrand}
                    onChange={(e) => setDesignerItemForm({ ...designerItemForm, motorBrand: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs font-bold text-steel-750 cursor-pointer"
                  >
                    <option value="Crompton Greaves (Premium Indian)">Crompton Greaves (Premium Indian)</option>
                    <option value="Siemens Germany (Highly Efficient)">Siemens Germany (Highly Efficient)</option>
                    <option value="ABB Motors (High Reliability)">ABB Motors (High Reliability)</option>
                    <option value="Bharat Bijlee (Rugged Standard)">Bharat Bijlee (Rugged Standard)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Mains Operational Voltage</label>
                  <select
                    value={designerItemForm.voltage}
                    onChange={(e) => setDesignerItemForm({ ...designerItemForm, voltage: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs font-bold text-steel-750 cursor-pointer"
                  >
                    <option value="Three-Phase 415V (Standard Industrial)">Three-Phase 415V (Standard Industrial)</option>
                    <option value="Single-Phase 220V (Rural/Small-scale)">Single-Phase 220V (Rural/Small-scale)</option>
                    <option value="440V Heavy Duty Grid (Custom)">440V Heavy Duty Grid (Custom)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Automation / Integration</label>
                  <select
                    value={designerItemForm.automationLevel}
                    onChange={(e) => setDesignerItemForm({ ...designerItemForm, automationLevel: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs font-bold text-steel-750 cursor-pointer"
                  >
                    <option value="Semi-Automatic (Lever & Push Button)">Semi-Automatic (Lever & Push Button)</option>
                    <option value="Fully-Automatic PLC Touchscreen panel">Fully-Automatic PLC Touchscreen panel</option>
                    <option value="Manual Operational Levers">Manual Operational Levers</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Quantity</label>
                    <input
                      type="number"
                      min={1}
                      value={designerItemForm.quantity}
                      onChange={(e) => setDesignerItemForm({ ...designerItemForm, quantity: Math.max(1, parseInt(e.target.value, 10)) })}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Unit Price (INR)*</label>
                    <input
                      type="number"
                      min={0}
                      value={designerItemForm.unitPrice}
                      onChange={(e) => setDesignerItemForm({ ...designerItemForm, unitPrice: Math.max(0, parseInt(e.target.value, 10)) })}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-bold"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Standard Accessories Included</label>
                  <div className="grid grid-cols-2 gap-2 p-3 bg-steel-50 border border-steel-200 rounded-xl">
                    {['Cyclone Dust Collector', 'Extra Sieve screens', 'Variable speed pulley', 'Rubber seed balls', 'Magnetic separator head'].map(acc => {
                      const isChecked = designerItemForm.accessories.includes(acc);
                      return (
                        <label key={acc} className="flex items-center space-x-2 font-bold text-[11px] text-steel-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              const nextAcc = isChecked 
                                ? designerItemForm.accessories.filter((a: string) => a !== acc)
                                : [...designerItemForm.accessories, acc];
                              setDesignerItemForm({ ...designerItemForm, accessories: nextAcc });
                            }}
                            className="rounded text-brand-600 focus:ring-brand-500 cursor-pointer"
                          />
                          <span>{acc}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Custom Mechanical Specifications / Remarks</label>
                  <textarea
                    value={designerItemForm.customSpecs}
                    rows={2}
                    placeholder="Enter custom sizing tolerances, crop moisture configurations, or specific site layout parameters..."
                    onChange={(e) => setDesignerItemForm({ ...designerItemForm, customSpecs: e.target.value })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!designerItemForm.productId) {
                    alert("Please select a base machine.");
                    return;
                  }
                  const itemTotal = designerItemForm.unitPrice * designerItemForm.quantity;
                  const added: RfqItem = {
                    ...designerItemForm,
                    id: 'item-' + Date.now(),
                    productName: products.find(p => p.id === designerItemForm.productId)?.name || 'Custom Machine',
                    totalPrice: itemTotal
                  };
                  setDesignerForm((prev: any) => ({
                    ...prev,
                    items: [...prev.items, added]
                  }));
                  // Reset item form
                  setDesignerItemForm({
                    productId: '',
                    capacity: '2 TPH',
                    motorBrand: 'Crompton Greaves (Premium Indian)',
                    voltage: 'Three-Phase 415V (Standard Industrial)',
                    automationLevel: 'Semi-Automatic (Lever & Push Button)',
                    accessories: [],
                    customSpecs: '',
                    quantity: 1,
                    unitPrice: 0,
                  });
                }}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 rounded-xl transition-all shadow flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Machine to Quotation Basket</span>
              </button>
            </div>
          </div>

          {/* Right Column: Quotation basket list and pricing */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-steel-200 p-5 rounded-2xl shadow-sm space-y-4">
              <div className="border-b border-steel-100 pb-3">
                <h4 className="font-display font-black text-xs text-steel-900 uppercase tracking-tight flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-indigo-600" />
                  <span>Quotation Machinery Basket</span>
                </h4>
                <p className="text-steel-400 text-[10px] mt-0.5">
                  Review and organize machines in this quotation. Move items Up or Down to customize technical drawing sequencing.
                </p>
              </div>

              {/* Tab Selector */}
              <div className="flex bg-steel-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setDesignerRightTab('basket')}
                  className={`flex-1 text-center py-1.5 rounded-lg text-[10px] font-bold tracking-wider uppercase transition-all cursor-pointer ${designerRightTab === 'basket' ? 'bg-white text-steel-900 shadow' : 'text-steel-500 hover:text-steel-750'}`}
                >
                  📦 Basket ({designerForm.items.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDesignerRightTab('preview')}
                  className={`flex-1 text-center py-1.5 rounded-lg text-[10px] font-bold tracking-wider uppercase transition-all cursor-pointer ${designerRightTab === 'preview' ? 'bg-white text-steel-900 shadow' : 'text-steel-500 hover:text-steel-750'}`}
                >
                  👁️ Live PDF Preview
                </button>
              </div>

              {designerRightTab === 'preview' ? (
                <div className="h-[350px] border border-steel-200 rounded-xl overflow-hidden bg-steel-50 relative flex items-center justify-center">
                  {designerPdfUrl ? (
                    <iframe
                      src={designerPdfUrl}
                      className="w-full h-full border-none"
                      title="Quotation Live PDF Simulator"
                    />
                  ) : (
                    <div className="text-center p-4">
                      <span className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin inline-block mb-2" />
                      <p className="text-xs text-steel-400 font-bold">Rendering Live PDF Preview...</p>
                    </div>
                  )}
                </div>
              ) : (
                /* Basket list */
                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                  {designerForm.items.length > 0 ? (
                    designerForm.items.map((item: any, idx: number) => (
                      <div key={item.id} className="p-3 bg-steel-50 border border-steel-150 rounded-xl space-y-2 relative">
                        <div className="flex justify-between items-start pr-12">
                          <div>
                            <h5 className="font-extrabold text-steel-900">#{idx + 1}. {item.productName}</h5>
                            <p className="text-[10px] text-steel-400 font-bold">{item.capacity} | CG Motor</p>
                            <p className="text-[10px] text-brand-700 font-black mt-1">
                              {item.quantity} x {formatCurrency(item.unitPrice)} = {formatCurrency(item.unitPrice * item.quantity)}
                            </p>
                          </div>
                        </div>

                        {/* Sorting controls and trash */}
                        <div className="absolute right-2 top-2 flex flex-col space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              const filtered = designerForm.items.filter((i: any) => i.id !== item.id);
                              setDesignerForm({ ...designerForm, items: filtered });
                            }}
                            className="text-steel-400 hover:text-rose-500 hover:bg-rose-50 p-1.5 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <div className="flex bg-white border border-steel-200 rounded-lg shadow-sm">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                const next = [...designerForm.items];
                                const temp = next[idx];
                                next[idx] = next[idx - 1];
                                next[idx - 1] = temp;
                                setDesignerForm({ ...designerForm, items: next });
                              }}
                              className="p-1 hover:bg-steel-50 disabled:opacity-30 cursor-pointer text-steel-500"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === designerForm.items.length - 1}
                              onClick={() => {
                                const next = [...designerForm.items];
                                const temp = next[idx];
                                next[idx] = next[idx + 1];
                                next[idx + 1] = temp;
                                setDesignerForm({ ...designerForm, items: next });
                              }}
                              className="p-1 hover:bg-steel-50 disabled:opacity-30 cursor-pointer text-steel-500"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-steel-400 font-bold bg-steel-50/50 border border-dashed border-steel-200 rounded-xl">
                      Configure and Add machinery lines from the left block to assemble your quote sheet.
                    </div>
                  )}
                </div>
              )}

              {/* Invoice Calculations Panel */}
              {designerForm.items.length > 0 && (
                <div className="bg-steel-50 border border-steel-200 p-4 rounded-xl space-y-2 font-bold text-steel-700">
                  <div className="flex justify-between items-center text-xs">
                    <span>Ex-Works Subtotal:</span>
                    <span className="font-extrabold text-steel-900">
                      {formatCurrency(designerForm.items.reduce((sum: number, item: any) => sum + (item.unitPrice * item.quantity), 0))}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span>Apply Trade Discount (INR):</span>
                    <input
                      type="number"
                      min={0}
                      value={designerForm.discount}
                      onChange={(e) => setDesignerForm({ ...designerForm, discount: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                      className="w-28 bg-white border border-steel-200 rounded-lg px-2 py-1 font-bold text-right text-xs focus:outline-none focus:border-brand-600 text-steel-800"
                    />
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span>GST State/Central Tax Rate (%):</span>
                    <select
                      value={designerForm.taxRate}
                      onChange={(e) => setDesignerForm({ ...designerForm, taxRate: parseInt(e.target.value, 10) })}
                      className="w-28 bg-white border border-steel-200 rounded-lg px-2 py-1 font-bold text-right text-xs cursor-pointer text-steel-850"
                    >
                      <option value={18}>18% (Standard)</option>
                      <option value={12}>12% (Agricultural)</option>
                      <option value={5}>5% (Special Cargo)</option>
                      <option value={0}>0% (Tax Exempt/Export)</option>
                    </select>
                  </div>

                  <div className="border-t border-steel-200 pt-2.5 flex justify-between items-center text-sm">
                    <span className="text-steel-900 font-black">Net Quotation Total:</span>
                    <span className="font-display font-black text-brand-700 text-base">
                      {(() => {
                        const subtotal = designerForm.items.reduce((sum: number, item: any) => sum + (item.unitPrice * item.quantity), 0);
                        const taxAmount = Math.round((subtotal - designerForm.discount) * (designerForm.taxRate / 100));
                        return formatCurrency(subtotal - designerForm.discount + taxAmount);
                      })()}
                    </span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveQuotationSubView('pipeline')}
                  className="flex-1 bg-steel-100 hover:bg-steel-200 text-steel-700 font-bold py-2 rounded-xl cursor-pointer text-center"
                >
                  Discard Draft
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveQuotation('Draft')}
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold py-2 rounded-xl cursor-pointer text-center"
                >
                  Save Draft
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveQuotation('Approved')}
                  className="flex-1 bg-brand-600 hover:bg-brand-700 text-white font-bold py-2 rounded-xl cursor-pointer text-center"
                >
                  Approve & Issue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. SUB VIEW: SETTINGS */}
      {activeQuotationSubView === 'settings' && (
        <div className="space-y-6">
          {!isSuperAdmin && (
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-amber-800 font-bold shrink-0">
              ⚠️ Read-Only mode: Only Super Admins can manage letterhead details, PDF active templates, banking configurations, and commercial terms. All input grids are locked.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Letterhead details */}
            <div className="bg-white border border-steel-200 p-5 rounded-2xl shadow-sm space-y-4">
              <div className="border-b border-steel-100 pb-3">
                <h4 className="font-display font-extrabold text-xs text-steel-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-brand-600" />
                  <span>Company Letterhead Parameters</span>
                </h4>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Company Name</label>
                  <input
                    type="text"
                    disabled={!isSuperAdmin}
                    value={quotationSettings.letterhead?.companyName || ''}
                    onChange={(e) => setQuotationSettings({
                      ...quotationSettings,
                      letterhead: { ...quotationSettings.letterhead, companyName: e.target.value }
                    })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Office Address</label>
                  <input
                    type="text"
                    disabled={!isSuperAdmin}
                    value={quotationSettings.letterhead?.address || ''}
                    onChange={(e) => setQuotationSettings({
                      ...quotationSettings,
                      letterhead: { ...quotationSettings.letterhead, address: e.target.value }
                    })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold disabled:opacity-60"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Phone Number</label>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={quotationSettings.letterhead?.phone || ''}
                      onChange={(e) => setQuotationSettings({
                        ...quotationSettings,
                        letterhead: { ...quotationSettings.letterhead, phone: e.target.value }
                      })}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Support Email</label>
                    <input
                      type="email"
                      disabled={!isSuperAdmin}
                      value={quotationSettings.letterhead?.email || ''}
                      onChange={(e) => setQuotationSettings({
                        ...quotationSettings,
                        letterhead: { ...quotationSettings.letterhead, email: e.target.value }
                      })}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">GST Identification Number (GSTIN)</label>
                  <input
                    type="text"
                    disabled={!isSuperAdmin}
                    value={quotationSettings.letterhead?.gstNumber || ''}
                    onChange={(e) => setQuotationSettings({
                      ...quotationSettings,
                      letterhead: { ...quotationSettings.letterhead, gstNumber: e.target.value }
                    })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold disabled:opacity-60"
                  />
                </div>
              </div>
            </div>

            {/* Bank details */}
            <div className="bg-white border border-steel-200 p-5 rounded-2xl shadow-sm space-y-4">
              <div className="border-b border-steel-100 pb-3">
                <h4 className="font-display font-extrabold text-xs text-steel-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-emerald-600" />
                  <span>Direct Bank Account Details</span>
                </h4>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Bank Name</label>
                  <input
                    type="text"
                    disabled={!isSuperAdmin}
                    value={quotationSettings.bankDetails?.bankName || ''}
                    onChange={(e) => setQuotationSettings({
                      ...quotationSettings,
                      bankDetails: { ...quotationSettings.bankDetails, bankName: e.target.value }
                    })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Account Holder Name</label>
                  <input
                    type="text"
                    disabled={!isSuperAdmin}
                    value={quotationSettings.bankDetails?.accountHolder || ''}
                    onChange={(e) => setQuotationSettings({
                      ...quotationSettings,
                      bankDetails: { ...quotationSettings.bankDetails, accountHolder: e.target.value }
                    })}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold disabled:opacity-60"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">Account Number</label>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={quotationSettings.bankDetails?.accountNumber || ''}
                      onChange={(e) => setQuotationSettings({
                        ...quotationSettings,
                        bankDetails: { ...quotationSettings.bankDetails, accountNumber: e.target.value }
                      })}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block mb-1">IFSC Code</label>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={quotationSettings.bankDetails?.ifscCode || ''}
                      onChange={(e) => setQuotationSettings({
                        ...quotationSettings,
                        bankDetails: { ...quotationSettings.bankDetails, ifscCode: e.target.value }
                      })}
                      className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800 font-semibold disabled:opacity-60"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Terms & Conditions Ledger */}
          <div className="bg-white border border-steel-200 p-5 rounded-2xl shadow-sm space-y-4">
            <div className="border-b border-steel-100 pb-3 flex justify-between items-center shrink-0">
              <div>
                <h4 className="font-display font-extrabold text-xs text-steel-900 uppercase tracking-wider flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-brand-600" />
                  <span>Commercial Quotation Terms ledger</span>
                </h4>
                <p className="text-steel-400 text-[10px] mt-0.5">Commercial policies appended at the bottom section of each generated invoice.</p>
              </div>

              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    const newTerm = prompt("Enter new quotation term:");
                    if (newTerm && newTerm.trim()) {
                      setQuotationSettings({
                        ...quotationSettings,
                        termsAndConditions: [...(quotationSettings.termsAndConditions || []), newTerm.trim()]
                      });
                    }
                  }}
                  className="bg-brand-50 hover:bg-brand-100 text-brand-700 px-3 py-1.5 rounded-xl font-bold text-[10px] transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Term</span>
                </button>
              )}
            </div>

            <div className="space-y-1.5 max-h-[220px] overflow-y-auto">
              {(quotationSettings.termsAndConditions || []).map((term: string, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-2.5 bg-steel-50 border border-steel-150 rounded-xl text-xs font-semibold text-steel-750">
                  <span className="pr-4">{idx + 1}. {term}</span>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = (quotationSettings.termsAndConditions || []).filter((_: any, i: number) => i !== idx);
                        setQuotationSettings({ ...quotationSettings, termsAndConditions: filtered });
                      }}
                      className="text-steel-400 hover:text-rose-500 hover:bg-rose-50 p-1.5 rounded transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Document Branding Section */}
          <div className="bg-white border border-steel-200 p-5 rounded-2xl shadow-sm space-y-6">
            <div className="border-b border-steel-100 pb-3 flex justify-between items-center">
              <div>
                <h4 className="font-display font-extrabold text-xs text-steel-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-brand-600" />
                  <span>Document Branding & Digital Signatures Manager</span>
                </h4>
                <p className="text-steel-400 text-[10px] mt-0.5">
                  Upload raw transparent high-resolution PNG assets to brand all generated Quotations, RFQs, Catalogs, and Product Specification PDFs.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleGenerateSamplePdf}
                  className="bg-brand-50 hover:bg-brand-100 text-brand-700 px-3.5 py-1.5 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer border border-brand-200/50"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Generate Sample PDF</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Asset Uploaders (Grid of 4) */}
              <div className="lg:col-span-7 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Slots */}
                  {[
                    { key: 'letterhead', label: 'Company Letterhead (PNG)', desc: 'Standard banner drawn at the top margin of the first page (ideal ratio ~7.5:1, transparent background).' },
                    { key: 'signature', label: 'Digital Signature (PNG)', desc: 'Transparent official signature rendered over the authorized signatory line (ideal ratio ~2.5:1).' },
                    { key: 'stamp', label: 'Company Stamp/Seal (PNG)', desc: 'Official company verification seal placed as an overlapping stamp block (ideal square ratio).' },
                    { key: 'footer', label: 'Footer brand (PNG)', desc: 'Custom branding strip displayed across the bottom margin of every PDF page (ideal ratio ~20:1).' }
                  ].map(({ key, label, desc }) => {
                    const currentUrl = quotationSettings.branding?.[key];
                    const isUploading = isUploadingBranding[key];

                    return (
                      <div key={key} className="bg-steel-50 border border-steel-200/60 rounded-xl p-4 flex flex-col justify-between space-y-4">
                        <div>
                          <div className="flex justify-between items-start">
                            <span className="text-xs font-bold text-steel-800 tracking-tight">{label}</span>
                            {currentUrl ? (
                              <span className="bg-emerald-100 text-emerald-800 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                                Auto Saved
                              </span>
                            ) : (
                              <span className="bg-amber-100 text-amber-800 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                                Using Fallback
                              </span>
                            )}
                          </div>
                          <p className="text-steel-400 text-[10px] mt-1 leading-relaxed">
                            {desc}
                          </p>
                        </div>

                        {/* Preview Space */}
                        <div className="h-28 w-full rounded-lg bg-white border border-steel-200 relative overflow-hidden flex items-center justify-center bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:12px_12px]">
                          {isUploading ? (
                            <div className="text-center space-y-2">
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-brand-600 mx-auto"></div>
                              <span className="text-[10px] font-semibold text-steel-500 block">Uploading to Cloud...</span>
                            </div>
                          ) : currentUrl ? (
                            <div className="relative group w-full h-full p-2 flex items-center justify-center">
                              <img
                                src={currentUrl}
                                alt={label}
                                referrerPolicy="no-referrer"
                                className="max-w-full max-h-full object-contain drop-shadow-sm"
                              />
                            </div>
                          ) : (
                            <div className="text-center p-3">
                              <FileImage className="w-8 h-8 text-steel-300 mx-auto mb-1" />
                              <span className="text-[9px] font-bold text-steel-400 uppercase tracking-wider block">No Image Uploaded</span>
                            </div>
                          )}
                        </div>

                        {/* Uploader Input Controls */}
                        {isSuperAdmin ? (
                          <div className="flex gap-2">
                            <label className="flex-1 bg-white hover:bg-steel-100 text-steel-750 border border-steel-250 hover:border-steel-300 py-1.5 px-3 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-2xs">
                              <Upload className="w-3.5 h-3.5 text-steel-500" />
                              <span>{currentUrl ? 'Replace PNG' : 'Choose PNG'}</span>
                              <input
                                type="file"
                                accept="image/png"
                                disabled={isUploading}
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleUploadBranding(key as any, file);
                                }}
                              />
                            </label>
                            {currentUrl && (
                              <button
                                type="button"
                                disabled={isUploading}
                                onClick={() => handleDeleteBranding(key as any)}
                                className="bg-rose-50 hover:bg-rose-100 text-rose-600 p-2 rounded-lg transition-colors border border-rose-100 cursor-pointer"
                                title="Delete branding asset"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="text-center py-1 bg-amber-50 rounded border border-amber-100">
                            <span className="text-[9px] font-bold text-amber-700 uppercase tracking-wider">Locked (Admin Only)</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Live PDF Simulation Frame */}
              <div className="lg:col-span-5 flex flex-col h-full justify-between border-l border-steel-100 pl-0 lg:pl-6 space-y-4 min-h-[380px]">
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-steel-400 uppercase tracking-widest block">Live Rendering Workspace</span>
                  <h5 className="font-display font-extrabold text-xs text-steel-800">Dynamic PDF Live Simulator</h5>
                  <p className="text-steel-400 text-[10px] leading-relaxed">
                    View the high-fidelity render engine output. The sample contains your uploaded Letterhead, signature, stamps, footer brand and exact commercial conditions instantly.
                  </p>
                </div>

                {/* PDF Frame Simulator Container */}
                <div className="flex-1 bg-steel-100 rounded-xl border border-steel-200 overflow-hidden relative min-h-[300px] flex items-center justify-center">
                  {samplePdfUrl ? (
                    <iframe
                      src={samplePdfUrl}
                      className="w-full h-full min-h-[320px] rounded-xl border-none"
                      title="Branded PDF Live Simulator"
                    />
                  ) : (
                    <div className="text-center p-6 max-w-xs space-y-3">
                      <div className="w-12 h-12 bg-brand-50 border border-brand-100 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
                        <Eye className="w-5 h-5 text-brand-600 animate-pulse" />
                      </div>
                      <p className="text-xs font-bold text-steel-750">No Live Simulation Active</p>
                      <p className="text-[10px] text-steel-400 leading-relaxed">
                        Click the button below to generate and instantly load a high-fidelity mock quotation PDF preview.
                      </p>
                      <button
                        type="button"
                        onClick={handleGenerateSamplePdf}
                        className="bg-brand-600 hover:bg-brand-700 text-white font-extrabold px-4 py-2 rounded-xl text-[10px] uppercase tracking-wider transition-all cursor-pointer shadow-md inline-block"
                      >
                        Generate Live PDF Preview
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Sync Button */}
          {isSuperAdmin && (
            <div className="flex justify-between items-center p-4 bg-steel-50 rounded-2xl border border-steel-150 shrink-0">
              <span className="text-[10px] text-steel-400 font-bold uppercase">Configure letterheads and direct wire bank credits in real-time.</span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const response = await fetch('/api/site-data', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ type: 'quotationSettings', data: quotationSettings })
                    });
                    if (response.ok) {
                      setIsQuotationSaved(true);
                      setTimeout(() => setIsQuotationSaved(false), 3000);
                      alert("Successfully updated and synced corporate settings!");
                    } else {
                      alert("Failed to save corporate settings.");
                    }
                  } catch (err) {
                    console.error(err);
                    alert("Network error.");
                  }
                }}
                className="bg-brand-600 hover:bg-brand-700 text-white font-bold px-5 py-2 rounded-xl text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Save Corporate Settings</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 5. MODAL: LIVE PDF PREVIEW OVERLAY */}
      {previewQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-steel-200 w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-steel-900 text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h4 className="font-display font-black text-xs uppercase tracking-wider text-brand-400">Live Quotation Document</h4>
                <p className="text-[10px] text-steel-300 mt-0.5">
                  Reference: {previewQuote.quotationNumber} | Issued to {previewQuote.customerName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(previewQuote)}
                  className="bg-brand-600 hover:bg-brand-700 text-white font-bold px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewQuote(null)}
                  className="bg-steel-800 hover:bg-steel-700 text-steel-200 font-bold px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-wider cursor-pointer transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="flex-1 bg-steel-100 p-4">
              {previewPdfUrl ? (
                <iframe
                  src={previewPdfUrl}
                  className="w-full h-full rounded-xl border border-steel-200 shadow-sm"
                  title="Quotation Live PDF Preview"
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <span className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
