import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Building, User, Mail, Phone, FileText, Globe, CheckCircle, 
  MapPin, Plus, Trash2, ShieldCheck, ArrowRight, ArrowLeft, 
  Settings, Layers, Cpu, Database, Check, Calendar, Download, RefreshCw
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Product, Inquiry, RfqItem, QuotationSettings, QuotationTemplate } from '../types';
import { runCompleteQuotationFlow, createQuotationPdf } from '../lib/quotationEngine';
import { translateText } from '../data/translationEngine';

interface RfqSectionProps {
  products: Product[];
  onSubmitInquiry: (inq: Omit<Inquiry, 'id' | 'date' | 'status'>) => void;
  siteSettings: any;
  currentLanguage: string;
}

export default function RfqSection({ 
  products, 
  onSubmitInquiry, 
  siteSettings, 
  currentLanguage 
}: RfqSectionProps) {
  // Load settings and templates from our synced backend API on mount
  const [qSettings, setQSettings] = useState<QuotationSettings>({
    footerText: 'Thank you for choosing Dhiman Agro Tech Co. All mechanical parts carry a 1-year warranty.',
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
  });

  const [qTemplates, setQTemplates] = useState<QuotationTemplate[]>([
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
    }
  ]);

  useEffect(() => {
    async function fetchQuotationConfig() {
      try {
        const response = await fetch('/api/site-data');
        if (response.ok) {
          const data = await response.json();
          if (data.quotationSettings) setQSettings(data.quotationSettings);
          if (data.quotationTemplates && data.quotationTemplates.length > 0) {
            setQTemplates(data.quotationTemplates);
          }
        }
      } catch (err) {
        console.warn('Could not load custom quotation configs, using fallback settings.', err);
      }
    }
    fetchQuotationConfig();
  }, []);

  const activeTemplate = qTemplates.find(t => t.id === qSettings.activeTemplateId || t.isActive) || qTemplates[0];

  const t = (text: string) => translateText(text, currentLanguage, siteSettings?.customTranslations);

  // Active step: 'configure' | 'basket' | 'contact' | 'complete'
  const [step, setStep] = useState<'configure' | 'basket' | 'contact' | 'complete'>('configure');

  // Form State for Currently Configuring Machine
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [capacity, setCapacity] = useState<string>('');
  const [motorBrand, setMotorBrand] = useState<string>('Siemens Germany (Premium)');
  const [voltage, setVoltage] = useState<string>('Three-Phase 415V (Industrial)');
  const [automationLevel, setAutomationLevel] = useState<string>('Semi-Automatic');
  const [customSpecs, setCustomSpecs] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedAccessories, setSelectedAccessories] = useState<string[]>([]);

  // RFQ Basket state
  const [basket, setBasket] = useState<RfqItem[]>([]);

  // Corporate details state
  const [corporate, setCorporate] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    gstNumber: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    website: '',
    remarks: ''
  });

  const [validationError, setValidationError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [lastSubmittedId, setLastSubmittedId] = useState<string>('');
  const [lastGeneratedQuote, setLastGeneratedQuote] = useState<any>(null);

  const [dynamicSpecs, setDynamicSpecs] = useState<Record<string, string>>({});

  // Auto-fill capacity and dynamic specifications when selected product changes
  const currentProduct = products.find(p => p.id === selectedProductId);
  useEffect(() => {
    if (currentProduct) {
      const initialSpecs: Record<string, string> = {};
      if (Array.isArray(currentProduct.specifications) && currentProduct.specifications.length > 0) {
        currentProduct.specifications.forEach((spec: any) => {
          const isObj = spec && typeof spec === 'object' && 'name' in spec;
          const specName = isObj ? spec.name : String(spec);
          const specValues = isObj && Array.isArray(spec.values) ? spec.values : [];
          if (specValues.length > 0) {
            initialSpecs[specName] = specValues[0];
          } else if (specName.includes(':')) {
            const parts = specName.split(':');
            initialSpecs[parts[0].trim()] = parts[1].trim();
          } else {
            initialSpecs[specName] = '';
          }
        });
      }
      setDynamicSpecs(initialSpecs);

      if (Array.isArray(currentProduct.options) && currentProduct.options.length > 0) {
        setCapacity(currentProduct.options[0]);
      } else {
        setCapacity('Standard Capacity');
      }
      setSelectedAccessories([]);
    }
  }, [selectedProductId, currentProduct]);

  // Handle Add Machine to Basket
  const handleAddToBasket = () => {
    if (!selectedProductId || !currentProduct) return;

    const specKeys = Object.keys(dynamicSpecs);
    
    // Find capacity/model/belt/conveyor specification
    const capacityKey = specKeys.find(k => 
      k.toLowerCase().includes('capacity') || 
      k.toLowerCase().includes('belt') || 
      k.toLowerCase().includes('model') || 
      k.toLowerCase().includes('size') || 
      k.toLowerCase().includes('roller') || 
      k.toLowerCase().includes('conveyor')
    );
    const resolvedCapacity = capacityKey ? dynamicSpecs[capacityKey] : (capacity || 'Standard Capacity');

    // Find motor brand specification
    const motorKey = specKeys.find(k => k.toLowerCase().includes('motor') || k.toLowerCase().includes('brand') || k.toLowerCase().includes('engine'));
    const resolvedMotor = motorKey ? dynamicSpecs[motorKey] : motorBrand;

    // Find voltage specification
    const voltageKey = specKeys.find(k => k.toLowerCase().includes('voltage') || k.toLowerCase().includes('mains') || k.toLowerCase().includes('electric') || k.toLowerCase().includes('phase') || k.toLowerCase().includes('power') || k.toLowerCase().includes('supply'));
    const resolvedVoltage = voltageKey ? dynamicSpecs[voltageKey] : voltage;

    // Find automation level specification
    const automationKey = specKeys.find(k => k.toLowerCase().includes('automation') || k.toLowerCase().includes('control') || k.toLowerCase().includes('level'));
    const resolvedAutomation = automationKey ? dynamicSpecs[automationKey] : automationLevel;

    const newItem: RfqItem = {
      id: `rfq-item-${Date.now()}`,
      productId: selectedProductId,
      productName: currentProduct.name,
      capacity: resolvedCapacity,
      motorBrand: resolvedMotor,
      voltage: resolvedVoltage,
      automationLevel: resolvedAutomation,
      accessories: selectedAccessories,
      customSpecs: customSpecs.trim(),
      quantity: Math.max(1, quantity),
      dynamicSpecs: Object.keys(dynamicSpecs).length > 0 ? dynamicSpecs : undefined
    };

    setBasket(prev => [...prev, newItem]);
    
    // Reset configuration form state
    setCustomSpecs('');
    setQuantity(1);
    setSelectedAccessories([]);
    
    // Redirect to basket summary step
    setStep('basket');
  };

  const handleRemoveFromBasket = (id: string) => {
    setBasket(prev => prev.filter(item => item.id !== id));
  };

  const toggleAccessory = (acc: string) => {
    setSelectedAccessories(prev => 
      prev.includes(acc) ? prev.filter(item => item !== acc) : [...prev, acc]
    );
  };

  // Predefined lists for high accuracy configuration
  const motorBrands = [
    'Siemens Germany (Premium High-Efficiency)',
    'Crompton Greaves India (Heavy-Duty)',
    'ABB Switzerland (Advanced Automation Grade)',
    'Havells India (Commercial Grade)',
    'No Custom Motor (Bare Shaft Only)'
  ];

  const voltages = [
    'Three-Phase 415V (Standard Industrial)',
    'Three-Phase 380V (International Export Standard)',
    'Three-Phase 440V (Heavy Power Grid)',
    'Single-Phase 220V (Agricultural Rural Supply)'
  ];

  const automationLevels = [
    'Semi-Automatic (Manual Air-Damper & Deck Adjustment)',
    'Fully-Automatic (Touchscreen PLC Panel & Electric Actuators)',
    'Manual Control Desk (Analog Dials)'
  ];

  const accessoryOptions: Record<string, string[]> = {
    'seed-grader': [
      'Extra Sieve Screens Pack (Wheat & Mustard sizes)',
      'Cyclonic Dust Collector Unit',
      'Magnetic Separator Attachment',
      'High-Speed Bucket Elevator Feeder'
    ],
    'gravity-separator': [
      'Electrostatic Charge Plate Decks',
      'Telescopic Discharge Spouts',
      'Integrated Inverter/VFD controller',
      'Anti-Vibration Concrete Isolators'
    ],
    'apple-grader': [
      'Food-Grade Silicone Soft-Drop Slides',
      'Stainless Steel Wash & Blow-Dry Deck',
      'Automated Fruit Counter Counter',
      'Pneumatic Sorting Ejectors'
    ]
  };

  const getProductCategoryKey = (productName: string): string => {
    const lower = productName.toLowerCase();
    if (lower.includes('grader') && !lower.includes('apple')) return 'seed-grader';
    if (lower.includes('gravity') || lower.includes('separator')) return 'gravity-separator';
    if (lower.includes('apple') || lower.includes('fruit')) return 'apple-grader';
    return 'seed-grader';
  };

  const accessoriesForCurrent = currentProduct 
    ? (accessoryOptions[getProductCategoryKey(currentProduct.name)] || [
        'Custom Inlet Hopper extension',
        'Extra Mechanical Vibrating Springs',
        'Toughened Glass Inspection Doors'
      ])
    : [];

  // Generate branded corporate PDF
  const generateQuotationPdf = (rfqId: string) => {
    if (lastGeneratedQuote) {
      const doc = createQuotationPdf(lastGeneratedQuote, qSettings, products);
      doc.save(`Quotation_${lastGeneratedQuote.quotationNumber}.pdf`);
    } else {
      alert("No active quotation draft found to download. Please submit your RFQ first.");
    }
  };

  const generateQuotationPdfOldUnused = (rfqId: string) => {
    const branding = qSettings?.branding || {};
    const letterheadUrl = branding.letterhead || qSettings.letterheadUrl;
    const signatureUrl = branding.signature || qSettings.signatureUrl;
    const stampUrl = branding.stamp || qSettings.stampUrl;
    const footerUrl = branding.footer;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryColor = activeTemplate.primaryColor || '#0A2433';
    const secondaryColor = activeTemplate.secondaryColor || '#059669';

    // Helper: HEX to RGB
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

    // Document Dimensions
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;

    // Watermark Drawing
    const drawWatermark = () => {
      if (qSettings.watermarkUrl) {
        // Draw background watermark image
        try {
          doc.saveGraphicsState();
          doc.setGState(new (doc as any).GState({ opacity: 0.04 }));
          doc.addImage(qSettings.watermarkUrl, 'PNG', pageWidth / 2 - 50, pageHeight / 2 - 50, 100, 100);
          doc.restoreGraphicsState();
        } catch (e) {
          // Opacity watermark failed
        }
      } else {
        // Draw elegant circular text watermark
        doc.saveGraphicsState();
        doc.setTextColor(235, 240, 243);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(54);
        doc.text("DHIMAN AGRO", pageWidth / 2, pageHeight / 2, { align: 'center', angle: 45 });
        doc.setFontSize(24);
        doc.text("TECHNICAL QUOTATION", pageWidth / 2, pageHeight / 2 + 15, { align: 'center', angle: 45 });
        doc.restoreGraphicsState();
      }
    };

    // Draw background frames and headers
    const drawPageBorders = (pageNo: number, totalPages: number) => {
      // Background Accent Rect
      doc.setFillColor(252, 253, 254);
      doc.rect(0, 0, pageWidth, pageHeight, 'F');

      // Watermark
      drawWatermark();

      // Outer thin border
      doc.setDrawColor(220, 228, 232);
      doc.setLineWidth(0.3);
      doc.rect(margin - 2, margin - 2, pageWidth - 2 * margin + 4, pageHeight - 2 * margin + 4);

      // Letterhead drawing (if uploaded)
      if (letterheadUrl && pageNo === 1) {
        try {
          doc.addImage(letterheadUrl, 'PNG', margin, margin, pageWidth - 2 * margin, 25);
        } catch (e) {
          drawStandardLetterhead();
        }
      } else {
        drawStandardLetterhead();
      }

      // Footer text and page number
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.setDrawColor(220, 228, 232);
      doc.setLineWidth(0.3);
      doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
      
      const footerTxt = qSettings.footerText || "Dhiman Agro Tech Co. Ambala Cantt. Technical Document.";
      if (footerUrl) {
        try {
          doc.addImage(footerUrl, 'PNG', margin, pageHeight - 35, pageWidth - 2 * margin, 20);
        } catch (e) {
          doc.text(footerTxt, margin, pageHeight - 10);
        }
      } else {
        doc.text(footerTxt, margin, pageHeight - 10);
      }
      doc.text(`Page ${pageNo} of ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
    };

    const drawStandardLetterhead = () => {
      // Upper header strip
      doc.setFillColor(pRGB.r, pRGB.g, pRGB.b);
      doc.rect(margin, margin, pageWidth - 2 * margin, 4, 'F');

      // Corporate Brand
      doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.text("DHIMAN AGRO TECH CO.", margin + 2, margin + 14);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(sRGB.r, sRGB.g, sRGB.b);
      doc.text("ESTD. 2000 | AN ISO 9001:2015 CERTIFIED MANUFACTURING PLANT", margin + 2, margin + 18);

      // Contact Details right-aligned
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      const rightX = pageWidth - margin - 2;
      doc.text("Works: Segti Road, Ambala Cantt, Haryana, 133001, India", rightX, margin + 11, { align: 'right' });
      doc.text("Hotline: +91-98765-43210 | Email: contact@dhimanagrotech.com", rightX, margin + 15, { align: 'right' });
      doc.text("GSTIN: 06AAAAA0000A1Z1 | Web: www.dhimanagrotech.com", rightX, margin + 19, { align: 'right' });
    };

    // First page border & header
    drawPageBorders(1, 2);

    // Title
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, margin + 25, pageWidth - 2 * margin, 11, 'F');
    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text("TECHNICAL SPECIFICATIONS QUOTATION SHEET", pageWidth / 2, margin + 32, { align: 'center' });

    // Quotation Details
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const expStr = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const qNum = `DAC/RFQ/${new Date().getFullYear()}/${rfqId.replace('rfq-', '').slice(-4)}`;

    // Left block: Client details
    doc.setFont('helvetica', 'bold');
    doc.text("CLIENT / RFQ DETAILS:", margin + 2, margin + 42);
    doc.setFont('helvetica', 'normal');
    doc.text(`Name: ${corporate.name}`, margin + 2, margin + 47);
    doc.text(`Company: ${corporate.company || 'N/A'}`, margin + 2, margin + 51);
    doc.text(`GSTIN: ${corporate.gstNumber || 'N/A'}`, margin + 2, margin + 55);
    doc.text(`Contact: ${corporate.phone} | ${corporate.email}`, margin + 2, margin + 59);
    doc.text(`Address: ${corporate.address}, ${corporate.city}, ${corporate.state}, ${corporate.country}`, margin + 2, margin + 63);

    // Right block: Quotation details
    const rx = pageWidth - margin - 45;
    doc.setFont('helvetica', 'bold');
    doc.text("QUOTATION METRICS:", rx, margin + 42);
    doc.setFont('helvetica', 'normal');
    doc.text(`Doc Ref No: ${qNum}`, rx, margin + 47);
    doc.text(`Date of Issue: ${dateStr}`, rx, margin + 51);
    doc.text(`Validity Period: 30 Days (Until ${expStr})`, rx, margin + 55);
    doc.text(`Template Version: ${activeTemplate.version}`, rx, margin + 59);
    doc.text(`Status: Official / Verified`, rx, margin + 63);

    // Separation line
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.4);
    doc.line(margin, margin + 67, pageWidth - margin, margin + 67);

    // Render Machines configured
    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text("CONFIGURED POST-HARVEST MACHINERY TECHNICAL DESCRIPTION", margin + 2, margin + 74);

    let startY = margin + 78;

    basket.forEach((item, index) => {
      if (startY > pageHeight - 65) {
        // Add new page if space is low
        doc.addPage();
        drawPageBorders(2, 2);
        startY = margin + 28;
      }

      // Machine Card Header Bar
      doc.setFillColor(pRGB.r, pRGB.g, pRGB.b);
      doc.rect(margin, startY, pageWidth - 2 * margin, 7, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(`MACHINE ITEM #${index + 1}: ${item.productName.toUpperCase()} (Qty: ${item.quantity})`, margin + 3, startY + 5);

      // Specs details grid
      startY += 11;
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);

      // Draw two-column details list
      const cols = [
        { label: "Processing Model / Sizing Capacity:", val: item.capacity },
        { label: "Prime Motor Electric Brand:", val: item.motorBrand },
        { label: "Operational Mains Voltage:", val: item.voltage },
        { label: "Automation / Integration Level:", val: item.automationLevel },
      ];

      cols.forEach((col, idx) => {
        const cy = startY + idx * 5.5;
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(51, 65, 85);
        doc.text(col.label, margin + 3, cy);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(col.val, margin + 70, cy);
      });

      startY += 24;

      // Accessories
      if (item.accessories && item.accessories.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(51, 65, 85);
        doc.text("Standard Accessories & Spares Included:", margin + 3, startY);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        const accsStr = item.accessories.join(', ');
        const wrappedAccs = doc.splitTextToSize(accsStr, pageWidth - 2 * margin - 75);
        doc.text(wrappedAccs, margin + 70, startY);
        startY += wrappedAccs.length * 4.5 + 1;
      }

      // Custom Remarks
      if (item.customSpecs) {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(51, 65, 85);
        doc.text("Special Custom Fabrication Instructions:", margin + 3, startY);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        const wrappedCustom = doc.splitTextToSize(item.customSpecs, pageWidth - 2 * margin - 75);
        doc.text(wrappedCustom, margin + 70, startY);
        startY += wrappedCustom.length * 4.5 + 1;
      }

      startY += 4;
    });

    // Check if Terms and Conditions need to go to Page 2
    if (startY > pageHeight - 90) {
      doc.addPage();
      drawPageBorders(2, 2);
      startY = margin + 28;
    } else {
      // Update page border of second page just in case we stayed on page 1, but we assume 2 pages
      // Drawing separation for Terms
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(margin, startY, pageWidth - margin, startY);
      startY += 6;
    }

    // Terms and Conditions Section
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, startY, pageWidth - 2 * margin, 42, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.rect(margin, startY, pageWidth - 2 * margin, 42);

    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text("STANDARD INDUSTRIAL TERMS & CONDITIONS", margin + 4, startY + 6);

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);

    const terms = qSettings.termsAndConditions || [
      "1. Fabrication Advance: 40% along with the official purchase order to initiate materials assembly.",
      "2. Balance Payment: 60% balance payable and cleared prior to dispatch / release from Ambala works.",
      "3. Dispatch Lead Time: Estimated ex-works dispatch within 21 operating working days of advance receipt.",
      "4. Transport & Logistics: Loading carriage & ex-works transportation freight costs to be borne by buyer.",
      "5. Structural Warranty: 1-Year mechanical failure warranty (does not cover sieve meshes or consumables)."
    ];

    terms.forEach((term, idx) => {
      doc.text(term, margin + 4, startY + 12 + idx * 5);
    });

    // Bank account info below terms
    startY += 47;
    doc.setFillColor(239, 246, 255);
    doc.rect(margin, startY, (pageWidth - 2 * margin) / 2 - 2, 18, 'F');
    doc.setDrawColor(191, 219, 254);
    doc.setLineWidth(0.3);
    doc.rect(margin, startY, (pageWidth - 2 * margin) / 2 - 2, 18);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 58, 138);
    doc.text("BANK WIRE NEFT/RTGS DETAILS:", margin + 3, startY + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 41, 59);
    doc.text(`Bank: ${qSettings.bankDetails?.bankName || 'State Bank of India'}`, margin + 3, startY + 9);
    doc.text(`Holder: ${qSettings.bankDetails?.accountHolder || 'Dhiman Agro Tech Co.'}`, margin + 3, startY + 13);
    doc.text(`A/C: ${qSettings.bankDetails?.accountNumber || '39876543210'} | IFSC: ${qSettings.bankDetails?.ifscCode || 'SBIN0001234'}`, margin + 3, startY + 17);

    // Signature stamp block
    const sigX = pageWidth / 2 + 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    doc.text("FOR DHIMAN AGRO TECH CO.", sigX, startY + 4);

    // Draw Signature Image and Stamp Image if uploaded
    if (signatureUrl) {
      try {
        doc.addImage(signatureUrl, 'PNG', sigX + 2, startY + 5, 25, 10);
      } catch (e) {
        // Fallback handwritten signature
        doc.setFont('courier', 'italic');
        doc.setFontSize(10);
        doc.text("Amit Dhiman", sigX + 5, startY + 10);
      }
    } else {
      doc.setFont('courier', 'italic');
      doc.setFontSize(10);
      doc.text("Amit Dhiman", sigX + 5, startY + 10);
    }

    if (stampUrl) {
      try {
        doc.saveGraphicsState();
        doc.setGState(new (doc as any).GState({ opacity: 0.7 }));
        doc.addImage(stampUrl, 'PNG', sigX + 35, startY + 4, 14, 14);
        doc.restoreGraphicsState();
      } catch (e) {
        // Draw simulated round blue stamp
        doc.setDrawColor(37, 99, 235);
        doc.setLineWidth(0.4);
        doc.circle(sigX + 42, startY + 11, 6.5);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(4.5);
        doc.setTextColor(37, 99, 235);
        doc.text("DHIMAN AGRO", sigX + 42, startY + 10, { align: 'center' });
        doc.text("AMBALA CO.", sigX + 42, startY + 12, { align: 'center' });
      }
    } else {
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.4);
      doc.circle(sigX + 42, startY + 11, 6.5);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(4.5);
      doc.setTextColor(37, 99, 235);
      doc.text("DHIMAN AGRO", sigX + 42, startY + 10, { align: 'center' });
      doc.text("AMBALA CO.", sigX + 42, startY + 12, { align: 'center' });
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text("Authorized Technical Director", sigX, startY + 17);

    // Save PDF
    doc.save(`${corporate.company ? corporate.company.replace(/[^a-zA-Z0-9]/g, '_') : 'Dhiman_Agro'}_Quotation_${rfqId}.pdf`);
  };

  // Handle Form Submission & API logging
  const handleSubmitRfq = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    if (!corporate.name.trim()) {
      setValidationError('Please enter contact person name.');
      return;
    }
    if (!corporate.company.trim()) {
      setValidationError('Please enter corporate entity or business name.');
      return;
    }
    if (!corporate.phone.trim()) {
      setValidationError('Please provide a mobile contact number.');
      return;
    }
    if (!corporate.email.trim()) {
      setValidationError('Please enter a business communication email.');
      return;
    }

    setSubmitting(true);
    const rfqId = `rfq-${Date.now()}`;

    // Compile specification text summary
    const itemsDescription = basket.map((item, idx) => {
      return `Machine #${idx + 1}: ${item.productName} (Qty: ${item.quantity})
- Capacity: ${item.capacity}
- Motor: ${item.motorBrand}
- Voltage: ${item.voltage}
- Automation: ${item.automationLevel}
${item.accessories.length > 0 ? `- Accessories: ${item.accessories.join(', ')}` : ''}
${item.customSpecs ? `- Special Instructions: ${item.customSpecs}` : ''}`;
    }).join('\n\n');

    const combinedMessage = `--- MASTER ENTERPRISE MULTI-MACHINE RFQ DETAILED BILL ---\n\n${itemsDescription}\n\nRemarks: ${corporate.remarks || 'None'}`;

    try {
      const payload: Omit<Inquiry, 'id' | 'date' | 'status'> = {
        name: corporate.name,
        company: corporate.company,
        email: corporate.email,
        phone: corporate.phone,
        subject: `Enterprise RFQ: ${basket.length} Machinery Units`,
        message: combinedMessage,
        machineInterest: basket.map(b => b.productName).join(' + '),
        isQuoteRequest: true,
        // Custom fields we added to types.ts
        rfqItems: basket,
        companyGst: corporate.gstNumber,
        companyAddress: corporate.address,
        companyCity: corporate.city,
        companyState: corporate.state,
        companyPostalCode: corporate.postalCode,
        companyCountry: corporate.country,
        companyWebsite: corporate.website,
      } as any;

      // Submit to central handler (which syncs to state and triggers `/api/site-data` save)
      onSubmitInquiry(payload);

      // Generate local PDF instantly with active assets using our unified engine
      const fullAddress = `${corporate.address || ''} ${corporate.city || ''} ${corporate.state || ''} ${corporate.postalCode || ''} ${corporate.country || ''}`.trim();
      const generatedQuote = await runCompleteQuotationFlow({
        customerName: corporate.name,
        customerCompany: corporate.company,
        customerEmail: corporate.email,
        customerPhone: corporate.phone,
        customerAddress: fullAddress || 'India',
        customerGst: corporate.gstNumber,
        items: basket,
        templateType: 'Standard'
      });

      setLastSubmittedId(generatedQuote.quotationNumber || rfqId);
      setLastGeneratedQuote(generatedQuote);
      setSubmitting(false);
      setStep('complete');

      // Clear basket on success
      setBasket([]);
    } catch (err: any) {
      console.error(err);
      setSubmitting(false);
      setValidationError('Could not transmit RFQ packet. Please contact our Ambala desk directly.');
    }
  };

  return (
    <div id="rfq-system-container" className="pt-24 pb-16 bg-slate-950 text-slate-100 font-sans selection:bg-brand-500 selection:text-white min-h-[90vh]">
      <div className="max-w-6xl mx-auto px-6">
        
        {/* Portal Header */}
        <div className="mb-12 text-center md:text-left">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/35 text-xs text-brand-400 font-bold uppercase tracking-wider mb-3">
            <Layers className="w-3.5 h-3.5" />
            {t("Industrial RFQ Portal")}
          </span>
          <h1 className="font-display font-extrabold text-3xl md:text-4xl text-slate-100 tracking-tight leading-none">
            {t("Request an Enterprise Quotation")}
          </h1>
          <p className="text-slate-400 text-sm md:text-base mt-2 max-w-2xl font-light">
            {t("Configure technical parameters, select high-efficiency motors, voltages, and accessories for multi-machine agricultural operations.")}
          </p>
        </div>

        {/* Step Navigation Tabs */}
        <div className="grid grid-cols-4 gap-2 mb-10 max-w-4xl">
          {[
            { id: 'configure', label: `1. ${t("Configure Machine")}`, icon: Cpu },
            { id: 'basket', label: `2. ${t("Quotation Basket")} (${basket.length})`, icon: Database },
            { id: 'contact', label: `3. ${t("Corporate Details")}`, icon: Building },
            { id: 'complete', label: `4. ${t("Download Sheet")}`, icon: CheckCircle },
          ].map((item) => {
            const Icon = item.icon;
            const isCompleted = 
              (item.id === 'configure' && (step === 'basket' || step === 'contact' || step === 'complete')) ||
              (item.id === 'basket' && (step === 'contact' || step === 'complete')) ||
              (item.id === 'contact' && step === 'complete');
            const isActive = step === item.id;

            return (
              <button
                key={item.id}
                disabled={item.id === 'complete' && step !== 'complete'}
                onClick={() => {
                  if (item.id === 'configure') setStep('configure');
                  else if (item.id === 'basket' && basket.length > 0) setStep('basket');
                  else if (item.id === 'contact' && basket.length > 0) setStep('contact');
                }}
                className={`flex flex-col md:flex-row items-center gap-2 px-3 py-4 rounded-xl border text-center md:text-left transition-all ${
                  isActive 
                    ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-600/10'
                    : isCompleted
                      ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-400'
                      : 'bg-slate-900 border-slate-800/60 text-slate-400 hover:border-slate-700 hover:bg-slate-900/60'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${isActive ? 'bg-white/10' : 'bg-slate-800'}`}>
                  {isCompleted ? <Check className="w-4 h-4 text-emerald-400" /> : <Icon className="w-4 h-4" />}
                </div>
                <span className="text-[10px] md:text-xs font-bold tracking-wide uppercase leading-none md:mt-0 mt-1">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Step Content */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
          
          <AnimatePresence mode="wait">
            {step === 'configure' && (
              <motion.div
                key="configure"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8"
              >
                 {/* Configuration Left: Form parameters */}
                <div className="lg:col-span-7 space-y-6">
                  <h2 className="font-display font-extrabold text-lg text-slate-100 uppercase tracking-widest flex items-center gap-2">
                    <Settings className="w-5 h-5 text-brand-500 animate-spin-slow" />
                    {t("Machine Selection & Specs")}
                  </h2>

                  {/* Choose machine */}
                  <div className="space-y-2">
                    <label className="text-xs text-slate-400 uppercase tracking-widest font-bold">{t("Select Post-Harvest Machine")}</label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                    >
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.name} - {p.tagline}</option>
                      ))}
                    </select>
                  </div>

                  {/* Specification grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentProduct && Array.isArray(currentProduct.specifications) && currentProduct.specifications.length > 0 ? (
                      currentProduct.specifications.map((spec: any, idx: number) => {
                        const isObj = spec && typeof spec === 'object' && 'name' in spec;
                        const specName = isObj ? spec.name : String(spec);
                        const specValues = isObj && Array.isArray(spec.values) ? spec.values.filter((v: any) => v && String(v).trim()) : [];

                        return (
                          <div key={idx} className="space-y-2">
                            <label className="text-xs text-slate-400 uppercase tracking-widest font-bold">
                              {t(specName)}
                            </label>
                            {specValues.length > 0 ? (
                              <select
                                value={dynamicSpecs[specName] || ''}
                                onChange={(e) => setDynamicSpecs({ ...dynamicSpecs, [specName]: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                              >
                                {specValues.map((val: string, vIdx: number) => (
                                  <option key={vIdx} value={val}>{t(val)}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                placeholder={t("e.g. Siemens")}
                                value={dynamicSpecs[specName] !== undefined ? dynamicSpecs[specName] : ''}
                                onChange={(e) => setDynamicSpecs({ ...dynamicSpecs, [specName]: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                              />
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <>
                        {/* Model/Capacity */}
                        <div className="space-y-2">
                          <label className="text-xs text-slate-400 uppercase tracking-widest font-bold">{t("Capacity Model Option")}</label>
                          <select
                            value={capacity}
                            onChange={(e) => setCapacity(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                          >
                            {currentProduct && Array.isArray(currentProduct.options) && currentProduct.options.map(opt => (
                              <option key={opt} value={opt}>{t(opt)}</option>
                            ))}
                            <option value="Custom Special Capacity">{t("Custom Special Capacity")}</option>
                          </select>
                        </div>

                        {/* Operational Mains Voltage */}
                        <div className="space-y-2">
                          <label className="text-xs text-slate-400 uppercase tracking-widest font-bold">{t("Mains Electric Voltage")}</label>
                          <select
                            value={voltage}
                            onChange={(e) => setVoltage(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                          >
                            {voltages.map(v => (
                              <option key={v} value={v}>{t(v)}</option>
                            ))}
                          </select>
                        </div>

                        {/* Motor Brand */}
                        <div className="space-y-2">
                          <label className="text-xs text-slate-400 uppercase tracking-widest font-bold">{t("Electric Motor Brand")}</label>
                          <select
                            value={motorBrand}
                            onChange={(e) => setMotorBrand(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                          >
                            {motorBrands.map(m => (
                              <option key={m} value={m}>{t(m)}</option>
                            ))}
                          </select>
                        </div>

                        {/* Automation Level */}
                        <div className="space-y-2">
                          <label className="text-xs text-slate-400 uppercase tracking-widest font-bold">{t("Integration Automation Level")}</label>
                          <select
                            value={automationLevel}
                            onChange={(e) => setAutomationLevel(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                          >
                            {automationLevels.map(a => (
                              <option key={a} value={a}>{t(a)}</option>
                            ))}
                          </select>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Quantity */}
                  <div className="space-y-2 w-32">
                    <label className="text-xs text-slate-400 uppercase tracking-widest font-bold">{t("Quantity")}</label>
                    <input
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm text-center focus:outline-none focus:ring-1 focus:ring-brand-500 font-bold"
                    />
                  </div>

                  {/* Custom specs */}
                  <div className="space-y-2">
                    <label className="text-xs text-slate-400 uppercase tracking-widest font-bold">{t("Custom Fabrication Demands / Remarks")}</label>
                    <textarea
                      rows={2}
                      value={customSpecs}
                      onChange={(e) => setCustomSpecs(e.target.value)}
                      placeholder={t("e.g. Need extra long outfeed spouts, custom RAL color powder baking, or extra high inlet hoper...")}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                  </div>

                  {/* Add to quote Basket button */}
                  <button
                    onClick={handleAddToBasket}
                    className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-3.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <Plus className="w-5 h-5" />
                    {t("Add this Machine to Quotation Sheet")}
                  </button>
                </div>

                 {/* Configuration Right: Accessories / Summary Card */}
                <div className="lg:col-span-5 bg-slate-950 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
                  <div>
                    <h3 className="font-display font-extrabold text-sm text-slate-200 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <CheckCircle className="w-4.5 h-4.5 text-brand-500" />
                      {t("Optional Accessories Block")}
                    </h3>
                    
                    <p className="text-slate-400 text-xs font-light mb-4">
                      {t("Select optional accessories or high durability spare packs to bundle with this machinery order.")}
                    </p>

                    <div className="space-y-2">
                      {accessoriesForCurrent.map((acc) => {
                        const isSelected = selectedAccessories.includes(acc);
                        return (
                          <button
                            key={acc}
                            onClick={() => toggleAccessory(acc)}
                            className={`w-full text-left px-4 py-3 rounded-xl border text-xs flex items-center justify-between transition-all ${
                              isSelected 
                                ? 'bg-brand-500/10 border-brand-500 text-brand-400 font-bold'
                                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <span>{t(acc)}</span>
                            {isSelected ? (
                              <div className="w-4 h-4 bg-brand-500 text-white rounded-full flex items-center justify-center">
                                <Check className="w-3 h-3" />
                              </div>
                            ) : (
                              <div className="w-4 h-4 border border-slate-700 rounded-full" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selected product banner preview */}
                  {currentProduct && (
                    <div className="mt-8 pt-6 border-t border-slate-800 flex items-center gap-4">
                      <div className="w-16 h-16 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shrink-0">
                        <img 
                          src={currentProduct.imageUrl || '/src/assets/images/seed_grading_machine_1783438110120.jpg'} 
                          alt={currentProduct.name} 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-slate-100">{currentProduct.name}</h4>
                        <p className="text-[10px] text-brand-400 font-bold uppercase tracking-wider">{currentProduct.tagline}</p>
                        <p className="text-[10px] text-slate-500 font-mono mt-1">{t("Estimations: ex-works Ambala")}</p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

             {step === 'basket' && (
              <motion.div
                key="basket"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-extrabold text-lg text-slate-100 uppercase tracking-widest flex items-center gap-2">
                    <Database className="w-5 h-5 text-brand-500" />
                    {t("Quotation Sheet Assembly Basket")}
                  </h2>
                  <button
                    onClick={() => setStep('configure')}
                    className="flex items-center gap-1.5 text-xs text-brand-400 hover:text-brand-300 font-bold uppercase tracking-wider"
                  >
                    <Plus className="w-4 h-4" />
                    {t("Add Another Machine Type")}
                  </button>
                </div>

                {basket.length === 0 ? (
                  <div className="text-center py-16 bg-slate-950 border border-slate-800/80 rounded-2xl">
                    <Database className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                    <p className="text-slate-400 text-sm font-light">{t("Your quotation basket is currently empty.")}</p>
                    <button
                      onClick={() => setStep('configure')}
                      className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                    >
                      {t("Configure a Machine")}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {basket.map((item, idx) => (
                      <div key={item.id} className="bg-slate-950 border border-slate-800/60 p-5 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">{t("Machine Item")} #{idx + 1}</span>
                          <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                            {t(item.productName)}
                            <span className="px-2 py-0.5 rounded-md bg-brand-500/10 border border-brand-500/20 text-[10px] text-brand-400 font-bold">{t("Qty")}: {item.quantity}</span>
                          </h3>
                          
                          {/* Specs breakdown badges */}
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {item.dynamicSpecs ? (
                              Object.entries(item.dynamicSpecs as Record<string, string>).map(([name, val]) => (
                                <span key={name} className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-mono">
                                  {t(name)}: {t(String(val))}
                                </span>
                              ))
                            ) : (
                              <>
                                <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-mono">{t("Cap")}: {t(item.capacity)}</span>
                                <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-mono">{t("Motor")}: {t(item.motorBrand.split(' ')[0])}</span>
                                <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-mono">{t("Volts")}: {t(item.voltage.split(' ')[1] || item.voltage)}</span>
                                <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-mono">{t("Auto")}: {t(item.automationLevel.split(' ')[0])}</span>
                              </>
                            )}
                          </div>

                          {item.accessories.length > 0 && (
                            <p className="text-[11px] text-slate-400 font-light mt-2">
                              <strong className="text-slate-300">{t("Accessories")}:</strong> {item.accessories.map(acc => t(acc)).join(', ')}
                            </p>
                          )}

                          {item.customSpecs && (
                            <p className="text-[11px] text-brand-400 font-light mt-1">
                              <strong className="text-brand-500">{t("Fabrication requests")}:</strong> "{item.customSpecs}"
                            </p>
                          )}
                        </div>

                        <button
                          onClick={() => handleRemoveFromBasket(item.id)}
                          className="p-2 bg-slate-900 hover:bg-rose-950/20 text-slate-400 hover:text-rose-500 rounded-xl border border-slate-800 hover:border-rose-900/45 transition-colors self-end md:self-center"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    ))}

                    <div className="pt-6 border-t border-slate-800 flex justify-between items-center">
                      <span className="text-xs text-slate-500 font-light p-2">
                        {t("Prices will remain hidden. PDF quote will be calculated by the technical team based on customized options.")}
                      </span>
                      <button
                        onClick={() => setStep('contact')}
                        className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-1.5 shadow-md shadow-brand-600/10 cursor-pointer"
                      >
                        {t("Proceed to Contact Details")}
                        <ArrowRight className="w-4.5 h-4.5" />
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

             {step === 'contact' && (
              <motion.div
                key="contact"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center gap-2">
                  <Building className="w-5 h-5 text-brand-500" />
                  <h2 className="font-display font-extrabold text-lg text-slate-100 uppercase tracking-widest">
                    {t("Corporate Contact & Delivery Address")}
                  </h2>
                </div>

                <form onSubmit={handleSubmitRfq} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Name */}
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-500" /> {t("Full Name")}
                      </label>
                      <input
                        type="text"
                        required
                        value={corporate.name}
                        onChange={(e) => setCorporate({ ...corporate, name: e.target.value })}
                        placeholder={t("Gurpreet Singh")}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                      />
                    </div>

                    {/* Company */}
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold flex items-center gap-1">
                        <Building className="w-3 h-3 text-slate-500" /> {t("Corporate Entity / Business Name")}
                      </label>
                      <input
                        type="text"
                        required
                        value={corporate.company}
                        onChange={(e) => setCorporate({ ...corporate, company: e.target.value })}
                        placeholder={t("Malwa Seed Grading Plant Co.")}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                      />
                    </div>

                    {/* Email */}
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold flex items-center gap-1">
                        <Mail className="w-3 h-3 text-slate-500" /> {t("Business Email")}
                      </label>
                      <input
                        type="email"
                        required
                        value={corporate.email}
                        onChange={(e) => setCorporate({ ...corporate, email: e.target.value })}
                        placeholder={t("gurpreet@malwaseeds.com")}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                      />
                    </div>

                    {/* Phone */}
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-500" /> {t("Contact Mobile Number")}
                      </label>
                      <input
                        type="tel"
                        required
                        value={corporate.phone}
                        onChange={(e) => setCorporate({ ...corporate, phone: e.target.value })}
                        placeholder={t("+91-98765-43210")}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                      />
                    </div>

                    {/* GST */}
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold flex items-center gap-1">
                        {t("GST Number / GSTIN (Optional)")}
                      </label>
                      <input
                        type="text"
                        value={corporate.gstNumber}
                        onChange={(e) => setCorporate({ ...corporate, gstNumber: e.target.value })}
                        placeholder="03AAAAA0000A1Z1"
                        className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                      />
                    </div>

                    {/* Website */}
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold flex items-center gap-1">
                        <Globe className="w-3 h-3 text-slate-500" /> {t("Website URL (Optional)")}
                      </label>
                      <input
                        type="url"
                        value={corporate.website}
                        onChange={(e) => setCorporate({ ...corporate, website: e.target.value })}
                        placeholder="www.malwaseeds.com"
                        className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                      />
                    </div>
                  </div>

                  {/* Address Grid */}
                  <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-500" /> {t("Consignment Delivery / plant Installation Address")}
                    </span>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="md:col-span-2 space-y-1">
                        <label className="text-[9px] text-slate-500 uppercase tracking-widest">{t("Complete Street Address")}</label>
                        <input
                          type="text"
                          required
                          value={corporate.address}
                          onChange={(e) => setCorporate({ ...corporate, address: e.target.value })}
                          placeholder={t("Works Gate 4, GT Road Industrial Area")}
                          className="w-full bg-slate-900 border border-slate-800 text-slate-100 rounded-lg px-3 py-2 text-xs focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] text-slate-500 uppercase tracking-widest">{t("City")}</label>
                        <input
                          type="text"
                          required
                          value={corporate.city}
                          onChange={(e) => setCorporate({ ...corporate, city: e.target.value })}
                          placeholder={t("Moga")}
                          className="w-full bg-slate-900 border border-slate-800 text-slate-100 rounded-lg px-3 py-2 text-xs focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] text-slate-500 uppercase tracking-widest">{t("State / UT")}</label>
                        <input
                          type="text"
                          required
                          value={corporate.state}
                          onChange={(e) => setCorporate({ ...corporate, state: e.target.value })}
                          placeholder={t("Punjab")}
                          className="w-full bg-slate-900 border border-slate-800 text-slate-100 rounded-lg px-3 py-2 text-xs focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] text-slate-500 uppercase tracking-widest">{t("Postal Zip Code")}</label>
                        <input
                          type="text"
                          required
                          value={corporate.postalCode}
                          onChange={(e) => setCorporate({ ...corporate, postalCode: e.target.value })}
                          placeholder={t("142001")}
                          className="w-full bg-slate-900 border border-slate-800 text-slate-100 rounded-lg px-3 py-2 text-xs focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] text-slate-500 uppercase tracking-widest">{t("Country")}</label>
                        <input
                          type="text"
                          required
                          value={corporate.country}
                          onChange={(e) => setCorporate({ ...corporate, country: e.target.value })}
                          placeholder={t("India")}
                          className="w-full bg-slate-900 border border-slate-800 text-slate-100 rounded-lg px-3 py-2 text-xs focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">{t("General Remarks / Context")}</label>
                    <textarea
                      rows={2}
                      value={corporate.remarks}
                      onChange={(e) => setCorporate({ ...corporate, remarks: e.target.value })}
                      placeholder={t("e.g. Planning plant expansion in August, require early delivery dispatch estimates...")}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none"
                    />
                  </div>

                  {validationError && (
                    <div className="p-4 bg-rose-950/20 border border-rose-900/50 text-rose-400 rounded-xl text-xs font-medium flex items-center gap-2">
                      <span>{t(validationError)}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-4 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setStep('basket')}
                      className="flex items-center gap-1 px-4 py-2 text-slate-400 hover:text-slate-200 text-xs font-bold uppercase tracking-wider"
                    >
                      <ArrowLeft className="w-4 h-4" /> {t("Back to Basket")}
                    </button>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3.5 rounded-xl font-bold text-sm flex items-center gap-2 shadow-lg shadow-emerald-700/10 cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          {t("Transmitting RFQ Packet...")}
                        </>
                      ) : (
                        <>
                          <Download className="w-5 h-5" />
                          {t("Generate Branded PDF & Submit")}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

             {step === 'complete' && (
              <motion.div
                key="complete"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="text-center py-12 space-y-6"
              >
                <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-inner">
                  <Check className="w-8 h-8" />
                </div>

                <div className="space-y-2">
                  <h2 className="font-display font-extrabold text-2xl text-slate-100 tracking-tight">{t("RFQ Submitted Successfully!")}</h2>
                  <p className="text-slate-400 text-sm font-light max-w-lg mx-auto">
                    {t("Your detailed technical specification packet has been safely logged in our CRM. Amit Dhiman and Harsh Dhiman have received your alert.")}
                  </p>
                </div>

                <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl max-w-md mx-auto text-left space-y-3">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">{t("Logged Document Details")}</span>
                  <div className="flex justify-between text-xs font-mono text-slate-300">
                    <span>{t("Document ID:")}</span>
                    <span className="font-bold text-slate-100">{lastSubmittedId}</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono text-slate-300">
                    <span>{t("Business Account:")}</span>
                    <span className="font-bold text-slate-100">{corporate.company}</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono text-slate-300">
                    <span>{t("Contact Channel:")}</span>
                    <span className="font-bold text-slate-100">{corporate.phone}</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono text-slate-300">
                    <span>{t("Official Template:")}</span>
                    <span className="font-bold text-brand-400">{activeTemplate.name} (v{activeTemplate.version})</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-sm mx-auto pt-4">
                  <button
                    onClick={() => {
                      setBasket([]);
                      setStep('configure');
                    }}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold py-3 rounded-xl transition-all border border-slate-700/50 text-sm"
                  >
                    {t("Configure New Quote")}
                  </button>
                  <button
                    onClick={() => generateQuotationPdf(lastSubmittedId)}
                    className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 rounded-xl transition-all shadow-md shadow-brand-600/10 flex items-center justify-center gap-1.5 text-sm"
                  >
                    <Download className="w-4.5 h-4.5" />
                    {t("Download PDF Again")}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Secure padlock details strip */}
          <div className="mt-8 pt-4 border-t border-slate-800/40 flex items-center justify-center gap-1.5 text-[10px] text-slate-500 uppercase tracking-wider font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            {t("SECURE EX-WORKS AMBALA INDUSTRIAL ENCRYPTION SHIELD")}
          </div>
        </div>

      </div>
    </div>
  );
}
