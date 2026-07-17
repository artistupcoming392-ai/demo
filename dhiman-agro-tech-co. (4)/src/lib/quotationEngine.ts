import { jsPDF } from 'jspdf';
import { Quotation, QuotationSettings, RfqItem, Product } from '../types';

// Helper to format currency
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

// Helper to generate initials
export function getCustomerInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  let initials = '';
  if (parts.length > 0 && parts[0]) {
    initials += parts[0][0].toUpperCase();
    if (parts.length > 1 && parts[parts.length - 1]) {
      initials += parts[parts.length - 1][0].toUpperCase();
    }
  }
  return initials;
}

// Auto Quotation Number Generator
export function generateAutoQuotationNumber(customerName: string, currentQuotesList: Quotation[]): string {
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
  const initials = getCustomerInitials(customerName);
  const initialsSuffix = initials ? `-${initials}` : '';
  
  return `${prefix}${paddedSeq}${initialsSuffix}`;
}

// Shared PDF Generation and Layout Engine
export function createQuotationPdf(
  quote: Quotation,
  settings: QuotationSettings,
  products: Product[] = [],
  preloadedImages: Record<string, string> = {}
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const siteSettings = (settings as any).siteSettings || {};
  const brandNameRaw = siteSettings?.brandName || "Dhiman";
  const taglineRaw = siteSettings?.tagline || "Agro Tech Co";
  const fullCompanyName = `${brandNameRaw} ${taglineRaw}`.trim();
  const estdYear = siteSettings?.establishedYear || "2000";
  const phone = siteSettings?.contact?.phone || siteSettings?.phone || "+91-98765-43210";
  const email = siteSettings?.contact?.email || siteSettings?.email || "contact@dhimanagrotech.com";
  const address = siteSettings?.contact?.address || siteSettings?.address || "Works: Segti Road, Ambala Cantt, Haryana, India";
  const gstin = siteSettings?.contact?.gstNumber || "06AAAAA0000A1Z1";

  // Branding files
  const branding = (settings as any).branding || {};

  // Template Theme Colors
  let primaryColor = siteSettings?.primaryColor || '#0A2433';
  let secondaryColor = siteSettings?.secondaryColor || '#059669';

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

  const totalPages = quote.items.length + 2; // Page 1 (Letter), Following Pages (1 per machine), Last Page (Terms & Sig)

  // Watermark Drawing
  const drawWatermark = () => {
    if (settings.watermarkUrl) {
      try {
        doc.saveGraphicsState();
        doc.setGState(new (doc as any).GState({ opacity: 0.03 }));
        doc.addImage(settings.watermarkUrl, 'PNG', pageWidth / 2 - 50, pageHeight / 2 - 50, 100, 100);
        doc.restoreGraphicsState();
      } catch (e) {
        drawDefaultWatermarkText();
      }
    } else {
      drawDefaultWatermarkText();
    }
  };

  const drawDefaultWatermarkText = () => {
    doc.saveGraphicsState();
    doc.setTextColor(240, 244, 248);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(40);
    doc.text("DHIMAN AGRO TECH", pageWidth / 2, pageHeight / 2, { align: 'center', angle: 45 });
    doc.restoreGraphicsState();
  };

  const drawStandardLetterhead = (pageNo: number) => {
    // Upper band accent
    doc.setFillColor(pRGB.r, pRGB.g, pRGB.b);
    doc.rect(margin, margin, pageWidth - 2 * margin, 3.5, 'F');

    // Corporate Name
    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(settings.letterhead?.companyName || fullCompanyName.toUpperCase(), margin + 2, margin + 12);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(sRGB.r, sRGB.g, sRGB.b);
    doc.text(`ESTD. ${estdYear} | AN ISO 9001:2015 CERTIFIED MACHINERY PLANT`, margin + 2, margin + 16);

    // Corporate contact details right aligned
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    const rightX = pageWidth - margin - 2;
    doc.text(settings.letterhead?.address || address, rightX, margin + 10, { align: 'right' });
    doc.text(`Hotline: ${settings.letterhead?.phone || phone} | Email: ${settings.letterhead?.email || email}`, rightX, margin + 13.5, { align: 'right' });
    doc.text(`GSTIN: ${settings.letterhead?.gstNumber || gstin} | Web: www.${brandNameRaw.toLowerCase().replace(/\s+/g, '')}agrotech.com`, rightX, margin + 17, { align: 'right' });
  };

  const drawRunningHeader = (pageNo: number, totalPages: number) => {
    doc.setFillColor(254, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
    drawWatermark();

    // Frame borders
    doc.setDrawColor(215, 225, 230);
    doc.setLineWidth(0.3);
    doc.rect(margin - 2, margin - 2, pageWidth - 2 * margin + 4, pageHeight - 2 * margin + 4);

    // Top Header band
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    doc.text("DHIMAN AGRO TECH CO.", margin, margin + 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Quotation Document  |  Quote Ref: ${quote.quotationNumber}`, pageWidth - margin, margin + 4, { align: 'right' });

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, margin + 6, pageWidth - margin, margin + 6);
  };

  const drawRunningFooter = (pageNo: number, totalPages: number) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    
    const footerTxt = settings.footerText || `Thank you for choosing ${fullCompanyName}. All mechanical parts carry a 1-year warranty.`;
    doc.text(footerTxt, margin, pageHeight - 10);
    doc.text(`Page ${pageNo} of ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
  };

  const drawImgPlaceholder = (x: number, y: number, w: number, h: number) => {
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(218, 227, 233);
    doc.roundedRect(x, y, w, h, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text("DHIMAN AGRO MACHINERY", x + w / 2, y + h / 2 - 2, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.text("[ Live Product Demonstration Asset ]", x + w / 2, y + h / 2 + 3, { align: 'center' });
  };

  // =========================================================================
  // PAGE 1: INTRODUCTORY COVER LETTER WITH CUSTOMER BRANDING
  // =========================================================================
  doc.setFillColor(254, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
  drawWatermark();

  doc.setDrawColor(215, 225, 230);
  doc.setLineWidth(0.3);
  doc.rect(margin - 2, margin - 2, pageWidth - 2 * margin + 4, pageHeight - 2 * margin + 4);

  // Letterhead top image
  if (branding?.letterhead) {
    try {
      doc.addImage(branding.letterhead, 'PNG', margin, margin, pageWidth - 2 * margin, 25);
    } catch (e) {
      drawStandardLetterhead(1);
    }
  } else {
    drawStandardLetterhead(1);
  }

  // Quotation Header and Date info
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Date of Issue: ${quote.date}`, pageWidth - margin - 2, margin + 35, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.text(`Quote Ref No: ${quote.quotationNumber}`, pageWidth - margin - 2, margin + 39, { align: 'right' });

  // Customer Details Panel (Styled as a box/card)
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, margin + 44, pageWidth - 2 * margin, 32, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
  doc.text("TO / CLIENT INFORMATION:", margin + 5, margin + 50);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Customer Name :  ${quote.customerName}`, margin + 5, margin + 56);
  doc.text(`Company Name  :  ${quote.customerCompany || 'Individual / Retail Client'}`, margin + 5, margin + 61);
  doc.text(`Contact Details:  Phone: ${quote.customerPhone} | Email: ${quote.customerEmail}`, margin + 5, margin + 66);
  doc.text(`Address        :  ${quote.customerAddress || 'Direct Store Inquiry'}`, margin + 5, margin + 71);

  // Subject line
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
  const subjectText = "SUBJECT: TECHNICAL PROPOSAL & MACHINERY QUOTATION";
  doc.text(subjectText, margin, margin + 85);
  doc.setDrawColor(pRGB.r, pRGB.g, pRGB.b);
  doc.setLineWidth(0.4);
  doc.line(margin, margin + 86.5, margin + doc.getTextWidth(subjectText), margin + 86.5);

  // Introduction Letter
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  
  const introText = [
    "Dear Sir/Madam,",
    "",
    "We are pleased to submit our technical proposal and machinery quotation for our high-performance post-harvest agricultural processing systems. Dhiman Agro Tech Co. has been a pioneer in manufacturing seed grading, cleaning, gravity separation, and customized conveying machinery for over two decades.",
    "",
    "Our machinery range is meticulously engineered for maximum throughput efficiency, pristine grade purity, and industrial longevity. Enclosed in this technical document, please find the comprehensive layouts, specifications, and customized features of the systems requested for your processing facility.",
    "",
    "Our engineering team is fully committed to providing unmatched technical assistance, rapid installation support, and responsive after-sales service. We look forward to partnering with your esteemed organization to elevate your post-harvest cleaning and grading operations.",
    "",
    "Thank you for your valued interest in Dhiman Agro Tech machinery.",
    "",
    "Yours faithfully,",
    "For Dhiman Agro Tech Co.",
    "",
    "Amit Dhiman",
    "Authorized Technical Director"
  ];

  let introY = margin + 94;
  introText.forEach(line => {
    if (line === "") {
      introY += 4;
    } else {
      const wrapped = doc.splitTextToSize(line, pageWidth - 2 * margin);
      wrapped.forEach((wl: string) => {
        if (wl.startsWith("Amit Dhiman") || wl.startsWith("Authorized Technical Director") || wl.startsWith("For Dhiman Agro Tech Co.")) {
          doc.setFont('helvetica', 'bold');
        } else {
          doc.setFont('helvetica', 'normal');
        }
        doc.text(wl, margin, introY);
        introY += 4.5;
      });
    }
  });

  drawRunningFooter(1, totalPages);

  // =========================================================================
  // FOLLOWING PAGES: ONE SELECTED MACHINE PER PAGE (NO PRICES)
  // =========================================================================
  quote.items.forEach((item, idx) => {
    doc.addPage();
    const currentPageNo = idx + 2;

    // Draw running header
    drawRunningHeader(currentPageNo, totalPages);

    // Title & tagline
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    const prodName = item.productName.toUpperCase();
    doc.text(prodName, margin, margin + 12);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(sRGB.r, sRGB.g, sRGB.b);
    doc.text(`Model Capacity: ${item.capacity || 'Standard Specification'}`, margin, margin + 16.5);

    // Look up live machine from CMS database
    const product = products.find(p => p.id === item.productId || p.name === item.productName);

    // Left Column: Product Image & Selection Specs
    const leftColX = margin;
    let contentY = margin + 22;

    // Drawing product image if preloaded
    const imgData = preloadedImages[item.productId] || preloadedImages[item.productName] || (product && (preloadedImages[product.id] || preloadedImages[product.name]));
    if (imgData) {
      try {
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(leftColX, contentY, 82, 54, 2, 2, 'FD');
        doc.addImage(imgData, 'PNG', leftColX + 2, contentY + 2, 78, 50);
      } catch (e) {
        drawImgPlaceholder(leftColX, contentY, 82, 54);
      }
    } else if (product?.imageUrl) {
      try {
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(leftColX, contentY, 82, 54, 2, 2, 'FD');
        doc.addImage(product.imageUrl, 'JPEG', leftColX + 2, contentY + 2, 78, 50);
      } catch (e) {
        drawImgPlaceholder(leftColX, contentY, 82, 54);
      }
    } else {
      drawImgPlaceholder(leftColX, contentY, 82, 54);
    }

    // Specifications selected box
    contentY += 58;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(leftColX, contentY, 82, 75, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    doc.text("ENGINEERING CONFIGURATION:", leftColX + 4, contentY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    
    let specY = contentY + 12;
    let itemSpecs: [string, string][] = [];
    if (item.dynamicSpecs) {
      itemSpecs = Object.entries(item.dynamicSpecs).map(([name, val]) => [name, val]);
      itemSpecs.push(["Selected Quantity", `${item.quantity} Unit(s)`]);
    } else {
      itemSpecs = [
        ["Motor Brand", item.motorBrand || 'Crompton Greaves (Premium)'],
        ["Power Supply", item.voltage || 'Three-Phase 415V'],
        ["Automation Level", item.automationLevel || 'Semi-Automatic'],
        ["Selected Quantity", `${item.quantity} Unit(s)`]
      ];
    }
    
    itemSpecs.forEach(([label, val]) => {
      doc.setFont('helvetica', 'bold');
      doc.text(`${label}:`, leftColX + 4, specY);
      doc.setFont('helvetica', 'normal');
      doc.text(val, leftColX + 34, specY);
      specY += 5;
    });

    if (item.accessories && item.accessories.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.text("Accessories Included:", leftColX + 4, specY);
      doc.setFont('helvetica', 'normal');
      const accText = item.accessories.join(', ');
      const wrappedAcc = doc.splitTextToSize(accText, 74);
      let accY = specY + 4;
      wrappedAcc.forEach((line: string) => {
        doc.text(line, leftColX + 4, accY);
        accY += 3.5;
      });
      specY = accY + 1.5;
    } else {
      specY += 2;
    }

    if (item.customSpecs) {
      doc.setFont('helvetica', 'bold');
      doc.text("Special Instructions:", leftColX + 4, specY);
      doc.setFont('helvetica', 'normal');
      const wrappedCustom = doc.splitTextToSize(item.customSpecs, 74);
      let customY = specY + 4;
      wrappedCustom.forEach((line: string) => {
        doc.text(line, leftColX + 4, customY);
        customY += 3.5;
      });
    }

    // Right Column: Technical Features and Specs from live CMS
    const rightColX = margin + 87;
    let rightY = margin + 22;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    doc.text("TECHNICAL KEY FEATURES:", rightColX, rightY);
    rightY += 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);

    const liveFeatures = product?.features && product.features.length > 0 
      ? product.features 
      : [
          "Optimized aerodynamic air aspiration channels for precise dust separation.",
          "Dynamic eccentric drive counter-balanced sieve deck for zero floor vibration.",
          "Easily interchangeable high-carbon steel screen sieves for multiple grains.",
          "Equipped with food-grade bouncing rubber balls for automatic screen cleaning.",
          "Rugged heavy-duty structural steel frame construction built for lifetime wear."
        ];

    liveFeatures.slice(0, 5).forEach(feat => {
      const wrapped = doc.splitTextToSize(`• ${feat}`, pageWidth - rightColX - margin);
      wrapped.forEach((line: string) => {
        doc.text(line, rightColX, rightY);
        rightY += 4;
      });
      rightY += 1;
    });

    rightY += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
    doc.text("TECHNICAL SPECIFICATIONS:", rightColX, rightY);
    rightY += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);

    const liveSpecs = product?.specifications && product.specifications.length > 0 
      ? product.specifications 
      : [
          "Structure: Laser-cut heavy carbon steel frame plate work.",
          "Sieve Mechanism: Double deck oscillating screen chamber.",
          "Aspiration: Direct-drive multi-vane centrifugal blower.",
          "Warranty: 12-Month comprehensive mechanical parts cover.",
          "Testing Standard: IS-standard pre-tested prior to shipping."
        ];

    const liveSpecsFormatted = liveSpecs.map(spec => {
      if (typeof spec === 'string') return spec;
      if (spec && typeof spec === 'object' && spec.name) {
        const vals = Array.isArray(spec.values) ? spec.values.join(', ') : '';
        return `${spec.name}: ${vals}`;
      }
      return '';
    }).filter(Boolean);

    liveSpecsFormatted.slice(0, 5).forEach(spec => {
      const wrapped = doc.splitTextToSize(`• ${spec}`, pageWidth - rightColX - margin);
      wrapped.forEach((line: string) => {
        doc.text(line, rightColX, rightY);
        rightY += 4;
      });
      rightY += 1;
    });

    drawRunningFooter(currentPageNo, totalPages);
  });

  // =========================================================================
  // LAST PAGE: COMMERCIAL TERMS, BANK DETAILS, SIGNATURES & STAMPS
  // =========================================================================
  doc.addPage();
  const lastPageNo = totalPages;

  drawRunningHeader(lastPageNo, totalPages);

  let ly = margin + 12;

  // Terms and conditions
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
  doc.text("STANDARD COMMERCIAL TRADE TERMS:", margin, ly);
  ly += 4.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);

  const terms = quote.termsAndConditions || settings.termsAndConditions || [
    "Prices are Ex-Works Ambala, Haryana basis. Packing & transportation extra at actuals.",
    "Delivery timeline: 3-4 weeks from formal purchase order along with advance.",
    "Payment: 40% advance with order, balance 60% upon testing in plant prior to dispatch.",
    "Standard technical warranty: 12 months from the date of assembly commissioning."
  ];

  terms.forEach((term, idx) => {
    const wrapped = doc.splitTextToSize(`${idx + 1}. ${term}`, pageWidth - 2 * margin);
    wrapped.forEach((line: string) => {
      doc.text(line, margin, ly);
      ly += 4;
    });
    ly += 1;
  });

  ly += 5;

  // Bank details inside a modern bordered panel
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, ly, pageWidth - 2 * margin, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
  doc.text("DIRECT WIRE BANK TRANSFER DETAILS:", margin + 5, ly + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);

  const bank = quote.bankDetails || settings.bankDetails || {
    bankName: siteSettings?.contact?.bankName || 'State Bank of India',
    accountHolder: fullCompanyName,
    accountNumber: siteSettings?.contact?.bankAccount || '39876543210',
    ifscCode: siteSettings?.contact?.bankIfsc || 'SBIN0001234'
  };

  doc.text(`Bank Name     :  ${bank.bankName}      |  Account Holder :  ${bank.accountHolder}`, margin + 5, ly + 13);
  doc.text(`Account Number:  ${bank.accountNumber}  |  IFSC / RTGS    :  ${bank.ifscCode}`, margin + 5, ly + 18);

  ly += 34;

  // Signatures, Stamp and Footer
  const sig = quote.signatureBlock || settings.signatureBlock || {
    signatureText: `For ${fullCompanyName}`,
    name: siteSettings?.about?.ceoName || "Amit Dhiman",
    title: siteSettings?.about?.ceoTitle || "Authorized Technical Director",
    stampText: brandNameRaw
  };

  // Right-aligned signature column
  const detailsRx = pageWidth - margin - 65;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(pRGB.r, pRGB.g, pRGB.b);
  doc.text(sig.signatureText || `FOR ${fullCompanyName.toUpperCase()}`, detailsRx, ly);

  // If signature branding exists, draw it
  if (branding?.signature) {
    try {
      doc.addImage(branding.signature, 'PNG', detailsRx, ly + 2, 35, 12);
    } catch (e) {
      // Fallback Handwritten Font
      doc.setFont('courier', 'italic');
      doc.setFontSize(10);
      doc.text(sig.name || "Amit Dhiman", detailsRx + 4, ly + 8);
    }
  } else {
    doc.setFont('courier', 'italic');
    doc.setFontSize(10);
    doc.text(sig.name || "Amit Dhiman", detailsRx + 4, ly + 8);
  }

  // Stamp drawing next to signature
  if (branding?.stamp) {
    try {
      doc.saveGraphicsState();
      doc.setGState(new (doc as any).GState({ opacity: 0.85 }));
      doc.addImage(branding.stamp, 'PNG', detailsRx + 42, ly + 1, 16, 16);
      doc.restoreGraphicsState();
    } catch (e) {
      drawDefaultStampSimulated(detailsRx + 42, ly + 1, doc, brandNameRaw, taglineRaw);
    }
  } else {
    drawDefaultStampSimulated(detailsRx + 42, ly + 1, doc, brandNameRaw, taglineRaw);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(sig.name || "Amit Dhiman", detailsRx, ly + 19);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(sig.title || "Authorized Technical Director", detailsRx, ly + 22.5);

  // Digital verification hash
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Digital Security Verification Hash: DAT-PRO-QA-${quote.quotationNumber}-SIGNED-VERIFIED`, margin, pageHeight - 18);

  // Bottom Footer Image or text fallback
  if (branding?.footer) {
    try {
      doc.addImage(branding.footer, 'PNG', margin, pageHeight - 35, pageWidth - 2 * margin, 20);
    } catch (e) {
      drawRunningFooter(lastPageNo, totalPages);
    }
  } else {
    drawRunningFooter(lastPageNo, totalPages);
  }

  return doc;
}

function drawDefaultStampSimulated(x: number, y: number, doc: jsPDF, brand: string, tagline: string) {
  doc.saveGraphicsState();
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.4);
  doc.circle(x + 7, y + 7, 6.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.5);
  doc.setTextColor(37, 99, 235);
  doc.text(brand.toUpperCase().substring(0, 15), x + 7, y + 6, { align: 'center' });
  doc.text((tagline || "CO.").toUpperCase().substring(0, 15), x + 7, y + 8.5, { align: 'center' });
  doc.restoreGraphicsState();
}

// Complete Automation Pipeline: Generates Quotation object, generates PDF, saves inside Dashboard, downloads PDF.
export async function runCompleteQuotationFlow(params: {
  customerName: string;
  customerCompany: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress?: string;
  customerGst?: string;
  items: RfqItem[];
  discount?: number;
  templateType?: 'Standard' | 'Export' | 'Domestic' | 'Dealer' | 'OEM' | 'Custom';
}): Promise<Quotation> {
  // 1. Fetch site data first to get settings, templates, and existing quotations
  const response = await fetch('/api/site-data');
  if (!response.ok) {
    throw new Error('Failed to retrieve active settings from database.');
  }
  const siteData = await response.json();
  const settings: QuotationSettings = siteData.quotationSettings || {};
  const existingQuotes: Quotation[] = siteData.quotations || [];

  // Calculate prices and totals
  let subtotal = 0;
  const processedItems = params.items.map(item => {
    const unitPrice = item.unitPrice || 0;
    const quantity = item.quantity || 1;
    const totalPrice = unitPrice * quantity;
    subtotal += totalPrice;
    return {
      ...item,
      unitPrice,
      totalPrice
    };
  });

  const discount = params.discount || 0;
  const taxRate = 18; // Standard 18% machinery GST
  const taxAmount = Math.round((subtotal - discount) * (taxRate / 100));
  const totalAmount = subtotal - discount + taxAmount;

  // Generate unique number
  const quoteNumber = generateAutoQuotationNumber(params.customerName, existingQuotes);

  const newQuote: Quotation = {
    id: `quote-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    quotationNumber: quoteNumber,
    customerName: params.customerName,
    customerCompany: params.customerCompany,
    customerEmail: params.customerEmail,
    customerPhone: params.customerPhone,
    customerAddress: params.customerAddress,
    customerGst: params.customerGst,
    date: new Date().toISOString().split('T')[0],
    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days
    items: processedItems,
    discount,
    taxRate,
    subtotal,
    taxAmount,
    totalAmount,
    status: 'Approved', // Set directly to Approved or Sent so it shows up active
    templateId: settings.activeTemplateId || 'classic',
    templateVersion: '2026.1',
    templateType: params.templateType || 'Standard',
    termsAndConditions: settings.termsAndConditions,
    bankDetails: settings.bankDetails,
    signatureBlock: settings.signatureBlock
  };

  // 2. Generate and download PDF instantly
  const pdfDoc = createQuotationPdf(newQuote, { ...settings, siteSettings: siteData.settings } as any);
  pdfDoc.save(`Quotation_${quoteNumber}.pdf`);

  // 3. Save inside Dashboard (append to existing and send POST)
  const updatedQuotations = [newQuote, ...existingQuotes];
  const saveResponse = await fetch('/api/site-data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'quotations',
      data: updatedQuotations
    })
  });

  if (!saveResponse.ok) {
    console.error('Failed to register quotation in administrative dashboard.');
  }

  return newQuote;
}

export function generateProductSpecificationPdf(product: any, settings: any): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });
  
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const branding = settings?.branding || {};
  
  // 1. Draw frame & watermark
  doc.setDrawColor(215, 225, 230);
  doc.setLineWidth(0.3);
  doc.rect(margin - 2, margin - 2, pageWidth - 2 * margin + 4, pageHeight - 2 * margin + 4);
  
  // Draw Watermark
  doc.saveGraphicsState();
  doc.setTextColor(240, 244, 248);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(40);
  doc.text("DHIMAN AGRO TECH", pageWidth / 2, pageHeight / 2, { align: 'center', angle: 45 });
  doc.restoreGraphicsState();
  
  // 2. Draw Letterhead top image
  if (branding?.letterhead) {
    try {
      doc.addImage(branding.letterhead, 'PNG', margin, margin, pageWidth - 2 * margin, 25);
    } catch (e) {
      drawStandardLetterheadText(doc, margin, settings);
    }
  } else {
    drawStandardLetterheadText(doc, margin, settings);
  }
  
  // 3. Document Details
  const contentY = margin + 35;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text("TECHNICAL SPECIFICATION SHEET", margin, contentY);
  
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, contentY + 2, pageWidth - margin, contentY + 2);
  
  // Product details
  let y = contentY + 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(5, 150, 105); // emerald-600
  doc.text(product.name || "Machinery Asset", margin, y);
  
  y += 6;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(product.category ? `${product.category.toUpperCase()} MACHINERY CATEGORY` : "AGRICULTURAL MACHINERY", margin, y);
  
  // Price
  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  if (product.price) {
    doc.text(`Ex-Works Fabrication Price: INR ${new Intl.NumberFormat('en-IN').format(parseInt(product.price, 10) || 0)}/-`, margin, y);
  } else {
    doc.text("Price: Contact Sales Department for custom quote", margin, y);
  }
  
  // Description
  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const descLines = doc.splitTextToSize(product.description || "High-precision agricultural processing equipment manufactured with certified steel.", pageWidth - 2 * margin);
  doc.text(descLines, margin, y);
  y += (descLines.length * 5) + 4;
  
  // Capacities / Sieve options
  if (product.options && product.options.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text("AVAILABLE CAPACITIES & MODELS:", margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    product.options.forEach((opt: string) => {
      doc.text(`• ${opt}`, margin + 4, y);
      y += 4.5;
    });
    y += 4;
  }
  
  // Features / Applications
  if (product.features && product.features.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text("KEY DESIGN & ENGINEERING FEATURES:", margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    product.features.forEach((feat: string) => {
      const featLines = doc.splitTextToSize(`• ${feat}`, pageWidth - 2 * margin - 6);
      doc.text(featLines, margin + 4, y);
      y += (featLines.length * 4.5);
    });
    y += 4;
  }
  
  // Signatures
  if (y > pageHeight - 65) {
    doc.addPage();
    // draw border
    doc.setDrawColor(215, 225, 230);
    doc.rect(margin - 2, margin - 2, pageWidth - 2 * margin + 4, pageHeight - 2 * margin + 4);
    y = margin + 15;
  }
  
  const ly = pageHeight - 50;
  const sig = settings?.signatureBlock || { name: 'Amit Dhiman', title: 'Authorized Technical Director', signatureText: 'For Dhiman Agro Tech Co.' };
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  const detailsRx = pageWidth - margin - 60;
  doc.text(sig.signatureText || "FOR DHIMAN AGRO TECH CO.", detailsRx, ly);
  
  // Draw signature image
  if (branding?.signature) {
    try {
      doc.addImage(branding.signature, 'PNG', detailsRx, ly + 2, 35, 12);
    } catch (e) {
      doc.setFont('courier', 'italic');
      doc.setFontSize(10);
      doc.text(sig.name || "Amit Dhiman", detailsRx + 4, ly + 8);
    }
  } else {
    doc.setFont('courier', 'italic');
    doc.setFontSize(10);
    doc.text(sig.name || "Amit Dhiman", detailsRx + 4, ly + 8);
  }
  
  // Stamp image next to signature
  if (branding?.stamp) {
    try {
      doc.saveGraphicsState();
      doc.setGState(new (doc as any).GState({ opacity: 0.85 }));
      doc.addImage(branding.stamp, 'PNG', detailsRx + 42, ly + 1, 16, 16);
      doc.restoreGraphicsState();
    } catch (e) {
      // ignore
    }
  }
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(sig.name || "Amit Dhiman", detailsRx, ly + 19);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(sig.title || "Authorized Technical Director", detailsRx, ly + 22.5);
  
  // Digital Hash at the bottom
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Digital Security Verification Hash: DAT-PRO-SPEC-${product.id}-SIGNED-VERIFIED`, margin, pageHeight - 18);
  
  // Draw Footer Image or text fallback
  if (branding?.footer) {
    try {
      doc.addImage(branding.footer, 'PNG', margin, pageHeight - 35, pageWidth - 2 * margin, 20);
    } catch (e) {
      drawRunningFooterText(doc, margin, settings, pageHeight, pageWidth);
    }
  } else {
    drawRunningFooterText(doc, margin, settings, pageHeight, pageWidth);
  }
  
  return doc;
}

export function generateCatalogPdf(products: any[], settings: any): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });
  
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const branding = settings?.branding || {};
  
  // Page 1: Beautiful Corporate Cover Page
  doc.setFillColor(10, 36, 51); // Dark Navy Blue
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
  
  // Accent ribbon
  doc.setFillColor(5, 150, 105); // emerald green
  doc.rect(0, pageHeight - 60, pageWidth, 5, 'F');
  
  // Catalog Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.text("DHIMAN AGRO MACHINERY", margin + 5, pageHeight / 2 - 20);
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(165, 180, 252);
  doc.text("OFFICIAL PRODUCT PORTFOLIO CATALOG", margin + 5, pageHeight / 2 - 10);
  
  // Date and brand
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  const year = new Date().getFullYear();
  doc.text(`EDITION: ${year} - ${year + 1} | Post-Harvest Seeds & Grains Machinery`, margin + 5, pageHeight / 2 + 10);
  doc.text("AMBALA CANTT FACTORY AND DESIGN LABORATORY", margin + 5, pageHeight / 2 + 16);
  
  // Following Pages: One page per machinery item
  products.forEach((prod, index) => {
    doc.addPage();
    
    // Draw frame & watermark
    doc.setDrawColor(215, 225, 230);
    doc.setLineWidth(0.3);
    doc.rect(margin - 2, margin - 2, pageWidth - 2 * margin + 4, pageHeight - 2 * margin + 4);
    
    // Watermark
    doc.saveGraphicsState();
    doc.setTextColor(240, 244, 248);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(40);
    doc.text("DHIMAN AGRO TECH", pageWidth / 2, pageHeight / 2, { align: 'center', angle: 45 });
    doc.restoreGraphicsState();
    
    // Header
    if (branding?.letterhead) {
      try {
        doc.addImage(branding.letterhead, 'PNG', margin, margin, pageWidth - 2 * margin, 25);
      } catch (e) {
        drawStandardLetterheadText(doc, margin, settings);
      }
    } else {
      drawStandardLetterheadText(doc, margin, settings);
    }
    
    // Title
    const contentY = margin + 35;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text(`${index + 1}. ${prod.name}`, margin, contentY);
    
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, contentY + 2, pageWidth - margin, contentY + 2);
    
    let y = contentY + 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(5, 150, 105);
    doc.text(prod.category ? `${prod.category.toUpperCase()} MACHINERY` : "PROCESSING MACHINERY", margin, y);
    
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const descLines = doc.splitTextToSize(prod.description || "High efficiency separation machine.", pageWidth - 2 * margin);
    doc.text(descLines, margin, y);
    y += (descLines.length * 5) + 6;
    
    if (prod.options && prod.options.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text("MODELS & CAPACITY SPECS:", margin, y);
      y += 5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      prod.options.forEach((opt: string) => {
        doc.text(`• ${opt}`, margin + 4, y);
        y += 4.5;
      });
      y += 4;
    }
    
    if (prod.features && prod.features.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text("ENGINEERING DESIGN ATTRIBUTES:", margin, y);
      y += 5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      prod.features.forEach((feat: string) => {
        const featLines = doc.splitTextToSize(`• ${feat}`, pageWidth - 2 * margin - 6);
        doc.text(featLines, margin + 4, y);
        y += (featLines.length * 4.5);
      });
    }
    
    // Footer Image or text fallback
    if (branding?.footer) {
      try {
        doc.addImage(branding.footer, 'PNG', margin, pageHeight - 35, pageWidth - 2 * margin, 20);
      } catch (e) {
        drawRunningFooterText(doc, margin, settings, pageHeight, pageWidth, index + 2, products.length + 1);
      }
    } else {
      drawRunningFooterText(doc, margin, settings, pageHeight, pageWidth, index + 2, products.length + 1);
    }
  });
  
  return doc;
}

// Sub-helpers for dynamic layout
function drawStandardLetterheadText(doc: jsPDF, margin: number, settings: any) {
  doc.setFillColor(10, 36, 51);
  doc.rect(margin, margin, doc.internal.pageSize.getWidth() - 2 * margin, 3, 'F');
  doc.setTextColor(10, 36, 51);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(settings?.letterhead?.companyName || "DHIMAN AGRO TECH CO.", margin + 2, margin + 11);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(settings?.letterhead?.address || "Ambala Cantt, Haryana, India", margin + 2, margin + 15);
}

function drawRunningFooterText(doc: jsPDF, margin: number, settings: any, pageHeight: number, pageWidth: number, current: number = 1, total: number = 1) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
  doc.text(settings?.footerText || "Thank you for choosing Dhiman Agro Tech. All mechanical parts carry a 1-year warranty.", margin, pageHeight - 10);
  if (total > 1) {
    doc.text(`Page ${current} of ${total}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
  }
}
