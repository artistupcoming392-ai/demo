import React, { useState, useMemo, useEffect } from 'react';
import { Product, Inquiry, RfqItem } from '../types';
import { initialProducts } from '../data/blogData';
import { 
  Search, SlidersHorizontal, ArrowRight, CheckCircle2, 
  HelpCircle, Settings, FileSpreadsheet, Layers, Info,
  FileText, X, Sparkles, Download
} from 'lucide-react';
import { CMSSettings } from '../data/cmsDefaults';
import { translateText } from '../data/translationEngine';
import { runCompleteQuotationFlow, generateProductSpecificationPdf, generateCatalogPdf } from '../lib/quotationEngine';

interface ProductsSectionProps {
  setActiveTab: (tab: string) => void;
  onSubmitInquiry: (inquiry: Omit<Inquiry, 'id' | 'date' | 'status'>) => void;
  preSelectedProductId?: string | null;
  setPreSelectedProductId: (id: string | null) => void;
  products: Product[];
  machineCategories?: any[];
  currentLanguage?: string;
  siteSettings?: CMSSettings;
  documents?: any[];
}

export default function ProductsSection({ 
  setActiveTab, 
  onSubmitInquiry,
  preSelectedProductId,
  setPreSelectedProductId,
  products,
  machineCategories = [],
  currentLanguage = 'en',
  siteSettings,
  documents = []
}: ProductsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [quotationSettings, setQuotationSettings] = useState<any>(null);

  useEffect(() => {
    fetch('/api/site-data')
      .then(res => res.json())
      .then(data => {
        if (data.quotationSettings) {
          setQuotationSettings(data.quotationSettings);
        }
      })
      .catch(err => console.error(err));
  }, []);

  const handleDownloadSpecificationPdf = (prod: Product) => {
    const doc = generateProductSpecificationPdf(prod, quotationSettings);
    doc.save(`Specification_${prod.name.replace(/\s+/g, '_')}.pdf`);
  };

  const handleDownloadCatalogPdf = () => {
    // Look for the latest uploaded "Product Catalogs" document in the Document Library
    const uploadedCatalog = (documents || [])
      .filter((doc: any) => doc.category === 'Product Catalogs')
      .sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime())[0];

    if (uploadedCatalog && uploadedCatalog.fileUrl) {
      console.log('[Document Library] Serving latest uploaded product catalog:', uploadedCatalog.name);
      window.open(uploadedCatalog.fileUrl, '_blank');
      return;
    }

    const doc = generateCatalogPdf(products, quotationSettings);
    doc.save(`Machinery_Catalog_${new Date().getFullYear()}.pdf`);
  };
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'machinery' | 'handling' | 'custom'>('all');
  
  // Detailed Modal or Inline view of product
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);

  // Quote configurator state
  const [configProduct, setConfigProduct] = useState<Product>(products[0] || initialProducts[0]);
  const [configCapacity, setConfigCapacity] = useState<string>((products[0] || initialProducts[0])?.options?.[0] || '');

  // Instant Quote generator state
  const [isInstantQuoteModalOpen, setIsInstantQuoteModalOpen] = useState(false);
  const [quoteForm, setQuoteForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    address: '',
    gst: '',
    quantity: 1,
    selectedOption: ''
  });
  const [instantQuoteSpecs, setInstantQuoteSpecs] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedNumber, setGeneratedNumber] = useState<string | null>(null);

  const handleGenerateInstantQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingProduct) return;
    setIsGenerating(true);
    try {
      const priceStr = viewingProduct.price ? viewingProduct.price.replace(/[^0-9]/g, '') : '';
      const parsedPrice = parseInt(priceStr, 10) || 125000;
      
      const selectedMotor = instantQuoteSpecs['Electric Motor Brand'] || instantQuoteSpecs['Motor Brand'] || 'Crompton Greaves (Premium Indian)';
      const selectedVoltage = instantQuoteSpecs['Mains Electric Voltage'] || instantQuoteSpecs['Voltage'] || 'Three-Phase 415V (Standard Industrial)';
      const selectedAutomation = instantQuoteSpecs['Integration Automation Level'] || instantQuoteSpecs['Automation Level'] || 'Semi-Automatic (Lever & Push Button)';

      const excludedKeys = [
        'Electric Motor Brand', 'Motor Brand',
        'Mains Electric Voltage', 'Voltage',
        'Integration Automation Level', 'Automation Level',
        'Capacity', 'Capacity Model Option'
      ];
      const customSpecList = Object.entries(instantQuoteSpecs)
        .filter(([name]) => !excludedKeys.includes(name))
        .map(([name, val]) => `${name}: ${val}`)
        .join(', ');

      const customSpecsString = customSpecList 
        ? `Customized Specifications Chosen: ${customSpecList}. Generated via public request.`
        : 'Generated via public request on product details page.';

      const item: RfqItem = {
        id: `rfq-item-${Date.now()}`,
        productId: viewingProduct.id,
        productName: viewingProduct.name,
        capacity: quoteForm.selectedOption || viewingProduct.options[0],
        motorBrand: selectedMotor,
        voltage: selectedVoltage,
        automationLevel: selectedAutomation,
        accessories: [],
        customSpecs: customSpecsString,
        quantity: quoteForm.quantity,
        unitPrice: parsedPrice,
        totalPrice: parsedPrice * quoteForm.quantity
      };

      const result = await runCompleteQuotationFlow({
        customerName: quoteForm.name,
        customerCompany: quoteForm.company,
        customerEmail: quoteForm.email,
        customerPhone: quoteForm.phone,
        customerAddress: quoteForm.address,
        customerGst: quoteForm.gst,
        items: [item],
        templateType: 'Standard'
      });

      if (result && result.quotationNumber) {
        setGeneratedNumber(result.quotationNumber);
        // Also register an inquiry so that it displays everywhere in logs
        onSubmitInquiry({
          name: quoteForm.name,
          email: quoteForm.email,
          phone: quoteForm.phone,
          company: quoteForm.company,
          subject: `Instant Quotation: ${viewingProduct.name}`,
          message: `Generated instant quote: ${result.quotationNumber} for ${quoteForm.quantity}x ${item.capacity} (${selectedMotor}, ${selectedVoltage}, ${selectedAutomation}). ${customSpecList ? 'Specs: ' + customSpecList : ''}`,
          machineInterest: viewingProduct.name,
          isQuoteRequest: true
        });
      } else {
        alert('Failed to generate quote. Please check connection and try again.');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred while generating the quotation.');
    } finally {
      setIsGenerating(false);
    }
  };

  const t = (text: string) => translateText(text, currentLanguage, siteSettings?.customTranslations);

  const translatedProducts = useMemo(() => {
    return products.map(product => ({
      ...product,
      name: t(product.name),
      tagline: t(product.tagline),
      description: t(product.description),
      optionsName: t(product.optionsName || "Select Option"),
      applications: product.applications?.map(app => t(app)) || [],
      options: product.options?.map(opt => t(opt)) || [],
      benefits: product.benefits?.map(ben => t(ben)) || [],
      specifications: product.specifications?.map(spec => {
        if (typeof spec === 'string') return t(spec);
        if (spec && typeof spec === 'object' && spec.name) {
          return {
            name: t(spec.name),
            values: (spec.values || []).map((val: string) => t(val))
          };
        }
        return spec;
      }) || []
    }));
  }, [products, currentLanguage, siteSettings?.customTranslations]);

  const currentViewingProduct = useMemo(() => {
    if (!viewingProduct) return null;
    return translatedProducts.find(p => p.id === viewingProduct.id) || viewingProduct;
  }, [viewingProduct, translatedProducts]);

  const currentConfigProduct = useMemo(() => {
    return translatedProducts.find(p => p.id === configProduct.id) || configProduct;
  }, [configProduct, translatedProducts]);

  // Sync selected product or first available
  useEffect(() => {
    if (preSelectedProductId) {
      setViewingProduct(products.find(p => p.id === preSelectedProductId) || null);
    } else {
      setViewingProduct(null);
    }
  }, [preSelectedProductId, products]);

  // Sync config product if list changes
  useEffect(() => {
    if (products.length > 0) {
      const exists = products.find(p => p.id === configProduct.id);
      if (exists) {
        setConfigProduct(exists);
      } else {
        setConfigProduct(products[0]);
        setConfigCapacity(products[0]?.options?.[0] || '');
      }
    }
  }, [products]);

  
  // Customization options
  const [customVoltage, setCustomVoltage] = useState('Three-Phase 415V (Standard Industrial)');
  const [customMotorBrand, setCustomMotorBrand] = useState('Siemens / ABB Premium');
  const [customAutomation, setCustomAutomation] = useState('Standard Relay Control Panel');
  const [customColor, setCustomColor] = useState('Dhiman Eco Green (RAL 6018)');
  const [rfqSpecs, setRfqSpecs] = useState<Record<string, string>>({});

  // Synchronize dynamic specifications for RFQ configurator
  useEffect(() => {
    if (configProduct && Array.isArray(configProduct.specifications)) {
      const initialSpecs: Record<string, string> = {};
      configProduct.specifications.forEach((spec: any) => {
        if (spec && typeof spec === 'object' && spec.name && Array.isArray(spec.values) && spec.values.length > 0) {
          initialSpecs[spec.name] = spec.values[0];
        }
      });
      setRfqSpecs(initialSpecs);
    }
  }, [configProduct]);

  // Contact form details
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientCompany, setClientCompany] = useState('');
  const [clientMessage, setClientMessage] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);

  // Filter products
  const filteredProducts = useMemo(() => {
    return translatedProducts.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            product.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            product.applications.some(app => app.toLowerCase().includes(searchQuery.toLowerCase()));
      
      let matchesCategory = true;
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'machinery') {
          matchesCategory = !['conveyors', 'custom-machinery'].includes(product.id) && (!product.categoryId || !['cat-5', 'cat-6', 'cat-9'].includes(product.categoryId));
        } else if (selectedCategory === 'handling') {
          matchesCategory = product.id === 'conveyors' || product.categoryId === 'cat-5' || product.categoryId === 'cat-6';
        } else if (selectedCategory === 'custom') {
          matchesCategory = product.id === 'custom-machinery' || product.categoryId === 'cat-9';
        } else {
          matchesCategory = product.categoryId === selectedCategory;
        }
      }

      return matchesSearch && matchesCategory;
    });
  }, [translatedProducts, searchQuery, selectedCategory]);

  const handleSelectProductForConfig = (product: Product) => {
    setConfigProduct(product);
    setConfigCapacity(product.options[0]);
    // Scroll to configurator
    const element = document.getElementById('configurator-section');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenDetails = (product: Product) => {
    setViewingProduct(product);
    setPreSelectedProductId(product.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseDetails = () => {
    setViewingProduct(null);
    setPreSelectedProductId(null);
  };

  const handleConfiguratorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientEmail || !clientPhone) {
      return;
    }

    const hasDynamicSpecs = Object.keys(rfqSpecs).length > 0;
    const dynamicSpecsString = Object.entries(rfqSpecs)
      .map(([name, val]) => `${name}: ${val}`)
      .join(', ');
    const customizationNote = hasDynamicSpecs
      ? `Dynamic Options - ${dynamicSpecsString}`
      : `Selected Color: ${customColor}. Voltage: ${customVoltage}. Motor: ${customMotorBrand}. Automation: ${customAutomation}.`;

    onSubmitInquiry({
      name: clientName,
      email: clientEmail,
      phone: clientPhone,
      company: clientCompany,
      subject: `RFQ: ${currentConfigProduct?.name || configProduct.name} (${configCapacity})`,
      message: clientMessage || `Requesting quick quote for ${currentConfigProduct?.name || configProduct.name} with ${configCapacity} capacity. ${customizationNote}`,
      machineInterest: currentConfigProduct?.name || configProduct.name,
      capacityInterest: configCapacity,
      customization: {
        voltage: rfqSpecs['Mains Electric Voltage'] || rfqSpecs['Voltage'] || customVoltage,
        motorBrand: rfqSpecs['Electric Motor Brand'] || rfqSpecs['Motor Brand'] || customMotorBrand,
        automationLevel: rfqSpecs['Integration Automation Level'] || rfqSpecs['Automation'] || customAutomation,
        ...rfqSpecs
      },
      isQuoteRequest: true,
      notes: customizationNote
    });

    setFormSubmitted(true);
    // Reset form after 5 seconds
    setTimeout(() => {
      setFormSubmitted(false);
      setClientName('');
      setClientEmail('');
      setClientPhone('');
      setClientCompany('');
      setClientMessage('');
    }, 5000);
  };

  return (
    <div id="products-section" className="space-y-24 pb-20 pt-32">
      
      {/* HEADER HERO AREA */}
      <section id="products-hero" className="w-full max-w-[1400px] mx-auto px-6">
        <div className="text-center space-y-4">
          <span className="text-xs font-bold tracking-widest uppercase text-brand-600 bg-brand-50 px-3.5 py-1.5 rounded-full inline-block">
            Our Machinery Catalog
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-steel-900 tracking-tight leading-tight">
            High-Performance Agricultural Machinery
          </h1>
          <p className="text-steel-600 max-w-2xl mx-auto text-sm sm:text-base font-normal leading-relaxed">
            Engineered with raw steel, CNC laser precisions, and rigid quality tests, our range provides unmatched sorting accuracy and seed purity.
          </p>
          <div className="flex justify-center pt-2">
            <button
              onClick={handleDownloadCatalogPdf}
              className="bg-brand-600 hover:bg-brand-700 text-white font-extrabold py-3 px-6 rounded-xl text-xs uppercase tracking-wider flex items-center space-x-2 transition-all cursor-pointer shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Download Catalog PDF</span>
            </button>
          </div>
        </div>
      </section>

      {/* DETAILED VIEW IF PRODUCT IS SELECTED */}
      {currentViewingProduct && (() => {
        const viewingProduct = currentViewingProduct;
        const oIdx = products.findIndex(p => p.id === viewingProduct.id);
        const pPrefix = oIdx !== -1 ? `products.${oIdx}` : '';
        return (
          <section id="product-detailed-view" className="w-full max-w-[1400px] mx-auto px-6 animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="bg-white border border-steel-200 shadow-xl rounded-3xl overflow-hidden">
              
              {/* Top Back Action Bar */}
              <div className="bg-steel-50 border-b border-steel-200 px-6 py-4 flex items-center justify-between">
                <button
                  onClick={handleCloseDetails}
                  className="text-steel-600 hover:text-brand-600 text-xs font-bold flex items-center space-x-1.5 px-3 py-1.5 rounded-lg hover:bg-steel-100 transition-all cursor-pointer"
                >
                  <span>← Back to All Machinery</span>
                </button>
                <span className="text-xs font-mono font-bold text-steel-400">
                  MODEL: {viewingProduct.id.toUpperCase()}-2026
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-10">
                {/* Left Column: Image and Main Options */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="relative rounded-2xl overflow-hidden border border-steel-200/80 bg-steel-50 group">
                    <img
                      src={viewingProduct.imageUrl}
                      alt={`${viewingProduct.name} - Fine Agricultural Post-Harvest Machinery by Dhiman Agro Tech`}
                      className="w-full h-[320px] object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      data-cms-path={pPrefix ? `${pPrefix}.imageUrl` : undefined}
                      data-cms-label={`Product ${oIdx + 1} Image`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                  </div>

                  <div className="bg-brand-50/50 border border-brand-100/60 p-5 rounded-2xl space-y-3">
                    <h3 
                      className="font-display font-bold text-sm text-brand-900 uppercase tracking-wider"
                      data-cms-path={pPrefix ? `${pPrefix}.optionsName` : undefined}
                      data-cms-label={`Product ${oIdx + 1} Options Heading`}
                    >
                      {viewingProduct.optionsName}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {viewingProduct.options.map((opt, optIdx) => (
                        <span
                          key={optIdx}
                          className="bg-white border border-brand-200/50 text-brand-800 text-xs font-semibold px-3 py-2 rounded-lg"
                        >
                          {opt}
                        </span>
                      ))}
                    </div>
                  </div>

                  {viewingProduct.price && (
                    <div className="bg-steel-50 border border-steel-200/80 p-4.5 rounded-2xl flex justify-between items-center text-sm font-bold">
                      <span className="text-steel-500 uppercase tracking-wider text-xs">Estimated Pricing:</span>
                      <span 
                        className="text-brand-700 text-base"
                        data-cms-path={pPrefix ? `${pPrefix}.price` : undefined}
                        data-cms-label={`Product ${oIdx + 1} Estimated Price`}
                      >
                        {viewingProduct.price}
                      </span>
                    </div>
                  )}

                  <button
                    onClick={() => {
                      if (viewingProduct.brochureUrl && !viewingProduct.brochureUrl.includes('placeholder')) {
                        window.open(viewingProduct.brochureUrl, '_blank');
                      } else {
                        handleDownloadSpecificationPdf(viewingProduct);
                      }
                    }}
                    className="w-full bg-white hover:bg-steel-50 text-steel-750 border border-steel-300 font-bold py-3.5 rounded-xl flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-xs text-xs uppercase tracking-wider"
                  >
                    <Download className="w-4 h-4 text-steel-500" />
                    <span>Download Brochure (PDF)</span>
                  </button>

                  <button
                    onClick={() => {
                      setQuoteForm({
                        name: '',
                        company: '',
                        email: '',
                        phone: '',
                        address: '',
                        gst: '',
                        quantity: 1,
                        selectedOption: viewingProduct.options[0] || ''
                      });

                      const initialSpecs: Record<string, string> = {};
                      if (viewingProduct && Array.isArray(viewingProduct.specifications)) {
                        viewingProduct.specifications.forEach((spec: any) => {
                          const isObj = spec && typeof spec === 'object' && 'name' in spec;
                          const specName = isObj ? spec.name : String(spec);
                          if (isObj && Array.isArray(spec.values) && spec.values.length > 0) {
                            initialSpecs[specName] = spec.values[0];
                          } else {
                            let namePart = specName;
                            let valPart = "";
                            const colonIndex = specName.indexOf(':');
                            if (colonIndex > -1) {
                              namePart = specName.substring(0, colonIndex).trim();
                              valPart = specName.substring(colonIndex + 1).trim();
                            }
                            initialSpecs[namePart] = valPart;
                          }
                        });
                      }
                      setInstantQuoteSpecs(initialSpecs);

                      setGeneratedNumber(null);
                      setIsInstantQuoteModalOpen(true);
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-emerald-600/15 flex items-center justify-center space-x-2 transition-all cursor-pointer text-sm mb-2"
                  >
                    <FileText className="w-4.5 h-4.5" />
                    <span>Instant Price Quotation (PDF)</span>
                  </button>

                  <button
                    onClick={() => {
                      handleSelectProductForConfig(viewingProduct);
                    }}
                    className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-brand-600/10 flex items-center justify-center space-x-2 transition-all cursor-pointer text-sm"
                  >
                    <span>Build Custom RFQ</span>
                    <ArrowRight className="w-4.5 h-4.5" />
                  </button>
                </div>

                {/* Right Column: Descriptions, Specs, Applications */}
                <div className="lg:col-span-7 space-y-8">
                  <div className="space-y-3">
                    <h2 
                      className="text-2xl sm:text-3xl font-bold font-display text-steel-900"
                      data-cms-path={pPrefix ? `${pPrefix}.name` : undefined}
                      data-cms-label={`Product ${oIdx + 1} Name`}
                    >
                      {viewingProduct.name}
                    </h2>
                    <p 
                      className="text-brand-600 text-sm font-semibold tracking-wide uppercase"
                      data-cms-path={pPrefix ? `${pPrefix}.tagline` : undefined}
                      data-cms-label={`Product ${oIdx + 1} Tagline`}
                    >
                      {viewingProduct.tagline}
                    </p>
                    <p 
                      className="text-steel-600 text-sm sm:text-base leading-relaxed font-normal"
                      data-cms-path={pPrefix ? `${pPrefix}.description` : undefined}
                      data-cms-label={`Product ${oIdx + 1} Description`}
                    >
                      {viewingProduct.description}
                    </p>
                  </div>

                  {/* Applications */}
                  <div className="space-y-3">
                    <h3 className="font-display font-bold text-sm uppercase tracking-wider text-steel-800 border-l-3 border-brand-600 pl-2">
                      Recommended Applications
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {viewingProduct.applications.map((app, aIdx) => (
                        <span
                          key={aIdx}
                          className="bg-steel-100 border border-steel-200 text-steel-700 text-xs font-semibold px-3.5 py-1.5 rounded-lg"
                          data-cms-path={pPrefix ? `${pPrefix}.applications.${aIdx}` : undefined}
                          data-cms-label={`Product ${oIdx + 1} Application ${aIdx + 1}`}
                        >
                          {app}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Key Benefits */}
                  <div className="space-y-3 bg-steel-50/50 p-6 rounded-2xl border border-steel-200/60">
                    <h3 className="font-display font-bold text-sm uppercase tracking-wider text-steel-800">
                      Operational Benefits
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {viewingProduct.benefits.map((benefit, bIdx) => (
                        <div key={bIdx} className="flex items-start space-x-2.5">
                          <CheckCircle2 className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
                          <span 
                            className="text-xs sm:text-sm text-steel-700 font-normal leading-relaxed"
                            data-cms-path={pPrefix ? `${pPrefix}.benefits.${bIdx}` : undefined}
                            data-cms-label={`Product ${oIdx + 1} Benefit ${bIdx + 1}`}
                          >
                            {benefit}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Engineering Specifications */}
                  <div className="space-y-3">
                    <h3 className="font-display font-bold text-sm uppercase tracking-wider text-steel-800 border-l-3 border-brand-600 pl-2">
                      Engineering & Material Specifications
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {viewingProduct.specifications.map((spec, sIdx) => {
                        if (typeof spec === 'string') {
                          return (
                            <div key={sIdx} className="flex items-start space-x-2 bg-steel-50/50 p-3 rounded-xl border border-steel-200/50">
                              <span className="text-brand-500 font-bold text-sm shrink-0 mt-0.5">•</span>
                              <span className="text-xs sm:text-sm text-steel-600 font-semibold">{spec}</span>
                            </div>
                          );
                        } else if (spec && typeof spec === 'object' && spec.name) {
                          return (
                            <div key={sIdx} className="bg-white border border-steel-200 p-3.5 rounded-xl shadow-xs space-y-2">
                              <div className="flex items-center space-x-1.5 border-b border-steel-100 pb-1.5">
                                <span className="text-brand-600 font-bold text-sm">✦</span>
                                <span className="font-bold text-steel-800 text-[11px] uppercase tracking-wider">{spec.name}</span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {(spec.values || []).map((val: string, vIdx: number) => (
                                  <span key={vIdx} className="bg-brand-50 text-brand-700 border border-brand-100 px-2 py-0.5 rounded-lg text-xs font-semibold">
                                    {val}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })}
                    </div>
                  </div>

                </div>
              </div>

            </div>
          </section>
        );
      })()}

      {/* MACHINERY LISTING AND FILTERS */}
      <section id="machinery-catalog-list" className="w-full max-w-[1400px] mx-auto px-6">
        
        {/* Search & Filter Bar */}
        <div className="bg-white border border-steel-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-steel-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search machinery, crop applications, or key features..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-steel-50 border border-steel-200 rounded-xl pl-11 pr-4 py-3 text-sm placeholder-steel-400 focus:outline-none focus:border-brand-500 text-steel-800"
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All Equipment' },
              ...(machineCategories && machineCategories.length > 0
                ? [...machineCategories].sort((a, b) => (a.order || 0) - (b.order || 0)).map(cat => ({ id: cat.id, label: cat.name }))
                : [
                    { id: 'machinery', label: 'Graders & Separators' },
                    { id: 'handling', label: 'Conveyor Systems' },
                    { id: 'custom', label: 'Custom Fabrications' }
                  ]
              )
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id as any)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/10'
                    : 'bg-steel-50 text-steel-600 hover:bg-steel-100 border border-steel-200/50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Products Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-10">
          {filteredProducts.map((product) => {
            const originalIndex = products.findIndex(p => p.id === product.id);
            const pathPrefix = originalIndex !== -1 ? `products.${originalIndex}` : '';
            return (
              <div
                key={product.id}
                id={`product-card-${product.id}`}
                className="bg-white border border-steel-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-brand-500/20 transition-all duration-200 flex flex-col justify-between group"
              >
                <div>
                  <div className="relative overflow-hidden bg-steel-100 h-52">
                    <img
                      src={product.imageUrl}
                      alt={`${product.name} - Ambala Post-Harvest Processing Machine | Dhiman Agro Tech`}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      data-cms-path={pathPrefix ? `${pathPrefix}.imageUrl` : undefined}
                      data-cms-label={`Product ${originalIndex + 1} Image`}
                    />
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm border border-steel-200 text-steel-700 text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">
                      {product.id === 'custom-machinery' ? 'Bespoke' : 'Premium'}
                    </div>
                  </div>

                  <div className="p-6 space-y-3.5">
                    <h3 
                      className="font-display font-bold text-lg text-steel-900 group-hover:text-brand-700 transition-colors"
                      data-cms-path={pathPrefix ? `${pathPrefix}.name` : undefined}
                      data-cms-label={`Product ${originalIndex + 1} Name`}
                    >
                      {product.name}
                    </h3>
                    <p 
                      className="text-xs sm:text-sm text-steel-500 font-normal leading-relaxed line-clamp-2"
                      data-cms-path={pathPrefix ? `${pathPrefix}.tagline` : undefined}
                      data-cms-label={`Product ${originalIndex + 1} Tagline`}
                    >
                      {product.tagline}
                    </p>
                    
                    {/* Applications Preview */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {product.applications.slice(0, 4).map((app, idx) => (
                        <span
                          key={idx}
                          className="bg-steel-50 border border-steel-200/50 text-steel-600 text-[10px] font-semibold px-2 py-0.5 rounded"
                        >
                          {app}
                        </span>
                      ))}
                      {product.applications.length > 4 && (
                        <span className="text-steel-400 text-[10px] font-bold px-1.5 py-0.5">
                          +{product.applications.length - 4} more
                        </span>
                      )}
                    </div>

                    {product.price && (
                      <div className="pt-2 text-xs font-bold text-brand-700 flex items-center justify-between">
                        <span>Estimated Price:</span>
                        <span 
                          className="bg-brand-50 border border-brand-200 text-brand-800 px-2 py-0.5 rounded text-[10px] font-bold"
                          data-cms-path={pathPrefix ? `${pathPrefix}.price` : undefined}
                          data-cms-label={`Product ${originalIndex + 1} Estimated Price`}
                        >
                          {product.price}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-steel-100/80 flex items-center justify-between">
                <button
                  onClick={() => handleOpenDetails(product)}
                  className="text-brand-600 hover:text-brand-700 text-xs font-bold flex items-center space-x-1 hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  <span>Technical Specs</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleSelectProductForConfig(product)}
                  className="bg-steel-100 hover:bg-brand-50 text-steel-700 hover:text-brand-700 text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer border border-steel-200/55 hover:border-brand-200"
                >
                  Quote
                </button>
              </div>
            </div>
            );
          })}

          {filteredProducts.length === 0 && (
            <div className="col-span-full bg-white border border-steel-200 rounded-2xl p-12 text-center space-y-4">
              <SlidersHorizontal className="w-12 h-12 text-steel-300 mx-auto" />
              <h3 className="font-display font-bold text-lg text-steel-800">No machinery matching criteria</h3>
              <p className="text-steel-500 text-sm max-w-md mx-auto font-normal">
                Try clearing your search query or choosing "All Equipment" to view standard manufactured models.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="bg-brand-600 text-white font-bold text-xs px-4 py-2 rounded-lg"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>

      </section>

      {/* 4. INTERACTIVE CONFIGURATOR & RFQ BUILDER */}
      <section id="configurator-section" className="bg-steel-50/70 border-y border-steel-200/60 py-20 px-4">
        <div className="w-full max-w-[1400px] mx-auto px-6">
          
          <div className="text-center space-y-4">
            <span className="text-xs font-bold tracking-widest uppercase text-brand-600 bg-brand-100/50 px-3 py-1 rounded-full">
              Custom Quote Builder
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-steel-900 tracking-tight">
              Interactive Machinery Configurator
            </h2>
            <p className="text-steel-600 max-w-2xl mx-auto text-sm sm:text-base font-normal">
              Select any manufactured model, configure required capacities, custom electrical voltages, motor brands, and receive an instant structural callback from our Ambala office.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-14">
            
            {/* Left Configuration Steps */}
            <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-2xl border border-steel-200 shadow-md space-y-6">
              <h3 className="font-display font-bold text-lg text-steel-900 border-b border-steel-100 pb-3">
                1. Select & Tailor Your Specifications
              </h3>

              {/* Machinery Select */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                  {t("Target Machine Model")}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {translatedProducts.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        const originalProd = products.find(p => p.id === prod.id) || prod;
                        setConfigProduct(originalProd);
                        setConfigCapacity(originalProd.options[0]);
                      }}
                      className={`px-4 py-3.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all text-left flex items-center justify-between ${
                        configProduct.id === prod.id
                          ? 'bg-brand-50 border-brand-500 text-brand-800'
                          : 'border-steel-200 text-steel-600 hover:border-brand-500/30 bg-white'
                      }`}
                    >
                      <span className="truncate">{prod.name}</span>
                      {configProduct.id === prod.id && <CheckCircle2 className="w-4.5 h-4.5 text-brand-600 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Capacity options based on selected */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                  {currentConfigProduct?.optionsName || "Options"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {currentConfigProduct?.options.map((opt, oIdx) => (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => setConfigCapacity(opt)}
                      className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                        configCapacity === opt
                          ? 'bg-brand-600 border-brand-600 text-white shadow-sm'
                          : 'border-steel-200 text-steel-600 hover:border-brand-200 bg-white'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Advanced Customizations */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                {Array.isArray(configProduct.specifications) && configProduct.specifications.some(spec => spec && typeof spec === 'object' && spec.name && Array.isArray(spec.values) && spec.values.length > 0) ? (
                  configProduct.specifications
                    .filter((spec: any) => spec && typeof spec === 'object' && spec.name && Array.isArray(spec.values) && spec.values.length > 0)
                    .map((spec: any, idx: number) => (
                      <div key={idx} className="space-y-1.5">
                        <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                          {spec.name}
                        </label>
                        <select
                          value={rfqSpecs[spec.name] || ''}
                          onChange={(e) => setRfqSpecs({ ...rfqSpecs, [spec.name]: e.target.value })}
                          className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-3 text-xs text-steel-700 focus:outline-none cursor-pointer"
                        >
                          {(spec.values || []).map((val: string, vIdx: number) => (
                            <option key={vIdx} value={val}>
                              {val}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))
                ) : (
                  <>
                    {/* Voltage Adaptation */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                        Regional Voltage Grid
                      </label>
                      <select
                        value={customVoltage}
                        onChange={(e) => setCustomVoltage(e.target.value)}
                        className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-3 text-xs text-steel-700 focus:outline-none"
                      >
                        <option>Three-Phase 415V (Standard Industrial)</option>
                        <option>Single-Phase 220V (Farms & Small Mills)</option>
                        <option>Three-Phase 380V (International US/EU)</option>
                        <option>Three-Phase 440V (Heavy Duty Processing)</option>
                      </select>
                    </div>

                    {/* Motor Brands */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                        Induction Motor Brand
                      </label>
                      <select
                        value={customMotorBrand}
                        onChange={(e) => setCustomMotorBrand(e.target.value)}
                        className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-3 text-xs text-steel-700 focus:outline-none"
                      >
                        <option>Siemens / ABB Premium (Highly recommended)</option>
                        <option>Crompton Greaves (Durable domestic standard)</option>
                        <option>Havells / Kirloskar (Economic efficiency)</option>
                        <option>Export-Compliant CE certified motor</option>
                      </select>
                    </div>

                    {/* Automation Panel */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                        Automation Level
                      </label>
                      <select
                        value={customAutomation}
                        onChange={(e) => setCustomAutomation(e.target.value)}
                        className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-3 text-xs text-steel-700 focus:outline-none"
                      >
                        <option>Standard Relay Control Panel</option>
                        <option>PLC Touchscreen Automation (Fully Sync)</option>
                        <option>VFD Variable Speed Drive Panel (Variable flow)</option>
                        <option>Manual Mechanical Switchgear (Simplified)</option>
                      </select>
                    </div>

                    {/* Structural Paint Color */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-steel-700 uppercase tracking-wider">
                        Chassis Paint Color
                      </label>
                      <select
                        value={customColor}
                        onChange={(e) => setCustomColor(e.target.value)}
                        className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3.5 py-3 text-xs text-steel-700 focus:outline-none"
                      >
                        <option>Dhiman Eco Green (RAL 6018)</option>
                        <option>Industrial Safety Blue (RAL 5015)</option>
                        <option>Premium Charcoal Metallic (RAL 7016)</option>
                        <option>Cooperative Orange (RAL 2004)</option>
                      </select>
                    </div>
                  </>
                )}
              </div>

            </div>

            {/* Right Contact & RFQ Submission */}
            <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-2xl border border-steel-200 shadow-md space-y-6 flex flex-col justify-between">
              
              <div className="space-y-4">
                <h3 className="font-display font-bold text-lg text-steel-900 border-b border-steel-100 pb-3">
                  2. Review & Request Quote
                </h3>

                {/* Summary Box */}
                <div className="bg-brand-50/50 border border-brand-200/50 rounded-xl p-4 space-y-2.5 text-xs text-brand-900">
                  <div className="flex justify-between font-bold text-sm">
                    <span>{currentConfigProduct?.name || configProduct.name}</span>
                    <span className="text-brand-700">{t("RFQ STATUS: PENDING")}</span>
                  </div>
                  <div className="border-t border-brand-200/40 my-1 pt-1.5 space-y-1 font-medium">
                    {Object.keys(rfqSpecs).length > 0 ? (
                      Object.entries(rfqSpecs).map(([name, val]) => (
                        <p key={name}><strong className="font-bold">{t(name)}:</strong> {t(String(val))}</p>
                      ))
                    ) : (
                      <>
                        <p><strong className="font-bold">{t("Capacity:")}</strong> {configCapacity}</p>
                        <p><strong className="font-bold">{t("Grid:")}</strong> {t(customVoltage)}</p>
                        <p><strong className="font-bold">{t("Motor:")}</strong> {t(customMotorBrand)}</p>
                        <p><strong className="font-bold">{t("Automation:")}</strong> {t(customAutomation)}</p>
                        <p><strong className="font-bold">{t("Finish:")}</strong> {t(customColor)}</p>
                      </>
                    )}
                  </div>
                </div>

                {/* Input form */}
                <form id="quote-configurator-form" onSubmit={handleConfiguratorSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <input
                        type="text"
                        required
                        placeholder={t("Your Name *")}
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        className="w-full bg-steel-50 border border-steel-200 rounded-lg px-3 py-2.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <input
                        type="text"
                        placeholder={t("Company Name")}
                        value={clientCompany}
                        onChange={(e) => setClientCompany(e.target.value)}
                        className="w-full bg-steel-50 border border-steel-200 rounded-lg px-3 py-2.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <input
                        type="email"
                        required
                        placeholder={t("Your Email *")}
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        className="w-full bg-steel-50 border border-steel-200 rounded-lg px-3 py-2.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <input
                        type="tel"
                        required
                        placeholder={t("Phone (+91-XXXX) *")}
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        className="w-full bg-steel-50 border border-steel-200 rounded-lg px-3 py-2.5 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <textarea
                      placeholder={t("Specify customized crops or special layout remarks...")}
                      rows={2}
                      value={clientMessage}
                      onChange={(e) => setClientMessage(e.target.value)}
                      className="w-full bg-steel-50 border border-steel-200 rounded-lg p-3 text-xs focus:outline-none text-steel-800 focus:border-brand-500"
                    ></textarea>
                  </div>

                  {formSubmitted ? (
                    <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl p-4 text-center text-xs font-semibold animate-pulse">
                      {t("✓ Inquiry Submitted Successfully! Our engineers will call your phone soon. You can view this inside the Admin Portal.")}
                    </div>
                  ) : (
                    <button
                      type="submit"
                      className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-3.5 rounded-xl shadow-md shadow-brand-600/10 active:scale-98 transition-all text-xs uppercase tracking-wide cursor-pointer flex items-center justify-center space-x-1"
                    >
                      <span>{t("Submit Formal RFQ Request")}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </form>
              </div>

              <div className="border-t border-steel-100 pt-4 flex items-center space-x-2.5 text-[11px] text-steel-500 font-normal">
                <Info className="w-4 h-4 text-brand-600" />
                <span>{t("All quotes are synced into our simulated Admin Dashboard for evaluation.")}</span>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* INSTANT QUOTATION GENERATION MODAL OVERLAY */}
      {isInstantQuoteModalOpen && viewingProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-emerald-200 animate-pulse" />
                <div>
                  <h3 className="font-display font-bold text-base">Instant Quote Generator</h3>
                  <p className="text-[10px] text-emerald-100 font-mono">DAT-2026 OFFICIAL SYSTEM</p>
                </div>
              </div>
              <button
                onClick={() => setIsInstantQuoteModalOpen(false)}
                className="text-white hover:text-emerald-100 bg-emerald-700 hover:bg-emerald-800 p-1.5 rounded-full transition-colors cursor-pointer border-none flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {generatedNumber ? (
                <div className="text-center py-6 space-y-4 animate-in fade-in duration-300">
                  <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-display font-bold text-slate-900 text-lg">Quotation Generated!</h4>
                    <p className="text-sm text-slate-500">Your branded PDF file has been downloaded automatically.</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 max-w-xs mx-auto font-mono text-xs font-bold text-slate-700">
                    Quote ID: {generatedNumber}
                  </div>
                  <button
                    onClick={() => setIsInstantQuoteModalOpen(false)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-6 rounded-lg text-sm shadow-md cursor-pointer transition-colors"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleGenerateInstantQuote} className="space-y-3">
                  <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400">Target Product</span>
                    <h4 className="font-display font-bold text-slate-900 text-sm leading-tight">{viewingProduct.name}</h4>
                    <p className="text-xs text-slate-500 leading-normal">{viewingProduct.tagline}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Options / Capacity</label>
                      <select
                        value={quoteForm.selectedOption}
                        onChange={(e) => setQuoteForm({ ...quoteForm, selectedOption: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                      >
                        {viewingProduct.options.map((opt, oIdx) => (
                          <option key={oIdx} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Required Quantity</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={quoteForm.quantity}
                        onChange={(e) => setQuoteForm({ ...quoteForm, quantity: parseInt(e.target.value, 10) || 1 })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Dynamic Technical Customizations */}
                  {currentViewingProduct && currentViewingProduct.specifications && currentViewingProduct.specifications.length > 0 && (
                    <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl space-y-2 max-h-48 overflow-y-auto">
                      <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider font-mono flex items-center gap-1">
                        <Settings className="w-3 h-3" />
                        <span>Configure Specifications</span>
                      </span>
                      <div className="grid grid-cols-1 gap-2.5">
                        {currentViewingProduct.specifications.map((spec: any, idx: number) => {
                          const isObj = spec && typeof spec === 'object' && 'name' in spec;
                          const specName = isObj ? spec.name : String(spec);
                          const specValues = isObj && Array.isArray(spec.values) ? spec.values : [];

                          if (specValues.length > 0) {
                            return (
                              <div key={idx} className="flex flex-col gap-1">
                                <label className="text-[10px] font-semibold text-slate-500">
                                  {t(specName)}
                                </label>
                                <select
                                  value={instantQuoteSpecs[specName] || ''}
                                  onChange={(e) => setInstantQuoteSpecs({ ...instantQuoteSpecs, [specName]: e.target.value })}
                                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                                >
                                  {specValues.map((v: string, vIdx: number) => (
                                    <option key={vIdx} value={v}>{t(v)}</option>
                                  ))}
                                </select>
                              </div>
                            );
                          } else {
                            let namePart = specName;
                            let valPart = "";
                            const colonIndex = specName.indexOf(':');
                            if (colonIndex > -1) {
                              namePart = specName.substring(0, colonIndex).trim();
                              valPart = specName.substring(colonIndex + 1).trim();
                            }
                            return (
                              <div key={idx} className="flex flex-col gap-1">
                                <label className="text-[10px] font-semibold text-slate-500">{t(namePart)}</label>
                                <input
                                  type="text"
                                  placeholder={t(valPart) || "e.g. Siemens"}
                                  value={instantQuoteSpecs[namePart] !== undefined ? instantQuoteSpecs[namePart] : valPart}
                                  onChange={(e) => setInstantQuoteSpecs({ ...instantQuoteSpecs, [namePart]: e.target.value })}
                                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                                />
                              </div>
                            );
                          }
                        })}
                      </div>
                    </div>
                  )}

                  <hr className="border-slate-100" />

                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest font-mono">Customer & Corporate Details</span>
                    
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        required
                        placeholder="Contact Person Full Name *"
                        value={quoteForm.name}
                        onChange={(e) => setQuoteForm({ ...quoteForm, name: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Corporate / Company Entity Name *"
                        value={quoteForm.company}
                        onChange={(e) => setQuoteForm({ ...quoteForm, company: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="tel"
                          required
                          placeholder="Phone / Mobile *"
                          value={quoteForm.phone}
                          onChange={(e) => setQuoteForm({ ...quoteForm, phone: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                        />
                        <input
                          type="email"
                          required
                          placeholder="Email Address *"
                          value={quoteForm.email}
                          onChange={(e) => setQuoteForm({ ...quoteForm, email: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Delivery Address (Optional)"
                        value={quoteForm.address}
                        onChange={(e) => setQuoteForm({ ...quoteForm, address: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                      <input
                        type="text"
                        placeholder="GST Identification Number (Optional)"
                        value={quoteForm.gst}
                        onChange={(e) => setQuoteForm({ ...quoteForm, gst: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isGenerating}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold py-3 rounded-xl shadow-md transition-all text-xs uppercase tracking-wider flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      {isGenerating ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Generating Official PDF...</span>
                        </>
                      ) : (
                        <>
                          <FileText className="w-4 h-4" />
                          <span>Generate & Auto-Download Quote</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
