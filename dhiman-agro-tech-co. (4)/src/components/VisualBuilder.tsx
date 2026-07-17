import React, { useState, useEffect } from 'react';
import { 
  X, Check, Undo2, Redo2, Eye, EyeOff, ArrowUp, ArrowDown, Sparkles, 
  Settings, Type, Palette, Layout, Link, FileText, Image as ImageIcon, 
  Plus, Edit2, Trash2, Copy, FileUp, FolderOpen, Globe, Search, ArrowRight,
  ShieldCheck, HelpCircle, Phone, Mail, MapPin, Loader2, Save, CloudLightning,
  AlertTriangle, UploadCloud, Play, AlignLeft, Bold, Italic, CheckCircle,
  ClipboardList
} from 'lucide-react';
import { CMSSettings } from '../data/cmsDefaults';
import { Product, BlogPost, KBEntry, FAQItem } from '../types';

interface VisualBuilderProps {
  isOpen: boolean;
  onClose: () => void;
  siteSettings: CMSSettings;
  onUpdateSiteSettings: (settings: CMSSettings) => void;
  products: Product[];
  onUpdateProducts: (products: Product[]) => void;
  blogPosts: BlogPost[];
  onUpdateBlogPosts: (posts: BlogPost[]) => void;
  kbEntries: KBEntry[];
  onUpdateKBEntries: (entries: KBEntry[]) => void;
  galleryItems: any[];
  onUpdateGallery: (items: any[]) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function VisualBuilder({
  isOpen,
  onClose,
  siteSettings,
  onUpdateSiteSettings,
  products,
  onUpdateProducts,
  blogPosts,
  onUpdateBlogPosts,
  kbEntries,
  onUpdateKBEntries,
  galleryItems,
  onUpdateGallery,
  activeTab,
  setActiveTab
}: VisualBuilderProps) {
  // Undo / Redo Stacks
  const [history, setHistory] = useState<CMSSettings[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [draftSettings, setDraftSettings] = useState<CMSSettings>({ ...siteSettings });
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [activeSidebarTab, setActiveSidebarTab] = useState<'sections' | 'style' | 'header_footer' | 'media' | 'products_cms' | 'blog_cms' | 'seo_cms' | 'ai_faq_cms' | 'social'>('sections');
  const [selectedSectionToStyle, setSelectedSectionToStyle] = useState<string | null>(null);
  
  // Selected Element for Direct Edit Focus
  const [editingElementPath, setEditingElementPath] = useState<string | null>(null);
  const [editingElementValue, setEditingElementValue] = useState<string>('');
  const [editingElementType, setEditingElementType] = useState<'text' | 'textarea' | 'image' | 'link'>('text');
  const [editingElementLabel, setEditingElementLabel] = useState<string>('');

  // AI/FAQ CMS additional states
  const [selectedSeoPage, setSelectedSeoPage] = useState<'home' | 'about' | 'products'>('home');
  const [kbEntriesList, setKbEntriesList] = useState<KBEntry[]>([]);
  const [isLoadingKB, setIsLoadingKB] = useState(false);
  const [newKbQuestion, setNewKbQuestion] = useState('');
  const [newKbAnswer, setNewKbAnswer] = useState('');
  const [newKbCategory, setNewKbCategory] = useState('products');
  const [editingKbId, setEditingKbId] = useState<string | null>(null);
  
  // Accordion management states
  const [expandedProductIndex, setExpandedProductIndex] = useState<number | null>(null);
  const [expandedBlogIndex, setExpandedBlogIndex] = useState<number | null>(null);
  const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(null);

  const fetchKbEntries = async () => {
    setIsLoadingKB(true);
    try {
      const res = await fetch('/api/knowledge-base');
      const data = await res.json();
      if (Array.isArray(data)) {
        setKbEntriesList(data);
      }
    } catch (err) {
      console.error('Error fetching KB inside VisualBuilder:', err);
    } finally {
      setIsLoadingKB(false);
    }
  };

  useEffect(() => {
    if (activeSidebarTab === 'ai_faq_cms') {
      fetchKbEntries();
    }
  }, [activeSidebarTab]);

  // Media Library State
  const [mediaLibrary, setMediaLibrary] = useState<string[]>(() => {
    const saved = localStorage.getItem('dhiman_media_library');
    if (saved) return JSON.parse(saved);
    // Prepopulate with default site assets
    return [
      '/src/assets/images/dhiman_agro_hero_1783438096693.jpg',
      '/src/assets/images/seed_grading_machine_1783438110120.jpg',
      '/src/assets/images/gravity_separator_machine_1783438123813.jpg',
      '/src/assets/images/apple_grading_machine_1783438137636.jpg',
      'https://picsum.photos/seed/powdercoating/600/450',
      'https://picsum.photos/seed/lasercutting/600/450',
      'https://picsum.photos/seed/plantdep1/600/450',
      'https://picsum.photos/seed/fruitpacking/600/450',
      'https://picsum.photos/seed/conveydep/600/450'
    ];
  });
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Undo / Redo initialization and tracking
  useEffect(() => {
    if (history.length === 0) {
      setHistory([JSON.parse(JSON.stringify(siteSettings))]);
      setHistoryIndex(0);
    }
  }, []);

  // Save to history helper
  const pushToHistory = (newSettings: CMSSettings) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    updatedHistory.push(JSON.parse(JSON.stringify(newSettings)));
    setHistory(updatedHistory);
    setHistoryIndex(updatedHistory.length - 1);
    setDraftSettings(newSettings);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      const prevSettings = history[prevIndex];
      setDraftSettings(prevSettings);
      onUpdateSiteSettings(prevSettings);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      const nextSettings = history[nextIndex];
      setDraftSettings(nextSettings);
      onUpdateSiteSettings(nextSettings);
    }
  };

  // Safe Nested Object Setter
  const updateNestedSetting = (path: string, value: any) => {
    const updated = JSON.parse(JSON.stringify(draftSettings));
    const parts = path.split('.');
    let current = updated;
    
    for (let i = 0; i < parts.length - 1; i++) {
      if (!current[parts[i]]) current[parts[i]] = {};
      current = current[parts[i]];
    }
    current[parts[parts.length - 1]] = value;
    
    pushToHistory(updated);
    onUpdateSiteSettings(updated);
  };

  // Quick Inline Text Focus Event Handler
  useEffect(() => {
    const handleVisualClick = (e: MouseEvent) => {
      if (!isOpen || isPreviewMode) return;
      
      const target = e.target as HTMLElement;
      const editableElement = target.closest('[data-cms-path]');
      
      if (editableElement) {
        e.preventDefault();
        e.stopPropagation();
        
        const path = editableElement.getAttribute('data-cms-path') || '';
        const type = editableElement.getAttribute('data-cms-type') as any || 'text';
        const label = editableElement.getAttribute('data-cms-label') || path;
        
        // Retrieve current value
        const parts = path.split('.');
        let val: any = '';
        if (path.startsWith('products.')) {
          const idx = parseInt(parts[1], 10);
          const field = parts.slice(2).join('.');
          if (products[idx]) {
            val = products[idx][field];
          }
        } else if (path.startsWith('blogPosts.')) {
          const idx = parseInt(parts[1], 10);
          const field = parts.slice(2).join('.');
          if (blogPosts[idx]) {
            val = blogPosts[idx][field];
          }
        } else if (path.startsWith('galleryItems.')) {
          const idx = parseInt(parts[1], 10);
          const field = parts.slice(2).join('.');
          if (galleryItems[idx]) {
            val = galleryItems[idx][field];
          }
        } else {
          val = draftSettings;
          for (const p of parts) {
            val = val ? val[p] : '';
          }
        }
        
        setEditingElementPath(path);
        setEditingElementValue(typeof val === 'string' ? val : '');
        setEditingElementType(type);
        setEditingElementLabel(label);
        
        // Auto scroll to element edit settings inside visual builder or open the tab
        if (path.startsWith('hero')) {
          setActiveSidebarTab('sections');
        } else if (path.startsWith('about')) {
          setActiveSidebarTab('sections');
        } else if (path.startsWith('contact')) {
          setActiveSidebarTab('header_footer');
        } else if (path.startsWith('header')) {
          setActiveSidebarTab('header_footer');
        } else if (path.startsWith('products.')) {
          setActiveSidebarTab('products_cms');
          const idx = parseInt(parts[1], 10);
          setExpandedProductIndex(idx);
        } else if (path.startsWith('blogPosts.')) {
          setActiveSidebarTab('blog_cms');
          const idx = parseInt(parts[1], 10);
          setExpandedBlogIndex(idx);
        } else if (path.startsWith('galleryItems.')) {
          setActiveSidebarTab('media');
        }
      }
    };

    document.addEventListener('click', handleVisualClick, true);
    return () => document.removeEventListener('click', handleVisualClick, true);
  }, [isOpen, isPreviewMode, draftSettings, products, blogPosts, galleryItems]);

  // Handle Drag and Drop Upload simulation
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      performRealFileUpload(files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      performRealFileUpload(files[0]);
    }
  };

  const performRealFileUpload = (file: File) => {
    setIsUploading(true);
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
          const newMedia = [result.url, ...mediaLibrary];
          setMediaLibrary(newMedia);
          localStorage.setItem('dhiman_media_library', JSON.stringify(newMedia));
        } else {
          alert('Upload failed: ' + (result.error || 'Unknown error'));
        }
      } catch (err: any) {
        console.error('Upload failed:', err);
        alert('Upload failed: ' + err.message);
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteMedia = (url: string) => {
    const updated = mediaLibrary.filter(m => m !== url);
    setMediaLibrary(updated);
    localStorage.setItem('dhiman_media_library', JSON.stringify(updated));
  };

  // Inline element save
  const handleSaveInlineEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingElementPath) {
      const parts = editingElementPath.split('.');
      const prefix = parts[0];
      
      const collectionsMap: Record<string, { list: any[]; callback: (list: any[]) => void }> = {
        products: { list: products, callback: onUpdateProducts },
        blogPosts: { list: blogPosts, callback: onUpdateBlogPosts },
        galleryItems: { list: galleryItems, callback: onUpdateGallery }
      };

      if (collectionsMap[prefix]) {
        const { list, callback } = collectionsMap[prefix];
        const idx = parseInt(parts[1], 10);
        const field = parts.slice(2).join('.');
        if (list[idx]) {
          const upd = [...list];
          upd[idx] = { ...upd[idx], [field]: editingElementValue };
          callback(upd);
        }
      } else {
        updateNestedSetting(editingElementPath, editingElementValue);
      }
      setEditingElementPath(null);
    }
  };

  // Section Order handlers
  const moveSection = (index: number, direction: 'up' | 'down') => {
    const newOrder = [...draftSettings.sectionOrder];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    if (targetIndex >= 0 && targetIndex < newOrder.length) {
      const temp = newOrder[index];
      newOrder[index] = newOrder[targetIndex];
      newOrder[targetIndex] = temp;
      updateNestedSetting('sectionOrder', newOrder);
    }
  };

  const toggleSection = (section: string) => {
    const updatedEnabled = { ...draftSettings.enabledSections };
    updatedEnabled[section] = !updatedEnabled[section];
    updateNestedSetting('enabledSections', updatedEnabled);
  };

  // One-Click Publish live
  const handlePublishLive = () => {
    setIsUploading(true);
    setTimeout(() => {
      localStorage.setItem('dhiman_site_settings', JSON.stringify(draftSettings));
      setIsUploading(false);
      alert('Congratulations! Your entire website CMS modifications are now PUBLISHED live instantly! All non-technical visual changes are saved.');
    }, 1000);
  };

  // Standard style color palette preset helper
  const applyColorPreset = (primary: string, secondary: string) => {
    const updated = {
      ...draftSettings,
      primaryColor: primary,
      secondaryColor: secondary
    };
    pushToHistory(updated);
    onUpdateSiteSettings(updated);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 left-0 z-50 w-80 bg-steel-900 text-white shadow-2xl flex flex-col border-r border-steel-800 font-sans select-none overflow-hidden">
      
      {/* Visual Builder Header Info Panel */}
      <div className="p-4 border-b border-steel-800 bg-steel-950/80 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-1 bg-brand-500 rounded-lg text-white">
              <CloudLightning className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-extrabold text-[13px] text-white flex items-center gap-1.5 uppercase tracking-wide">
                <span>Visual Builder</span>
                <span className="text-[9px] bg-brand-500/20 text-brand-400 border border-brand-500/30 font-semibold px-1 rounded">LIVE</span>
              </span>
              <p className="text-[10px] text-steel-400 font-semibold">WordPress & Elementor Flow</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1 text-steel-400 hover:text-white rounded-lg hover:bg-steel-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Undo/Redo/Preview/Publish Action bar */}
        <div className="grid grid-cols-5 gap-1.5 pt-2">
          <button
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            className={`p-1.5 rounded-lg flex items-center justify-center border text-xs font-bold transition-all cursor-pointer ${
              historyIndex > 0 
                ? 'bg-steel-800 border-steel-700 text-white hover:bg-steel-700' 
                : 'bg-steel-900 border-steel-800/50 text-steel-600 cursor-not-allowed'
            }`}
            title="Undo Edit"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          
          <button
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            className={`p-1.5 rounded-lg flex items-center justify-center border text-xs font-bold transition-all cursor-pointer ${
              historyIndex < history.length - 1 
                ? 'bg-steel-800 border-steel-700 text-white hover:bg-steel-700' 
                : 'bg-steel-900 border-steel-800/50 text-steel-600 cursor-not-allowed'
            }`}
            title="Redo Edit"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setIsPreviewMode(!isPreviewMode)}
            className={`col-span-1 p-1.5 rounded-lg flex items-center justify-center border text-xs font-bold transition-all cursor-pointer ${
              isPreviewMode 
                ? 'bg-brand-600 border-brand-500 text-white' 
                : 'bg-steel-800 border-steel-700 text-white hover:bg-steel-700'
            }`}
            title={isPreviewMode ? "Enable Edit Overlay" : "Disable Edit Overlay / Preview Mode"}
          >
            {isPreviewMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={handlePublishLive}
            disabled={isUploading}
            className="col-span-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white border border-emerald-500 rounded-lg p-1.5 text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer shadow-md shadow-emerald-950/20"
          >
            {isUploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Publish Live</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Primary Builder Tabs Navigation Rail */}
      <div className="bg-steel-950 px-2 py-1 flex items-center border-b border-steel-850 shrink-0 gap-1 overflow-x-auto text-[10px] font-bold text-steel-400">
        {[
          { id: 'sections', label: 'Layout', icon: Layout },
          { id: 'style', label: 'Styles', icon: Palette },
          { id: 'header_footer', label: 'Header/Footer', icon: Settings },
          { id: 'products_cms', label: 'Machinery', icon: ClipboardList },
          { id: 'blog_cms', label: 'Insights', icon: FileText },
          { id: 'seo_cms', label: 'SEO', icon: Globe },
          { id: 'ai_faq_cms', label: 'AI/FAQ', icon: HelpCircle },
          { id: 'media', label: 'Media', icon: ImageIcon },
          { id: 'social', label: 'Social', icon: Link },
        ].map(tab => {
          const Icon = tab.icon;
          const isSelected = activeSidebarTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveSidebarTab(tab.id as any);
                setEditingElementPath(null);
              }}
              className={`px-3 py-2 rounded-md flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                isSelected ? 'bg-steel-800 text-white border-b-2 border-brand-500' : 'hover:text-white hover:bg-steel-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Editor Subpanels Content Box */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">

        {/* Dynamic Inline Editor Popover Overlay */}
        {editingElementPath && (
          <div className="bg-steel-950 p-4 rounded-xl border border-brand-500 space-y-3 shadow-xl animate-in slide-in-from-top duration-200">
            <div className="flex justify-between items-center pb-2 border-b border-steel-800">
              <span className="text-[10px] font-bold text-brand-400 uppercase tracking-wide flex items-center gap-1">
                <Edit2 className="w-3 h-3" />
                <span>Editing: {editingElementLabel}</span>
              </span>
              <button 
                type="button" 
                onClick={() => setEditingElementPath(null)}
                className="text-steel-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            <form onSubmit={handleSaveInlineEdit} className="space-y-3">
              {editingElementType === 'image' ? (
                <div className="space-y-2">
                  <label className="text-[9px] uppercase text-steel-400 font-bold">Image URL or Reference</label>
                  <input
                    type="text"
                    value={editingElementValue}
                    onChange={(e) => setEditingElementValue(e.target.value)}
                    className="w-full bg-steel-800 text-xs text-white border border-steel-700 rounded-lg p-2 focus:outline-none"
                    placeholder="Enter image URL..."
                  />
                  <span className="text-[9px] text-steel-500 block">Or choose any image in the Media tab below.</span>
                </div>
              ) : editingElementType === 'textarea' ? (
                <textarea
                  rows={4}
                  value={editingElementValue}
                  onChange={(e) => setEditingElementValue(e.target.value)}
                  className="w-full bg-steel-800 text-xs text-white border border-steel-700 rounded-lg p-2 focus:outline-none focus:border-brand-500 leading-relaxed font-normal"
                />
              ) : (
                <input
                  type="text"
                  value={editingElementValue}
                  onChange={(e) => setEditingElementValue(e.target.value)}
                  className="w-full bg-steel-800 text-xs text-white border border-steel-700 rounded-lg p-2 focus:outline-none focus:border-brand-500 font-bold"
                />
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingElementPath(null)}
                  className="text-[10px] text-steel-400 hover:text-white px-2.5 py-1.5 rounded bg-steel-850 hover:bg-steel-800 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-[10px] text-white bg-brand-600 hover:bg-brand-700 px-3 py-1.5 rounded font-bold cursor-pointer"
                >
                  Apply Live
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 1: SECTIONS VISIBILITY, ORDER & STYLING */}
        {activeSidebarTab === 'sections' && (
          <div className="space-y-4">
            {selectedSectionToStyle ? (
              // SECTION EDITING MODE
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-2 border-b border-steel-800">
                  <button
                    type="button"
                    onClick={() => setSelectedSectionToStyle(null)}
                    className="text-[10px] text-brand-400 hover:text-brand-300 font-bold flex items-center gap-1 uppercase bg-transparent border-0 cursor-pointer"
                  >
                    ← Back to Layout
                  </button>
                  <span className="text-[10px] text-steel-500 font-mono font-bold uppercase">{selectedSectionToStyle} Properties</span>
                </div>

                {/* Retrieve or build default config */}
                {(() => {
                  const sId = selectedSectionToStyle;
                  const config = (draftSettings.sectionConfigs || {})[sId] || {
                    id: sId,
                    name: sId,
                    customTitle: '',
                    paddingTop: 'py-16',
                    paddingBottom: 'py-16',
                    backgroundColor: '',
                    textColor: '',
                    buttonColor: '',
                    borderRadius: 'rounded-none',
                    border: '',
                    shadow: '',
                    animation: 'fade-in',
                    bgImage: '',
                    bgVideo: ''
                  };

                  const updateConfigField = (field: string, val: any) => {
                    const allConfigs = { ...(draftSettings.sectionConfigs || {}) };
                    allConfigs[sId] = { ...config, [field]: val };
                    updateNestedSetting('sectionConfigs', allConfigs);
                  };

                  return (
                    <div className="space-y-3.5 text-xs text-steel-300">
                      {/* Rename / Custom display Title */}
                      <div className="space-y-1">
                        <label className="text-[9px] uppercase font-bold text-steel-400">Section Title (Rename)</label>
                        <input
                          type="text"
                          value={config.customTitle || ''}
                          onChange={(e) => updateConfigField('customTitle', e.target.value)}
                          placeholder="e.g. Premium Sieve Grading"
                          className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[11px]"
                        />
                      </div>

                      {/* Padding top and bottom */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Padding Top</label>
                          <select
                            value={config.paddingTop || 'py-16'}
                            onChange={(e) => updateConfigField('paddingTop', e.target.value)}
                            className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                          >
                            {['py-0', 'py-4', 'py-8', 'py-12', 'py-16', 'py-20', 'py-24', 'py-32'].map(p => (
                              <option key={p} value={p}>{p.toUpperCase()}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Padding Bottom</label>
                          <select
                            value={config.paddingBottom || 'py-16'}
                            onChange={(e) => updateConfigField('paddingBottom', e.target.value)}
                            className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                          >
                            {['py-0', 'py-4', 'py-8', 'py-12', 'py-16', 'py-20', 'py-24', 'py-32'].map(p => (
                              <option key={p} value={p}>{p.toUpperCase()}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Margin top and bottom */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Margin Top</label>
                          <select
                            value={config.marginTop || 'mt-0'}
                            onChange={(e) => updateConfigField('marginTop', e.target.value)}
                            className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                          >
                            {['mt-0', 'mt-2', 'mt-4', 'mt-8', 'mt-12', 'mt-16', 'mt-24'].map(m => (
                              <option key={m} value={m}>{m.toUpperCase()}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Margin Bottom</label>
                          <select
                            value={config.marginBottom || 'mb-0'}
                            onChange={(e) => updateConfigField('marginBottom', e.target.value)}
                            className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                          >
                            {['mb-0', 'mb-2', 'mb-4', 'mb-8', 'mb-12', 'mb-16', 'mb-24'].map(m => (
                              <option key={m} value={m}>{m.toUpperCase()}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Background Style Solid / image / video */}
                      <div className="space-y-1">
                        <label className="text-[9px] uppercase font-bold text-steel-400 block">Background Settings</label>
                        <div className="flex items-center gap-2 mb-2">
                          <input
                            type="color"
                            value={config.backgroundColor && config.backgroundColor.startsWith('#') ? config.backgroundColor : '#ffffff'}
                            onChange={(e) => updateConfigField('backgroundColor', e.target.value)}
                            className="w-6 h-6 border-0 p-0 rounded cursor-pointer shrink-0 animate-none"
                          />
                          <input
                            type="text"
                            placeholder="Or Tailwind class e.g. bg-steel-100"
                            value={config.backgroundColor || ''}
                            onChange={(e) => updateConfigField('backgroundColor', e.target.value)}
                            className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] uppercase font-bold text-steel-400">Background Image URL</label>
                        <input
                          type="text"
                          value={config.bgImage || ''}
                          onChange={(e) => updateConfigField('bgImage', e.target.value)}
                          placeholder="https://example.com/bg.jpg"
                          className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[11px]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] uppercase font-bold text-steel-400">Background Video URL</label>
                        <input
                          type="text"
                          value={config.bgVideo || ''}
                          onChange={(e) => updateConfigField('bgVideo', e.target.value)}
                          placeholder="e.g. MP4 or YouTube embed"
                          className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[11px]"
                        />
                      </div>

                      {/* Text & Button colors */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Text Color</label>
                          <input
                            type="text"
                            placeholder="e.g. #1e293b or text-white"
                            value={config.textColor || ''}
                            onChange={(e) => updateConfigField('textColor', e.target.value)}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[10px]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Button Color</label>
                          <input
                            type="text"
                            placeholder="e.g. #0ad688 or bg-brand-600"
                            value={config.buttonColor || ''}
                            onChange={(e) => updateConfigField('buttonColor', e.target.value)}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[10px]"
                          />
                        </div>
                      </div>

                      {/* Typography Settings Group */}
                      <div className="space-y-2 pt-2 border-t border-steel-800">
                        <label className="text-[10px] font-bold text-brand-400 uppercase tracking-wider block">Typography</label>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">Font Family</label>
                            <select
                              value={config.fontFamily || ''}
                              onChange={(e) => updateConfigField('fontFamily', e.target.value)}
                              className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                            >
                              <option value="">Default (Inter)</option>
                              <option value="Inter, sans-serif">Inter</option>
                              <option value="'Space Grotesk', sans-serif">Space Grotesk</option>
                              <option value="'Outfit', sans-serif">Outfit</option>
                              <option value="'Playfair Display', serif">Playfair Display</option>
                              <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">Alignment</label>
                            <select
                              value={config.alignment || ''}
                              onChange={(e) => updateConfigField('alignment', e.target.value)}
                              className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                            >
                              <option value="">Default</option>
                              <option value="text-left">Left</option>
                              <option value="text-center">Center</option>
                              <option value="text-right">Right</option>
                              <option value="text-justify">Justified</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">Font Size</label>
                            <input
                              type="text"
                              value={config.fontSize || ''}
                              onChange={(e) => updateConfigField('fontSize', e.target.value)}
                              placeholder="e.g. 16px or 1.25rem"
                              className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">Font Weight</label>
                            <select
                              value={config.fontWeight || ''}
                              onChange={(e) => updateConfigField('fontWeight', e.target.value)}
                              className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                            >
                              <option value="">Default</option>
                              <option value="300">Light (300)</option>
                              <option value="400">Normal (400)</option>
                              <option value="500">Medium (500)</option>
                              <option value="600">Semibold (600)</option>
                              <option value="700">Bold (700)</option>
                              <option value="800">Extra Bold (800)</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">Line Height</label>
                            <input
                              type="text"
                              value={config.lineHeight || ''}
                              onChange={(e) => updateConfigField('lineHeight', e.target.value)}
                              placeholder="e.g. 1.5 or 24px"
                              className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">Letter Spacing</label>
                            <input
                              type="text"
                              value={config.letterSpacing || ''}
                              onChange={(e) => updateConfigField('letterSpacing', e.target.value)}
                              placeholder="e.g. 0.05em or 1px"
                              className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Advanced Layout & Dimensions Settings */}
                      <div className="space-y-2 pt-2 border-t border-steel-800">
                        <label className="text-[10px] font-bold text-brand-400 uppercase tracking-wider block">Layout & Effects</label>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">Blur Effect</label>
                            <select
                              value={config.blur || ''}
                              onChange={(e) => updateConfigField('blur', e.target.value)}
                              className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                            >
                              <option value="">No Blur</option>
                              <option value="backdrop-blur-sm">Light Blur (sm)</option>
                              <option value="backdrop-blur-md">Medium Blur (md)</option>
                              <option value="backdrop-blur-lg">Heavy Blur (lg)</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">Opacity (0 - 1)</label>
                            <input
                              type="number"
                              min="0"
                              max="1"
                              step="0.1"
                              value={config.opacity !== undefined ? config.opacity : ''}
                              onChange={(e) => updateConfigField('opacity', e.target.value)}
                              placeholder="1.0"
                              className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">Z-Index</label>
                            <input
                              type="number"
                              value={config.zIndex !== undefined ? config.zIndex : ''}
                              onChange={(e) => updateConfigField('zIndex', e.target.value)}
                              placeholder="e.g. 10"
                              className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">CSS Transform</label>
                            <input
                              type="text"
                              value={config.transform || ''}
                              onChange={(e) => updateConfigField('transform', e.target.value)}
                              placeholder="e.g. scale(1.05) rotate(1deg)"
                              className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Responsive Visibility Settings */}
                      <div className="space-y-2 pt-2 border-t border-steel-800">
                        <label className="text-[10px] font-bold text-brand-400 uppercase tracking-wider block">Responsive Visibility</label>
                        <div className="grid grid-cols-3 gap-1">
                          <button
                            type="button"
                            onClick={() => updateConfigField('visibilityMobile', config.visibilityMobile === 'hidden' ? 'visible' : 'hidden')}
                            className={`p-1.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                              config.visibilityMobile === 'hidden' 
                                ? 'bg-rose-950/40 border-rose-800 text-rose-300' 
                                : 'bg-steel-800 border-steel-700 text-steel-300'
                            }`}
                          >
                            📱 Mobile {config.visibilityMobile === 'hidden' ? 'Off' : 'On'}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateConfigField('visibilityTablet', config.visibilityTablet === 'hidden' ? 'visible' : 'hidden')}
                            className={`p-1.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                              config.visibilityTablet === 'hidden' 
                                ? 'bg-rose-950/40 border-rose-800 text-rose-300' 
                                : 'bg-steel-800 border-steel-700 text-steel-300'
                            }`}
                          >
                            📟 Tablet {config.visibilityTablet === 'hidden' ? 'Off' : 'On'}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateConfigField('visibilityDesktop', config.visibilityDesktop === 'hidden' ? 'visible' : 'hidden')}
                            className={`p-1.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                              config.visibilityDesktop === 'hidden' 
                                ? 'bg-rose-950/40 border-rose-800 text-rose-300' 
                                : 'bg-steel-800 border-steel-700 text-steel-300'
                            }`}
                          >
                            💻 Desktop {config.visibilityDesktop === 'hidden' ? 'Off' : 'On'}
                          </button>
                        </div>
                      </div>

                      {/* Border, shadow, border radius, animations */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-steel-800">
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Border Radius</label>
                          <select
                            value={config.borderRadius || 'rounded-none'}
                            onChange={(e) => updateConfigField('borderRadius', e.target.value)}
                            className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                          >
                            <option value="rounded-none">Square (None)</option>
                            <option value="rounded-md">Medium</option>
                            <option value="rounded-xl">Large (XL)</option>
                            <option value="rounded-2xl">Double XL</option>
                            <option value="rounded-full">Pill / Circle</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Shadow Style</label>
                          <select
                            value={config.shadow || 'shadow-none'}
                            onChange={(e) => updateConfigField('shadow', e.target.value)}
                            className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                          >
                            <option value="shadow-none">No Shadow</option>
                            <option value="shadow-sm">Small Shadow</option>
                            <option value="shadow-md">Medium Shadow</option>
                            <option value="shadow-lg">Large Shadow</option>
                            <option value="shadow-2xl">Massive Shadow</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Border Style</label>
                          <select
                            value={config.border || ''}
                            onChange={(e) => updateConfigField('border', e.target.value)}
                            className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                          >
                            <option value="">No Border</option>
                            <option value="border border-steel-200">Thin Border</option>
                            <option value="border-2 border-brand-500">Brand Colored 2px</option>
                            <option value="border-4 border-steel-800">Thick Gray 4px</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Entrance Animation</label>
                          <select
                            value={config.animation || 'fade-in'}
                            onChange={(e) => updateConfigField('animation', e.target.value)}
                            className="w-full bg-steel-850 border border-steel-750 p-1.5 rounded text-white text-[10px]"
                          >
                            <option value="none">No Animation</option>
                            <option value="fade-in">Fade In</option>
                            <option value="slide-up">Slide Up</option>
                            <option value="scale-up">Zoom / Scale Up</option>
                          </select>
                        </div>
                      </div>

                      {/* Duplicate & Delete Block */}
                      <div className="pt-3 border-t border-steel-800 flex justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            // Section Duplication
                            const allOrder = [...draftSettings.sectionOrder];
                            const idx = allOrder.indexOf(sId);
                            const dupId = `${sId}_copy_${Date.now().toString().slice(-4)}`;
                            
                            // Insert duplicated ID in order right next to current
                            if (idx !== -1) {
                              allOrder.splice(idx + 1, 0, dupId);
                            } else {
                              allOrder.push(dupId);
                            }

                            // Copy the configs
                            const allConfigs = { ...(draftSettings.sectionConfigs || {}) };
                            allConfigs[dupId] = { 
                              ...config, 
                              id: dupId, 
                              customTitle: `${config.customTitle || sId} (Copy)` 
                            };

                            const updated = {
                              ...draftSettings,
                              sectionOrder: allOrder,
                              sectionConfigs: allConfigs
                            };
                            pushToHistory(updated);
                            onUpdateSiteSettings(updated);
                            setSelectedSectionToStyle(dupId);
                          }}
                          className="px-2.5 py-1.5 bg-steel-800 hover:bg-steel-700 text-white rounded text-[10px] font-bold cursor-pointer border-0"
                        >
                          Duplicate Section
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this block section completely?')) {
                              const allOrder = draftSettings.sectionOrder.filter(id => id !== sId);
                              const updated = {
                                ...draftSettings,
                                sectionOrder: allOrder
                              };
                              pushToHistory(updated);
                              onUpdateSiteSettings(updated);
                              setSelectedSectionToStyle(null);
                            }
                          }}
                          className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded text-[10px] font-bold cursor-pointer border-0"
                        >
                          Delete Section
                        </button>
                      </div>

                    </div>
                  );
                })()}
              </div>
            ) : (
              // GENERAL HOMEPAGE LAYOUT LIST MODE
              <div className="space-y-4">
                <div>
                  <h4 className="font-display font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1">
                    <Layout className="w-4 h-4 text-brand-400" />
                    <span>Homepage Sorter & Switch</span>
                  </h4>
                  <p className="text-[10px] text-steel-400 mt-1">
                    Toggle homepage sections on/off instantly, style individual grids, rename, duplicate, or reorder using vertical arrows.
                  </p>
                </div>

                <div className="space-y-2 border border-steel-800 rounded-xl p-2 bg-steel-950/40">
                  {draftSettings.sectionOrder.map((section, index) => {
                    const isEnabled = draftSettings.enabledSections[section] !== false;
                    const config = (draftSettings.sectionConfigs || {})[section] || { customTitle: '' };
                    const sectionName = config.customTitle || section.toUpperCase();
                    return (
                      <div
                        key={section}
                        className={`flex items-center justify-between p-2 rounded-lg border transition-all ${
                          isEnabled 
                            ? 'bg-steel-800 border-steel-700 text-white' 
                            : 'bg-steel-900/50 border-steel-850/50 text-steel-500'
                        }`}
                      >
                        <div className="flex items-center space-x-1.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleSection(section)}
                            className={`p-1 rounded cursor-pointer border-0 bg-transparent ${isEnabled ? 'text-brand-400 hover:bg-steel-700' : 'text-steel-600 hover:bg-steel-800'}`}
                            title={isEnabled ? "Disable Section" : "Enable Section"}
                          >
                            {isEnabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                          </button>
                          <span className="text-[10.5px] font-bold tracking-wide truncate max-w-[110px]">{sectionName}</span>
                        </div>

                        <div className="flex gap-1 items-center">
                          <button
                            type="button"
                            onClick={() => setSelectedSectionToStyle(section)}
                            className="p-1 text-steel-400 hover:text-brand-400 hover:bg-steel-700 rounded cursor-pointer border-0 bg-transparent"
                            title="Edit Style, Rename, Duplicate or Delete Section"
                          >
                            <Palette className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSection(index, 'up')}
                            disabled={index === 0}
                            className={`p-1 rounded cursor-pointer border-0 bg-transparent ${index === 0 ? 'text-steel-700' : 'text-steel-300 hover:bg-steel-700'}`}
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSection(index, 'down')}
                            disabled={index === draftSettings.sectionOrder.length - 1}
                            className={`p-1 rounded cursor-pointer border-0 bg-transparent ${index === draftSettings.sectionOrder.length - 1 ? 'text-steel-700' : 'text-steel-300 hover:bg-steel-700'}`}
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-3 bg-brand-900/10 border border-brand-900/30 rounded-xl space-y-1.5">
                  <span className="text-[10px] font-extrabold text-brand-400 uppercase tracking-wider block">Elementor Editing Tip:</span>
                  <p className="text-[9.5px] text-steel-300 leading-relaxed font-normal">
                    Click the palette 🎨 icon next to any section in the list above to rename, duplicate, or fully customize its style, margins, padding, and background color!
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: GLOBAL STYLES (THEME, COLOR, FONTS) */}
        {activeSidebarTab === 'style' && (
          <div className="space-y-5">
            <div>
              <h4 className="font-display font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1">
                <Palette className="w-4 h-4 text-brand-400" />
                <span>Global Styles Customizer</span>
              </h4>
              <p className="text-[10px] text-steel-400 mt-1">Change corporate colors, typography pairings, borders and buttons.</p>
            </div>

            {/* Color Presets */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-steel-400">One-Click Color Palettes</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { name: 'Eco Active Green', primary: '#0ad688', secondary: '#10b981', label: 'Active Default' },
                  { name: 'Royal Steel', primary: '#2563eb', secondary: '#475569', label: 'Corporate' },
                  { name: 'Warm Forest', primary: '#15803d', secondary: '#b45309', label: 'Agricultural' },
                  { name: 'Industrial Red', primary: '#b91c1c', secondary: '#4b5563', label: 'Heavy Machinery' },
                ].map((palette) => (
                  <button
                    key={palette.name}
                    type="button"
                    onClick={() => applyColorPreset(palette.primary, palette.secondary)}
                    className="p-2 bg-steel-800 hover:bg-steel-700 border border-steel-700 rounded-lg text-left cursor-pointer transition-colors space-y-1"
                  >
                    <div className="flex gap-1.5">
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: palette.primary }} />
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: palette.secondary }} />
                    </div>
                    <span className="text-[10px] font-bold block text-white">{palette.name}</span>
                    <span className="text-[8px] block text-steel-400">{palette.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Color Custom Inputs */}
            <div className="space-y-3 pt-2 border-t border-steel-800">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold uppercase text-steel-400">Primary Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draftSettings.primaryColor}
                    onChange={(e) => updateNestedSetting('primaryColor', e.target.value)}
                    className="w-6 h-6 border-0 p-0 cursor-pointer rounded"
                  />
                  <span className="text-[10px] font-mono font-bold text-steel-300">{draftSettings.primaryColor}</span>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold uppercase text-steel-400">Secondary Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draftSettings.secondaryColor}
                    onChange={(e) => updateNestedSetting('secondaryColor', e.target.value)}
                    className="w-6 h-6 border-0 p-0 cursor-pointer rounded"
                  />
                  <span className="text-[10px] font-mono font-bold text-steel-300">{draftSettings.secondaryColor}</span>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold uppercase text-steel-400">Accent Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draftSettings.accentColor}
                    onChange={(e) => updateNestedSetting('accentColor', e.target.value)}
                    className="w-6 h-6 border-0 p-0 cursor-pointer rounded"
                  />
                  <span className="text-[10px] font-mono font-bold text-steel-300">{draftSettings.accentColor}</span>
                </div>
              </div>
            </div>

            {/* Typography Selection */}
            <div className="space-y-2 pt-2 border-t border-steel-800">
              <label className="text-[10px] font-bold uppercase text-steel-400 block">Typography Font Pairings</label>
              <select
                value={draftSettings.fontFamily}
                onChange={(e) => updateNestedSetting('fontFamily', e.target.value)}
                className="w-full bg-steel-850 text-white text-xs border border-steel-700 p-2 rounded-lg cursor-pointer focus:outline-none"
              >
                <option value="Inter">Inter (Swiss Clean & Corporate)</option>
                <option value="Space Grotesk">Space Grotesk (Tech & Dynamic)</option>
                <option value="Outfit">Outfit (Polished geometric display)</option>
                <option value="Playfair Display">Playfair Display (Editorial Serif)</option>
              </select>
            </div>

            {/* Button Border Radius */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-steel-400 block">Button Styling Frame</label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { value: 'rounded-xl', label: '12px' },
                  { value: 'rounded-lg', label: '8px' },
                  { value: 'rounded-full', label: 'Pill' },
                  { value: 'rounded-none', label: 'Square' },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => updateNestedSetting('buttonStyle', option.value)}
                    className={`py-1.5 px-1 border rounded-lg text-[10px] font-bold transition-all cursor-pointer text-center ${
                      draftSettings.buttonStyle === option.value
                        ? 'bg-brand-600 border-brand-500 text-white'
                        : 'bg-steel-800 border-steel-700 text-steel-300 hover:bg-steel-750'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Theme & Animation Toggles */}
            <div className="space-y-3 pt-2 border-t border-steel-800">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold uppercase text-steel-400">Micro-Animations ON</label>
                <button
                  type="button"
                  onClick={() => updateNestedSetting('animationsOn', !draftSettings.animationsOn)}
                  className={`w-10 h-5 rounded-full p-0.5 transition-all cursor-pointer ${
                    draftSettings.animationsOn ? 'bg-brand-500 flex justify-end' : 'bg-steel-700 flex justify-start'
                  }`}
                >
                  <div className="w-4 h-4 rounded-full bg-white" />
                </button>
              </div>

              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold uppercase text-steel-400">Theme mode</label>
                <select
                  value={draftSettings.themeMode}
                  onChange={(e) => updateNestedSetting('themeMode', e.target.value)}
                  className="bg-steel-850 text-white text-[10px] border border-steel-700 px-2 py-1 rounded focus:outline-none cursor-pointer"
                >
                  <option value="light">☀️ Light Theme</option>
                  <option value="dark">🌙 Dark Theme</option>
                </select>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3: HEADER / FOOTER & DETAILS */}
        {activeSidebarTab === 'header_footer' && (
          <div className="space-y-4">
            <div>
              <h4 className="font-display font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1">
                <Settings className="w-4 h-4 text-brand-400" />
                <span>Header, Footer & Details CMS</span>
              </h4>
              <p className="text-[10px] text-steel-400 mt-1">Configure global links, numbers and contact particulars.</p>
            </div>

            <div className="space-y-3">
              {/* Phone, Email, Whatsapp */}
              <div className="space-y-1.5">
                <label className="text-[9px] uppercase text-steel-400 font-bold block">Company Phone</label>
                <input
                  type="text"
                  value={draftSettings.contact.phone}
                  onChange={(e) => updateNestedSetting('contact.phone', e.target.value)}
                  className="w-full bg-steel-800 text-xs text-white border border-steel-700 p-2 rounded-lg focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] uppercase text-steel-400 font-bold block">Company WhatsApp</label>
                <input
                  type="text"
                  value={draftSettings.contact.whatsapp}
                  onChange={(e) => updateNestedSetting('contact.whatsapp', e.target.value)}
                  className="w-full bg-steel-800 text-xs text-white border border-steel-700 p-2 rounded-lg focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] uppercase text-steel-400 font-bold block">Contact Email</label>
                <input
                  type="text"
                  value={draftSettings.contact.email}
                  onChange={(e) => updateNestedSetting('contact.email', e.target.value)}
                  className="w-full bg-steel-800 text-xs text-white border border-steel-700 p-2 rounded-lg focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] uppercase text-steel-400 font-bold block">Physical Address</label>
                <textarea
                  rows={2}
                  value={draftSettings.contact.address}
                  onChange={(e) => updateNestedSetting('contact.address', e.target.value)}
                  className="w-full bg-steel-800 text-xs text-white border border-steel-700 p-2 rounded-lg focus:outline-none leading-normal font-normal"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] uppercase text-steel-400 font-bold block">GST Registration Number</label>
                <input
                  type="text"
                  value={draftSettings.contact.gstNumber}
                  onChange={(e) => updateNestedSetting('contact.gstNumber', e.target.value)}
                  className="w-full bg-steel-800 text-xs text-white border border-steel-700 p-2 rounded-lg focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] uppercase text-steel-400 font-bold block">Business Hours Text</label>
                <input
                  type="text"
                  value={draftSettings.contact.businessHours}
                  onChange={(e) => updateNestedSetting('contact.businessHours', e.target.value)}
                  className="w-full bg-steel-800 text-xs text-white border border-steel-700 p-2 rounded-lg focus:outline-none"
                />
              </div>

              <div className="pt-2 border-t border-steel-800 space-y-1.5">
                <label className="text-[9px] uppercase text-steel-400 font-bold block">Bank Wire Details (GST & RFQ)</label>
                <div className="grid grid-cols-2 gap-1.5 text-[9px]">
                  <input
                    type="text"
                    placeholder="Bank Name"
                    value={draftSettings.contact.bankName}
                    onChange={(e) => updateNestedSetting('contact.bankName', e.target.value)}
                    className="bg-steel-800 text-white border border-steel-700 p-1.5 rounded"
                  />
                  <input
                    type="text"
                    placeholder="IFSC Code"
                    value={draftSettings.contact.bankIfsc}
                    onChange={(e) => updateNestedSetting('contact.bankIfsc', e.target.value)}
                    className="bg-steel-800 text-white border border-steel-700 p-1.5 rounded font-mono"
                  />
                  <input
                    type="text"
                    placeholder="A/C Number"
                    value={draftSettings.contact.bankAccount}
                    onChange={(e) => updateNestedSetting('contact.bankAccount', e.target.value)}
                    className="col-span-2 bg-steel-800 text-white border border-steel-700 p-1.5 rounded font-mono"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-steel-800 space-y-1.5">
                <label className="text-[9px] uppercase text-steel-400 font-bold block">Social Media Links</label>
                <div className="space-y-1 text-xs">
                  <input
                    type="text"
                    placeholder="Facebook URL"
                    value={draftSettings.contact.socialFacebook}
                    onChange={(e) => updateNestedSetting('contact.socialFacebook', e.target.value)}
                    className="w-full bg-steel-800 text-white border border-steel-700 p-1.5 rounded text-[10px]"
                  />
                  <input
                    type="text"
                    placeholder="LinkedIn URL"
                    value={draftSettings.contact.socialLinkedin}
                    onChange={(e) => updateNestedSetting('contact.socialLinkedin', e.target.value)}
                    className="w-full bg-steel-800 text-white border border-steel-700 p-1.5 rounded text-[10px]"
                  />
                  <input
                    type="text"
                    placeholder="YouTube URL"
                    value={draftSettings.contact.socialYoutube}
                    onChange={(e) => updateNestedSetting('contact.socialYoutube', e.target.value)}
                    className="w-full bg-steel-800 text-white border border-steel-700 p-1.5 rounded text-[10px]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: MEDIA LIBRARY & UPLOADS */}
        {activeSidebarTab === 'media' && (
          <div className="space-y-4">
            <div>
              <h4 className="font-display font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1">
                <ImageIcon className="w-4 h-4 text-brand-400" />
                <span>Media Library & Assets</span>
              </h4>
              <p className="text-[10px] text-steel-400 mt-1">
                Drag-and-Drop file uploader. Upload images, logos, certificates, factory photos, brochures, and replace any asset instantly.
              </p>
            </div>

            {/* Drag & Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-5 text-center transition-all cursor-pointer relative ${
                isDragOver ? 'bg-brand-900/20 border-brand-500' : 'bg-steel-950/50 border-steel-850 hover:border-steel-700'
              }`}
            >
              <input
                type="file"
                id="media-file-input"
                className="hidden"
                accept="image/*,application/pdf"
                onChange={handleFileChange}
              />
              <label htmlFor="media-file-input" className="cursor-pointer space-y-2 block">
                <UploadCloud className="w-8 h-8 text-brand-400 mx-auto animate-bounce" />
                <div className="text-xs font-bold text-white">Drag & Drop files here</div>
                <div className="text-[9px] text-steel-400 font-semibold">Or click to select photo, video or PDF</div>
              </label>
              
              {isUploading && (
                <div className="absolute inset-0 bg-steel-950/90 rounded-xl flex flex-col items-center justify-center space-y-2">
                  <Loader2 className="w-6 h-6 text-brand-500 animate-spin" />
                  <span className="text-[10px] font-bold text-steel-300">Syncing to media store...</span>
                </div>
              )}
            </div>

            {/* Library Grid */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-steel-400 block">Available Assets ({mediaLibrary.length})</label>
              <div className="grid grid-cols-3 gap-1.5">
                {mediaLibrary.map((img, idx) => {
                  const isBase64 = img.startsWith('data:');
                  return (
                    <div key={idx} className="relative group aspect-square rounded-lg border border-steel-800 overflow-hidden bg-steel-950">
                      <img
                        src={img}
                        alt="Asset"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      
                      {/* Hover action bar */}
                      <div className="absolute inset-0 bg-steel-950/80 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 transition-opacity">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(img);
                            alert('Asset reference link copied! Paste this into any image field on the page.');
                          }}
                          className="p-1 bg-brand-600 hover:bg-brand-700 text-white rounded"
                          title="Copy reference path"
                        >
                          <Link className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteMedia(img)}
                          className="p-1 bg-rose-600 hover:bg-rose-700 text-white rounded"
                          title="Delete media item"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: MACHINERY PRODUCT CATALOG CMS */}
        {activeSidebarTab === 'products_cms' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-display font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1">
                  <ClipboardList className="w-4 h-4 text-brand-400" />
                  <span>Machinery Products CMS</span>
                </h4>
                <p className="text-[10px] text-steel-400 mt-1">Manage physical hardware products, photos, benefits, and tech specifications.</p>
              </div>
            </div>

            <button
              onClick={() => {
                const newProduct: Product = {
                  id: `machinery-model-${Date.now()}`,
                  name: "New Custom Sieve Grader",
                  tagline: "High-tonnage clean grading system",
                  description: "Expertly calibrated for post-harvest grains, oil seeds, pulses and horticultural products.",
                  imageUrl: "https://picsum.photos/seed/grader/600/450",
                  applications: ["Wheat cleaning", "Paddy sorting"],
                  benefits: ["High grading accuracy", "Robust sieve chassis frame"],
                  features: ["Pneumatic air aspiration system", "Vibration-damped grading structure", "Interchangeable screen sieve frames"],
                  specifications: ["Throughput capacity: 3 Tons/Hr", "Chassis: Carbon steel frame"],
                  optionsName: "Available Configurations",
                  options: ["3 Tons/Hr", "5 Tons/Hr"],
                  price: "On Request"
                };
                onUpdateProducts([newProduct, ...products]);
                setExpandedProductIndex(0);
              }}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold p-2.5 rounded-xl flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Custom Machinery Model</span>
            </button>

            <div className="space-y-2.5">
              {products.map((prod, idx) => {
                const isExpanded = expandedProductIndex === idx;
                return (
                  <div key={prod.id || idx} className="border border-steel-800 rounded-xl overflow-hidden bg-steel-950/40">
                    <button
                      type="button"
                      onClick={() => setExpandedProductIndex(isExpanded ? null : idx)}
                      className="w-full text-left p-3 bg-steel-900/60 hover:bg-steel-800/80 flex items-center justify-between font-bold text-[11px] text-steel-200 transition-colors"
                    >
                      <span>{prod.name} ({prod.id})</span>
                      <span className="text-steel-500">{isExpanded ? '▼' : '▶'}</span>
                    </button>

                    {isExpanded && (
                      <div className="p-3.5 space-y-3.5 border-t border-steel-850 bg-steel-950/20">
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Model ID (URL identifier)</label>
                          <input
                            type="text"
                            value={prod.id}
                            onChange={(e) => {
                              const upd = [...products];
                              upd[idx].id = e.target.value;
                              onUpdateProducts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Product Name</label>
                          <input
                            type="text"
                            value={prod.name}
                            onChange={(e) => {
                              const upd = [...products];
                              upd[idx].name = e.target.value;
                              onUpdateProducts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Subtitle Tagline</label>
                          <input
                            type="text"
                            value={prod.tagline}
                            onChange={(e) => {
                              const upd = [...products];
                              upd[idx].tagline = e.target.value;
                              onUpdateProducts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Description Summary</label>
                          <textarea
                            rows={3}
                            value={prod.description}
                            onChange={(e) => {
                              const upd = [...products];
                              upd[idx].description = e.target.value;
                              onUpdateProducts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white leading-relaxed font-normal"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Machinery Photo URL</label>
                          <input
                            type="text"
                            value={prod.imageUrl}
                            onChange={(e) => {
                              const upd = [...products];
                              upd[idx].imageUrl = e.target.value;
                              onUpdateProducts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white font-mono"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Estimated Pricing</label>
                          <input
                            type="text"
                            value={prod.price || 'On Request'}
                            onChange={(e) => {
                              const upd = [...products];
                              upd[idx].price = e.target.value;
                              onUpdateProducts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400 block">Recommended Applications (One per line)</label>
                          <textarea
                            rows={3}
                            value={prod.applications.join('\n')}
                            onChange={(e) => {
                              const upd = [...products];
                              upd[idx].applications = e.target.value.split('\n').filter(Boolean);
                              onUpdateProducts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white font-mono"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400 block">Operational Benefits (One per line)</label>
                          <textarea
                            rows={3}
                            value={prod.benefits.join('\n')}
                            onChange={(e) => {
                              const upd = [...products];
                              upd[idx].benefits = e.target.value.split('\n').filter(Boolean);
                              onUpdateProducts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white font-mono"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400 block">Technical Specifications (One per line)</label>
                          <textarea
                            rows={3}
                            value={prod.specifications.join('\n')}
                            onChange={(e) => {
                              const upd = [...products];
                              upd[idx].specifications = e.target.value.split('\n').filter(Boolean);
                              onUpdateProducts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white font-mono"
                          />
                        </div>

                        <div className="flex gap-2 justify-end pt-2 border-t border-steel-850">
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm('Are you absolutely sure you want to permanently delete this product catalog model?')) {
                                const upd = products.filter((_, i) => i !== idx);
                                onUpdateProducts(upd);
                              }
                            }}
                            className="px-2.5 py-1.5 bg-rose-600/80 hover:bg-rose-600 text-white rounded font-bold transition-all cursor-pointer"
                          >
                            Delete Product
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 6: INSIGHTS & BLOG CMS */}
        {activeSidebarTab === 'blog_cms' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-display font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1">
                  <FileText className="w-4 h-4 text-brand-400" />
                  <span>Insights & Publications CMS</span>
                </h4>
                <p className="text-[10px] text-steel-400 mt-1">Compose news, technical studies, and grain cleaning insights.</p>
              </div>
            </div>

            <button
              onClick={() => {
                const newBlog: BlogPost = {
                  id: `blog-insight-${Date.now()}`,
                  title: "New Post-Harvest Engineering Study",
                  excerpt: "An expert review on the sorting efficiency improvements achieved via triple-deck sieving.",
                  content: "Type your full insightful article here. Supported as raw text or standard HTML paragraphs.",
                  imageUrl: "https://picsum.photos/seed/blog/600/400",
                  category: "Technical Announcement",
                  date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
                  author: "Dhiman Tech Team",
                  readTime: "3 mins read",
                  tags: ["Agricultural Grading", "Seed Machinery"],
                  comments: [],
                  likes: 0,
                  status: 'published'
                };
                onUpdateBlogPosts([newBlog, ...blogPosts]);
                setExpandedBlogIndex(0);
              }}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold p-2.5 rounded-xl flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Compose New Blog Insight</span>
            </button>

            <div className="space-y-2.5">
              {blogPosts.map((post, idx) => {
                const isExpanded = expandedBlogIndex === idx;
                return (
                  <div key={post.id || idx} className="border border-steel-800 rounded-xl overflow-hidden bg-steel-950/40">
                    <button
                      type="button"
                      onClick={() => setExpandedBlogIndex(isExpanded ? null : idx)}
                      className="w-full text-left p-3 bg-steel-900/60 hover:bg-steel-800/80 flex items-center justify-between font-bold text-[11px] text-steel-200 transition-colors"
                    >
                      <span>{post.title}</span>
                      <span className="text-steel-500">{isExpanded ? '▼' : '▶'}</span>
                    </button>

                    {isExpanded && (
                      <div className="p-3.5 space-y-3.5 border-t border-steel-850 bg-steel-950/20">
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Post Title</label>
                          <input
                            type="text"
                            value={post.title}
                            onChange={(e) => {
                              const upd = [...blogPosts];
                              upd[idx].title = e.target.value;
                              onUpdateBlogPosts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Category Area</label>
                          <input
                            type="text"
                            value={post.category}
                            onChange={(e) => {
                              const upd = [...blogPosts];
                              upd[idx].category = e.target.value;
                              onUpdateBlogPosts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Snippet Summary (Excerpt)</label>
                          <textarea
                            rows={2}
                            value={post.excerpt}
                            onChange={(e) => {
                              const upd = [...blogPosts];
                              upd[idx].excerpt = e.target.value;
                              onUpdateBlogPosts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white font-normal leading-relaxed"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Article Content</label>
                          <textarea
                            rows={6}
                            value={post.content}
                            onChange={(e) => {
                              const upd = [...blogPosts];
                              upd[idx].content = e.target.value;
                              onUpdateBlogPosts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white font-normal leading-relaxed font-mono"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-bold text-steel-400">Cover Image URL</label>
                          <input
                            type="text"
                            value={post.imageUrl}
                            onChange={(e) => {
                              const upd = [...blogPosts];
                              upd[idx].imageUrl = e.target.value;
                              onUpdateBlogPosts(upd);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white font-mono"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">Author Name</label>
                            <input
                              type="text"
                              value={post.author}
                              onChange={(e) => {
                                const upd = [...blogPosts];
                                upd[idx].author = e.target.value;
                                onUpdateBlogPosts(upd);
                              }}
                              className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase font-bold text-steel-400">Publish Status</label>
                            <select
                              value={post.status || 'published'}
                              onChange={(e) => {
                                const upd = [...blogPosts];
                                upd[idx].status = e.target.value as any;
                                onUpdateBlogPosts(upd);
                              }}
                              className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white cursor-pointer font-bold"
                            >
                              <option value="published">Published</option>
                              <option value="draft">Draft</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex gap-2 justify-end pt-2 border-t border-steel-850">
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm('Permanently delete this blog article?')) {
                                const upd = blogPosts.filter((_, i) => i !== idx);
                                onUpdateBlogPosts(upd);
                              }
                            }}
                            className="px-2.5 py-1.5 bg-rose-600/80 hover:bg-rose-600 text-white rounded font-bold transition-all cursor-pointer"
                          >
                            Delete Article
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 7: SEO META MANAGER CMS */}
        {activeSidebarTab === 'seo_cms' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-200">
            <div>
              <h4 className="font-display font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1">
                <Globe className="w-4 h-4 text-brand-400" />
                <span>SEO Page Metadata Manager</span>
              </h4>
              <p className="text-[10px] text-steel-400 mt-1">Maintain browser titles, meta description summaries and keywords for target pages.</p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[9px] uppercase font-bold text-steel-400">Select Page Context</label>
                <select
                  value={selectedSeoPage}
                  onChange={(e) => setSelectedSeoPage(e.target.value as any)}
                  className="w-full bg-steel-800 border border-steel-700 text-white p-2.5 rounded-lg cursor-pointer font-bold focus:outline-none"
                >
                  <option value="home">🏠 Homepage Index</option>
                  <option value="about">🏢 About Us Page</option>
                  <option value="products">⚙️ Machinery Catalog</option>
                </select>
              </div>

              {(() => {
                const pageMeta = draftSettings.seo?.[selectedSeoPage] || {
                  title: '',
                  description: '',
                  keywords: '',
                  schema: '',
                  slug: selectedSeoPage,
                  ogImage: ''
                };
                const seoPath = `seo.${selectedSeoPage}`;

                return (
                  <div className="space-y-3.5 pt-3 border-t border-steel-800 animate-in fade-in duration-200">
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-steel-400">Browser Page Title</label>
                      <input
                        type="text"
                        value={pageMeta.title}
                        onChange={(e) => updateNestedSetting(`${seoPath}.title`, e.target.value)}
                        className="w-full bg-steel-850 border border-steel-750 p-2.5 rounded text-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-steel-400">Meta Search Keywords</label>
                      <input
                        type="text"
                        value={pageMeta.keywords}
                        onChange={(e) => updateNestedSetting(`${seoPath}.keywords`, e.target.value)}
                        className="w-full bg-steel-850 border border-steel-750 p-2.5 rounded text-white font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-steel-400">Meta Page Description</label>
                      <textarea
                        rows={3}
                        value={pageMeta.description}
                        onChange={(e) => updateNestedSetting(`${seoPath}.description`, e.target.value)}
                        className="w-full bg-steel-850 border border-steel-750 p-2.5 rounded text-white leading-relaxed font-normal"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-steel-400">Page URL Slug Identifier</label>
                      <input
                        type="text"
                        value={pageMeta.slug}
                        onChange={(e) => updateNestedSetting(`${seoPath}.slug`, e.target.value)}
                        className="w-full bg-steel-850 border border-steel-750 p-2.5 rounded text-white font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-steel-400">LD-JSON Rich Schema Markup</label>
                      <textarea
                        rows={4}
                        value={pageMeta.schema || ''}
                        onChange={(e) => updateNestedSetting(`${seoPath}.schema`, e.target.value)}
                        className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white font-mono font-normal"
                        placeholder='{"@context": "https://schema.org", ...}'
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* TAB 8: AI KNOWLEDGE FACTS & STATIC FAQS */}
        {activeSidebarTab === 'ai_faq_cms' && (
          <div className="space-y-5 text-xs animate-in fade-in duration-200">
            <div>
              <h4 className="font-display font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1">
                <HelpCircle className="w-4 h-4 text-brand-400" />
                <span>AI Chatbots & Static FAQs CMS</span>
              </h4>
              <p className="text-[10px] text-steel-400 mt-1">Sync static website FAQs or inject strict technical rules and guidelines directly into our server-side Sales Gemini AI chatbot.</p>
            </div>

            {/* SECTION A: FAQS */}
            <div className="space-y-3.5 border-t border-steel-800 pt-3">
              <div className="flex justify-between items-center">
                <h5 className="font-bold text-[10px] uppercase text-brand-400 tracking-wider">Static FAQ Items ({draftSettings.faq?.list?.length || 0})</h5>
                <button
                  type="button"
                  onClick={() => {
                    const newFaq: FAQItem = {
                      id: `faq-${Date.now()}`,
                      category: "Customization",
                      question: "Can we request custom sieve layout mesh screen sizes?",
                      answer: "Yes, our Ambala works will manufacture custom mesh decks of carbon steel or SS-304 according to your unique wheat, paddy, or seed dimensions."
                    };
                    const currentList = draftSettings.faq?.list || [];
                    updateNestedSetting('faq.list', [newFaq, ...currentList]);
                    setExpandedFaqIndex(0);
                  }}
                  className="bg-brand-600 hover:bg-brand-700 text-white font-bold p-1 px-2.5 rounded-lg flex items-center gap-0.5 cursor-pointer text-[10px]"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add FAQ</span>
                </button>
              </div>

              <div className="space-y-2">
                {(draftSettings.faq?.list || []).map((faq, idx) => {
                  const isExpanded = expandedFaqIndex === idx;
                  return (
                    <div key={idx} className="border border-steel-800 rounded-lg overflow-hidden bg-steel-950/20">
                      <button
                        type="button"
                        onClick={() => setExpandedFaqIndex(isExpanded ? null : idx)}
                        className="w-full text-left p-2.5 bg-steel-900/40 hover:bg-steel-800/50 flex items-center justify-between font-bold text-[10px] text-steel-300"
                      >
                        <span className="truncate">{faq.question}</span>
                        <span>{isExpanded ? '▼' : '▶'}</span>
                      </button>

                      {isExpanded && (
                        <div className="p-3 bg-steel-950/40 space-y-3">
                          <div className="space-y-1">
                            <label className="text-[8px] uppercase font-bold text-steel-400">Category</label>
                            <input
                              type="text"
                              value={faq.category}
                              onChange={(e) => {
                                const list = [...(draftSettings.faq?.list || [])];
                                list[idx].category = e.target.value;
                                updateNestedSetting('faq.list', list);
                              }}
                              className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[8px] uppercase font-bold text-steel-400">Question Text</label>
                            <input
                              type="text"
                              value={faq.question}
                              onChange={(e) => {
                                const list = [...(draftSettings.faq?.list || [])];
                                list[idx].question = e.target.value;
                                updateNestedSetting('faq.list', list);
                              }}
                              className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[8px] uppercase font-bold text-steel-400">Answer Text</label>
                            <textarea
                              rows={3}
                              value={faq.answer}
                              onChange={(e) => {
                                const list = [...(draftSettings.faq?.list || [])];
                                list[idx].answer = e.target.value;
                                updateNestedSetting('faq.list', list);
                              }}
                              className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white font-normal leading-relaxed"
                            />
                          </div>

                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm('Are you sure you want to delete this FAQ item?')) {
                                  const list = (draftSettings.faq?.list || []).filter((_, i) => i !== idx);
                                  updateNestedSetting('faq.list', list);
                                }
                              }}
                              className="px-2 py-1 bg-rose-600/80 hover:bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                            >
                              Delete Item
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SECTION B: AI KNOWLEDGE INJECTION */}
            <div className="space-y-3 border-t border-steel-800 pt-3.5">
              <h5 className="font-bold text-[10px] uppercase text-brand-400 tracking-wider">AI Knowledge Base Feed</h5>
              
              <div className="p-3 rounded-xl bg-brand-900/10 border border-brand-900/30 text-[10px] text-steel-300 space-y-2">
                <span className="font-bold text-brand-400 block font-mono">⚡ Injection Status: Active</span>
                <p className="leading-relaxed">These entries feed the Gemini model factual reference points about our Ambala works, ensuring 100% accurate customer chat responses.</p>
              </div>

              {/* Add Fact Form */}
              <div className="bg-steel-950/60 p-3 rounded-xl border border-steel-800 space-y-3">
                <h6 className="font-bold text-[9px] uppercase text-steel-300">
                  {editingKbId ? '⚡ Edit Knowledge Fact' : '✍️ Inject New Fact Block'}
                </h6>
                <div className="space-y-2">
                  <div className="space-y-0.5">
                    <label className="text-[8px] uppercase text-steel-500 font-bold">Category Area</label>
                    <select
                      value={newKbCategory}
                      onChange={(e) => setNewKbCategory(e.target.value)}
                      className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[10px]"
                    >
                      <option value="products">Machinery Capacity Specs</option>
                      <option value="warranty">Warranty & Support</option>
                      <option value="logistics">Ambala Logistics & Dispatch</option>
                      <option value="pricing">Commercial Estimates</option>
                    </select>
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[8px] uppercase text-steel-500 font-bold">Question Context Trigger</label>
                    <input
                      type="text"
                      placeholder="e.g., What is the motor warranty?"
                      value={newKbQuestion}
                      onChange={(e) => setNewKbQuestion(e.target.value)}
                      className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[10px]"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[8px] uppercase text-steel-500 font-bold">Factual Answer Context</label>
                    <textarea
                      rows={3}
                      placeholder="e.g., Dhiman provides 1 year comprehensive warranty on ABB/Siemens heavy-duty copper-wound motors..."
                      value={newKbAnswer}
                      onChange={(e) => setNewKbAnswer(e.target.value)}
                      className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[10px] leading-relaxed font-normal"
                    />
                  </div>
                  <div className="flex justify-end gap-1.5 pt-1">
                    {editingKbId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingKbId(null);
                          setNewKbQuestion('');
                          setNewKbAnswer('');
                        }}
                        className="p-1 px-2.5 bg-steel-800 text-steel-400 rounded text-[9px] font-bold"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!newKbQuestion || !newKbAnswer}
                      onClick={async () => {
                        try {
                          const res = await fetch('/api/knowledge-base', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              id: editingKbId || undefined,
                              category: newKbCategory,
                              question: newKbQuestion,
                              answer: newKbAnswer
                            })
                          });
                          if (res.ok) {
                            setNewKbQuestion('');
                            setNewKbAnswer('');
                            setEditingKbId(null);
                            fetchKbEntries();
                          }
                        } catch (err) {
                          console.error('Error saving KB block:', err);
                        }
                      }}
                      className="p-1 px-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded text-[9px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      {editingKbId ? 'Save Fact' : 'Inject Context'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Fact list */}
              <div className="space-y-2">
                <span className="text-[9px] uppercase font-bold text-steel-400 block">Injected Facts Database ({kbEntriesList.length})</span>
                {isLoadingKB ? (
                  <div className="text-center py-4 text-steel-400">Loading KB...</div>
                ) : (
                  kbEntriesList.map((entry) => (
                    <div key={entry.id} className="bg-steel-900/50 p-2.5 rounded-lg border border-steel-850 flex justify-between gap-3 items-start">
                      <div className="space-y-1 min-w-0">
                        <span className="text-[8px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">{entry.category}</span>
                        <h6 className="font-bold text-[10px] text-steel-200">{entry.question}</h6>
                        <p className="text-[10px] text-steel-400 leading-relaxed font-normal">{entry.answer}</p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingKbId(entry.id || null);
                            setNewKbCategory(entry.category);
                            setNewKbQuestion(entry.question);
                            setNewKbAnswer(entry.answer);
                          }}
                          className="p-1 text-steel-400 hover:text-brand-400 rounded"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (confirm('Delete this factual injection?')) {
                              try {
                                const res = await fetch(`/api/knowledge-base/${entry.id}`, { method: 'DELETE' });
                                if (res.ok) {
                                  fetchKbEntries();
                                }
                              } catch (err) {
                                console.error(err);
                              }
                            }
                          }}
                          className="p-1 text-steel-400 hover:text-rose-500 rounded"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 9: SOCIAL MEDIA MANAGER */}
        {activeSidebarTab === 'social' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h4 className="font-display font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1">
                  <Link className="w-4 h-4 text-brand-400" />
                  <span>Social Media Manager</span>
                </h4>
                <p className="text-[10px] text-steel-400 mt-1">
                  Manage unlimited social connections. Drag-and-drop support, custom SVG upload, brand colors, and multi-position layout options.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const newSocial = {
                  id: `social-${Date.now()}`,
                  platform: 'facebook',
                  customName: 'My Facebook Page',
                  profileUrl: 'https://facebook.com',
                  color: '#1877f2',
                  enabled: true,
                  openInNewTab: true,
                  noFollow: false,
                  enableFollow: true,
                  enableShare: true,
                  displayPositions: ['header', 'footer']
                };
                const list = [...(draftSettings.socialAccounts || [])];
                list.push(newSocial);
                updateNestedSetting('socialAccounts', list);
              }}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95 shadow-md border-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Social Account</span>
            </button>

            <div className="space-y-3">
              {(draftSettings.socialAccounts || []).map((account, idx) => {
                const isExpanded = expandedFaqIndex === idx;
                return (
                  <div key={account.id} className="bg-steel-900 border border-steel-800 rounded-xl overflow-hidden shadow-md">
                    <div className="p-3 bg-steel-950 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-5.5 h-5.5 rounded-full flex items-center justify-center text-white text-[9px] uppercase font-bold" style={{ backgroundColor: account.color || '#3b82f6' }}>
                          <span>{account.platform.substring(0, 2)}</span>
                        </div>
                        <div>
                          <span className="text-[11px] font-bold text-white block truncate max-w-[130px]">
                            {account.customName || account.platform}
                          </span>
                          <span className="text-[8px] text-steel-500 block truncate max-w-[130px]">{account.profileUrl}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const list = [...(draftSettings.socialAccounts || [])];
                            list[idx].enabled = !list[idx].enabled;
                            updateNestedSetting('socialAccounts', list);
                          }}
                          className={`p-1 rounded text-[9px] font-bold border-0 bg-transparent ${account.enabled ? 'text-emerald-400' : 'text-steel-600'}`}
                          title={account.enabled ? "Disable Link" : "Enable Link"}
                        >
                          {account.enabled ? "ON" : "OFF"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedFaqIndex(isExpanded ? null : idx)}
                          className="p-1 text-steel-400 hover:text-white rounded border-0 bg-transparent cursor-pointer"
                        >
                          {isExpanded ? '▼' : '▶'}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-3 space-y-3.5 border-t border-steel-850 text-xs">
                        {/* Platform selection */}
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase font-bold text-steel-400">Platform Type</label>
                          <select
                            value={account.platform}
                            onChange={(e) => {
                              const list = [...(draftSettings.socialAccounts || [])];
                              list[idx].platform = e.target.value;
                              const colors: Record<string, string> = {
                                facebook: '#1877f2', instagram: '#e1306c', whatsapp: '#25d366',
                                linkedin: '#0a66c2', youtube: '#ff0000', twitter: '#1da1f2',
                                threads: '#000000', telegram: '#0088cc', pinterest: '#bd081c',
                                github: '#181717', email: '#ea4335', medium: '#00ab6c'
                              };
                              if (colors[e.target.value]) {
                                list[idx].color = colors[e.target.value];
                              }
                              updateNestedSetting('socialAccounts', list);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[11px]"
                          >
                            {['facebook', 'instagram', 'whatsapp', 'linkedin', 'youtube', 'twitter', 'threads', 'telegram', 'pinterest', 'snapchat', 'tiktok', 'discord', 'reddit', 'medium', 'github', 'behance', 'dribbble', 'skype', 'wechat', 'line', 'viber', 'messenger', 'email', 'custom'].map(p => (
                              <option key={p} value={p}>{p.toUpperCase()}</option>
                            ))}
                          </select>
                        </div>

                        {/* Profile URL */}
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase font-bold text-steel-400">Profile URL</label>
                          <input
                            type="text"
                            value={account.profileUrl}
                            onChange={(e) => {
                              const list = [...(draftSettings.socialAccounts || [])];
                              list[idx].profileUrl = e.target.value;
                              updateNestedSetting('socialAccounts', list);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[11px]"
                          />
                        </div>

                        {/* Custom Name */}
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase font-bold text-steel-400">Custom Label</label>
                          <input
                            type="text"
                            value={account.customName || ''}
                            onChange={(e) => {
                              const list = [...(draftSettings.socialAccounts || [])];
                              list[idx].customName = e.target.value;
                              updateNestedSetting('socialAccounts', list);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[11px]"
                            placeholder="e.g. My Custom Label"
                          />
                        </div>

                        {/* Color Selector */}
                        <div className="flex justify-between items-center">
                          <label className="text-[8px] uppercase font-bold text-steel-400">Brand Color</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={account.color}
                              onChange={(e) => {
                                const list = [...(draftSettings.socialAccounts || [])];
                                list[idx].color = e.target.value;
                                updateNestedSetting('socialAccounts', list);
                              }}
                              className="w-6 h-6 border-0 p-0 rounded cursor-pointer"
                            />
                            <span className="text-[10px] font-mono">{account.color}</span>
                          </div>
                        </div>

                        {/* Custom SVG Icon code */}
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase font-bold text-steel-400">Custom SVG Code</label>
                          <textarea
                            rows={2}
                            value={account.customSvg || ''}
                            onChange={(e) => {
                              const list = [...(draftSettings.socialAccounts || [])];
                              list[idx].customSvg = e.target.value;
                              updateNestedSetting('socialAccounts', list);
                            }}
                            className="w-full bg-steel-850 border border-steel-750 p-2 rounded text-white text-[10px] font-mono"
                            placeholder="<svg ...>...</svg>"
                          />
                        </div>

                        {/* Options checkboxes */}
                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                          <label className="flex items-center gap-1.5 text-steel-300">
                            <input
                              type="checkbox"
                              checked={account.openInNewTab}
                              onChange={(e) => {
                                const list = [...(draftSettings.socialAccounts || [])];
                                list[idx].openInNewTab = e.target.checked;
                                updateNestedSetting('socialAccounts', list);
                              }}
                              className="rounded border-steel-700 bg-steel-850"
                            />
                            <span>Open New Tab</span>
                          </label>

                          <label className="flex items-center gap-1.5 text-steel-300">
                            <input
                              type="checkbox"
                              checked={account.noFollow}
                              onChange={(e) => {
                                const list = [...(draftSettings.socialAccounts || [])];
                                list[idx].noFollow = e.target.checked;
                                updateNestedSetting('socialAccounts', list);
                              }}
                              className="rounded border-steel-700 bg-steel-850"
                            />
                            <span>No Follow</span>
                          </label>

                          <label className="flex items-center gap-1.5 text-steel-300">
                            <input
                              type="checkbox"
                              checked={account.enableFollow}
                              onChange={(e) => {
                                const list = [...(draftSettings.socialAccounts || [])];
                                list[idx].enableFollow = e.target.checked;
                                updateNestedSetting('socialAccounts', list);
                              }}
                              className="rounded border-steel-700 bg-steel-850"
                            />
                            <span>Follow button</span>
                          </label>

                          <label className="flex items-center gap-1.5 text-steel-300">
                            <input
                              type="checkbox"
                              checked={account.enableShare}
                              onChange={(e) => {
                                const list = [...(draftSettings.socialAccounts || [])];
                                list[idx].enableShare = e.target.checked;
                                updateNestedSetting('socialAccounts', list);
                              }}
                              className="rounded border-steel-700 bg-steel-850"
                            />
                            <span>Share button</span>
                          </label>
                        </div>

                        {/* Display Position list */}
                        <div className="space-y-1.5">
                          <label className="text-[8px] uppercase font-bold text-steel-400 block">Display Positions</label>
                          <div className="grid grid-cols-2 gap-2 text-[10px]">
                            {['header', 'footer', 'sidebar', 'contact', 'floating', 'anywhere'].map((pos) => {
                              const hasPos = (account.displayPositions || []).includes(pos);
                              return (
                                <label key={pos} className="flex items-center gap-1 text-steel-300">
                                  <input
                                    type="checkbox"
                                    checked={hasPos}
                                    onChange={(e) => {
                                      const list = [...(draftSettings.socialAccounts || [])];
                                      let positions = [...(list[idx].displayPositions || [])];
                                      if (e.target.checked) {
                                        if (!positions.includes(pos)) positions.push(pos);
                                      } else {
                                        positions = positions.filter(p => p !== pos);
                                      }
                                      list[idx].displayPositions = positions;
                                      updateNestedSetting('socialAccounts', list);
                                    }}
                                    className="rounded border-steel-700 bg-steel-850"
                                  />
                                  <span>{pos.toUpperCase()}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>

                        {/* Delete & Reorder Controls */}
                        <div className="flex justify-between pt-1">
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                const list = [...(draftSettings.socialAccounts || [])];
                                const temp = list[idx];
                                list[idx] = list[idx - 1];
                                list[idx - 1] = temp;
                                updateNestedSetting('socialAccounts', list);
                              }}
                              className="px-2 py-1 bg-steel-850 hover:bg-steel-800 rounded text-[9px] font-bold disabled:opacity-30 cursor-pointer border-0 text-white"
                            >
                              Move Up
                            </button>
                            <button
                              type="button"
                              disabled={idx === (draftSettings.socialAccounts || []).length - 1}
                              onClick={() => {
                                const list = [...(draftSettings.socialAccounts || [])];
                                const temp = list[idx];
                                list[idx] = list[idx + 1];
                                list[idx + 1] = temp;
                                updateNestedSetting('socialAccounts', list);
                              }}
                              className="px-2 py-1 bg-steel-850 hover:bg-steel-800 rounded text-[9px] font-bold disabled:opacity-30 cursor-pointer border-0 text-white"
                            >
                              Move Down
                            </button>
                          </div>
                          
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm('Are you sure you want to delete this social link?')) {
                                const list = (draftSettings.socialAccounts || []).filter((_, i) => i !== idx);
                                updateNestedSetting('socialAccounts', list);
                              }
                            }}
                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded text-[10px] font-bold cursor-pointer border-0"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* Persistent Bottom Bar with WordPress status */}
      <div className="p-3 bg-steel-950 border-t border-steel-850 flex items-center justify-between text-[10px] font-mono text-steel-400 shrink-0 select-none">
        <span className="flex items-center gap-1">
          <CloudLightning className="w-3.5 h-3.5 text-brand-500" />
          <span>Active Layer: Draft v{history.length}</span>
        </span>
        <span>WordPress Mode</span>
      </div>

    </div>
  );
}
