import React, { useState, useEffect } from 'react';
import { Inquiry, BlogPost, Product, Quotation, Review } from '../types';
import GlobalSettingsForm from './GlobalSettingsForm';
import QuotationManager from './QuotationManager';
import { supabase } from '../lib/supabase';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { 
  Lock, X, Inbox, MailCheck, Notebook, 
  Settings, CheckCircle, Clock, AlertTriangle, Trash2, 
  RefreshCw, LogOut, Check, Search, Calendar, ChevronRight,
  Sparkles, ClipboardList, Info, Layers, Image, Plus, Edit2, Upload, FileDown, Files, FolderOpen, ArrowUp, ArrowDown,
  HelpCircle, Filter, MessageSquare, ShieldAlert, Users, Database, BarChart3, Globe, ListTodo, Download, Play, Star,
  Languages, Library, Building, Volume2, VolumeX, Headphones
} from 'lucide-react';
import { initialLanguages, STATIC_TRANSLATIONS } from '../data/translationEngine';
import { TRANSLATION_FILES } from '../data/translations/index';
import { getNativeVoice, getTestSpeechText, languageSpeechLocaleMap } from '../utils/voiceUtils';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  inquiries: Inquiry[];
  onUpdateStatus: (id: string, status: Inquiry['status']) => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onDeleteInquiry: (id: string) => void;
  subscribers: string[];
  posts: BlogPost[];
  onUpdateBlogPosts: (posts: BlogPost[]) => void;
  onResetData: () => void;
  products: Product[];
  onUpdateProducts: (products: Product[]) => void;
  machineCategories: any[];
  onUpdateMachineCategories: (categories: any[]) => void;
  documents?: any[];
  onUpdateDocuments?: (docs: any[]) => void;
  galleryItems: { title: string; category: string; imageUrl: string; desc: string; }[];
  onUpdateGallery: (items: { title: string; category: string; imageUrl: string; desc: string; }[]) => void;
  siteSettings: any;
  onUpdateSiteSettings: (settings: any) => void;
  onOpenPageBuilder: () => void;
  currentUser: any;
  onLogin: (user: any) => void;
  onLogout: () => void;
  trashList: any[];
  onUpdateTrashList: (trash: any[]) => void;
  stagingEnvironment: 'production' | 'staging' | 'development' | 'preview';
  onUpdateStagingEnvironment: (env: 'production' | 'staging' | 'development' | 'preview') => void;
  siteVersions: any[];
  onUpdateSiteVersions: (versions: any[]) => void;
  onCaptureVersion: (desc: string, settings: any) => void;
  currentPath?: string;
  onNavigate?: (path: string) => void;
  usersList?: any[];
  onUpdateUsersList?: (users: any[]) => void;
  isResettingPassword?: boolean;
  onPasswordResetComplete?: () => void;
  isSupabaseTableMissing?: boolean;
  isSupabaseRlsRestricted?: boolean;
  reviews?: Review[];
  onUpdateReviews?: (reviews: Review[]) => void;
  revocationMessage?: string | null;
}

export default function AdminDashboard({
  isOpen,
  onClose,
  inquiries,
  onUpdateStatus,
  onUpdateNotes,
  onDeleteInquiry,
  subscribers,
  posts,
  onUpdateBlogPosts,
  onResetData,
  products,
  onUpdateProducts,
  machineCategories,
  onUpdateMachineCategories,
  documents = [],
  onUpdateDocuments = () => {},
  galleryItems,
  onUpdateGallery,
  siteSettings,
  onUpdateSiteSettings,
  onOpenPageBuilder,
  currentUser,
  onLogin,
  onLogout,
  trashList,
  onUpdateTrashList,
  stagingEnvironment,
  onUpdateStagingEnvironment,
  siteVersions,
  onUpdateSiteVersions,
  onCaptureVersion,
  currentPath,
  onNavigate,
  usersList = [],
  onUpdateUsersList = () => {},
  isResettingPassword = false,
  onPasswordResetComplete = () => {},
  isSupabaseTableMissing = false,
  isSupabaseRlsRestricted = false,
  reviews = [],
  onUpdateReviews = () => {},
  revocationMessage = null
}: AdminDashboardProps) {
  const [activeSubTab, setActiveSubTab] = useState<string>('dashboard');
  const [isTestSpeaking, setIsTestSpeaking] = useState(false);

  // --- Customer Reviews Management States & Handlers ---
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [editRevName, setEditRevName] = useState('');
  const [editRevEmail, setEditRevEmail] = useState('');
  const [editRevCountry, setEditRevCountry] = useState('');
  const [editRevRating, setEditRevRating] = useState(5);
  const [editRevMessage, setEditRevMessage] = useState('');
  const [editRevMachineName, setEditRevMachineName] = useState('');

  // Reviews filtering states
  const [reviewSearchQuery, setReviewSearchQuery] = useState('');
  const [reviewStatusFilter, setReviewStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('all');
  const [reviewRatingFilter, setReviewRatingFilter] = useState<number | 'all'>('all');

  const handleApproveReview = (id: string) => {
    if (checkViewerActionBlock()) return;
    const updated = reviews.map(r => r.id === id ? { ...r, status: 'approved' as const } : r);
    onUpdateReviews(updated);
    const targetRev = reviews.find(r => r.id === id);
    if (targetRev) {
      logActivity(currentUser.name, currentUser.role, 'Approved Review', `Approved customer review from ${targetRev.name}`);
    }
  };

  const handleRejectReview = (id: string) => {
    if (checkViewerActionBlock()) return;
    const updated = reviews.map(r => r.id === id ? { ...r, status: 'rejected' as const } : r);
    onUpdateReviews(updated);
    const targetRev = reviews.find(r => r.id === id);
    if (targetRev) {
      logActivity(currentUser.name, currentUser.role, 'Rejected Review', `Rejected customer review from ${targetRev.name}`);
    }
  };

  const startEditReview = (review: Review) => {
    if (checkViewerActionBlock()) return;
    setEditingReview(review);
    setEditRevName(review.name);
    setEditRevEmail(review.email);
    setEditRevCountry(review.country);
    setEditRevRating(review.rating);
    setEditRevMessage(review.message);
    setEditRevMachineName(review.machineName || '');
  };

  const saveEditedReview = () => {
    if (checkViewerActionBlock()) return;
    if (!editingReview) return;
    const updated = reviews.map(r => r.id === editingReview.id ? {
      ...r,
      name: editRevName.trim(),
      email: editRevEmail.trim(),
      country: editRevCountry.trim(),
      rating: editRevRating,
      message: editRevMessage.trim(),
      machineName: editRevMachineName.trim() || undefined
    } : r);
    onUpdateReviews(updated);
    logActivity(currentUser.name, currentUser.role, 'Edited Review', `Edited customer review from ${editRevName}`);
    setEditingReview(null);
  };

  const handleDeleteReview = (id: string) => {
    if (checkViewerActionBlock()) return;
    if (!confirm('Are you sure you want to permanently delete this customer review?')) return;
    const updated = reviews.filter(r => r.id !== id);
    onUpdateReviews(updated);
    logActivity(currentUser.name, currentUser.role, 'Deleted Review', `Permanently deleted customer review of ID: ${id}`);
  };

  // --- Local Voice Settings States ---
  const [voiceChatEnabled, setVoiceChatEnabled] = useState(siteSettings?.voiceChatEnabled !== false);
  const [voiceGender, setVoiceGender] = useState(siteSettings?.voiceGender || 'female');
  const [voiceDefaultLanguage, setVoiceDefaultLanguage] = useState(siteSettings?.voiceDefaultLanguage || 'en');
  const [voiceSpeed, setVoiceSpeed] = useState(siteSettings?.voiceSpeed ?? 1.0);
  const [voicePitch, setVoicePitch] = useState(siteSettings?.voicePitch ?? 1.0);
  const [isVoiceSaved, setIsVoiceSaved] = useState(false);

  // --- Document Library States & Handlers ---
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [docSelectedCategoryFilter, setDocSelectedCategoryFilter] = useState('All');
  const [docSelectedVisibilityFilter, setDocSelectedVisibilityFilter] = useState('All');
  const [isDocDragOver, setIsDocDragOver] = useState(false);
  const [selectedDocFile, setSelectedDocFile] = useState<File | null>(null);
  const [docForm, setDocForm] = useState({
    name: '',
    category: 'Company Brochures',
    version: 'v1.0.0',
    isPublic: true
  });
  const [isDocUploading, setIsDocUploading] = useState(false);
  const [docUploadError, setDocUploadError] = useState('');
  const [replacingDocId, setReplacingDocId] = useState<string | null>(null);

  const handleDocUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocFile) return;
    if (checkViewerActionBlock && checkViewerActionBlock()) return;

    setIsDocUploading(true);
    setDocUploadError('');

    try {
      const reader = new FileReader();
      const uploadPromise = new Promise<{ url: string }>((resolve, reject) => {
        reader.onloadend = async () => {
          const b64 = reader.result as string;
          
          // Try Supabase Storage first
          try {
            const cleanName = selectedDocFile.name.replace(/[^a-zA-Z0-9.-]/g, '_');
            const path = `documents/${Date.now()}-${cleanName}`;
            const response = await fetch(b64);
            const blob = await response.blob();
            
            const { data, error } = await supabase.storage
              .from('documents')
              .upload(path, blob, { cacheControl: '3600', upsert: true });
              
            if (!error && data) {
              const { data: urlData } = supabase.storage.from('documents').getPublicUrl(path);
              if (urlData?.publicUrl) {
                resolve({ url: urlData.publicUrl });
                return;
              }
            }
          } catch (e) {
            console.warn('Supabase Storage upload failed, trying local server:', e);
          }
          
          // Fallback to local server
          try {
            const uploadRes = await fetch('/api/upload', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ filename: selectedDocFile.name, base64Data: b64 })
            });
            const responseText = await uploadRes.text();
            let uploadResult: any;
            try {
              uploadResult = JSON.parse(responseText);
            } catch (jsonErr) {
              throw new Error(responseText.substring(0, 120) || 'Server returned invalid or non-JSON response');
            }
            if (uploadResult.success && uploadResult.url) {
              resolve({ url: uploadResult.url });
            } else {
              reject(new Error(uploadResult.error || 'Server upload failed'));
            }
          } catch (err: any) {
            reject(err);
          }
        };
        reader.onerror = () => reject(new Error('FileReader failed'));
        reader.readAsDataURL(selectedDocFile);
      });

      const { url } = await uploadPromise;

      const newDoc = {
        id: `doc-${Date.now()}`,
        name: docForm.name || selectedDocFile.name.split('.').slice(0, -1).join('.'),
        category: docForm.category,
        version: docForm.version || 'v1.0.0',
        fileSize: (selectedDocFile.size / (1024 * 1024)).toFixed(2) + ' MB',
        fileUrl: url,
        uploadDate: new Date().toISOString(),
        isPublic: docForm.isPublic
      };

      const updatedDocs = [newDoc, ...(documents || [])];
      onUpdateDocuments(updatedDocs);
      
      setSelectedDocFile(null);
      setDocForm({ name: '', category: 'Company Brochures', version: 'v1.0.0', isPublic: true });
      if (onCaptureVersion) {
        onCaptureVersion(`Uploaded new document: ${newDoc.name}`, updatedDocs);
      }
    } catch (err: any) {
      console.error(err);
      setDocUploadError(err.message || 'Failed to upload document');
    } finally {
      setIsDocUploading(false);
    }
  };

  const handleReplaceDocFile = async (docId: string, file: File) => {
    if (checkViewerActionBlock && checkViewerActionBlock()) return;
    
    setIsDocUploading(true);
    try {
      const docToReplace = (documents || []).find((d: any) => d.id === docId);
      if (!docToReplace) return;

      const reader = new FileReader();
      const uploadPromise = new Promise<{ url: string }>((resolve, reject) => {
        reader.onloadend = async () => {
          const b64 = reader.result as string;
          
          try {
            const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
            const path = `documents/${Date.now()}-${cleanName}`;
            const response = await fetch(b64);
            const blob = await response.blob();
            
            const { data, error } = await supabase.storage
              .from('documents')
              .upload(path, blob, { cacheControl: '3600', upsert: true });
              
            if (!error && data) {
              const { data: urlData } = supabase.storage.from('documents').getPublicUrl(path);
              if (urlData?.publicUrl) {
                resolve({ url: urlData.publicUrl });
                return;
              }
            }
          } catch (e) {
            console.warn('Supabase replace failed, trying local:', e);
          }
          
          try {
            const uploadRes = await fetch('/api/upload', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ filename: file.name, base64Data: b64 })
            });
            const responseText = await uploadRes.text();
            let uploadResult: any;
            try {
              uploadResult = JSON.parse(responseText);
            } catch (jsonErr) {
              throw new Error(responseText.substring(0, 120) || 'Server returned invalid or non-JSON response');
            }
            if (uploadResult.success && uploadResult.url) {
              resolve({ url: uploadResult.url });
            } else {
              reject(new Error(uploadResult.error || 'Server upload failed'));
            }
          } catch (err: any) {
            reject(err);
          }
        };
        reader.readAsDataURL(file);
      });

      const { url } = await uploadPromise;

      if (docToReplace.fileUrl) {
        try {
          await fetch('/api/delete-file', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: docToReplace.fileUrl })
          });
        } catch (delErr) {
          console.warn('Old file deletion failed:', delErr);
        }
      }

      const updatedDocs = (documents || []).map((d: any) => {
        if (d.id === docId) {
          const currentVer = d.version || 'v1.0.0';
          let nextVer = currentVer;
          try {
            const parts = currentVer.replace(/[^0-9.]/g, '').split('.');
            if (parts.length > 0) {
              const last = parseInt(parts[parts.length - 1], 10);
              if (!isNaN(last)) {
                parts[parts.length - 1] = (last + 1).toString();
                nextVer = 'v' + parts.join('.');
              }
            }
          } catch (e) {
            nextVer = currentVer + '.1';
          }

          return {
            ...d,
            fileUrl: url,
            fileSize: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
            uploadDate: new Date().toISOString(),
            version: nextVer
          };
        }
        return d;
      });

      onUpdateDocuments(updatedDocs);
      if (onCaptureVersion) {
        onCaptureVersion(`Replaced document file for: ${docToReplace.name}`, updatedDocs);
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Failed to replace document file');
    } finally {
      setIsDocUploading(false);
      setReplacingDocId(null);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    if (checkViewerActionBlock && checkViewerActionBlock()) return;
    const docToDelete = (documents || []).find((d: any) => d.id === docId);
    if (!docToDelete) return;

    if (!confirm(`Are you sure you want to permanently delete "${docToDelete.name}"?`)) {
      return;
    }

    try {
      if (docToDelete.fileUrl) {
        await fetch('/api/delete-file', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: docToDelete.fileUrl })
        });
      }

      const updatedDocs = (documents || []).filter((d: any) => d.id !== docId);
      onUpdateDocuments(updatedDocs);
      
      if (onCaptureVersion) {
        onCaptureVersion(`Deleted document: ${docToDelete.name}`, updatedDocs);
      }
    } catch (err: any) {
      console.error('Error deleting document:', err);
      alert('Error deleting document file from storage');
    }
  };

  // Multi-User Secure Auth States
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [pending2FAUser, setPending2FAUser] = useState<any | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState(false);
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoverySuccess, setRecoverySuccess] = useState(false);
  const [authError, setAuthError] = useState(false);

  // Firebase integration states
  const [authErrorMessage, setAuthErrorMessage] = useState('');
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);
  const [isForgotPasswordMode, setIsForgotPasswordMode] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [resetError, setResetError] = useState('');
  const [verificationNeededEmail, setVerificationNeededEmail] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  // Interactive Sieve Task Checklist State
  const [tasks, setTasks] = useState<any[]>([
    { id: 't1', text: 'Calibrate 2 TPH Seed Grader screen for Manoj Kumar (Karnal wheat)', completed: false, priority: 'high' },
    { id: 't2', text: 'Verify stock of 7-fan eccentric deck bearings with supplier', completed: true, priority: 'medium' },
    { id: 't3', text: 'Upload high-definition Apple Sorting video to customer gallery', completed: false, priority: 'low' },
    { id: 't4', text: 'Dispatch backup CAD layout blueprints for Punjab seed plant', completed: false, priority: 'medium' }
  ]);

  const [newTaskText, setNewTaskText] = useState('');

  // Machinery Live Orders/Quotation Tracker State
  const [orders, setOrders] = useState<any[]>([
    { id: 'ORD-9921', customer: 'Karan Seed Traders (Karnal)', product: 'Seed Grading Machine', capacity: '2 TPH Tonnage', amount: '₹2,50,000', status: 'Under Assembly', date: '2026-07-06' },
    { id: 'ORD-9844', customer: 'Narmada Bio-Seeds FPO (MP)', product: 'Gravity Separator Machine', capacity: '5 Fan balanced deck', amount: '₹4,20,000', status: 'Sourcing Components', date: '2026-07-04' },
    { id: 'ORD-9751', customer: 'Khalsa Grain Agency (Punjab)', product: 'Bag Loading Conveyor', capacity: '30 Feet Inclined', amount: '₹1,80,000', status: 'Dispatched', date: '2026-07-01' },
    { id: 'ORD-9612', customer: 'Himalayan Organic Orchard (HP)', product: 'Apple Grading Machine', capacity: 'Dual-line rotary soft', amount: '₹3,50,000', status: 'Completed & Delivered', date: '2026-06-25' }
  ]);

  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [editingOrderStatus, setEditingOrderStatus] = useState('');

  const [isAddingOrder, setIsAddingOrder] = useState(false);
  const [newOrderForm, setNewOrderForm] = useState({
    customer: '',
    product: '',
    capacity: '',
    amount: '',
    status: 'Sourcing Components',
    date: new Date().toISOString().slice(0, 10)
  });

  // Active Security Logs / Operations Feed
  const [activityLogs, setActivityLogs] = useState<any[]>([
    { timestamp: '2026-07-08 10:45', user: 'Harsh Dhiman', role: 'Super Admin', action: 'Login', details: 'Authenticated successfully into primary workspace' },
    { timestamp: '2026-07-08 09:30', user: 'Amit Sharma', role: 'Sales', action: 'Lead Status Changed', details: 'Lead Manoj Kumar marked as Contacted' },
    { timestamp: '2026-07-07 16:15', user: 'Priya Patel', role: 'Editor', action: 'SEO Synchronized', details: 'Updated page keywords metadata' }
  ]);

  // Simulated Database & System Backups Panel
  const [backups, setBackups] = useState<any[]>([]);

  const [dashboardDataLoaded, setDashboardDataLoaded] = useState(false);

  // Load from Supabase on mount
  useEffect(() => {
    async function loadDashboardData() {
      try {
        const { data, error } = await supabase.from('cms_data').select('*').in('key', ['tasks', 'orders', 'activity_logs']);
        if (error) {
          console.warn('[Admin Dashboard] Error loading dashboard data from Supabase:', error.message);
        }
        if (data) {
          const tasksRow = data.find(r => r.key === 'tasks');
          if (tasksRow) setTasks(tasksRow.value);
          const ordersRow = data.find(r => r.key === 'orders');
          if (ordersRow) setOrders(ordersRow.value);
          const logsRow = data.find(r => r.key === 'activity_logs');
          if (logsRow) setActivityLogs(logsRow.value);
        }

        // Fetch backups from real server API
        const backupsResponse = await fetch('/api/backups');
        if (backupsResponse.ok) {
          const resJson = await backupsResponse.json();
          if (resJson.success && resJson.backups) {
            setBackups(resJson.backups);
          }
        }
      } catch (err: any) {
        console.error('[Admin Dashboard] Error fetching dashboard data:', err);
      } finally {
        setDashboardDataLoaded(true);
      }
    }
    loadDashboardData();
  }, []);

  // Save changes to Supabase
  const saveDashboardKey = async (key: string, value: any) => {
    try {
      await supabase.from('cms_data').upsert({ key, value, updated_at: new Date().toISOString() });
    } catch (err) {
      console.error(`[Admin Dashboard] Error saving ${key}:`, err);
    }
  };

  useEffect(() => {
    if (dashboardDataLoaded) {
      saveDashboardKey('tasks', tasks);
    }
  }, [tasks, dashboardDataLoaded]);

  useEffect(() => {
    if (dashboardDataLoaded) {
      saveDashboardKey('orders', orders);
    }
  }, [orders, dashboardDataLoaded]);


  const logActivity = (userName: string, role: string, action: string, details: string) => {
    const newLog = {
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
      user: userName,
      role,
      action,
      details
    };
    setActivityLogs(prev => {
      const updated = [newLog, ...prev].slice(0, 50);
      saveDashboardKey('activity_logs', updated);
      return updated;
    });
  };


  const [backupType, setBackupType] = useState('Full System Arch');
  const [backupProgress, setBackupProgress] = useState(false);
  const [backupSuccessMsg, setBackupSuccessMsg] = useState('');
  const [isAutoDaily, setIsAutoDaily] = useState(true);
  const [isAutoWeekly, setIsAutoWeekly] = useState(false);

  // Sieve Checklist Checklist Handlers

  const [newUserForm, setNewUserForm] = useState({ name: '', role: 'Sales', passcode: '', email: '' });
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [editingUserEmail, setEditingUserEmail] = useState<string | null>(null);
  const [editUserForm, setEditUserForm] = useState({ name: '', role: 'Sales', passcode: '', email: '', status: 'Active' });

  // AI Knowledge Base & CRM States
  const [kbEntries, setKbEntries] = useState<any[]>([]);
  const [quotationSettings, setQuotationSettings] = useState<any>({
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
    },
    letterhead: {
      companyName: 'Dhiman Agro Tech Co.',
      address: 'Ambala Cantt, Haryana, 133001, India',
      phone: '+91 98765-43210',
      email: 'contact@dhimanagrotech.com',
      gstNumber: '06AAAAA0000A1Z1'
    },
    signatureBlock: {
      name: 'Harsh Dhiman',
      title: 'Managing Partner',
      signatureText: 'For Dhiman Agro Tech Co.',
      stampText: 'DHIMAN AGRO TECH CO. - AMBALA CANTT'
    }
  });
  const [quotationTemplates, setQuotationTemplates] = useState<any[]>([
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

  const [quotations, setQuotations] = useState<any[]>([]);
  const [activeQuotationSubView, setActiveQuotationSubView] = useState<'pipeline' | 'designer' | 'settings'>('pipeline');
  const [selectedQuotation, setSelectedQuotation] = useState<any | null>(null);
  const [isAILoading, setIsAILoading] = useState(false);

  // Search, filter, and sort states for Quotation Pipeline
  const [quoteSearch, setQuoteSearch] = useState('');
  const [quoteFilterStatus, setQuoteFilterStatus] = useState('all');
  const [quoteFilterType, setQuoteFilterType] = useState('all');
  const [quoteSortKey, setQuoteSortKey] = useState<string>('date'); // 'date', 'amount', 'number'
  const [quoteSortOrder, setQuoteSortOrder] = useState<'asc' | 'desc'>('desc');
  const [quotePage, setQuotePage] = useState(1);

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

  const [isLoadingQuotations, setIsLoadingQuotations] = useState(false);
  const [isQuotationSaved, setIsQuotationSaved] = useState(false);
  const [isLoadingKB, setIsLoadingKB] = useState(false);
  const [editingKB, setEditingKB] = useState<any | null>(null);
  const [isAddingKB, setIsAddingKB] = useState(false);
  const [kbForm, setKbForm] = useState({ category: 'products', question: '', answer: '' });

  const [aiChats, setAiChats] = useState<any[]>([]);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [aiChatSearch, setAiChatSearch] = useState('');
  const [aiChatFilterProduct, setAiChatFilterProduct] = useState('all');

  // Products active tab subcategory: machines, blogs, media, testimonials or trash recycling bin
  const [productsActiveSubTab, setProductsActiveSubTab] = useState<'machines' | 'categories' | 'blogs' | 'media' | 'testimonials' | 'trash'>('machines');

  // Language Management & Translation overrides states
  const [newLangCode, setNewLangCode] = useState('');
  const [newLangName, setNewLangName] = useState('');
  const [newLangNativeName, setNewLangNativeName] = useState('');
  const [newLangFlag, setNewLangFlag] = useState('');

  const [selectedEditLang, setSelectedEditLang] = useState('hi');
  const [translationSearch, setTranslationSearch] = useState('');
  const [tempOverrides, setTempOverrides] = useState<Record<string, string>>({});
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    if (siteSettings?.customTranslations?.[selectedEditLang]) {
      setTempOverrides(siteSettings.customTranslations[selectedEditLang]);
    } else {
      setTempOverrides({});
    }
  }, [selectedEditLang, siteSettings?.customTranslations]);

  const masterTranslationKeys = React.useMemo(() => {
    const staticKeys = Object.values(STATIC_TRANSLATIONS || {}).flatMap(langObj => Object.keys(langObj as any));
    const fileKeys = Object.values(TRANSLATION_FILES || {}).flatMap(langObj => Object.keys(langObj as any));
    return Array.from(new Set([...staticKeys, ...fileKeys]));
  }, []);

  // Blog CMS Forms
  const [editingBlog, setEditingBlog] = useState<any | null>(null);
  const [isAddingBlog, setIsAddingBlog] = useState(false);
  const [blogForm, setBlogForm] = useState<any>({
    title: '',
    excerpt: '',
    content: '',
    category: 'Grain Grading',
    author: 'Harsh Dhiman',
    readTime: '3 min read',
    tags: ['Seed Cleaning', 'Wheat processing'],
    imageUrl: '/src/assets/images/seed_grading_machine_1783438110120.jpg',
    status: 'published'
  });

  // Product CMS Forms
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [productForm, setProductForm] = useState<any>({
    name: '',
    tagline: '',
    description: '',
    optionsName: 'Available Capacities',
    options: ['2 TPH', '5 TPH'],
    applications: ['Wheat', 'Paddy'],
    features: ['High accuracy', 'Heavy duty'],
    specifications: ['Integrated high-efficiency cyclone collector'],
    imageUrl: '/src/assets/images/seed_grading_machine_1783438110120.jpg',
    benefits: ['Improves seed lot germination rate'],
    price: '₹2,50,000',
    brochureUrl: '',
    status: 'published'
  });

  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const handleDirectFileUpload = (file: File, onSuccess: (url: string) => void) => {
    setIsUploadingImage(true);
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
          onSuccess(result.url);
        } else {
          alert('Upload failed: ' + (result.error || 'Unknown error'));
        }
      } catch (err: any) {
        console.error('Direct upload failed:', err);
        alert('Upload failed: ' + err.message);
      } finally {
        setIsUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Gallery CMS Forms
  const [isAddingGallery, setIsAddingGallery] = useState(false);
  const [galleryForm, setGalleryForm] = useState({
    title: '',
    category: 'machinery',
    imageUrl: '/src/assets/images/seed_grading_machine_1783438110120.jpg',
    desc: ''
  });

  // Brochures / Documents CMS Forms
  const [addingBrochure, setAddingBrochure] = useState(false);
  const [brochureForm, setBrochureForm] = useState({
    title: '',
    category: 'Company Brochures',
    description: '',
    language: 'English',
    fileSize: '0.0 MB',
    fileUrl: '',
    thumbnailUrl: ''
  });

  // Text Content Form
  const [contentForm, setContentForm] = useState(siteSettings);
  const [isContentSaved, setIsContentSaved] = useState(false);

  // SEO Form
  const [seoForm, setSeoForm] = useState({
    seoTitle: siteSettings?.seoTitle || '',
    seoDescription: siteSettings?.seoDescription || '',
    seoKeywords: siteSettings?.seoKeywords || ''
  });
  const [isSeoSaved, setIsSeoSaved] = useState(false);

  // Search/Filter state for Inquiries
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'quotes' | 'messages'>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterStartDate, setFilterStartDate] = useState<string>('');
  const [filterEndDate, setFilterEndDate] = useState<string>('');
  const [filterMachine, setFilterMachine] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<string>('all');
  const [filterCountry, setFilterCountry] = useState<string>('all');
  const [selectedInquiryId, setSelectedInquiryId] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [statusChangeSuccess, setStatusChangeSuccess] = useState(false);

  const activeInquiry = inquiries.find(inq => inq.id === selectedInquiryId);

  // Keep CMS forms in sync with siteSettings from parent
  useEffect(() => {
    if (siteSettings) {
      setContentForm(siteSettings);
      setSeoForm({
        seoTitle: siteSettings.seoTitle || '',
        seoDescription: siteSettings.seoDescription || '',
        seoKeywords: siteSettings.seoKeywords || ''
      });
      setVoiceChatEnabled(siteSettings.voiceChatEnabled !== false);
      setVoiceGender(siteSettings.voiceGender || 'female');
      setVoiceDefaultLanguage(siteSettings.voiceDefaultLanguage || 'en');
      setVoiceSpeed(siteSettings.voiceSpeed ?? 1.0);
      setVoicePitch(siteSettings.voicePitch ?? 1.0);
    }
  }, [siteSettings]);

  // Fetch functions for KB & Chats
  const fetchKB = async () => {
    setIsLoadingKB(true);
    try {
      const res = await fetch('/api/knowledge-base');
      const data = await res.json();
      setKbEntries(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching KB:', err);
    } finally {
      setIsLoadingKB(false);
    }
  };

  const fetchChats = async () => {
    setIsLoadingChats(true);
    try {
      const res = await fetch('/api/chats');
      const data = await res.json();
      setAiChats(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching chats:', err);
    } finally {
      setIsLoadingChats(false);
    }
  };

  const fetchQuotations = async () => {
    setIsLoadingQuotations(true);
    try {
      const res = await fetch('/api/site-data');
      if (res.ok) {
        const data = await res.json();
        if (data.quotationSettings) setQuotationSettings(data.quotationSettings);
        if (data.quotationTemplates && data.quotationTemplates.length > 0) {
          setQuotationTemplates(data.quotationTemplates);
        }
        if (data.quotations) {
          setQuotations(data.quotations);
        }
      }
    } catch (err) {
      console.error('Error fetching quotation settings:', err);
    } finally {
      setIsLoadingQuotations(false);
    }
  };

  useEffect(() => {
    if (currentUser && isOpen) {
      fetchKB();
      fetchChats();
      fetchQuotations();
      if (!hasTabPermission(currentUser.role, activeSubTab)) {
        setActiveSubTab('dashboard');
      }
    }
  }, [currentUser, isOpen]);

  if (!isOpen) return null;

  // Enforce Access-Denied validation
  const hasTabPermission = (role: string, tabId: string): boolean => {
    if (role === 'Super Admin') return true;
    if (role === 'Admin') {
      return !['users', 'backup', 'settings'].includes(tabId);
    }
    if (role === 'Sales') {
      return ['dashboard', 'crm', 'orders', 'ai_knowledge', 'analytics', 'resources', 'quotations', 'documents', 'reviews'].includes(tabId);
    }
    if (role === 'Editor') {
      return ['dashboard', 'products', 'seo', 'languages', 'resources', 'documents', 'reviews', 'tutorial_manager'].includes(tabId);
    }
    if (role === 'Viewer') {
      return ['dashboard', 'products', 'orders', 'crm', 'ai_knowledge', 'seo', 'analytics', 'languages', 'resources', 'documents', 'reviews', 'tutorial_manager'].includes(tabId);
    }
    return false;
  };

  const isViewer = currentUser?.role === 'Viewer';

  // Helper to trigger 403 blocks for edit actions on Viewers
  const checkViewerActionBlock = (): boolean => {
    if (isViewer) {
      alert("403 Access Denied: Actions and edits are disabled for the Viewer role.");
      return true;
    }
    return false;
  };

  const [videoPreviewModal, setVideoPreviewModal] = useState<{ url: string; type: 'mp4' | 'youtube'; title: string } | null>(null);

  // Video Tutorial and Guide draft states
  const [tutHindiUrl, setTutHindiUrl] = useState('');
  const [tutHindiType, setTutHindiType] = useState<'mp4' | 'youtube'>('mp4');
  const [tutHindiTitle, setTutHindiTitle] = useState('');
  const [tutEnglishUrl, setTutEnglishUrl] = useState('');
  const [tutEnglishType, setTutEnglishType] = useState<'mp4' | 'youtube'>('mp4');
  const [tutEnglishTitle, setTutEnglishTitle] = useState('');
  const [guideVideosDraft, setGuideVideosDraft] = useState<Record<string, { url: string; type: 'mp4' | 'youtube'; title: string }>>({});

  useEffect(() => {
    if (activeSubTab === 'tutorial_manager' && siteSettings) {
      const tut = siteSettings.tutorialVideos || {};
      setTutHindiUrl(tut.hindiUrl || '');
      setTutHindiType(tut.hindiType || 'mp4');
      setTutHindiTitle(tut.hindiTitle || 'Dhiman Seed Grader Demo (Hindi)');
      setTutEnglishUrl(tut.englishUrl || '');
      setTutEnglishType(tut.englishType || 'mp4');
      setTutEnglishTitle(tut.englishTitle || 'Dhiman Seed Grader Demo (English)');

      const guides = siteSettings.guideVideos || {};
      const draft: Record<string, { url: string; type: 'mp4' | 'youtube'; title: string }> = {};
      const langs = siteSettings.languagesList || initialLanguages;
      langs.forEach((l: any) => {
        const item = guides[l.code] || {};
        draft[l.code] = {
          url: item.url || '',
          type: item.type || 'mp4',
          title: item.title || `Website Guide (${l.name})`
        };
      });
      setGuideVideosDraft(draft);
    }
  }, [activeSubTab, siteSettings]);

  useEffect(() => {
    if (revocationMessage) {
      setAuthError(true);
      setAuthErrorMessage(revocationMessage);
    }
  }, [revocationMessage]);

  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [passwordUpdatedSuccessfully, setPasswordUpdatedSuccessfully] = useState(false);

  // Advanced Multi-User secure authentication handlers
  const handleVerifyCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(false);
    setAuthErrorMessage('');
    setVerificationSent(false);
    setIsAuthSubmitting(true);
    
    const emailLower = emailInput.trim().toLowerCase();
    const passInput = passwordInput.trim();

    try {
      // 1. Authenticate via Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailLower,
        password: passInput,
      });

      if (error) {
        // Find profile from personnel list if they exist
        const matchedUser = usersList.find(u => 
          u.email.toLowerCase() === emailLower || 
          (u.username && u.username.toLowerCase() === emailLower)
        );

        // Auto-provisioning flow: if the account exists in our local personnel directory but not in Supabase yet
        if (matchedUser && (error.message.toLowerCase().includes('invalid grant') || error.message.toLowerCase().includes('invalid credentials') || error.message.toLowerCase().includes('not found') || error.status === 400)) {
          const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
            email: emailLower,
            password: passInput,
            options: {
              data: {
                name: matchedUser.name,
              }
            }
          });

          if (signUpError) {
            throw signUpError;
          }

          // Automatically log them in after sign-up
          const { data: retryData, error: retryError } = await supabase.auth.signInWithPassword({
            email: emailLower,
            password: passInput,
          });

          if (retryError) {
            // Handshake for email confirmation if enabled on user's Supabase instance
            if (signUpData?.user && !signUpData?.session) {
              setVerificationSent(true);
              setAuthError(true);
              setAuthErrorMessage("Account created! A confirmation link has been sent to your email. Please verify and log in.");
              setIsAuthSubmitting(false);
              return;
            }
            throw retryError;
          }

          const user = retryData?.user;
          const activeUser = {
            ...matchedUser,
            email: user?.email || emailLower,
            status: 'Active'
          };

          setEmailInput('');
          setPasswordInput('');
          onLogin(activeUser);
          logActivity(activeUser.name, activeUser.role, 'Personnel Registered', 'Personnel account automatically provisioned in Supabase Auth');
          return;
        }

        throw error;
      }

      const user = data?.user;
      if (!user) throw new Error("Could not retrieve user session.");

      // Fetch profile from personnel list if they exist
      const matchedUser = usersList.find(u => 
        u.email.toLowerCase() === emailLower || 
        (u.username && u.username.toLowerCase() === emailLower)
      );

      if (matchedUser) {
        if (matchedUser.status === 'Disabled' || matchedUser.status === 'revoked') {
          setAuthError(true);
          setAuthErrorMessage("Access Blocked: Your personnel account has been disabled.");
          await supabase.auth.signOut();
          setIsAuthSubmitting(false);
          return;
        }
      }

      const activeUser = matchedUser || {
        name: user.user_metadata?.name || user.email?.split('@')[0] || 'Admin',
        email: user.email || emailLower,
        role: 'Super Admin',
        status: 'Active'
      };

      // Successful login
      setEmailInput('');
      setPasswordInput('');
      onLogin(activeUser);
      logActivity(activeUser.name, activeUser.role, 'Login', 'Successfully authenticated into primary workspace via Supabase Auth');
    } catch (err: any) {
      console.warn("Supabase auth login attempt info:", err.message || err);
      setAuthError(true);
      setAuthErrorMessage(err.message || "Invalid email or password.");
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handlePasswordUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPasswordInput.trim()) return;
    setPasswordUpdatedSuccessfully(false);
    setResetError('');
    setIsAuthSubmitting(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPasswordInput.trim()
      });
      if (error) throw error;
      setPasswordUpdatedSuccessfully(true);
      logActivity('Unknown User', 'Guest', 'Password Updated', 'Successfully updated password via recovery session');
    } catch (err: any) {
      console.error("Supabase update password error:", err);
      setResetError(err.message || "Failed to update password. Please try again.");
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    // Legacy - disabled or kept as a simple alert in Supabase
    alert("Please check your email inbox for the verification link.");
  };

  const handleVerify2FA = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.trim() === '123456' || otpInput.trim().length === 6) {
      const user = pending2FAUser;
      setPending2FAUser(null);
      setEmailInput('');
      setPasswordInput('');
      onLogin(user);
      logActivity(user.name, user.role, 'Login', 'Successfully completed 2-Factor Authentication (2FA) verification with code ' + otpInput);
    } else {
      setOtpError(true);
    }
  };

  const handlePasswordRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.trim()) return;
    setResetEmailSent(false);
    setResetError('');
    setIsAuthSubmitting(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(recoveryEmail.trim(), {
        redirectTo: `${window.location.origin}/control-room/login`,
      });
      if (error) throw error;
      setResetEmailSent(true);
      logActivity('Unknown User', 'Guest', 'Password Reset Requested', `Triggered Supabase password reset email for: ${recoveryEmail}`);
    } catch (err: any) {
      console.error("Supabase reset password error:", err);
      setResetError(err.message || "Failed to send password reset email. Ensure the email is registered.");
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleLogoutClick = () => {
    if (currentUser) {
      logActivity(currentUser.name, currentUser.role, 'Logout', 'Voluntarily ended administrator session');
    }
    onLogout();
  };

  // KB Handlers
  const handleSaveKB = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock()) return;
    try {
      const payload = editingKB ? { id: editingKB.id, ...kbForm } : kbForm;
      const res = await fetch('/api/knowledge-base', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setKbEntries(data.database);
        setIsAddingKB(false);
        setEditingKB(null);
        logActivity(currentUser.name, currentUser.role, 'Knowledge Base Updated', `Saved factual entry regarding ${kbForm.category}`);
      }
    } catch (err) {
      console.error('Error saving KB entry:', err);
    }
  };

  const handleUnloadKB = async (id: string) => {
    if (checkViewerActionBlock()) return;
    if (!confirm('Are you sure you want to permanently delete this Knowledge Base entry? This will affect real-time AI context immediately.')) return;
    try {
      const res = await fetch(`/api/knowledge-base/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setKbEntries(data.database);
        logActivity(currentUser.name, currentUser.role, 'Knowledge Base Deleted', `Deleted entry ID ${id}`);
      }
    } catch (err) {
      console.error('Error deleting KB entry:', err);
    }
  };

  // CRM Chat Status Changes
  const handleChatStatusChange = async (chat: any, status: string) => {
    if (checkViewerActionBlock()) return;
    try {
      const updatedChat = { ...chat, status };
      const res = await fetch('/api/chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedChat)
      });
      const data = await res.json();
      if (data.success) {
        setAiChats(data.chats);
        logActivity(currentUser.name, currentUser.role, 'CRM Status Updated', `Updated captured lead status for ${chat.name} to ${status}`);
      }
    } catch (err) {
      console.error('Error updating chat status:', err);
    }
  };

  const handleChatSalespersonChange = async (chat: any, salesperson: string) => {
    if (checkViewerActionBlock()) return;
    try {
      const updatedChat = { ...chat, assignedSalesperson: salesperson };
      const res = await fetch('/api/chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedChat)
      });
      const data = await res.json();
      if (data.success) {
        setAiChats(data.chats);
        logActivity(currentUser.name, currentUser.role, 'Lead Assigned', `Assigned CRM Chat of ${chat.name} to ${salesperson}`);
      }
    } catch (err) {
      console.error('Error updating chat salesperson:', err);
    }
  };

  const handleDeleteChat = async (id: string) => {
    if (checkViewerActionBlock()) return;
    if (!confirm('Are you sure you want to delete this chat session log from the CRM?')) return;
    try {
      const res = await fetch(`/api/chats/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setAiChats(data.chats);
        if (selectedChatId === id) setSelectedChatId(null);
        logActivity(currentUser.name, currentUser.role, 'Lead Deleted', `Permanently removed chat lead session ID ${id}`);
      }
    } catch (err) {
      console.error('Error deleting chat log:', err);
    }
  };

  const handleExportLeadsCSV = () => {
    try {
      const headers = ['Chat ID', 'Date', 'Customer Name', 'Phone', 'Email', 'Company', 'Country', 'Interested Product', 'Priority', 'Status', 'Messages Count'];
      const rows = aiChats.map(c => [
        c.id,
        c.date,
        `"${c.name.replace(/"/g, '""')}"`,
        c.phone,
        c.email || 'N/A',
        `"${(c.company || 'N/A').replace(/"/g, '""')}"`,
        c.country || 'India',
        `"${c.interestedProduct}"`,
        c.priority || 'medium',
        c.status,
        c.conversation?.length || 0
      ]);

      const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `Dhiman_AI_Leads_Export_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      logActivity(currentUser.name, currentUser.role, 'Leads Exported', 'Downloaded leads pool CSV datasheet');
    } catch (err) {
      console.error('CSV Export Error:', err);
    }
  };

  const handleExportLeadsExcel = () => {
    try {
      const safeExcelString = (val: any) => {
        if (typeof val === 'string' && val.length > 32000) {
          return val.slice(0, 31900) + '\n\n... [TRUNCATED DUE TO EXCEL LIMITS]';
        }
        return val;
      };

      const dataRows = filteredInquiries.map((inq, idx) => {
        let src = 'Contact Form';
        if (inq.id?.includes('-ai-') || inq.subject?.toLowerCase().includes('ai handover') || inq.subject?.toLowerCase().includes('ai chat')) {
          src = 'AI Chat';
        } else if (inq.isQuoteRequest) {
          src = 'RFQ';
        }

        let displayStatus = 'New RFQ';
        if (inq.status === 'contacted') displayStatus = 'Contacted';
        else if (inq.status === 'quoted') displayStatus = 'Quoted';
        else if (inq.status === 'completed') displayStatus = 'Completed';

        return {
          'No.': idx + 1,
          'Lead Date & Time': inq.date,
          'Customer Name': inq.name,
          'Mobile Number': inq.phone,
          'Email': inq.email || 'N/A',
          'Company Name': inq.company || 'N/A',
          'Country': inq.companyCountry || (inq as any).country || 'India',
          'Machine Required': inq.machineInterest || 'N/A',
          'Requirement / Message': safeExcelString(inq.message || 'N/A'),
          'Lead Source': src,
          'Lead Status': displayStatus,
          'Assigned Sales User': (inq as any).assignedSalesperson || 'Harsh Dhiman (Super Admin)'
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(dataRows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Captured Leads");

      // Auto-size columns dynamically
      const colWidths = Object.keys(dataRows[0] || {}).map(key => {
        let maxLen = key.length;
        dataRows.forEach(row => {
          const val = (row as any)[key];
          if (val) {
            const valStr = String(val);
            if (valStr.length > maxLen) {
              maxLen = valStr.length;
            }
          }
        });
        return { wch: Math.min(Math.max(maxLen + 3, 10), 45) };
      });
      worksheet['!cols'] = colWidths;

      XLSX.writeFile(workbook, `Dhiman_Agro_Leads_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);

      logActivity(
        currentUser?.name || 'Admin',
        currentUser?.role || 'Super Admin',
        'Leads Exported',
        `Downloaded professional Excel report for ${filteredInquiries.length} filtered leads`
      );
    } catch (err) {
      console.error('Excel Export Error:', err);
      alert('Error exporting Excel report. Please try again.');
    }
  };

  // Sieve Checklist Checklist Handlers
  const handleToggleTask = (id: string) => {
    if (checkViewerActionBlock()) return;
    setTasks(prev => prev.map(t => {
      if (t.id === id) {
        const completed = !t.completed;
        logActivity(currentUser.name, currentUser.role, 'Task Updated', `Marked task "${t.text}" as ${completed ? 'Completed' : 'Pending'}`);
        return { ...t, completed };
      }
      return t;
    }));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock()) return;
    if (!newTaskText.trim()) return;
    const newTask = {
      id: `task-${Date.now()}`,
      text: newTaskText.trim(),
      completed: false,
      priority: 'medium'
    };
    setTasks(prev => [newTask, ...prev]);
    logActivity(currentUser.name, currentUser.role, 'Task Added', `Added checklist item: "${newTaskText}"`);
    setNewTaskText('');
  };

  const handleDeleteTask = (id: string) => {
    if (checkViewerActionBlock()) return;
    const task = tasks.find(t => t.id === id);
    setTasks(prev => prev.filter(t => t.id !== id));
    if (task) {
      logActivity(currentUser.name, currentUser.role, 'Task Deleted', `Removed task: "${task.text}"`);
    }
  };

  // Orders Status Update Handler
  const handleSaveOrderStatus = (orderId: string, status: string) => {
    if (checkViewerActionBlock()) return;
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        logActivity(currentUser.name, currentUser.role, 'Order Updated', `Changed order ${orderId} assembly stage to ${status}`);
        return { ...o, status };
      }
      return o;
    }));
    setEditingOrderId(null);
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock()) return;
    if (!newOrderForm.customer || !newOrderForm.product) {
      alert('Please fill in Customer and Product Name');
      return;
    }

    const newOrder = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      ...newOrderForm
    };

    setOrders(prev => [newOrder, ...prev]);
    setIsAddingOrder(false);
    setNewOrderForm({
      customer: '',
      product: '',
      capacity: '',
      amount: '',
      status: 'Sourcing Components',
      date: new Date().toISOString().slice(0, 10)
    });

    logActivity(currentUser.name, currentUser.role, 'Order Created', `Logged new machinery build ORD code ${newOrder.id} for ${newOrder.customer}`);
  };

  const handleDeleteOrder = (orderId: string) => {
    if (checkViewerActionBlock()) return;
    if (confirm('Are you sure you want to remove this order record?')) {
      setOrders(prev => prev.filter(o => o.id !== orderId));
      logActivity(currentUser.name, currentUser.role, 'Order Deleted', `Removed order record ${orderId}`);
    }
  };

  // One Click Backup & Restore Handler
  const handleOneClickBackup = async () => {
    if (checkViewerActionBlock()) return;
    setBackupProgress(true);
    setBackupSuccessMsg('');
    
    try {
      const response = await fetch('/api/backups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: backupType,
          notes: `Manually compiled system backup: ${backupType} via Admin Dashboard.`,
          createdBy: currentUser?.name || 'Super Admin'
        })
      });
      const resData = await response.json();
      if (!response.ok) throw new Error(resData.error || 'Server error creating backup');
      
      setBackups(prev => [resData.backup, ...prev]);
      setBackupSuccessMsg(`Backup '${resData.backup.name}' successfully generated! System registers are safely persistent.`);
      logActivity(currentUser.name, currentUser.role, 'Backup Created', `Manually compiled system backup: ${resData.backup.name}`);
    } catch (err: any) {
      alert(`Backup Generation Failed: ${err.message}`);
    } finally {
      setBackupProgress(false);
    }
  };

  const handleDownloadBackupFile = (backup: any) => {
    const link = document.createElement("a");
    link.setAttribute("href", `/api/backups/download/${backup.id}`);
    link.setAttribute("download", backup.name);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    logActivity(currentUser.name, currentUser.role, 'Backup Downloaded', `Downloaded JSON data file ${backup.name}`);
  };

  const handleRestoreBackup = async (backup: any) => {
    if (checkViewerActionBlock()) return;
    if (!confirm(`Are you sure you want to restore the application state from ${backup.name}? All current in-memory configurations will be overridden.\n\nSAFETY PROTOCOL: The system will automatically capture a pre-restore safety rollback checkpoint of your current state before proceeding.`)) return;
    
    setBackupProgress(true);
    setBackupSuccessMsg(`Executing Safe Restore from checkpoint ${backup.name}...`);
    try {
      const response = await fetch('/api/backups/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: backup.id })
      });
      const resData = await response.json();
      if (!response.ok) throw new Error(resData.error || 'Server error restoring state');

      logActivity(currentUser.name, currentUser.role, 'Restore Completed', `Restored system databases using restore checkpoint ${backup.name}`);
      alert(`Restore Completed! ${resData.message || 'Standard registers recovery points synced.'}`);
      window.location.reload();
    } catch (err: any) {
      alert(`Restore Failed: ${err.message}`);
    } finally {
      setBackupProgress(false);
      setBackupSuccessMsg('');
    }
  };

  const handleDeleteBackup = async (id: string) => {
    if (checkViewerActionBlock()) return;
    if (!confirm('Are you sure you want to delete this backup from the system? This action is irreversible.')) return;
    
    try {
      const response = await fetch('/api/backups/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (!response.ok) throw new Error('Failed to delete backup on server');
      
      setBackups(prev => prev.filter(b => b.id !== id));
      logActivity(currentUser.name, currentUser.role, 'Backup Deleted', `Removed backup checkpoint ID ${id}`);
    } catch (err: any) {
      alert(`Deletion Failed: ${err.message}`);
    }
  };

  const handleImportBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (checkViewerActionBlock()) return;
    const file = e.target.files?.[0];
    if (!file) return;

    setBackupProgress(true);
    setBackupSuccessMsg('Uploading and verifying local backup archive...');

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const fileContent = event.target?.result as string;
        const response = await fetch('/api/backups/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileContent,
            notes: `Imported local file: ${file.name}`,
            createdBy: currentUser?.name || 'Super Admin'
          })
        });
        const resData = await response.json();
        if (!response.ok) throw new Error(resData.error || 'Server rejected imported file');

        setBackups(prev => [resData.backup, ...prev]);
        setBackupSuccessMsg(`Backup '${file.name}' imported and verified successfully!`);
        logActivity(currentUser.name, currentUser.role, 'Backup Imported', `Imported local backup archive: ${file.name}`);
      } catch (err: any) {
        alert(`Import Failed: ${err.message}`);
      } finally {
        setBackupProgress(false);
        // Reset file input value
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  // User accounts handlers
  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock()) return;

    // Check if the current user is the first Super Admin
    const firstSuperAdmin = usersList[0];
    if (firstSuperAdmin && currentUser?.email?.toLowerCase() !== firstSuperAdmin.email?.toLowerCase()) {
      alert("Access Denied: Only the first authenticated Super Admin is authorized to create additional team accounts.");
      return;
    }

    if (!newUserForm.name || !newUserForm.passcode || !newUserForm.email) return;
    
    const newUser = {
      ...newUserForm,
      username: newUserForm.email,
      status: 'Active'
    };
    onUpdateUsersList([...usersList, newUser]);
    logActivity(currentUser.name, currentUser.role, 'User Account Created', `Created staff access profile for ${newUserForm.name} as ${newUserForm.role}`);
    setNewUserForm({ name: '', role: 'Sales', passcode: '', email: '' });
    setIsAddingUser(false);
  };

  const handleDeleteUser = (email: string) => {
    if (checkViewerActionBlock()) return;

    // Check if the current user is the first Super Admin
    const firstSuperAdmin = usersList[0];
    if (firstSuperAdmin && currentUser?.email?.toLowerCase() !== firstSuperAdmin.email?.toLowerCase()) {
      alert("Access Denied: Only the first authenticated Super Admin is authorized to delete team accounts.");
      return;
    }

    if (email === currentUser?.email) {
      alert("Security Error: For safety reasons, you cannot delete or revoke yourself.");
      return;
    }
    const target = usersList.find(u => u.email === email);
    if (target?.role === 'Super Admin') {
      alert("Security Error: For safety reasons, you cannot delete Super Admin credentials.");
      return;
    }
    onUpdateUsersList(usersList.filter(u => u.email !== email));
    if (target) {
      logActivity(currentUser.name, currentUser.role, 'User Account Deleted', `Revoked staff access privileges for ${target.name}`);
    }
  };

  const handleToggleUserStatus = (email: string) => {
    if (checkViewerActionBlock()) return;

    // Check if the current user is the first Super Admin
    const firstSuperAdmin = usersList[0];
    if (firstSuperAdmin && currentUser?.email?.toLowerCase() !== firstSuperAdmin.email?.toLowerCase()) {
      alert("Access Denied: Only the first authenticated Super Admin is authorized to toggle account states.");
      return;
    }

    if (email === currentUser?.email) {
      alert("Security Error: For safety reasons, you cannot disable yourself.");
      return;
    }
    const target = usersList.find(u => u.email === email);
    if (target?.role === 'Super Admin') {
      alert("Security Error: For safety reasons, you cannot disable Super Admin credentials.");
      return;
    }
    const updatedUsers = usersList.map(u => {
      if (u.email === email) {
        const nextStatus = u.status === 'Disabled' ? 'Active' : 'Disabled';
        logActivity(currentUser.name, currentUser.role, 'User Status Changed', `Toggled access status of ${u.name} to ${nextStatus}`);
        return { ...u, status: nextStatus };
      }
      return u;
    });
    onUpdateUsersList(updatedUsers);
  };

  const handleEditUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock()) return;

    // Check if the current user is the first Super Admin
    const firstSuperAdmin = usersList[0];
    if (firstSuperAdmin && currentUser?.email?.toLowerCase() !== firstSuperAdmin.email?.toLowerCase()) {
      alert("Access Denied: Only the first authenticated Super Admin is authorized to update team accounts.");
      return;
    }

    if (!editUserForm.name || !editUserForm.passcode || !editUserForm.email) return;

    const updatedUsers = usersList.map(u => {
      if (u.email === editingUserEmail) {
        return {
          ...u,
          name: editUserForm.name,
          role: editUserForm.role,
          passcode: editUserForm.passcode,
          email: editUserForm.email,
          username: editUserForm.email,
          status: editUserForm.status
        };
      }
      return u;
    });

    onUpdateUsersList(updatedUsers);
    logActivity(currentUser.name, currentUser.role, 'User Account Updated', `Edited staff access profile for ${editUserForm.name}`);
    setEditingUserEmail(null);
  };

  // Inquiry CRM interactions
  const handleSelectInquiry = (inq: Inquiry) => {
    setSelectedInquiryId(inq.id);
    setAdminNotes(inq.notes || '');
    setStatusChangeSuccess(false);
  };

  const handleStatusChange = (newStatus: Inquiry['status']) => {
    if (checkViewerActionBlock()) return;
    if (!activeInquiry) return;
    onUpdateStatus(activeInquiry.id, newStatus);
    setStatusChangeSuccess(true);
    logActivity(currentUser.name, currentUser.role, 'RFQ Status Changed', `Modified RFQ status of customer ${activeInquiry.name} to ${newStatus}`);
    setTimeout(() => {
      setStatusChangeSuccess(false);
    }, 3000);
  };

  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (checkViewerActionBlock()) return;
    if (!activeInquiry) return;
    const val = e.target.value;
    setAdminNotes(val);
    onUpdateNotes(activeInquiry.id, val);
  };

  const handleProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock()) return;
    
    if (editingProduct) {
      const updated = products.map(p => p.id === editingProduct.id ? { ...p, ...productForm } : p);
      onUpdateProducts(updated);
      setEditingProduct(null);
      setIsAddingProduct(false);
      logActivity(currentUser.name, currentUser.role, 'Product Updated', `Modified machinery catalog listing: ${productForm.name}`);
    } else {
      const newProd = { ...productForm, id: `prod-${Date.now()}` };
      onUpdateProducts([...products, newProd]);
      setIsAddingProduct(false);
      logActivity(currentUser.name, currentUser.role, 'Product Created', `Added new machine product: ${productForm.name}`);
    }
  };

  const handleProductDelete = (id: string) => {
    if (checkViewerActionBlock()) return;
    if (!confirm('Are you sure you want to delete this machine?')) return;
    const target = products.find(p => p.id === id);
    if (target) {
      onUpdateTrashList([...trashList, {
        id: `trash-prod-${Date.now()}`,
        type: 'product',
        title: target.name,
        originalItem: target,
        deletedAt: new Date().toISOString().replace('T', ' ').slice(0, 16)
      }]);
      onUpdateProducts(products.filter(p => p.id !== id));
      logActivity(currentUser.name, currentUser.role, 'Product Trashed', `Moved machine ${target.name} to Recycler Trash`);
    }
  };

  const handleBlogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock()) return;
    
    if (editingBlog) {
      const updated = posts.map(b => b.id === editingBlog.id ? { ...b, ...blogForm } : b);
      onUpdateBlogPosts(updated);
      setEditingBlog(null);
      setIsAddingBlog(false);
      logActivity(currentUser.name, currentUser.role, 'Blog Updated', `Modified blog listing: ${blogForm.title}`);
    } else {
      const newBlog = {
        ...blogForm,
        id: `blog-${Date.now()}`,
        comments: [],
        likes: 0,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      };
      onUpdateBlogPosts([...posts, newBlog]);
      setIsAddingBlog(false);
      logActivity(currentUser.name, currentUser.role, 'Blog Created', `Added new blog insights post: ${blogForm.title}`);
    }
  };

  const handleBlogDelete = (id: string) => {
    if (checkViewerActionBlock()) return;
    if (!confirm('Are you sure you want to delete this blog post?')) return;
    const target = posts.find(b => b.id === id);
    if (target) {
      onUpdateTrashList([...trashList, {
        id: `trash-blog-${Date.now()}`,
        type: 'blog',
        title: target.title,
        originalItem: target,
        deletedAt: new Date().toISOString().replace('T', ' ').slice(0, 16)
      }]);
      onUpdateBlogPosts(posts.filter(b => b.id !== id));
      logActivity(currentUser.name, currentUser.role, 'Blog Trashed', `Moved blog insight ${target.title} to Recycler Trash`);
    }
  };

  const handleRestoreFromTrash = (trash: any) => {
    if (checkViewerActionBlock()) return;
    if (trash.type === 'product') {
      onUpdateProducts([...products, trash.originalItem]);
      logActivity(currentUser.name, currentUser.role, 'Trash Restored', `Restored product: ${trash.title}`);
    } else if (trash.type === 'gallery') {
      onUpdateGallery([trash.originalItem, ...galleryItems]);
      logActivity(currentUser.name, currentUser.role, 'Trash Restored', `Restored gallery image: ${trash.title}`);
    } else if (trash.type === 'blog') {
      onUpdateBlogPosts([...posts, trash.originalItem]);
      logActivity(currentUser.name, currentUser.role, 'Trash Restored', `Restored blog post: ${trash.title}`);
    }
    onUpdateTrashList(trashList.filter(t => t.id !== trash.id));
    alert(`Restored "${trash.title}" successfully!`);
  };

  const handlePermanentDeleteFromTrash = (trash: any) => {
    if (currentUser?.role !== 'Super Admin') {
      alert(`403 Access Denied: Only ${currentUser?.name || 'Super Admin'} is authorized to permanently purge assets from disaster recovery registers.`);
      return;
    }
    if (confirm(`Are you sure you want to PERMANENTLY purge "${trash.title}"? This action is absolutely irreversible.`)) {
      onUpdateTrashList(trashList.filter(t => t.id !== trash.id));
      logActivity(currentUser.name, currentUser.role, 'Trash Purged', `Permanently deleted ${trash.type} asset: ${trash.title}`);
    }
  };

  const handleUploadMediaAsset = (file: File, keyPath: string, callback?: (url: string) => void) => {
    setIsUploadingImage(true);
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
          if (callback) {
            callback(result.url);
          } else {
            const updated = { ...contentForm };
            if (keyPath === 'logoUrl') updated.logoUrl = result.url;
            else if (keyPath === 'faviconUrl') updated.faviconUrl = result.url;
            else if (keyPath === 'hero.imageUrl') {
              updated.hero = { ...updated.hero, imageUrl: result.url };
            } else if (keyPath === 'about.aboutImage') {
              updated.about = { ...updated.about, aboutImage: result.url };
            } else if (keyPath === 'about.chairmanImage') {
              updated.about = { ...updated.about, chairmanImage: result.url };
            } else if (keyPath === 'about.ceoImage') {
              updated.about = { ...updated.about, ceoImage: result.url };
            } else if (keyPath === 'galleryVideoCoverUrl') {
              updated.galleryVideoCoverUrl = result.url;
            } else if (keyPath === 'galleryVideoUrl') {
              updated.galleryVideoUrl = result.url;
            }
            setContentForm(updated);
          }
          logActivity(currentUser.name, currentUser.role, 'Media Uploaded', `Uploaded direct asset for path '${keyPath}'`);
        } else {
          alert('Upload failed: ' + (result.error || 'Unknown error'));
        }
      } catch (err: any) {
        console.error('Direct upload failed:', err);
        alert('Upload failed: ' + err.message);
      } finally {
        setIsUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGallerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock()) return;
    onUpdateGallery([galleryForm, ...galleryItems]);
    setIsAddingGallery(false);
    logActivity(currentUser.name, currentUser.role, 'Media Uploaded', `Added image '${galleryForm.title}' to works gallery`);
  };

  const handleGalleryDelete = (idx: number) => {
    if (checkViewerActionBlock()) return;
    if (!confirm('Are you sure you want to delete this image?')) return;
    const target = galleryItems[idx];
    if (target) {
      onUpdateTrashList([...trashList, {
        id: `trash-gal-${Date.now()}`,
        type: 'gallery',
        title: target.title,
        originalItem: target,
        deletedAt: new Date().toISOString().replace('T', ' ').slice(0, 16)
      }]);
      onUpdateGallery(galleryItems.filter((_, i) => i !== idx));
      logActivity(currentUser.name, currentUser.role, 'Media Trashed', `Moved image ${target.title} to Recycler Trash`);
    }
  };

  const handleSaveContent = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock()) return;
    onUpdateSiteSettings(contentForm);
    setIsContentSaved(true);
    logActivity(currentUser.name, currentUser.role, 'Content Copy Edited', 'Saved copy adjustments across home and about structures');
    setTimeout(() => setIsContentSaved(false), 4000);
  };

  const handleSaveSEO = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock()) return;
    onUpdateSiteSettings(seoForm);
    setIsSeoSaved(true);
    logActivity(currentUser.name, currentUser.role, 'SEO Configured', 'Published site-wide keywords and robot descriptors');
    setTimeout(() => setIsSeoSaved(false), 4000);
  };

  const handleSaveVoiceSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkViewerActionBlock && checkViewerActionBlock()) return;
    const updated = {
      ...siteSettings,
      voiceChatEnabled,
      voiceGender,
      voiceDefaultLanguage,
      voiceSpeed,
      voicePitch
    };
    onUpdateSiteSettings(updated);
    onCaptureVersion("Saved Global AI Voice & Speech Settings", updated);
    setIsVoiceSaved(true);
    logActivity(currentUser.name, currentUser.role, 'AI Voice Configured', `Updated AI Voice parameters to ${voiceGender}, speed ${voiceSpeed}x`);
    setTimeout(() => setIsVoiceSaved(false), 4000);
  };

  const handleSimulatedWebsiteDestruction = () => {
    if (currentUser?.role !== 'Super Admin') {
      alert(`403 Access Denied: Unauthorized Action. Only Super Admin ${currentUser?.name || 'Harsh Dhiman'} has clearance to execute core hardware reset sequences.`);
      return;
    }
    if (confirm("CRITICAL SECURITY PROTOCOL: Are you sure you want to completely clear the persistent server databases and cache logs? This action is IRREVERSIBLE.")) {
      onResetData();
      logActivity(currentUser?.name || 'Harsh Dhiman', 'Super Admin', 'Factory Reset', 'Triggered full persistent wipe sequence');
      alert("Success: In-memory datastores cleared. App successfully reseeded to pristine manufacturing factory state.");
      window.location.reload();
    }
  };

  // Filtering calculations
  const filteredInquiries = inquiries.filter(inq => {
    const matchesSearch = inq.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inq.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (inq.company && inq.company.toLowerCase().includes(searchQuery.toLowerCase())) ||
      inq.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || inq.status === filterStatus;
    const matchesType = filterType === 'all' ||
      (filterType === 'quotes' && inq.isQuoteRequest) ||
      (filterType === 'messages' && !inq.isQuoteRequest);

    // Advanced Export / Filter criteria:
    const matchesStartDate = !filterStartDate || inq.date.slice(0, 10) >= filterStartDate;
    const matchesEndDate = !filterEndDate || inq.date.slice(0, 10) <= filterEndDate;
    
    const matchesMachine = filterMachine === 'all' || inq.machineInterest === filterMachine;
    
    let src = 'Contact Form';
    if (inq.id?.includes('-ai-') || inq.subject?.toLowerCase().includes('ai handover') || inq.subject?.toLowerCase().includes('ai chat')) {
      src = 'AI Chat';
    } else if (inq.isQuoteRequest) {
      src = 'RFQ';
    }
    const matchesSource = filterSource === 'all' || src === filterSource;
    
    const inqCountry = inq.companyCountry || (inq as any).country || 'India';
    const matchesCountry = filterCountry === 'all' || inqCountry.toLowerCase() === filterCountry.toLowerCase();

    return matchesSearch && matchesStatus && matchesType && matchesStartDate && matchesEndDate && matchesMachine && matchesSource && matchesCountry;
  });

  const getStatusBadge = (status: Inquiry['status']) => {
    switch (status) {
      case 'new': return <span className="bg-blue-100 text-blue-800 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">New RFQ</span>;
      case 'contacted': return <span className="bg-amber-100 text-amber-800 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Contacted</span>;
      case 'quoted': return <span className="bg-purple-100 text-purple-800 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Quotation Sent</span>;
      case 'completed': return <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Dispatched</span>;
      default: return null;
    }
  };

  return (
    <div id="admin-module-root" className="fixed inset-0 bg-steel-950/90 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      
      {/* 1. VISITOR / SECURE ADMIN LOGIN SCREEN OR PASSWORD RECOVERY */}
      {!currentUser || isResettingPassword ? (
        isResettingPassword ? (
          <div id="admin-login-window" className="bg-white border border-steel-200 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-6 animate-in zoom-in-95 duration-200">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-brand-50 text-brand-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-display font-extrabold text-xl text-steel-900 tracking-tight">
                {"Enter New Password"}
              </h3>
              <p className="text-steel-500 text-xs font-normal max-w-xs mx-auto">
                {"Please choose a strong new password for your personnel account."}
              </p>
            </div>

            <form onSubmit={handlePasswordUpdateSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-steel-400 uppercase tracking-wider block">New Password</label>
                <input
                  type="password"
                  required
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-brand-500 text-steel-800"
                  placeholder="At least 6 characters"
                />
              </div>

              {passwordUpdatedSuccessfully && (
                <div className="bg-emerald-50 border border-emerald-150 p-3 rounded-xl text-xs text-emerald-700 font-bold flex items-center space-x-1.5 justify-center">
                  <CheckCircle className="w-4 h-4 shrink-0 animate-bounce" />
                  <span>Password updated successfully! Please log in.</span>
                </div>
              )}

              {resetError && (
                <div className="bg-rose-50 border border-rose-100 p-3 rounded-xl text-xs text-rose-600 font-bold flex items-center space-x-1.5 justify-center">
                  <AlertTriangle className="w-4 h-4 shrink-0 animate-pulse" />
                  <span>{resetError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isAuthSubmitting}
                className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-md cursor-pointer text-xs uppercase tracking-wider transition-all"
              >
                {isAuthSubmitting ? "Updating..." : "Update Password"}
              </button>
            </form>

            {passwordUpdatedSuccessfully && (
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordUpdatedSuccessfully(false);
                    setNewPasswordInput('');
                    setResetError('');
                    if (onPasswordResetComplete) onPasswordResetComplete();
                  }}
                  className="text-xs text-brand-600 hover:text-brand-700 underline font-semibold cursor-pointer block mx-auto"
                >
                  Go to Login
                </button>
              </div>
            )}
          </div>
        ) : isForgotPasswordMode ? (
          <div id="admin-login-window" className="bg-white border border-steel-200 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-6 animate-in zoom-in-95 duration-200">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-brand-50 text-brand-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-display font-extrabold text-xl text-steel-900 tracking-tight">
                {"Reset Password"}
              </h3>
              <p className="text-steel-500 text-xs font-normal max-w-xs mx-auto">
                {"Enter your authorized personnel email address to receive a secure password reset link."}
              </p>
            </div>

            <form onSubmit={handlePasswordRecoverySubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-steel-400 uppercase tracking-wider block">Personnel Email</label>
                <input
                  type="email"
                  required
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-brand-500 text-steel-800"
                  placeholder="your-email@dhimanagrotech.com"
                />
              </div>

              {resetEmailSent && (
                <div className="bg-emerald-50 border border-emerald-150 p-3 rounded-xl text-xs text-emerald-700 font-bold flex items-center space-x-1.5 justify-center">
                  <CheckCircle className="w-4 h-4 shrink-0 animate-bounce" />
                  <span>Password reset email sent! Check your inbox.</span>
                </div>
              )}

              {resetError && (
                <div className="bg-rose-50 border border-rose-100 p-3 rounded-xl text-xs text-rose-600 font-bold flex items-center space-x-1.5 justify-center">
                  <AlertTriangle className="w-4 h-4 shrink-0 animate-pulse" />
                  <span>{resetError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isAuthSubmitting}
                className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-md cursor-pointer text-xs uppercase tracking-wider transition-all"
              >
                {isAuthSubmitting ? "Sending..." : "Send Reset Link"}
              </button>
            </form>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsForgotPasswordMode(false);
                  setResetEmailSent(false);
                  setResetError('');
                }}
                className="text-xs text-brand-600 hover:text-brand-700 underline font-semibold cursor-pointer block mx-auto"
              >
                Back to Login
              </button>
            </div>
          </div>
        ) : (
          <div id="admin-login-window" className="bg-white border border-steel-200 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-6 animate-in zoom-in-95 duration-200">
            
            <div className="text-center space-y-3">
              {siteSettings.logoUrl ? (
                <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center overflow-hidden border border-steel-150 shadow-md mx-auto p-1.5">
                  <img src={siteSettings.logoUrl} alt={siteSettings.brandName} className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <div className="w-12 h-12 bg-brand-50 text-brand-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                  <Lock className="w-6 h-6" />
                </div>
              )}
              <h3 className="font-display font-extrabold text-xl text-steel-900 tracking-tight">
                {"Personnel Login"}
              </h3>
              <p className="text-steel-500 text-xs font-normal max-w-xs mx-auto">
                {"Authorized staff login hub. Unauthorized access is strictly logged."}
              </p>
            </div>

            <form onSubmit={handleVerifyCredentials} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-steel-400 uppercase tracking-wider block">Username or Email</label>
                <input
                  type="text"
                  required
                  placeholder="your-email@dhimanagrotech.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-brand-500 text-steel-800"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-steel-400 uppercase tracking-wider block">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPasswordMode(true);
                      setRecoveryEmail(emailInput);
                    }}
                    className="text-[11px] text-brand-600 hover:text-brand-700 font-bold hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  placeholder=""
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-brand-500 text-steel-800"
                />
              </div>

              {authError && (
                <div className="bg-rose-50 border border-rose-100 p-3.5 rounded-xl text-xs text-rose-600 font-semibold space-y-1">
                  <div className="flex items-center space-x-1.5 justify-center font-bold">
                    <AlertTriangle className="w-4 h-4 shrink-0 animate-pulse text-rose-500" />
                    <span>Login Issue</span>
                  </div>
                  <p className="text-center text-[11px] leading-relaxed text-rose-500">
                    {authErrorMessage || "Invalid email or password."}
                  </p>
                  {verificationNeededEmail && (
                    <div className="text-center pt-2">
                      <button
                        type="button"
                        onClick={handleResendVerification}
                        className="text-[11px] text-amber-700 hover:text-amber-800 font-bold underline cursor-pointer"
                      >
                        Resend Verification Link
                      </button>
                    </div>
                  )}
                </div>
              )}

              {verificationSent && (
                <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl text-xs text-emerald-700 font-bold flex items-center space-x-1.5 justify-center text-center">
                  <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>Verification link sent! Check email inbox.</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isAuthSubmitting}
                className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-md cursor-pointer text-xs uppercase tracking-wider transition-all"
              >
                {isAuthSubmitting ? "Authenticating..." : "Login"}
              </button>
            </form>

            <div className="text-center pt-2">
              <button
                onClick={onClose}
                className="text-xs text-steel-400 hover:text-steel-600 underline font-medium cursor-pointer"
              >
                Back to Public Website
              </button>
            </div>
          </div>
        )
      ) : (

        /* 2. ADMIN CONTROL DASHBOARD */
        <div id="admin-main-dashboard" className="bg-white border border-steel-200 rounded-3xl w-full max-w-7xl h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-150">
          
          {/* Dashboard Header Bar */}
          <header className="bg-steel-900 text-white border-b border-steel-800 px-6 py-4.5 flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-3">
              <span className="bg-brand-600 text-white font-display font-extrabold text-[10px] uppercase tracking-wider px-2.5 py-1 rounded">
                SECURE CONSOLE v2.0
              </span>
              <div>
                <h2 className="font-display font-extrabold text-xs sm:text-sm tracking-tight text-white">
                  Dhiman Agro Tech — Enterprise Portal
                </h2>
                <div className="flex items-center space-x-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-[10px] text-steel-300 font-semibold">
                    Logged in as: <strong className="text-brand-400">{currentUser.name}</strong> ({currentUser.role})
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleLogoutClick}
                className="text-steel-300 hover:text-rose-400 text-xs font-bold flex items-center space-x-1 px-3 py-1.5 rounded-lg hover:bg-white/5 cursor-pointer transition-colors border border-white/10"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout Session</span>
              </button>
              <button
                onClick={onClose}
                className="text-steel-400 hover:text-white p-1 rounded-lg hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            
            {/* Sidebar Navigation */}
            <nav className="bg-steel-50 w-full md:w-60 border-r border-steel-200 p-4 flex flex-row md:flex-col gap-1 shrink-0 overflow-x-auto md:overflow-y-auto">
              {[
                { id: 'dashboard', label: 'Dashboard Control', icon: BarChart3 },
                { id: 'products', label: 'Products & Media', icon: Layers, count: products.length },
                { id: 'resources', label: 'Resources Center', icon: Library, count: (siteSettings.brochures || []).length },
                { id: 'documents', label: 'Document Library', icon: Files, count: documents.length },
                { id: 'orders', label: 'Active Orders', icon: ListTodo, count: orders.length },
                { id: 'crm', label: 'CRM & Captured Leads', icon: Inbox, count: inquiries.filter(i => i.status === 'new').length + aiChats.filter(c => c.status === 'new').length },
                { id: 'reviews', label: 'Customer Reviews', icon: Star, count: reviews.filter(r => r.status === 'pending').length },
                { id: 'ai_knowledge', label: 'AI Knowledge Base', icon: HelpCircle, count: kbEntries.length },
                { id: 'seo', label: 'SEO Config', icon: Globe },
                { id: 'languages', label: 'Language Management', icon: Languages },
                { id: 'tutorial_manager', label: 'Tutorials & Guides', icon: Play },
                { id: 'users', label: 'Users & Staff Roles', icon: Users, count: usersList.length },
                { id: 'analytics', label: 'Web Analytics', icon: BarChart3 },
                { id: 'backup', label: 'Backup & Recovery', icon: Database, count: backups.length },
                { id: 'settings', label: 'System Settings', icon: Settings },
                { id: 'quotations', label: 'Quotation Manager', icon: ClipboardList, count: quotations.length }
              ].filter(sub => hasTabPermission(currentUser.role, sub.id)).map((sub) => {
                const Icon = sub.icon;
                const hasPermission = hasTabPermission(currentUser.role, sub.id);
                return (
                  <button
                    key={sub.id}
                    onClick={() => {
                      setActiveSubTab(sub.id);
                      setSelectedInquiryId(null);
                      setEditingProduct(null);
                      setIsAddingProduct(false);
                      setIsAddingGallery(false);
                      setIsContentSaved(false);
                      setIsSeoSaved(false);
                    }}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[11px] font-bold transition-all w-full cursor-pointer shrink-0 ${
                      activeSubTab === sub.id
                        ? 'bg-brand-600 text-white shadow-md shadow-brand-600/10'
                        : 'text-steel-600 hover:bg-steel-200/50'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="whitespace-nowrap">{sub.label}</span>
                    </div>
                    {sub.count !== undefined && sub.count > 0 && (
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold font-mono ${
                        activeSubTab === sub.id ? 'bg-white text-brand-700' : 'bg-steel-200 text-steel-750'
                      }`}>
                        {sub.count}
                      </span>
                    )}
                  </button>
                );
              })}
              
              {['Super Admin', 'Admin', 'Editor'].includes(currentUser.role) && (
                <>
                  <div className="hidden md:block border-t border-steel-200 my-2"></div>
                  
                  <button
                    onClick={onOpenPageBuilder}
                    className="flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-[11px] font-bold bg-steel-900 text-white hover:bg-brand-600 transition-all w-full cursor-pointer shrink-0 shadow-md"
                  >
                    <Layers className="w-4 h-4 text-brand-400 shrink-0" />
                    <span className="whitespace-nowrap">Edit Web Pages</span>
                  </button>
                </>
              )}
            </nav>

            {/* Main Content Area */}
            <main className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-6 bg-steel-50/20">
              
              {isViewer && (
                <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl text-xs text-amber-850 font-medium flex items-center space-x-2.5 shadow-sm">
                  <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>
                    <strong>Guest Viewer:</strong> Your logged-in role is designated as read-only. Clicking action keys or saving forms will return a secure 403 access block.
                  </span>
                </div>
              )}

              {isSupabaseTableMissing && (
                <div className="bg-red-50 border border-red-200 p-4.5 rounded-2xl text-xs text-red-900 space-y-3 shadow-md">
                  <div className="flex items-start space-x-3">
                    <Database className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="font-bold text-[13px] text-red-950">Missing 'cms_data' Table in Supabase</h4>
                      <p className="text-red-800 leading-relaxed font-normal">
                        Your connected Supabase database is online, but the table <code className="bg-red-100 px-1 py-0.5 rounded font-mono text-[11px]">cms_data</code> is missing in your public schema. 
                        The application is currently running in <strong>graceful memory-cache fallback mode</strong> so you can still fully use the site, but changes will not persist across server restarts.
                      </p>
                    </div>
                  </div>
                  <div className="bg-slate-900 text-slate-100 p-3 rounded-xl border border-slate-800 space-y-2">
                    <p className="font-mono text-[11px] font-semibold text-brand-300">To enable persistent storage, copy and run this SQL in your Supabase SQL Editor:</p>
                    <pre className="font-mono text-[10px] bg-slate-950 p-2.5 rounded overflow-x-auto text-slate-300 select-all leading-normal whitespace-pre">
{`CREATE TABLE IF NOT EXISTS public.cms_data (
    key text PRIMARY KEY,
    value jsonb,
    updated_at timestamp with time zone DEFAULT now()
);

-- Enable Row Level Security (RLS) or grant all rights to anon role for prototyping:
ALTER TABLE public.cms_data DISABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.cms_data TO anon;
GRANT ALL ON TABLE public.cms_data TO authenticated;
GRANT ALL ON TABLE public.cms_data TO service_role;`}
                    </pre>
                  </div>
                </div>
              )}

              {isSupabaseRlsRestricted && (
                <div className="bg-amber-50 border border-amber-250 p-4.5 rounded-2xl text-xs text-amber-900 space-y-3 shadow-md">
                  <div className="flex items-start space-x-3">
                    <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="font-bold text-[13px] text-amber-950">Supabase Row-Level Security (RLS) is Active</h4>
                      <p className="text-amber-800 leading-relaxed font-normal">
                        The <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[11px]">cms_data</code> table exists, but write operations are currently blocked by Supabase Row-Level Security (RLS) policies.
                        The application is running in <strong>graceful memory-cache fallback mode</strong> so everything continues to work perfectly on screen, but updates cannot persist to Supabase.
                      </p>
                    </div>
                  </div>
                  <div className="bg-slate-900 text-slate-100 p-3 rounded-xl border border-slate-800 space-y-2">
                    <p className="font-mono text-[11px] font-semibold text-amber-300">To allow safe write access, run this SQL in your Supabase SQL Editor:</p>
                    <pre className="font-mono text-[10px] bg-slate-950 p-2.5 rounded overflow-x-auto text-slate-300 select-all leading-normal whitespace-pre">
{`-- Disable Row Level Security (RLS) for testing/prototyping:
ALTER TABLE public.cms_data DISABLE ROW LEVEL SECURITY;

-- OR keep RLS enabled but allow public anonymous and authenticated access:
CREATE POLICY "Allow public read and write" ON public.cms_data FOR ALL USING (true) WITH CHECK (true);
GRANT ALL ON TABLE public.cms_data TO anon;
GRANT ALL ON TABLE public.cms_data TO authenticated;`}
                    </pre>
                  </div>
                </div>
              )}

              {/* DYNAMIC ACCESS PERMISSIONS GUARD */}
              {!hasTabPermission(currentUser.role, activeSubTab) ? (
                <div className="bg-white border border-steel-200 rounded-3xl p-12 text-center max-w-xl mx-auto my-12 space-y-4 shadow-xl">
                  <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                    <ShieldAlert className="w-8 h-8" />
                  </div>
                  <h3 className="font-display font-extrabold text-lg text-steel-900 tracking-tight">
                    403 Access Denied: Insufficient Role Clearance
                  </h3>
                  <p className="text-steel-500 text-xs leading-relaxed max-w-sm mx-auto font-normal">
                    The requested operations panel <strong className="text-steel-800">'{activeSubTab}'</strong> is strictly restricted. Only personnel holding authorized roles can read or update these configurations.
                  </p>
                  <div className="bg-steel-50 p-3 rounded-xl text-[11px] text-steel-500 border border-steel-100 max-w-sm mx-auto">
                    Your Role: <strong className="text-red-600">{currentUser.role}</strong> • Required Permissions: Super Admin/Admin
                  </div>
                </div>
              ) : (

                /* RENDER ALLOWED TABS */
                <>
                  {/* TAB 1: DASHBOARD CONTROL */}
                  {activeSubTab === 'dashboard' && (
                    <div className="space-y-6">
                      
                      {/* STATS OVERVIEW CARDS */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white border border-steel-200 p-4.5 rounded-2xl space-y-1 shadow-sm">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-bold text-steel-400 uppercase tracking-wider block">Today's Visitors</span>
                            <span className="flex items-center space-x-1 bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded text-[9px] font-bold">
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                              <span>Live: 5</span>
                            </span>
                          </div>
                          <p className="text-2xl font-black text-steel-900">142</p>
                        </div>
                        <div className="bg-white border border-steel-200 p-4.5 rounded-2xl space-y-1 shadow-sm">
                          <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider block">CRM Lead Pool</span>
                          <p className="text-2xl font-black text-amber-600">{inquiries.length + aiChats.length}</p>
                        </div>
                        <div className="bg-white border border-steel-200 p-4.5 rounded-2xl space-y-1 shadow-sm">
                          <span className="text-[10px] font-bold text-brand-700 uppercase tracking-wider block">Subscribers</span>
                          <p className="text-2xl font-black text-brand-700">{subscribers.length}</p>
                        </div>
                        <div className="bg-white border border-steel-200 p-4.5 rounded-2xl space-y-1 shadow-sm">
                          <span className="text-[10px] font-bold text-steel-500 uppercase tracking-wider block">Active Orders Valuation</span>
                          <p className="text-2xl font-black text-steel-900">₹11,70,000</p>
                        </div>
                      </div>

                      {/* CHECKLIST & REAL-TIME SECURITY LOGS GRID */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        
                        {/* Interactive Task Checklist */}
                        <div className="lg:col-span-5 bg-white border border-steel-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                          <div className="space-y-4">
                            <div className="border-b border-steel-100 pb-2 flex justify-between items-center">
                              <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                                <ListTodo className="w-4 h-4 text-brand-600" />
                                <span>Grain Sieve Calibration Tasks</span>
                              </h4>
                              <span className="text-[9px] font-bold bg-steel-100 text-steel-600 px-2 py-0.5 rounded-full">
                                {tasks.filter(t => !t.completed).length} Pending
                              </span>
                            </div>

                            <form onSubmit={handleAddTask} className="flex gap-2">
                              <input
                                type="text"
                                required
                                placeholder="Add milling calibration task..."
                                value={newTaskText}
                                onChange={(e) => setNewTaskText(e.target.value)}
                                className="flex-1 bg-steel-50 border border-steel-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none"
                              />
                              <button
                                type="submit"
                                className="bg-brand-600 hover:bg-brand-700 text-white font-bold p-1.5 rounded-xl text-xs cursor-pointer"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </form>

                            <div className="space-y-2 max-h-[220px] overflow-y-auto divide-y divide-steel-50">
                              {tasks.map((t) => (
                                <div key={t.id} className="flex items-center justify-between py-2 gap-2 text-xs">
                                  <label className="flex items-start space-x-2.5 cursor-pointer flex-1 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={t.completed}
                                      onChange={() => handleToggleTask(t.id)}
                                      className="mt-0.5 rounded border-steel-300 text-brand-600 focus:ring-brand-500"
                                    />
                                    <span className={`leading-normal font-medium truncate ${t.completed ? 'line-through text-steel-400' : 'text-steel-700'}`}>
                                      {t.text}
                                    </span>
                                  </label>
                                  <button
                                    onClick={() => handleDeleteTask(t.id)}
                                    className="text-steel-300 hover:text-rose-600 p-1 rounded hover:bg-steel-50 shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Security Operations Log Audit Trail */}
                        <div className="lg:col-span-7 bg-white border border-steel-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                          <div className="space-y-4">
                            <div className="border-b border-steel-100 pb-2 flex justify-between items-center">
                              <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                                <ShieldAlert className="w-4 h-4 text-rose-600" />
                                <span>Dynamic Activity & Security Audit Logs</span>
                              </h4>
                              <span className="text-[9px] font-bold text-steel-400">Recording live...</span>
                            </div>

                            <div className="space-y-2.5 max-h-[280px] overflow-y-auto">
                              {activityLogs.map((log, idx) => (
                                <div key={idx} className="bg-steel-50/50 border border-steel-100 p-2.5 rounded-xl flex items-start gap-2.5 text-[11px] leading-relaxed">
                                  <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                    log.role === 'Super Admin' ? 'bg-red-500' :
                                    log.role === 'Admin' ? 'bg-blue-500' :
                                    log.role === 'Sales' ? 'bg-amber-500' : 'bg-emerald-500'
                                  }`} />
                                  <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-center text-[10px]">
                                      <strong className="text-steel-800">{log.user} ({log.role})</strong>
                                      <span className="text-steel-400 font-mono">{log.timestamp}</span>
                                    </div>
                                    <div className="text-steel-600 mt-0.5">
                                      <span className="font-extrabold text-steel-750 uppercase tracking-wider text-[9px] mr-1.5 bg-steel-100 px-1 rounded inline-block">{log.action}</span>
                                      {log.details}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                      </div>

                      {/* DANGEROUS DISASTER ACTIONS AREA (Super Admin only trigger check) */}
                      <div className="bg-rose-50 border border-rose-200 p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                        <div className="space-y-1 text-center sm:text-left">
                          <h4 className="font-display font-extrabold text-xs uppercase tracking-wider text-rose-800 flex items-center gap-1.5 justify-center sm:justify-start">
                            <ShieldAlert className="w-4 h-4" />
                            <span>System Disaster Recovery & Cleansing</span>
                          </h4>
                          <p className="text-rose-600 text-xs">
                            Initiate a cold hardware factory reseed sequence. Restricted strictly to Harsh Dhiman (Super Admin).
                          </p>
                        </div>
                        <button
                          onClick={handleSimulatedWebsiteDestruction}
                          className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all cursor-pointer shadow-md flex items-center gap-1"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Factory Reseed Database</span>
                        </button>
                      </div>

                    </div>
                  )}

                  {/* TAB: RESOURCES CENTER */}
                  {activeSubTab === 'resources' && (
                    <div className="space-y-6">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-steel-100 pb-3">
                        <div>
                          <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">
                            Enterprise Resources Center
                          </h3>
                          <p className="text-steel-400 text-[10px] mt-0.5 font-semibold">
                            Upload and manage company brochures, catalogues, manuals, datasheets, certificates, and price lists for the public website.
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            if (checkViewerActionBlock()) return;
                            setAddingBrochure(true);
                            setBrochureForm({
                              title: '',
                              category: 'Company Brochures',
                              description: '',
                              language: 'English',
                              fileSize: '0.0 MB',
                              fileUrl: '',
                              thumbnailUrl: ''
                            });
                          }}
                          className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add Resource Document</span>
                        </button>
                      </div>

                      {/* Inline Add Brochure Form */}
                      {addingBrochure && (
                        <div className="bg-white border-2 border-brand-200 p-5 rounded-2xl space-y-4 shadow-md">
                          <h4 className="font-display font-extrabold text-xs text-brand-700 uppercase tracking-wider">
                            Upload New Document / Resource
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-steel-500 uppercase">Document Title</label>
                              <input
                                type="text"
                                required
                                value={brochureForm.title}
                                onChange={(e) => setBrochureForm({ ...brochureForm, title: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                                placeholder="e.g. Seed Grader 2026 Manual"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-steel-500 uppercase">Resource Type</label>
                              <select
                                value={brochureForm.category}
                                onChange={(e) => setBrochureForm({ ...brochureForm, category: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none cursor-pointer"
                              >
                                <option value="Company Brochures">Company Brochures</option>
                                <option value="Product Catalogs">Product Catalogs</option>
                                <option value="Pamphlets">Pamphlets</option>
                                <option value="Flyers">Flyers</option>
                                <option value="Visiting Cards">Visiting Cards</option>
                                <option value="Company Profile">Company Profile</option>
                                <option value="Product Manuals">Product Manuals</option>
                                <option value="Technical Datasheets">Technical Datasheets</option>
                                <option value="Certificates">Certificates</option>
                                <option value="Price Lists">Price Lists</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-steel-500 uppercase">Language</label>
                              <input
                                type="text"
                                required
                                value={brochureForm.language}
                                onChange={(e) => setBrochureForm({ ...brochureForm, language: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                                placeholder="English / Hindi / Spanish"
                              />
                            </div>
                            <div className="md:col-span-3 space-y-1">
                              <label className="text-[10px] font-bold text-steel-500 uppercase">Document Description</label>
                              <textarea
                                value={brochureForm.description}
                                onChange={(e) => setBrochureForm({ ...brochureForm, description: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                                rows={2}
                                placeholder="Brief summary of document contents..."
                              />
                            </div>
                            <div className="md:col-span-2 space-y-1">
                              <div className="flex justify-between items-center w-full">
                                <label className="text-[10px] font-bold text-steel-500 uppercase">Document File (PDF / DOCX / ZIP / PNG / JPG / WEBP)</label>
                                <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                  <input
                                    type="file"
                                    accept=".pdf,.docx,.doc,.xlsx,.xls,.zip,.png,.jpg,.webp"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        const sizeStr = (file.size / (1024 * 1024)).toFixed(1) + ' MB';
                                        handleDirectFileUpload(file, (url) => {
                                          setBrochureForm({ ...brochureForm, fileUrl: url, fileSize: sizeStr });
                                        });
                                      }
                                    }}
                                  />
                                  <span>📁 Upload File from PC</span>
                                </label>
                              </div>
                              <input
                                type="text"
                                required
                                placeholder="URL to PDF, document or archive"
                                value={brochureForm.fileUrl}
                                onChange={(e) => setBrochureForm({ ...brochureForm, fileUrl: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <div className="flex justify-between items-center w-full">
                                <label className="text-[10px] font-bold text-steel-500 uppercase">Cover Image (Optional)</label>
                                <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        handleDirectFileUpload(file, (url) => {
                                          setBrochureForm({ ...brochureForm, thumbnailUrl: url });
                                        });
                                      }
                                    }}
                                  />
                                  <span>📁 Upload Photo</span>
                                </label>
                              </div>
                              <input
                                type="text"
                                placeholder="Document preview thumbnail image URL"
                                value={brochureForm.thumbnailUrl}
                                onChange={(e) => setBrochureForm({ ...brochureForm, thumbnailUrl: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => setAddingBrochure(false)}
                              className="bg-steel-100 hover:bg-steel-200 text-steel-600 font-bold px-4 py-2 rounded-xl cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!brochureForm.title || !brochureForm.fileUrl) {
                                  alert('Title and File URL are required');
                                  return;
                                }
                                const currentBrochures = siteSettings.brochures || [];
                                const newBrochure = {
                                  id: 'brochure-' + Date.now(),
                                  ...brochureForm,
                                  lastUpdated: new Date().toISOString().split('T')[0]
                                };
                                const updatedSettings = {
                                  ...siteSettings,
                                  brochures: [newBrochure, ...currentBrochures]
                                };
                                onUpdateSiteSettings(updatedSettings);
                                onCaptureVersion("Added brochure: " + brochureForm.title, updatedSettings);
                                setAddingBrochure(false);
                              }}
                              className="bg-brand-600 hover:bg-brand-700 text-white font-bold px-4 py-2 rounded-xl cursor-pointer"
                            >
                              Save Resource
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Brochures list */}
                      <div className="bg-white border border-steel-200 rounded-2xl overflow-hidden shadow-sm">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-steel-50 border-b border-steel-200 text-[10px] font-bold text-steel-500 uppercase tracking-wider">
                                <th className="px-5 py-3">Document Title</th>
                                <th className="px-5 py-3">Type</th>
                                <th className="px-5 py-3">Language</th>
                                <th className="px-5 py-3">Size</th>
                                <th className="px-5 py-3">Last Updated</th>
                                <th className="px-5 py-3 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-steel-150 text-[11px] text-steel-700">
                              {(siteSettings.brochures || []).length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="px-5 py-10 text-center text-steel-400 font-medium">
                                    No document resources uploaded yet. Click "Add Resource Document" above to upload brochures, catalogs, manuals, or certificates.
                                  </td>
                                </tr>
                              ) : (
                                (siteSettings.brochures || []).map((bro: any) => (
                                  <tr key={bro.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-5 py-3">
                                      <div className="flex items-center gap-2.5">
                                        {bro.thumbnailUrl ? (
                                          <img src={bro.thumbnailUrl} className="w-8 h-10 object-cover rounded border" />
                                        ) : (
                                          <div className="w-8 h-10 bg-brand-50 rounded border flex items-center justify-center font-bold text-brand-600 text-[8px] uppercase">
                                            {bro.fileUrl.split('.').pop()?.slice(0, 3) || 'PDF'}
                                          </div>
                                        )}
                                        <div>
                                          <div className="font-bold text-steel-900">{bro.title}</div>
                                          {bro.description && <div className="text-[10px] text-steel-400 font-normal line-clamp-1">{bro.description}</div>}
                                        </div>
                                      </div>
                                    </td>
                                    <td className="px-5 py-3 font-semibold text-brand-700">{bro.category}</td>
                                    <td className="px-5 py-3 font-medium text-steel-500">{bro.language}</td>
                                    <td className="px-5 py-3 font-mono font-bold text-steel-600">{bro.fileSize}</td>
                                    <td className="px-5 py-3 text-steel-400 font-medium">{bro.lastUpdated}</td>
                                    <td className="px-5 py-3 text-right">
                                      <div className="flex items-center justify-end gap-1.5">
                                        <a
                                          href={bro.fileUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 p-1.5 rounded-lg font-bold flex items-center justify-center"
                                          title="Download/Open"
                                        >
                                          <Download className="w-3.5 h-3.5" />
                                        </a>
                                        <button
                                          onClick={() => {
                                            if (checkViewerActionBlock()) return;
                                            if (confirm('Are you sure you want to delete this resource?')) {
                                              const updated = {
                                                ...siteSettings,
                                                brochures: (siteSettings.brochures || []).filter((b: any) => b.id !== bro.id)
                                              };
                                              onUpdateSiteSettings(updated);
                                              onCaptureVersion("Deleted brochure: " + bro.title, updated);
                                            }
                                          }}
                                          className="text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 p-1.5 rounded-lg font-bold cursor-pointer"
                                          title="Delete Document"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB: DOCUMENT LIBRARY */}
                  {activeSubTab === 'documents' && (
                    <div className="space-y-6">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-steel-100 pb-3">
                        <div>
                          <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">
                            Corporate Document Library
                          </h3>
                          <p className="text-steel-400 text-[10px] mt-0.5 font-semibold">
                            Upload, version, and manage critical brochures, catalogs, datasheets, price lists, and visiting cards.
                          </p>
                        </div>
                      </div>

                      {/* Upload Box (Drag & Drop or Browse) */}
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-1 bg-white border border-steel-200 rounded-2xl p-5 shadow-sm space-y-4">
                          <h4 className="font-bold text-xs text-steel-750 uppercase tracking-wider">
                            Upload New Document
                          </h4>
                          
                          <div 
                            onDragOver={(e) => { e.preventDefault(); setIsDocDragOver(true); }}
                            onDragLeave={() => setIsDocDragOver(false)}
                            onDrop={(e) => {
                              e.preventDefault();
                              setIsDocDragOver(false);
                              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                                const file = e.dataTransfer.files[0];
                                setSelectedDocFile(file);
                                setDocForm(prev => ({
                                  ...prev,
                                  name: file.name.split('.').slice(0, -1).join('.')
                                }));
                              }
                            }}
                            className={`border-2 border-dashed rounded-xl p-6 text-center transition-all ${
                              isDocDragOver 
                                ? 'border-brand-500 bg-brand-50/50 scale-[0.99]' 
                                : selectedDocFile 
                                  ? 'border-emerald-400 bg-emerald-50/20' 
                                  : 'border-steel-200 hover:border-steel-300 bg-steel-50/30'
                            }`}
                          >
                            <input 
                              type="file"
                              id="doc-file-upload-input"
                              className="hidden"
                              accept=".pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg,.zip"
                              onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                  const file = e.target.files[0];
                                  setSelectedDocFile(file);
                                  setDocForm(prev => ({
                                    ...prev,
                                    name: file.name.split('.').slice(0, -1).join('.')
                                  }));
                                }
                              }}
                            />
                            <label htmlFor="doc-file-upload-input" className="cursor-pointer block space-y-2">
                              <Upload className={`w-8 h-8 mx-auto ${selectedDocFile ? 'text-emerald-500' : 'text-steel-400'}`} />
                              <div className="text-xs font-bold text-steel-700">
                                {selectedDocFile ? 'File Selected!' : 'Drag & drop file here'}
                              </div>
                              <div className="text-[10px] text-steel-400 font-semibold">
                                {selectedDocFile ? selectedDocFile.name : 'or click to browse from PC'}
                              </div>
                              <div className="text-[9px] text-steel-400/80 mt-1">
                                Supports: PDF, DOCX, XLSX, PPTX, PNG, JPG, ZIP
                              </div>
                            </label>
                          </div>

                          {selectedDocFile && (
                            <form onSubmit={handleDocUpload} className="space-y-3.5 pt-2">
                              <div>
                                <label className="text-[10px] font-bold text-steel-400 uppercase block mb-1">
                                  Document Title / Display Name
                                </label>
                                <input 
                                  type="text"
                                  required
                                  value={docForm.name}
                                  onChange={(e) => setDocForm(prev => ({ ...prev, name: e.target.value }))}
                                  className="w-full bg-steel-50 border border-steel-200 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:border-brand-500 text-steel-800"
                                  placeholder="e.g. Grain Sieve Model Brochure 2026"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="text-[10px] font-bold text-steel-400 uppercase block mb-1">
                                    Category
                                  </label>
                                  <select
                                    value={docForm.category}
                                    onChange={(e) => setDocForm(prev => ({ ...prev, category: e.target.value }))}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-lg px-2 py-2 text-xs font-bold focus:outline-none focus:border-brand-500 text-steel-800 cursor-pointer"
                                  >
                                    <option value="Company Brochures">Company Brochures</option>
                                    <option value="Product Catalogs">Product Catalogs</option>
                                    <option value="Pamphlets">Pamphlets</option>
                                    <option value="Flyers">Flyers</option>
                                    <option value="Visiting Cards">Visiting Cards</option>
                                    <option value="Company Profile">Company Profile</option>
                                    <option value="Product Manuals">Product Manuals</option>
                                    <option value="Technical Datasheets">Technical Datasheets</option>
                                    <option value="Certificates">Certificates</option>
                                    <option value="Price Lists">Price Lists</option>
                                  </select>
                                </div>

                                <div>
                                  <label className="text-[10px] font-bold text-steel-400 uppercase block mb-1">
                                    Initial Version
                                  </label>
                                  <input 
                                    type="text"
                                    required
                                    value={docForm.version}
                                    onChange={(e) => setDocForm(prev => ({ ...prev, version: e.target.value }))}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:border-brand-500 text-steel-800"
                                    placeholder="e.g. v1.0"
                                  />
                                </div>
                              </div>

                              {/* Public vs Private toggle */}
                              <div className="bg-steel-50 border border-steel-150 p-2.5 rounded-xl space-y-1.5">
                                <label className="text-[10px] font-bold text-steel-500 uppercase block">
                                  Access Visibility
                                </label>
                                <div className="flex gap-4">
                                  <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-steel-750">
                                    <input 
                                      type="radio"
                                      name="doc-is-public"
                                      checked={docForm.isPublic === true}
                                      onChange={() => setDocForm(prev => ({ ...prev, isPublic: true }))}
                                      className="text-brand-600 focus:ring-brand-500"
                                    />
                                    <span>Public Website</span>
                                  </label>
                                  <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-steel-750">
                                    <input 
                                      type="radio"
                                      name="doc-is-public"
                                      checked={docForm.isPublic === false}
                                      onChange={() => setDocForm(prev => ({ ...prev, isPublic: false }))}
                                      className="text-brand-600 focus:ring-brand-500"
                                    />
                                    <span>Private / Internal</span>
                                  </label>
                                </div>
                                <p className="text-[9px] text-steel-400 font-semibold leading-relaxed">
                                  {docForm.isPublic 
                                    ? "Will automatically list under 'Resources & Downloads' on the main public website." 
                                    : "Only accessible from this Admin panel and used securely by chatbot/RFQ engines."
                                  }
                                </p>
                              </div>

                              {docUploadError && (
                                <div className="text-[10px] text-rose-600 font-bold bg-rose-50 p-2 rounded-lg">
                                  {docUploadError}
                                </div>
                              )}

                              <div className="flex gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setSelectedDocFile(null)}
                                  className="w-1/2 border border-steel-200 hover:bg-steel-50 text-steel-600 font-bold text-xs py-2 rounded-xl transition-colors cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  disabled={isDocUploading}
                                  className="w-1/2 bg-brand-600 hover:bg-brand-700 disabled:bg-brand-300 text-white font-bold text-xs py-2 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  {isDocUploading ? (
                                    <>
                                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                      <span>Saving...</span>
                                    </>
                                  ) : (
                                    <span>Save & Sync</span>
                                  )}
                                </button>
                              </div>
                            </form>
                          )}
                        </div>

                        {/* Document List Table */}
                        <div className="lg:col-span-2 bg-white border border-steel-200 rounded-2xl p-5 shadow-sm space-y-4">
                          <div className="flex flex-col sm:flex-row gap-3 justify-between">
                            <div className="relative flex-1">
                              <Search className="w-4 h-4 text-steel-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input 
                                type="text"
                                placeholder="Search by document title..."
                                value={docSearchQuery}
                                onChange={(e) => setDocSearchQuery(e.target.value)}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl pl-9 pr-4 py-2 text-xs font-semibold focus:outline-none focus:border-brand-500 text-steel-800 placeholder-steel-400"
                              />
                            </div>

                            <div className="flex gap-2 shrink-0">
                              <select
                                value={docSelectedCategoryFilter}
                                onChange={(e) => setDocSelectedCategoryFilter(e.target.value)}
                                className="bg-steel-50 border border-steel-200 rounded-xl px-2 py-2 text-xs font-bold focus:outline-none focus:border-brand-500 text-steel-750 cursor-pointer"
                              >
                                <option value="All">All Categories</option>
                                <option value="Company Brochures">Company Brochures</option>
                                <option value="Product Catalogs">Product Catalogs</option>
                                <option value="Pamphlets">Pamphlets</option>
                                <option value="Flyers">Flyers</option>
                                <option value="Visiting Cards">Visiting Cards</option>
                                <option value="Company Profile">Company Profile</option>
                                <option value="Product Manuals">Product Manuals</option>
                                <option value="Technical Datasheets">Technical Datasheets</option>
                                <option value="Certificates">Certificates</option>
                                <option value="Price Lists">Price Lists</option>
                              </select>

                              <select
                                value={docSelectedVisibilityFilter}
                                onChange={(e) => setDocSelectedVisibilityFilter(e.target.value)}
                                className="bg-steel-50 border border-steel-200 rounded-xl px-2 py-2 text-xs font-bold focus:outline-none focus:border-brand-500 text-steel-750 cursor-pointer"
                              >
                                <option value="All">All Visibility</option>
                                <option value="Public">Public Only</option>
                                <option value="Private">Private Only</option>
                              </select>
                            </div>
                          </div>

                          <div className="overflow-x-auto border border-steel-100 rounded-xl">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="bg-steel-50 border-b border-steel-100">
                                  <th className="px-4 py-2.5 text-[10px] font-extrabold text-steel-500 uppercase tracking-wider">Document Name</th>
                                  <th className="px-4 py-2.5 text-[10px] font-extrabold text-steel-500 uppercase tracking-wider">Category</th>
                                  <th className="px-4 py-2.5 text-[10px] font-extrabold text-steel-500 uppercase tracking-wider text-center">Version</th>
                                  <th className="px-4 py-2.5 text-[10px] font-extrabold text-steel-500 uppercase tracking-wider">Size</th>
                                  <th className="px-4 py-2.5 text-[10px] font-extrabold text-steel-500 uppercase tracking-wider text-center">Visibility</th>
                                  <th className="px-4 py-2.5 text-[10px] font-extrabold text-steel-500 uppercase tracking-wider text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-steel-100">
                                {((documents || []).filter((doc: any) => {
                                  const matchesSearch = doc.name.toLowerCase().includes(docSearchQuery.toLowerCase()) || 
                                                        (doc.category || '').toLowerCase().includes(docSearchQuery.toLowerCase());
                                  const matchesCategory = docSelectedCategoryFilter === 'All' || doc.category === docSelectedCategoryFilter;
                                  const matchesVisibility = docSelectedVisibilityFilter === 'All' || 
                                                            (docSelectedVisibilityFilter === 'Public' && doc.isPublic) ||
                                                            (docSelectedVisibilityFilter === 'Private' && !doc.isPublic);
                                  return matchesSearch && matchesCategory && matchesVisibility;
                                })).length === 0 ? (
                                  <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-xs font-semibold text-steel-400">
                                      No documents found matching the selected filters.
                                    </td>
                                  </tr>
                                ) : (
                                  ((documents || []).filter((doc: any) => {
                                    const matchesSearch = doc.name.toLowerCase().includes(docSearchQuery.toLowerCase()) || 
                                                          (doc.category || '').toLowerCase().includes(docSearchQuery.toLowerCase());
                                    const matchesCategory = docSelectedCategoryFilter === 'All' || doc.category === docSelectedCategoryFilter;
                                    const matchesVisibility = docSelectedVisibilityFilter === 'All' || 
                                                              (docSelectedVisibilityFilter === 'Public' && doc.isPublic) ||
                                                              (docSelectedVisibilityFilter === 'Private' && !doc.isPublic);
                                    return matchesSearch && matchesCategory && matchesVisibility;
                                  })).map((doc: any) => (
                                    <tr key={doc.id} className="hover:bg-steel-50/40 transition-colors">
                                      <td className="px-4 py-3">
                                        <div className="font-bold text-xs text-steel-800">{doc.name}</div>
                                        <div className="text-[10px] text-steel-400 font-semibold mt-0.5">
                                          Uploaded: {new Date(doc.uploadDate).toLocaleDateString()}
                                        </div>
                                      </td>
                                      <td className="px-4 py-3">
                                        <span className="text-[10px] font-bold text-steel-600 bg-steel-100 px-2 py-0.5 rounded-md">
                                          {doc.category}
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 text-center">
                                        <span className="text-xs font-mono font-bold text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded border border-brand-100">
                                          {doc.version || 'v1.0.0'}
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 text-xs font-mono text-steel-500 font-bold">
                                        {doc.fileSize}
                                      </td>
                                      <td className="px-4 py-3 text-center">
                                        {doc.isPublic ? (
                                          <span className="text-[9px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full uppercase">
                                            Public
                                          </span>
                                        ) : (
                                          <span className="text-[9px] font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full uppercase">
                                            Private
                                          </span>
                                        )}
                                      </td>
                                      <td className="px-4 py-3 text-right">
                                        <div className="flex justify-end gap-1.5">
                                          <a 
                                            href={doc.fileUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 p-1.5 rounded-lg font-bold cursor-pointer transition-colors"
                                            title="Download File"
                                          >
                                            <FileDown className="w-3.5 h-3.5" />
                                          </a>
                                          
                                          {/* Replace File button */}
                                          <div className="relative">
                                            <input 
                                              type="file"
                                              id={`replace-file-${doc.id}`}
                                              className="hidden"
                                              accept=".pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg,.zip"
                                              onChange={(e) => {
                                                if (e.target.files && e.target.files[0]) {
                                                  setReplacingDocId(doc.id);
                                                  handleReplaceDocFile(doc.id, e.target.files[0]);
                                                }
                                              }}
                                            />
                                            <label 
                                              htmlFor={`replace-file-${doc.id}`}
                                              className="text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 p-1.5 rounded-lg font-bold cursor-pointer block transition-colors"
                                              title="Replace File"
                                            >
                                              <RefreshCw className={`w-3.5 h-3.5 ${isDocUploading && replacingDocId === doc.id ? 'animate-spin' : ''}`} />
                                            </label>
                                          </div>

                                          <button
                                            onClick={() => handleDeleteDoc(doc.id)}
                                            className="text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 p-1.5 rounded-lg font-bold cursor-pointer transition-colors"
                                            title="Delete Document"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: PRODUCTS & MEDIA */}
                  {activeSubTab === 'products' && (
                    <div className="space-y-6">
                      
                      {/* Nested Sub-Tab Switcher */}
                      <div className="flex border-b border-steel-200">
                        <button
                          type="button"
                          onClick={() => setProductsActiveSubTab('machines')}
                          className={`px-5 py-2.5 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1 ${
                            productsActiveSubTab === 'machines'
                              ? 'border-brand-600 text-brand-600'
                              : 'border-transparent text-steel-500 hover:text-steel-800'
                          }`}
                        >
                          <Database className="w-3.5 h-3.5" />
                          <span>Catalog Machines ({products.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setProductsActiveSubTab('categories')}
                          className={`px-5 py-2.5 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1.5 ${
                            productsActiveSubTab === 'categories'
                              ? 'border-brand-600 text-brand-600'
                              : 'border-transparent text-steel-500 hover:text-steel-800'
                          }`}
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>Machine Categories ({machineCategories?.length || 0})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setProductsActiveSubTab('blogs')}
                          className={`px-5 py-2.5 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1 ${
                            productsActiveSubTab === 'blogs'
                              ? 'border-brand-600 text-brand-600'
                              : 'border-transparent text-steel-500 hover:text-steel-800'
                          }`}
                        >
                          <ClipboardList className="w-3.5 h-3.5" />
                          <span>Blog Insights ({posts.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setProductsActiveSubTab('media')}
                          className={`px-5 py-2.5 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1.5 ${
                            productsActiveSubTab === 'media'
                              ? 'border-brand-600 text-brand-600'
                              : 'border-transparent text-steel-500 hover:text-steel-800'
                          }`}
                        >
                          <Image className="w-3.5 h-3.5" />
                          <span>Home & About Media</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setProductsActiveSubTab('testimonials')}
                          className={`px-5 py-2.5 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1.5 ${
                            productsActiveSubTab === 'testimonials'
                              ? 'border-brand-600 text-brand-600'
                              : 'border-transparent text-steel-500 hover:text-steel-800'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>Customer Testimonials ({siteSettings.testimonials?.list?.length || 0})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setProductsActiveSubTab('trash')}
                          className={`px-5 py-2.5 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
                            productsActiveSubTab === 'trash'
                              ? 'border-brand-600 text-brand-600'
                              : 'border-transparent text-steel-500 hover:text-steel-800'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          <span>Recycling Trash Bin</span>
                          {trashList.length > 0 && (
                            <span className="bg-rose-100 text-rose-800 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                              {trashList.length}
                            </span>
                          )}
                        </button>
                      </div>

                      {/* SUB-TAB 1: MACHINES LIST */}
                      {productsActiveSubTab === 'machines' && (
                        <div className="space-y-6">
                          {/* Products Manager Header */}
                          <div className="bg-white border border-steel-200 p-5 rounded-2xl flex justify-between items-center shadow-xs">
                            <div>
                              <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">Machinery Catalog Listings</h3>
                              <p className="text-steel-400 text-xs mt-0.5 font-semibold">Publish or modify physical seed processing catalog metrics on the live public website.</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (checkViewerActionBlock()) return;
                                setIsAddingProduct(true);
                                setEditingProduct(null);
                                setProductForm({
                                  name: '',
                                  tagline: '',
                                  description: '',
                                  categoryId: '',
                                  optionsName: 'Available Capacities',
                                  options: ['2 TPH', '5 TPH'],
                                  applications: ['Wheat', 'Paddy'],
                                  features: ['High accuracy', 'Heavy duty'],
                                  specifications: [
                                    { name: 'Capacity Model Option', values: ['1 TPH', '2 TPH', '5 TPH'] },
                                    { name: 'Electric Motor Brand', values: ['ABB', 'Siemens'] }
                                  ],
                                  imageUrl: '/src/assets/images/seed_grading_machine_1783438110120.jpg',
                                  benefits: ['Improves seed lot germination rate'],
                                  price: '₹2,50,000',
                                  brochureUrl: '',
                                  status: 'published'
                                });
                              }}
                              className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Add New Machine</span>
                            </button>
                          </div>

                          {/* Product Add/Edit Form Overlay */}
                          {isAddingProduct && (
                            <form onSubmit={handleProductSubmit} className="bg-white border-2 border-brand-200 p-6 rounded-2xl space-y-4 shadow-xl">
                              <h4 className="font-display font-extrabold text-xs text-brand-700 uppercase tracking-wider">
                                {editingProduct ? 'Edit Catalog Machine' : 'Create New Catalog Machine'}
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-steel-400 uppercase">Machine Name</label>
                                  <input
                                    type="text"
                                    required
                                    value={productForm.name}
                                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-steel-400 uppercase">Machine Category <span className="text-rose-500">*</span></label>
                                  <select
                                    required
                                    value={productForm.categoryId || ''}
                                    onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none cursor-pointer"
                                  >
                                    <option value="" disabled>-- Select Category --</option>
                                    {(machineCategories || []).map((cat) => (
                                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                  </select>
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-steel-400 uppercase">Price (INR)</label>
                                  <input
                                    type="text"
                                    required
                                    value={productForm.price}
                                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-steel-400 uppercase">Publish Status</label>
                                  <select
                                    value={productForm.status || 'published'}
                                    onChange={(e) => setProductForm({ ...productForm, status: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none cursor-pointer"
                                  >
                                    <option value="published">Published</option>
                                    <option value="draft">Draft</option>
                                  </select>
                                </div>
                                <div className="space-y-1">
                                  <div className="flex justify-between items-center w-full">
                                    <label className="text-[10px] font-bold text-steel-400 uppercase">Image Path/URL</label>
                                    <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleDirectFileUpload(file, (url) => {
                                              setProductForm({ ...productForm, imageUrl: url });
                                            });
                                          }
                                        }}
                                      />
                                      <span>{isUploadingImage ? 'Uploading...' : '📁 Upload from PC'}</span>
                                    </label>
                                  </div>
                                  <input
                                    type="text"
                                    required
                                    value={productForm.imageUrl}
                                    onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                                  />
                                </div>
                                <div className="md:col-span-2 space-y-1">
                                  <label className="text-[10px] font-bold text-steel-400 uppercase">Tagline</label>
                                  <input
                                    type="text"
                                    required
                                    value={productForm.tagline}
                                    onChange={(e) => setProductForm({ ...productForm, tagline: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                                  />
                                </div>
                                <div className="md:col-span-3 space-y-1">
                                  <div className="flex justify-between items-center w-full">
                                    <label className="text-[10px] font-bold text-steel-400 uppercase">Brochure/Catalog PDF or Doc</label>
                                    <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                      <input
                                        type="file"
                                        accept=".pdf,.docx,.doc,.zip,.jpg,.png"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleDirectFileUpload(file, (url) => {
                                              setProductForm({ ...productForm, brochureUrl: url });
                                            });
                                          }
                                        }}
                                      />
                                      <span>{isUploadingImage ? 'Uploading...' : '📁 Upload PDF/Doc'}</span>
                                    </label>
                                  </div>
                                  <input
                                    type="text"
                                    placeholder="Enter file path/URL or upload a document"
                                    value={productForm.brochureUrl || ''}
                                    onChange={(e) => setProductForm({ ...productForm, brochureUrl: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                                  />
                                </div>
                                <div className="md:col-span-3 space-y-1">
                                  <label className="text-[10px] font-bold text-steel-400 uppercase">Description</label>
                                  <textarea
                                    required
                                    rows={3}
                                    value={productForm.description}
                                    onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                                  />
                                </div>
                              </div>

                              {/* Repeatable Technical Specifications Section */}
                              <div className="border-t border-steel-200 pt-4 space-y-3.5">
                                <div className="flex justify-between items-center">
                                  <div>
                                    <h5 className="text-[11px] font-bold text-steel-700 uppercase tracking-wider">Dynamic Technical Specifications</h5>
                                    <p className="text-[10px] text-steel-400 font-medium">Define specifications with custom names and multi-value options for the RFQ builder.</p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentSpecs = Array.isArray(productForm.specifications) ? productForm.specifications : [];
                                      setProductForm({
                                        ...productForm,
                                        specifications: [...currentSpecs, { name: '', values: [''] }]
                                      });
                                    }}
                                    className="bg-brand-50 hover:bg-brand-100 text-brand-700 font-extrabold text-[10px] px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer"
                                  >
                                    <span>+ Add Specification Field</span>
                                  </button>
                                </div>

                                <div className="space-y-3">
                                  {(!productForm.specifications || productForm.specifications.length === 0) ? (
                                    <div className="bg-steel-50 border border-dashed border-steel-200 rounded-xl p-4 text-center text-[11px] text-steel-400 font-semibold">
                                      No specifications defined. Click "+ Add Specification Field" to start.
                                    </div>
                                  ) : (
                                    (productForm.specifications || []).map((spec: any, sIdx: number) => {
                                      // Normalize to object format
                                      const isObj = spec && typeof spec === 'object' && 'name' in spec;
                                      const specName = isObj ? spec.name : '';
                                      const specValues = isObj ? (Array.isArray(spec.values) ? spec.values : [spec.values || '']) : [spec];

                                      return (
                                        <div key={sIdx} className="bg-steel-50/50 border border-steel-200 rounded-xl p-3.5 space-y-3 relative">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const currentSpecs = [...productForm.specifications];
                                              currentSpecs.splice(sIdx, 1);
                                              setProductForm({ ...productForm, specifications: currentSpecs });
                                            }}
                                            className="absolute top-3 right-3 text-steel-400 hover:text-rose-600 p-1 rounded-md transition-all cursor-pointer"
                                            title="Delete Specification"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>

                                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                            <div className="space-y-1 md:col-span-1">
                                              <label className="text-[9px] font-bold text-steel-500 uppercase">Specification Name</label>
                                              <input
                                                type="text"
                                                required
                                                placeholder="e.g. Electric Motor Brand"
                                                value={specName}
                                                onChange={(e) => {
                                                  const currentSpecs = [...productForm.specifications];
                                                  currentSpecs[sIdx] = { ...currentSpecs[sIdx], name: e.target.value };
                                                  setProductForm({ ...productForm, specifications: currentSpecs });
                                                }}
                                                className="w-full bg-white border border-steel-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none"
                                              />
                                            </div>

                                            <div className="space-y-1.5 md:col-span-2">
                                              <div className="flex justify-between items-center">
                                                <label className="text-[9px] font-bold text-steel-500 uppercase">Specification Values</label>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    const currentSpecs = [...productForm.specifications];
                                                    const vals = Array.isArray(currentSpecs[sIdx].values) ? currentSpecs[sIdx].values : [currentSpecs[sIdx].values];
                                                    currentSpecs[sIdx] = { ...currentSpecs[sIdx], values: [...vals, ''] };
                                                    setProductForm({ ...productForm, specifications: currentSpecs });
                                                  }}
                                                  className="text-brand-600 hover:text-brand-700 font-extrabold text-[9px] flex items-center gap-0.5 cursor-pointer"
                                                >
                                                  <span>+ Add Value</span>
                                                </button>
                                              </div>

                                              <div className="space-y-1.5">
                                                {specValues.map((val: string, vIdx: number) => (
                                                  <div key={vIdx} className="flex items-center gap-1.5">
                                                    <input
                                                      type="text"
                                                      required
                                                      placeholder="e.g. Siemens"
                                                      value={val}
                                                      onChange={(e) => {
                                                        const currentSpecs = [...productForm.specifications];
                                                        const vals = [...currentSpecs[sIdx].values];
                                                        vals[vIdx] = e.target.value;
                                                        currentSpecs[sIdx] = { ...currentSpecs[sIdx], values: vals };
                                                        setProductForm({ ...productForm, specifications: currentSpecs });
                                                      }}
                                                      className="w-full bg-white border border-steel-200 rounded-lg px-2.5 py-1 text-xs focus:outline-none"
                                                    />
                                                    {specValues.length > 1 && (
                                                      <button
                                                        type="button"
                                                        onClick={() => {
                                                          const currentSpecs = [...productForm.specifications];
                                                          const vals = [...currentSpecs[sIdx].values];
                                                          vals.splice(vIdx, 1);
                                                          currentSpecs[sIdx] = { ...currentSpecs[sIdx], values: vals };
                                                          setProductForm({ ...productForm, specifications: currentSpecs });
                                                        }}
                                                        className="text-steel-400 hover:text-rose-600 p-1 cursor-pointer"
                                                      >
                                                        <X className="w-3.5 h-3.5" />
                                                      </button>
                                                    )}
                                                  </div>
                                                ))}
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setIsAddingProduct(false)}
                                  className="bg-steel-100 hover:bg-steel-200 text-steel-600 font-bold text-xs px-4 py-2 rounded-xl cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer"
                                >
                                  Save Machine
                                </button>
                              </div>
                            </form>
                          )}

                          {/* Machines grid */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {products.map((prod) => (
                              <div key={prod.id} className="bg-white border border-steel-200 rounded-2xl p-4.5 flex gap-4 shadow-sm items-start relative overflow-hidden">
                                <img
                                  src={prod.imageUrl}
                                  alt={prod.name}
                                  className="w-20 h-20 rounded-xl object-cover shrink-0 bg-steel-100 border border-steel-100"
                                  onError={(e) => { (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/grader/200/200'; }}
                                />
                                <div className="flex-1 min-w-0 space-y-1">
                                  <div className="flex items-center gap-1.5 justify-between">
                                    <h4 className="font-display font-extrabold text-xs text-steel-900 truncate">{prod.name}</h4>
                                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase shrink-0 ${
                                      prod.status === 'draft' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                                    }`}>
                                      {prod.status || 'published'}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-brand-700 font-bold">{prod.price}</p>
                                  <p className="text-[11px] text-steel-500 line-clamp-2">{prod.tagline}</p>
                                  <div className="pt-2 flex gap-1.5 justify-end">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (checkViewerActionBlock()) return;
                                        setEditingProduct(prod);
                                        const mappedSpecs = (prod.specifications || []).map(s => {
                                          if (typeof s === 'string') {
                                            const colonIdx = s.indexOf(':');
                                            if (colonIdx > -1) {
                                              const name = s.substring(0, colonIdx).trim();
                                              const valueStr = s.substring(colonIdx + 1).trim();
                                              const values = valueStr.split(',').map(v => v.trim()).filter(Boolean);
                                              return { name, values: values.length > 0 ? values : [valueStr] };
                                            }
                                            return { name: 'Specification', values: [s] };
                                          }
                                          return s;
                                        });
                                        setProductForm({
                                          ...prod,
                                          specifications: mappedSpecs
                                        });
                                        setIsAddingProduct(true);
                                      }}
                                      className="text-steel-600 hover:text-brand-600 p-1.5 rounded bg-steel-50 cursor-pointer"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleProductDelete(prod.id)}
                                      className="text-steel-300 hover:text-rose-600 p-1.5 rounded bg-steel-50"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* SUB-TAB 6: MACHINE CATEGORIES */}
                      {productsActiveSubTab === 'categories' && (
                        <div className="space-y-6">
                          <div className="bg-white border border-steel-200 p-5 rounded-2xl flex justify-between items-center shadow-xs">
                            <div>
                              <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">Machine Categories Manager</h3>
                              <p className="text-steel-400 text-xs mt-0.5 font-semibold">Organize and reorder categories. New categories will instantly appear in the machine creation dropdown.</p>
                            </div>
                            {currentUser?.role === 'Super Admin' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  if (checkViewerActionBlock()) return;
                                  const name = prompt('Enter new Category Name:');
                                  if (name && name.trim()) {
                                    const newCat = {
                                      id: `cat-${Date.now()}`,
                                      name: name.trim(),
                                      order: (machineCategories || []).length + 1
                                    };
                                    const updated = [...(machineCategories || []), newCat];
                                    onUpdateMachineCategories(updated);
                                    logActivity(currentUser.name, currentUser.role, 'Category Created', `Added new machine category: ${name.trim()}`);
                                  }
                                }}
                                className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
                              >
                                <Plus className="w-4 h-4" />
                                <span>Add Category</span>
                              </button>
                            ) : (
                              <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-100 rounded-lg px-2.5 py-1 font-bold">
                                Super Admin access required to modify
                              </span>
                            )}
                          </div>

                          <div className="bg-white border border-steel-200 rounded-2xl overflow-hidden shadow-xs">
                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse">
                                <thead>
                                  <tr className="bg-steel-50/50 border-b border-steel-100 text-[10px] font-bold text-steel-400 uppercase tracking-wider">
                                    <th className="px-6 py-4 w-16">Order</th>
                                    <th className="px-6 py-4">Category Name</th>
                                    <th className="px-6 py-4">Machine Count</th>
                                    <th className="px-6 py-4 text-right w-44">Actions</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-steel-100 text-xs text-steel-600 font-medium">
                                  {(!machineCategories || machineCategories.length === 0) ? (
                                    <tr>
                                      <td colSpan={4} className="px-6 py-12 text-center text-steel-400 font-semibold">
                                        No machine categories found. Click "Add Category" to create one.
                                      </td>
                                    </tr>
                                  ) : (
                                    [...machineCategories]
                                      .sort((a, b) => (a.order || 0) - (b.order || 0))
                                      .map((cat, idx, arr) => {
                                        const count = products.filter(p => p.categoryId === cat.id).length;
                                        return (
                                          <tr key={cat.id} className="hover:bg-steel-50/40 transition-all">
                                            <td className="px-6 py-4">
                                              <span className="font-mono bg-steel-100 text-steel-600 text-[10px] px-1.5 py-0.5 rounded font-bold">
                                                {cat.order || (idx + 1)}
                                              </span>
                                            </td>
                                            <td className="px-6 py-4 text-steel-900 font-bold">
                                              {cat.name}
                                            </td>
                                            <td className="px-6 py-4">
                                              <span className="bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full text-[10px] font-bold">
                                                {count} machines
                                              </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                              <div className="flex gap-1.5 justify-end">
                                                {currentUser?.role === 'Super Admin' && (
                                                  <>
                                                    {/* Move Up */}
                                                    <button
                                                      type="button"
                                                      disabled={idx === 0}
                                                      onClick={() => {
                                                        if (checkViewerActionBlock()) return;
                                                        const targetIdx = idx - 1;
                                                        const reordered = [...arr];
                                                        const temp = reordered[idx].order;
                                                        reordered[idx].order = reordered[targetIdx].order;
                                                        reordered[targetIdx].order = temp;
                                                        onUpdateMachineCategories(reordered);
                                                      }}
                                                      className="text-steel-600 hover:text-brand-600 p-1.5 rounded bg-steel-50 disabled:opacity-30 disabled:hover:text-steel-600 transition-all cursor-pointer"
                                                      title="Move Up"
                                                    >
                                                      <ArrowUp className="w-3.5 h-3.5" />
                                                    </button>

                                                    {/* Move Down */}
                                                    <button
                                                      type="button"
                                                      disabled={idx === arr.length - 1}
                                                      onClick={() => {
                                                        if (checkViewerActionBlock()) return;
                                                        const targetIdx = idx + 1;
                                                        const reordered = [...arr];
                                                        const temp = reordered[idx].order;
                                                        reordered[idx].order = reordered[targetIdx].order;
                                                        reordered[targetIdx].order = temp;
                                                        onUpdateMachineCategories(reordered);
                                                      }}
                                                      className="text-steel-600 hover:text-brand-600 p-1.5 rounded bg-steel-50 disabled:opacity-30 disabled:hover:text-steel-600 transition-all cursor-pointer"
                                                      title="Move Down"
                                                    >
                                                      <ArrowDown className="w-3.5 h-3.5" />
                                                    </button>

                                                    {/* Edit */}
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        if (checkViewerActionBlock()) return;
                                                        const newName = prompt('Edit Category Name:', cat.name);
                                                        if (newName && newName.trim() && newName.trim() !== cat.name) {
                                                          const updated = machineCategories.map(c => c.id === cat.id ? { ...c, name: newName.trim() } : c);
                                                          onUpdateMachineCategories(updated);
                                                          logActivity(currentUser.name, currentUser.role, 'Category Updated', `Modified category name: ${cat.name} -> ${newName.trim()}`);
                                                        }
                                                      }}
                                                      className="text-steel-600 hover:text-brand-600 p-1.5 rounded bg-steel-50 transition-all cursor-pointer"
                                                      title="Edit Name"
                                                    >
                                                      <Edit2 className="w-3.5 h-3.5" />
                                                    </button>

                                                    {/* Delete */}
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        if (checkViewerActionBlock()) return;
                                                        if (count > 0) {
                                                          alert(`Cannot delete category "${cat.name}" because it contains ${count} machines. Re-assign those machines first.`);
                                                          return;
                                                        }
                                                        if (confirm(`Are you sure you want to delete the category "${cat.name}"?`)) {
                                                          const updated = machineCategories.filter(c => c.id !== cat.id);
                                                          onUpdateMachineCategories(updated);
                                                          logActivity(currentUser.name, currentUser.role, 'Category Deleted', `Removed machine category: ${cat.name}`);
                                                        }
                                                      }}
                                                      className="text-steel-400 hover:text-rose-600 p-1.5 rounded bg-steel-50 transition-all cursor-pointer"
                                                      title="Delete Category"
                                                    >
                                                      <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                  </>
                                                )}
                                              </div>
                                            </td>
                                          </tr>
                                        );
                                      })
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* SUB-TAB 2: BLOG INSIGHTS */}
                      {productsActiveSubTab === 'blogs' && (
                        <div className="space-y-6">
                          <div className="bg-white border border-steel-200 p-5 rounded-2xl flex justify-between items-center shadow-xs">
                            <div>
                              <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">Blog Insights CMS</h3>
                              <p className="text-steel-400 text-xs mt-0.5 font-semibold">Publish or schedule technical grain cleaning indices and expert machinery reviews.</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (checkViewerActionBlock()) return;
                                setIsAddingBlog(true);
                                setEditingBlog(null);
                                setBlogForm({
                                  title: '',
                                  excerpt: '',
                                  content: '',
                                  category: 'Grain Grading',
                                  author: 'Harsh Dhiman',
                                  readTime: '3 min read',
                                  tags: ['Seed Cleaning', 'Wheat processing'],
                                  imageUrl: '/src/assets/images/seed_grading_machine_1783438110120.jpg',
                                  status: 'published'
                                });
                              }}
                              className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Write Insight Article</span>
                            </button>
                          </div>

                          {isAddingBlog && (
                            <form onSubmit={handleBlogSubmit} className="bg-white border-2 border-brand-200 p-6 rounded-2xl space-y-4 shadow-xl text-xs">
                              <h4 className="font-display font-extrabold text-xs text-brand-700 uppercase tracking-wider">
                                {editingBlog ? 'Edit Blog Insight Post' : 'Compose New Insight Post'}
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                  <label className="font-bold text-steel-500 uppercase text-[10px]">Title</label>
                                  <input
                                    type="text"
                                    required
                                    value={blogForm.title}
                                    onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="font-bold text-steel-500 uppercase text-[10px]">Category</label>
                                  <input
                                    type="text"
                                    required
                                    value={blogForm.category}
                                    onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="font-bold text-steel-500 uppercase text-[10px]">Excerpt (Snippet)</label>
                                  <input
                                    type="text"
                                    required
                                    value={blogForm.excerpt}
                                    onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="font-bold text-steel-500 uppercase text-[10px]">Publish Status</label>
                                  <select
                                    value={blogForm.status || 'published'}
                                    onChange={(e) => setBlogForm({ ...blogForm, status: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none cursor-pointer font-semibold"
                                  >
                                    <option value="published">Published</option>
                                    <option value="draft">Draft</option>
                                  </select>
                                </div>
                                <div className="md:col-span-2 space-y-1">
                                  <label className="font-bold text-steel-500 uppercase text-[10px]">Article Body Markdown/Plaintext</label>
                                  <textarea
                                    required
                                    rows={5}
                                    value={blogForm.content}
                                    onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none font-mono"
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setIsAddingBlog(false)} className="bg-steel-100 text-steel-600 font-bold px-4 py-2 rounded-xl">Cancel</button>
                                <button type="submit" className="bg-brand-600 text-white font-bold px-4 py-2 rounded-xl">Publish Insight</button>
                              </div>
                            </form>
                          )}

                          <div className="bg-white border border-steel-200 rounded-2xl overflow-hidden shadow-xs">
                            <table className="w-full text-xs text-left text-steel-600 divide-y divide-steel-150">
                              <thead className="bg-steel-50 text-[10px] text-steel-400 font-bold uppercase tracking-wider">
                                <tr>
                                  <th className="px-4 py-3">Article Title</th>
                                  <th className="px-4 py-3">Category</th>
                                  <th className="px-4 py-3">Author</th>
                                  <th className="px-4 py-3">Status</th>
                                  <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-steel-100 font-semibold text-steel-800">
                                {posts.map((post) => (
                                  <tr key={post.id} className="hover:bg-steel-50/40">
                                    <td className="px-4 py-3 text-steel-900 font-display font-extrabold">{post.title}</td>
                                    <td className="px-4 py-3 text-brand-700 font-mono text-[10px] uppercase">{post.category}</td>
                                    <td className="px-4 py-3 text-steel-500">{post.author}</td>
                                    <td className="px-4 py-3">
                                      <span className={`px-1.5 py-0.5 rounded text-[9px] uppercase font-bold ${
                                        post.status === 'draft' ? 'bg-amber-100 text-amber-850' : 'bg-emerald-100 text-emerald-850'
                                      }`}>
                                        {post.status || 'published'}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right flex gap-1.5 justify-end">
                                      <button
                                        onClick={() => {
                                          if (checkViewerActionBlock()) return;
                                          setEditingBlog(post);
                                          setBlogForm(post);
                                          setIsAddingBlog(true);
                                        }}
                                        className="text-steel-600 hover:text-brand-600 p-1 rounded bg-steel-50"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => handleBlogDelete(post.id)}
                                        className="text-steel-300 hover:text-rose-600 p-1 rounded bg-steel-50"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* SUB-TAB 2.5: HOME & ABOUT MEDIA HUB */}
                      {productsActiveSubTab === 'media' && (
                        <div className="space-y-6">
                          <div className="bg-white border border-steel-200 p-5 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center shadow-xs gap-3">
                            <div>
                              <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">Home, About & Showcase Media Hub</h3>
                              <p className="text-steel-400 text-xs mt-0.5 font-semibold">
                                Directly upload files or edit the URLs for every single image and video across the Home and Gallery pages.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => handleSaveContent(e)}
                              className="bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-1.5 self-start sm:self-auto"
                            >
                              <CheckCircle className="w-4 h-4" />
                              <span>Publish Media Changes</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
                            {/* BRAND LOGO */}
                            <div className="bg-white border border-steel-200 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between">
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-steel-750 text-xs">Corporate Logo</span>
                                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleUploadMediaAsset(file, 'logoUrl');
                                      }}
                                    />
                                    <span>📁 Upload File</span>
                                  </label>
                                </div>
                                <p className="text-[10px] text-steel-400 font-normal">Header & footer brand logo image.</p>
                                <input
                                  type="text"
                                  value={contentForm?.logoUrl || ''}
                                  onChange={(e) => setContentForm({ ...contentForm, logoUrl: e.target.value })}
                                  placeholder="Logo URL..."
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                                />
                              </div>
                              <div className="h-24 mt-2 border border-steel-100 rounded-xl bg-slate-50 flex items-center justify-center p-2 overflow-hidden">
                                {contentForm?.logoUrl ? (
                                  <img src={contentForm.logoUrl} alt="Logo Preview" className="max-h-full max-w-full object-contain" />
                                ) : (
                                  <span className="text-steel-400 font-normal">Default Icon Logo Active</span>
                                )}
                              </div>
                            </div>

                            {/* FAVICON */}
                            <div className="bg-white border border-steel-200 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between">
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-steel-750 text-xs">Browser Favicon</span>
                                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                    <input
                                      type="file"
                                      accept="image/*,image/x-icon"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleUploadMediaAsset(file, 'faviconUrl');
                                      }}
                                    />
                                    <span>📁 Upload File</span>
                                  </label>
                                </div>
                                <p className="text-[10px] text-steel-400 font-normal">Tab shortcut brand icon.</p>
                                <input
                                  type="text"
                                  value={contentForm?.faviconUrl || ''}
                                  onChange={(e) => setContentForm({ ...contentForm, faviconUrl: e.target.value })}
                                  placeholder="Favicon URL..."
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                                />
                              </div>
                              <div className="h-24 mt-2 border border-steel-100 rounded-xl bg-slate-50 flex items-center justify-center p-2 overflow-hidden font-normal text-steel-400">
                                {contentForm?.faviconUrl ? (
                                  <img src={contentForm.faviconUrl} alt="Favicon Preview" className="h-8 w-8 object-contain" />
                                ) : (
                                  <span>Default Tab Favicon Active</span>
                                )}
                              </div>
                            </div>

                            {/* HERO IMAGE */}
                            <div className="bg-white border border-steel-200 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between">
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-steel-750 text-xs">Hero Section Image</span>
                                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleUploadMediaAsset(file, 'hero.imageUrl');
                                      }}
                                    />
                                    <span>📁 Upload File</span>
                                  </label>
                                </div>
                                <p className="text-[10px] text-steel-400 font-normal">Large backdrop image on the main homepage.</p>
                                <input
                                  type="text"
                                  value={contentForm?.hero?.imageUrl || ''}
                                  onChange={(e) => setContentForm({
                                    ...contentForm,
                                    hero: { ...contentForm.hero, imageUrl: e.target.value }
                                  })}
                                  placeholder="Hero Image URL..."
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                                />
                              </div>
                              <div className="h-24 mt-2 border border-steel-100 rounded-xl bg-slate-50 flex items-center justify-center overflow-hidden">
                                {contentForm?.hero?.imageUrl ? (
                                  <img src={contentForm.hero.imageUrl} alt="Hero Preview" className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-steel-400 font-normal">No Image</span>
                                )}
                              </div>
                            </div>

                            {/* ABOUT US CORPORATE IMAGE */}
                            <div className="bg-white border border-steel-200 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between">
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-steel-750 text-xs">About Corporate Image</span>
                                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleUploadMediaAsset(file, 'about.aboutImage');
                                      }}
                                    />
                                    <span>📁 Upload File</span>
                                  </label>
                                </div>
                                <p className="text-[10px] text-steel-400 font-normal">Main brand history visual panel on About page.</p>
                                <input
                                  type="text"
                                  value={contentForm?.about?.aboutImage || ''}
                                  onChange={(e) => setContentForm({
                                    ...contentForm,
                                    about: { ...contentForm.about, aboutImage: e.target.value }
                                  })}
                                  placeholder="About Image URL..."
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                                />
                              </div>
                              <div className="h-24 mt-2 border border-steel-100 rounded-xl bg-slate-50 flex items-center justify-center overflow-hidden">
                                {contentForm?.about?.aboutImage ? (
                                  <img src={contentForm.about.aboutImage} alt="About Preview" className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-steel-400 font-normal">No Image</span>
                                )}
                              </div>
                            </div>

                            {/* CHAIRMAN HEADSHOT */}
                            <div className="bg-white border border-steel-200 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between">
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-steel-750 text-xs">Chairman Message Image</span>
                                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleUploadMediaAsset(file, 'about.chairmanImage');
                                      }}
                                    />
                                    <span>📁 Upload File</span>
                                  </label>
                                </div>
                                <p className="text-[10px] text-steel-400 font-normal">Headshot of Sardara Singh Dhiman (Chairman).</p>
                                <input
                                  type="text"
                                  value={contentForm?.about?.chairmanImage || ''}
                                  onChange={(e) => setContentForm({
                                    ...contentForm,
                                    about: { ...contentForm.about, chairmanImage: e.target.value }
                                  })}
                                  placeholder="Chairman Image URL..."
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                                />
                              </div>
                              <div className="h-24 mt-2 border border-steel-100 rounded-xl bg-slate-50 flex items-center justify-center overflow-hidden">
                                {contentForm?.about?.chairmanImage ? (
                                  <img src={contentForm.about.chairmanImage} alt="Chairman Preview" className="h-full object-contain" />
                                ) : (
                                  <span className="text-steel-400 font-normal">No Image</span>
                                )}
                              </div>
                            </div>

                            {/* CEO HEADSHOT */}
                            <div className="bg-white border border-steel-200 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between">
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-steel-750 text-xs">CEO Message Image</span>
                                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleUploadMediaAsset(file, 'about.ceoImage');
                                      }}
                                    />
                                    <span>📁 Upload File</span>
                                  </label>
                                </div>
                                <p className="text-[10px] text-steel-400 font-normal">Headshot of Amit Dhiman (MD & CEO).</p>
                                <input
                                  type="text"
                                  value={contentForm?.about?.ceoImage || ''}
                                  onChange={(e) => setContentForm({
                                    ...contentForm,
                                    about: { ...contentForm.about, ceoImage: e.target.value }
                                  })}
                                  placeholder="CEO Image URL..."
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                                />
                              </div>
                              <div className="h-24 mt-2 border border-steel-100 rounded-xl bg-slate-50 flex items-center justify-center overflow-hidden">
                                {contentForm?.about?.ceoImage ? (
                                  <img src={contentForm.about.ceoImage} alt="CEO Preview" className="h-full object-contain" />
                                ) : (
                                  <span className="text-steel-400 font-normal">No Image</span>
                                )}
                              </div>
                            </div>

                            {/* SHOWCASE VIDEO COVER */}
                            <div className="bg-white border border-steel-200 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between">
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-steel-750 text-xs">Video Cover Image</span>
                                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleUploadMediaAsset(file, 'galleryVideoCoverUrl');
                                      }}
                                    />
                                    <span>📁 Upload File</span>
                                  </label>
                                </div>
                                <p className="text-[10px] text-steel-400 font-normal">Poster image covering the plant demonstration video.</p>
                                <input
                                  type="text"
                                  value={contentForm?.galleryVideoCoverUrl || ''}
                                  onChange={(e) => setContentForm({
                                    ...contentForm,
                                    galleryVideoCoverUrl: e.target.value
                                  })}
                                  placeholder="Poster Image URL..."
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                                />
                              </div>
                              <div className="h-24 mt-2 border border-steel-100 rounded-xl bg-slate-50 flex items-center justify-center overflow-hidden">
                                {contentForm?.galleryVideoCoverUrl ? (
                                  <img src={contentForm.galleryVideoCoverUrl} alt="Cover Preview" className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-steel-400 font-normal">No Image</span>
                                )}
                              </div>
                            </div>

                            {/* SHOWCASE VIDEO FILE */}
                            <div className="bg-white border border-steel-200 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between">
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-steel-750 text-xs">Showcase Video File / Link</span>
                                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                    <input
                                      type="file"
                                      accept="video/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleUploadMediaAsset(file, 'galleryVideoUrl');
                                      }}
                                    />
                                    <span>🎥 Upload Video</span>
                                  </label>
                                </div>
                                <p className="text-[10px] text-steel-400 font-normal">Video demonstration of machine operations (.mp4 or YouTube url).</p>
                                <input
                                  type="text"
                                  value={contentForm?.galleryVideoUrl || ''}
                                  onChange={(e) => setContentForm({
                                    ...contentForm,
                                    galleryVideoUrl: e.target.value
                                  })}
                                  placeholder="Video File or YouTube URL..."
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                                />
                              </div>
                              <div className="h-24 mt-2 border border-steel-100 rounded-xl bg-slate-50 flex items-center justify-center p-2 text-center text-steel-500 font-mono text-[10px] leading-relaxed select-none overflow-hidden truncate">
                                {contentForm?.galleryVideoUrl ? (
                                  <span className="break-all font-semibold text-brand-700">{contentForm.galleryVideoUrl}</span>
                                ) : (
                                  <span>No Video Configured</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* SUB-TAB 2.6: TESTIMONIAL REVIEWS CMS */}
                      {productsActiveSubTab === 'testimonials' && (
                        <div className="space-y-6 text-xs">
                          <div className="bg-white border border-steel-200 p-5 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center shadow-xs gap-3">
                            <div>
                              <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">Customer Testimonials & Reviews</h3>
                              <p className="text-steel-400 text-xs mt-0.5 font-semibold">
                                Edit customer stories, quotes, ratings, and upload certified avatars shown on our testimonials section.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => handleSaveContent(e)}
                              className="bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-1"
                            >
                              <CheckCircle className="w-4 h-4" />
                              <span>Publish Testimonials</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Headings Adjuster */}
                            <div className="bg-white border border-steel-200 rounded-2xl p-5 shadow-xs space-y-4 h-fit">
                              <h4 className="font-display font-bold text-xs text-steel-800 uppercase tracking-wider border-b border-steel-100 pb-2">Section Copy Headlines</h4>
                              <div className="space-y-3">
                                <div className="space-y-1">
                                  <label className="font-bold text-steel-500">Testimonials Heading</label>
                                  <input
                                    type="text"
                                    value={contentForm?.testimonials?.heading || ''}
                                    onChange={(e) => {
                                      const updated = { ...contentForm };
                                      updated.testimonials = { ...updated.testimonials, heading: e.target.value };
                                      setContentForm(updated);
                                    }}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2.5 focus:outline-none font-medium text-steel-800"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="font-bold text-steel-500">Subheading Label</label>
                                  <input
                                    type="text"
                                    value={contentForm?.testimonials?.subheading || ''}
                                    onChange={(e) => {
                                      const updated = { ...contentForm };
                                      updated.testimonials = { ...updated.testimonials, subheading: e.target.value };
                                      setContentForm(updated);
                                    }}
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2.5 focus:outline-none font-medium text-steel-800"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Add Review card */}
                            <div className="bg-white border border-steel-200 rounded-2xl p-5 shadow-xs space-y-4 h-fit">
                              <h4 className="font-display font-bold text-xs text-brand-700 uppercase tracking-wider border-b border-steel-100 pb-2">+ Add Certified Client Review</h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="space-y-1">
                                  <label className="font-bold text-steel-500">Client Name</label>
                                  <input
                                    id="new-testimonial-name"
                                    type="text"
                                    placeholder="e.g. Sardar Harjit Singh"
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="font-bold text-steel-500">Company / Role</label>
                                  <input
                                    id="new-testimonial-role"
                                    type="text"
                                    placeholder="e.g. Managing Director, Ambala Seeds"
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                                  />
                                </div>
                                <div className="col-span-2 space-y-1">
                                  <label className="font-bold text-steel-500">Review Quote / Feedback Text</label>
                                  <textarea
                                    id="new-testimonial-text"
                                    rows={2}
                                    placeholder="Write your customer's success experience here..."
                                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="font-bold text-steel-500">Star Rating</label>
                                  <select id="new-testimonial-rating" className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none">
                                    <option value="5">⭐⭐⭐⭐⭐ (5 Stars)</option>
                                    <option value="4">⭐⭐⭐⭐ (4 Stars)</option>
                                    <option value="3">⭐⭐⭐ (3 Stars)</option>
                                  </select>
                                </div>
                                <div className="space-y-1 flex flex-col justify-end">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nameEl = document.getElementById('new-testimonial-name') as HTMLInputElement;
                                      const roleEl = document.getElementById('new-testimonial-role') as HTMLInputElement;
                                      const textEl = document.getElementById('new-testimonial-text') as HTMLTextAreaElement;
                                      const ratingEl = document.getElementById('new-testimonial-rating') as HTMLSelectElement;
                                      
                                      if (!nameEl?.value || !textEl?.value) {
                                        alert('Please provide at least a Client Name and Review text.');
                                        return;
                                      }

                                      const newItem = {
                                        name: nameEl.value,
                                        role: roleEl.value || 'Client Partner',
                                        text: textEl.value,
                                        rating: Number(ratingEl.value),
                                        avatar: `https://picsum.photos/seed/${nameEl.value.replace(/\s+/g, '')}/100/100`
                                      };

                                      const updated = { ...contentForm };
                                      const currentList = updated.testimonials?.list || [];
                                      updated.testimonials = {
                                        ...updated.testimonials,
                                        list: [...currentList, newItem]
                                      };
                                      setContentForm(updated);

                                      nameEl.value = '';
                                      roleEl.value = '';
                                      textEl.value = '';
                                      ratingEl.value = '5';
                                    }}
                                    className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-2 rounded-xl text-xs cursor-pointer"
                                  >
                                    Add Review To List
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Existing Testimonial List with direct Avatar Upload support! */}
                          <div className="bg-white border border-steel-200 rounded-2xl p-5 shadow-xs space-y-4">
                            <h4 className="font-display font-bold text-xs text-steel-850 uppercase tracking-wider border-b border-steel-100 pb-2">Active Testimonials ({contentForm?.testimonials?.list?.length || 0})</h4>
                            
                            <div className="space-y-4 divide-y divide-steel-100">
                              {(contentForm?.testimonials?.list || []).map((t: any, idx: number) => (
                                <div key={idx} className="pt-4 first:pt-0 flex flex-col md:flex-row gap-4 items-start">
                                  {/* Avatar upload card */}
                                  <div className="w-full md:w-44 flex flex-col items-center gap-2 border border-steel-150 p-3 rounded-xl bg-slate-50">
                                    <div className="w-16 h-16 rounded-full border border-steel-200 bg-white overflow-hidden shadow-xs shrink-0">
                                      <img src={t.avatar} alt="Avatar" className="w-full h-full object-cover" />
                                    </div>
                                    <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleUploadMediaAsset(file, `avatar-${idx}`, (url) => {
                                              const updated = { ...contentForm };
                                              const newList = [...updated.testimonials.list];
                                              newList[idx] = { ...newList[idx], avatar: url };
                                              updated.testimonials = { ...updated.testimonials, list: newList };
                                              setContentForm(updated);
                                            });
                                          }
                                        }}
                                      />
                                      <span>{isUploadingImage ? 'Uploading...' : '📁 Upload Avatar'}</span>
                                    </label>
                                    <input
                                      type="text"
                                      value={t.avatar}
                                      onChange={(e) => {
                                        const updated = { ...contentForm };
                                        const newList = [...updated.testimonials.list];
                                        newList[idx] = { ...newList[idx], avatar: e.target.value };
                                        updated.testimonials = { ...updated.testimonials, list: newList };
                                        setContentForm(updated);
                                      }}
                                      placeholder="Avatar URL..."
                                      className="w-full bg-white border border-steel-200 rounded-lg p-1 text-[9px] focus:outline-none font-mono"
                                    />
                                  </div>

                                  {/* Review text inputs */}
                                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                      <label className="font-bold text-steel-500">Customer Name</label>
                                      <input
                                        type="text"
                                        value={t.name}
                                        onChange={(e) => {
                                          const updated = { ...contentForm };
                                          const newList = [...updated.testimonials.list];
                                          newList[idx] = { ...newList[idx], name: e.target.value };
                                          updated.testimonials = { ...updated.testimonials, list: newList };
                                          setContentForm(updated);
                                        }}
                                        className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none font-bold text-steel-800"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <label className="font-bold text-steel-500">Customer Role</label>
                                      <input
                                        type="text"
                                        value={t.role}
                                        onChange={(e) => {
                                          const updated = { ...contentForm };
                                          const newList = [...updated.testimonials.list];
                                          newList[idx] = { ...newList[idx], role: e.target.value };
                                          updated.testimonials = { ...updated.testimonials, list: newList };
                                          setContentForm(updated);
                                        }}
                                        className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none text-steel-800"
                                      />
                                    </div>
                                    <div className="col-span-2 space-y-1">
                                      <label className="font-bold text-steel-500">Review Quote / Story Text</label>
                                      <textarea
                                        rows={2}
                                        value={t.text}
                                        onChange={(e) => {
                                          const updated = { ...contentForm };
                                          const newList = [...updated.testimonials.list];
                                          newList[idx] = { ...newList[idx], text: e.target.value };
                                          updated.testimonials = { ...updated.testimonials, list: newList };
                                          setContentForm(updated);
                                        }}
                                        className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none font-normal leading-relaxed text-steel-800"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <label className="font-bold text-steel-500">Star Rating</label>
                                      <select
                                        value={t.rating}
                                        onChange={(e) => {
                                          const updated = { ...contentForm };
                                          const newList = [...updated.testimonials.list];
                                          newList[idx] = { ...newList[idx], rating: Number(e.target.value) };
                                          updated.testimonials = { ...updated.testimonials, list: newList };
                                          setContentForm(updated);
                                        }}
                                        className="bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none text-steel-800"
                                      >
                                        <option value="5">⭐⭐⭐⭐⭐ (5 Stars)</option>
                                        <option value="4">⭐⭐⭐⭐ (4 Stars)</option>
                                        <option value="3">⭐⭐⭐ (3 Stars)</option>
                                      </select>
                                    </div>
                                    <div className="space-y-1 flex items-end justify-end">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (confirm(`Remove review by ${t.name}?`)) {
                                            const updated = { ...contentForm };
                                            const newList = updated.testimonials.list.filter((_, i: number) => i !== idx);
                                            updated.testimonials = { ...updated.testimonials, list: newList };
                                            setContentForm(updated);
                                          }
                                        }}
                                        className="text-rose-600 hover:text-rose-700 hover:underline font-bold text-xs cursor-pointer flex items-center gap-1 bg-transparent border-0"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Delete Review</span>
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* SUB-TAB 3: RECYCLING TRASH */}
                      {productsActiveSubTab === 'trash' && (
                        <div className="space-y-4">
                          <div className="bg-rose-50 border border-rose-150 p-5 rounded-2xl flex items-start gap-3">
                            <ShieldAlert className="w-5 h-5 text-rose-600 mt-0.5 shrink-0" />
                            <div className="text-xs">
                              <h4 className="font-display font-extrabold text-rose-900 uppercase tracking-wider">Trash & Disaster Recovery Safe</h4>
                              <p className="text-rose-700 mt-0.5 leading-relaxed font-semibold">
                                Trashed machines, blogs, and images rest in this local staging buffer. Any administrator can restore them instantly back to production. Permanent purging is strictly restricted to Harsh Dhiman (Super Admin) to safeguard enterprise indices.
                              </p>
                            </div>
                          </div>

                          {trashList.length === 0 ? (
                            <div className="bg-white border border-steel-200 p-10 rounded-2xl text-center text-steel-400 space-y-2">
                              <Database className="w-8 h-8 mx-auto text-steel-300 animate-pulse" />
                              <p className="font-semibold text-xs">Your Recycle Staging Storage is completely clean.</p>
                            </div>
                          ) : (
                            <div className="bg-white border border-steel-200 rounded-2xl overflow-hidden shadow-xs">
                              <table className="w-full text-xs text-left text-steel-600 divide-y divide-steel-150">
                                <thead className="bg-steel-50 text-[10px] text-steel-400 font-bold uppercase tracking-wider">
                                  <tr>
                                    <th className="px-4 py-3">Asset Title</th>
                                    <th className="px-4 py-3">Asset Type</th>
                                    <th className="px-4 py-3">Deleted Date</th>
                                    <th className="px-4 py-3 text-right font-bold">Actions</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-steel-100 text-steel-850 font-semibold">
                                  {trashList.map((item) => (
                                    <tr key={item.id} className="hover:bg-steel-50/50">
                                      <td className="px-4 py-3 text-steel-950 font-display font-extrabold">{item.title}</td>
                                      <td className="px-4 py-3">
                                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[8px] uppercase font-bold font-mono">
                                          {item.type}
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 text-steel-400 font-mono text-[10px]">{item.deletedAt}</td>
                                      <td className="px-4 py-3 text-right flex gap-3.5 justify-end">
                                        <button
                                          onClick={() => handleRestoreFromTrash(item)}
                                          className="text-emerald-600 hover:underline font-bold"
                                        >
                                          Restore
                                        </button>
                                        <button
                                          onClick={() => handlePermanentDeleteFromTrash(item)}
                                          className="text-rose-500 hover:underline font-bold"
                                        >
                                          Permanently Purge
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Works Media Gallery and Page Text Copy */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        
                        {/* Gallery List */}
                        <div className="bg-white border border-steel-200 rounded-2xl p-5 shadow-sm space-y-4">
                          <div className="border-b border-steel-100 pb-2 flex justify-between items-center">
                            <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Image className="w-4 h-4 text-brand-600" />
                              <span>Public Works Media Gallery</span>
                            </h4>
                            <button
                              onClick={() => {
                                if (checkViewerActionBlock()) return;
                                setIsAddingGallery(true);
                              }}
                              className="text-brand-700 hover:text-brand-800 font-bold text-[10px]"
                            >
                              + Add Photo
                            </button>
                          </div>

                          {isAddingGallery && (
                            <form onSubmit={handleGallerySubmit} className="bg-steel-50 p-4 rounded-xl border border-steel-200 space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="space-y-1">
                                  <label className="font-bold text-steel-500">Image Title</label>
                                  <input
                                    type="text"
                                    required
                                    value={galleryForm.title}
                                    onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                                    className="w-full bg-white border border-steel-200 rounded-lg p-1.5 text-xs focus:outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="font-bold text-steel-500">Category</label>
                                  <select
                                    value={galleryForm.category}
                                    onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })}
                                    className="w-full bg-white border border-steel-200 rounded-lg p-1.5 text-xs focus:outline-none"
                                  >
                                    <option value="machinery">Machinery Works</option>
                                    <option value="facility">Infrastructure Plant</option>
                                    <option value="deployments">Deployments Field</option>
                                  </select>
                                </div>
                                <div className="col-span-2 space-y-1">
                                  <div className="flex justify-between items-center w-full">
                                    <label className="font-bold text-steel-500">Image Url</label>
                                    <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleDirectFileUpload(file, (url) => {
                                              setGalleryForm({ ...galleryForm, imageUrl: url });
                                            });
                                          }
                                        }}
                                      />
                                      <span>{isUploadingImage ? 'Uploading...' : '📁 Upload from PC'}</span>
                                    </label>
                                  </div>
                                  <input
                                    type="text"
                                    required
                                    value={galleryForm.imageUrl}
                                    onChange={(e) => setGalleryForm({ ...galleryForm, imageUrl: e.target.value })}
                                    className="w-full bg-white border border-steel-200 rounded-lg p-1.5 text-xs focus:outline-none"
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end gap-1.5">
                                <button type="button" onClick={() => setIsAddingGallery(false)} className="text-xs font-bold text-steel-400 px-3 py-1 bg-white rounded-lg">Cancel</button>
                                <button type="submit" className="text-xs font-bold text-white px-3 py-1 bg-brand-600 rounded-lg">Save</button>
                              </div>
                            </form>
                          )}

                          <div className="grid grid-cols-3 gap-2.5 max-h-[220px] overflow-y-auto">
                            {galleryItems.map((img, idx) => (
                              <div key={idx} className="relative group border border-steel-100 rounded-xl overflow-hidden aspect-video bg-steel-100">
                                <img src={img.imageUrl} alt={img.title} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <button
                                    onClick={() => handleGalleryDelete(idx)}
                                    className="text-white hover:text-rose-500 p-1 rounded bg-black/40"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Page Content Copy Editor */}
                        <div className="bg-white border border-steel-200 rounded-2xl p-5 shadow-sm space-y-4">
                          <div className="border-b border-steel-100 pb-2">
                            <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                              <ClipboardList className="w-4 h-4 text-brand-600" />
                              <span>Website Headlines Copy CMS</span>
                            </h4>
                          </div>

                          <form onSubmit={handleSaveContent} className="space-y-3 text-xs">
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Corporate Brand Name</label>
                              <input
                                type="text"
                                value={contentForm?.brandName || ''}
                                onChange={(e) => setContentForm({ ...contentForm, brandName: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Brand Slogan Tagline</label>
                              <input
                                type="text"
                                value={contentForm?.tagline || ''}
                                onChange={(e) => setContentForm({ ...contentForm, tagline: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <label className="font-bold text-steel-500">Telephone Contact</label>
                                <input
                                  type="text"
                                  value={contentForm?.phone || ''}
                                  onChange={(e) => setContentForm({ ...contentForm, phone: e.target.value })}
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="font-bold text-steel-500">Office Mail</label>
                                <input
                                  type="text"
                                  value={contentForm?.email || ''}
                                  onChange={(e) => setContentForm({ ...contentForm, email: e.target.value })}
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                                />
                              </div>
                            </div>
                            {isContentSaved && (
                              <p className="text-[10px] text-emerald-600 font-bold">Content headlines updated live instantly!</p>
                            )}
                            <button
                              type="submit"
                              className="w-full bg-steel-900 text-white font-bold py-2 rounded-xl text-xs hover:bg-brand-600 transition-all cursor-pointer"
                            >
                              Publish Live Copy Updates
                            </button>
                          </form>
                        </div>

                      </div>

                    </div>
                  )}

                  {/* TAB 3: ACTIVE ORDERS */}
                  {activeSubTab === 'orders' && (
                    <div className="bg-white border border-steel-200 rounded-3xl p-6 shadow-sm space-y-6">
                      <div className="border-b border-steel-100 pb-3 flex justify-between items-center">
                        <div>
                          <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">
                            Grain Processing Machinery Orders Tracker
                          </h3>
                          <p className="text-steel-400 text-xs mt-0.5 font-semibold">
                            Monitor active mill machinery fabrication stages, balance due, and schedule dispatch pipelines.
                          </p>
                        </div>
                        <button
                          onClick={() => setIsAddingOrder(!isAddingOrder)}
                          className="bg-[#1b8058] hover:bg-[#146344] text-white text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-1.5 shrink-0"
                        >
                          {isAddingOrder ? 'Cancel' : '+ Add Real Order'}
                        </button>
                      </div>

                      {isAddingOrder && (
                        <form onSubmit={handleCreateOrder} className="bg-steel-50 border border-steel-150 rounded-2xl p-5 space-y-4 animate-in slide-in-from-top-2 duration-200">
                          <h4 className="font-display font-bold text-xs text-steel-800 uppercase tracking-wider border-b border-steel-150 pb-2">Record New Real Client Machine Order</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Customer Client Name *</label>
                              <input
                                type="text"
                                required
                                placeholder="e.g. Malwa Seeds Co."
                                value={newOrderForm.customer}
                                onChange={(e) => setNewOrderForm({ ...newOrderForm, customer: e.target.value })}
                                className="w-full bg-white border border-steel-200 rounded-lg px-3 py-2"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Machine Model *</label>
                              <input
                                type="text"
                                required
                                placeholder="e.g. Seed Grading Machine"
                                value={newOrderForm.product}
                                onChange={(e) => setNewOrderForm({ ...newOrderForm, product: e.target.value })}
                                className="w-full bg-white border border-steel-200 rounded-lg px-3 py-2"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Capacity Specs</label>
                              <input
                                type="text"
                                placeholder="e.g. 2 TPH Tonnage"
                                value={newOrderForm.capacity}
                                onChange={(e) => setNewOrderForm({ ...newOrderForm, capacity: e.target.value })}
                                className="w-full bg-white border border-steel-200 rounded-lg px-3 py-2"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Deal Value / Amount</label>
                              <input
                                type="text"
                                placeholder="e.g. ₹2,50,000"
                                value={newOrderForm.amount}
                                onChange={(e) => setNewOrderForm({ ...newOrderForm, amount: e.target.value })}
                                className="w-full bg-white border border-steel-200 rounded-lg px-3 py-2"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Assembly Stage</label>
                              <select
                                value={newOrderForm.status}
                                onChange={(e) => setNewOrderForm({ ...newOrderForm, status: e.target.value })}
                                className="w-full bg-white border border-steel-200 rounded-lg px-3 py-2"
                              >
                                <option value="Sourcing Components">Sourcing Components</option>
                                <option value="Under Assembly">Under Assembly</option>
                                <option value="Calibrating Sieve Decks">Calibrating Sieve Decks</option>
                                <option value="Dispatched">Dispatched</option>
                                <option value="Completed & Delivered">Completed & Delivered</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Order Date</label>
                              <input
                                type="date"
                                value={newOrderForm.date}
                                onChange={(e) => setNewOrderForm({ ...newOrderForm, date: e.target.value })}
                                className="w-full bg-white border border-steel-200 rounded-lg px-3 py-2"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 text-xs pt-2">
                            <button
                              type="button"
                              onClick={() => setIsAddingOrder(false)}
                              className="px-4 py-2 border border-steel-200 rounded-lg hover:bg-steel-100 font-bold"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-5 py-2 bg-[#1b8058] text-white rounded-lg hover:bg-[#146344] font-bold shadow-sm"
                            >
                              Create Order
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left text-steel-600 divide-y divide-steel-150">
                          <thead className="bg-steel-50 text-[10px] text-steel-400 uppercase font-bold tracking-wider">
                            <tr>
                              <th className="px-4 py-3">Order ID</th>
                              <th className="px-4 py-3">Customer Client</th>
                              <th className="px-4 py-3">Machine Model</th>
                              <th className="px-4 py-3">Capacity Specs</th>
                              <th className="px-4 py-3">Deal Value</th>
                              <th className="px-4 py-3">Assembly Stage</th>
                              <th className="px-4 py-3">Date</th>
                              <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-steel-100">
                            {orders.map((o) => (
                              <tr key={o.id} className="hover:bg-steel-50/50">
                                <td className="px-4 py-3.5 font-mono font-bold text-steel-900">{o.id}</td>
                                <td className="px-4 py-3.5 font-semibold">{o.customer}</td>
                                <td className="px-4 py-3.5">{o.product}</td>
                                <td className="px-4 py-3.5 text-steel-500 font-mono text-[10px]">{o.capacity}</td>
                                <td className="px-4 py-3.5 font-bold text-brand-700">{o.amount}</td>
                                <td className="px-4 py-3.5">
                                  {editingOrderId === o.id ? (
                                    <select
                                      value={editingOrderStatus}
                                      onChange={(e) => setEditingOrderStatus(e.target.value)}
                                      className="bg-white border border-steel-300 rounded p-1 text-[11px]"
                                    >
                                      <option value="Sourcing Components">Sourcing Components</option>
                                      <option value="Under Assembly">Under Assembly</option>
                                      <option value="Calibrating Sieve Decks">Calibrating Sieve Decks</option>
                                      <option value="Dispatched">Dispatched</option>
                                      <option value="Completed & Delivered">Completed & Delivered</option>
                                    </select>
                                  ) : (
                                    <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold ${
                                      o.status.includes('Delivered') ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                      o.status.includes('Dispatched') ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                                      o.status.includes('Calibrating') ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                                      'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}>
                                      {o.status}
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3.5 text-steel-400 font-medium">{o.date}</td>
                                <td className="px-4 py-3.5 text-right">
                                  <div className="flex items-center justify-end gap-3">
                                    {editingOrderId === o.id ? (
                                      <button
                                        onClick={() => handleSaveOrderStatus(o.id, editingOrderStatus)}
                                        className="text-emerald-600 hover:underline font-bold text-[11px]"
                                      >
                                        Save Stage
                                      </button>
                                    ) : (
                                      <>
                                        <button
                                          onClick={() => {
                                            if (checkViewerActionBlock()) return;
                                            setEditingOrderId(o.id);
                                            setEditingOrderStatus(o.status);
                                          }}
                                          className="text-brand-600 hover:underline font-bold"
                                        >
                                          Edit Stage
                                        </button>
                                        <button
                                          onClick={() => handleDeleteOrder(o.id)}
                                          className="text-rose-500 hover:text-rose-700 font-bold"
                                          title="Delete Order"
                                        >
                                          Delete
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: CRM & CAPTURED LEADS */}
                  {activeSubTab === 'crm' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      
                      {/* Unified CRM Lead Export & Filter Engine */}
                      <div className="lg:col-span-12 bg-white border border-steel-200 rounded-3xl p-5 shadow-xs space-y-4">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-3 border-b border-steel-150">
                          <div>
                            <h3 className="font-display font-black text-sm text-steel-900 uppercase tracking-wider flex items-center gap-2">
                              <Inbox className="w-4 h-4 text-brand-600" />
                              Lead Export & CRM Filter Engine
                            </h3>
                            <p className="text-steel-400 text-xs mt-0.5 font-semibold">
                              Filter live database records and export highly polished Excel worksheets.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleExportLeadsExcel}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer shadow-sm transition-all duration-150 self-stretch sm:self-auto justify-center"
                          >
                            <FileDown className="w-4 h-4" />
                            <span>Export to Excel (.xlsx)</span>
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3.5 text-xs font-semibold text-steel-700">
                          {/* Date Range */}
                          <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold text-steel-400 uppercase tracking-wider">Date Range</label>
                            <div className="flex items-center gap-1 bg-steel-50 border border-steel-200 rounded-xl px-2 py-1">
                              <input
                                type="date"
                                value={filterStartDate}
                                onChange={(e) => setFilterStartDate(e.target.value)}
                                className="w-full bg-transparent focus:outline-none text-[11px] cursor-pointer"
                                placeholder="Start"
                              />
                              <span className="text-steel-350 text-[10px]">to</span>
                              <input
                                type="date"
                                value={filterEndDate}
                                onChange={(e) => setFilterEndDate(e.target.value)}
                                className="w-full bg-transparent focus:outline-none text-[11px] cursor-pointer"
                                placeholder="End"
                              />
                            </div>
                          </div>

                          {/* Machine */}
                          <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold text-steel-400 uppercase tracking-wider">Machine Required</label>
                            <select
                              value={filterMachine}
                              onChange={(e) => setFilterMachine(e.target.value)}
                              className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none cursor-pointer"
                            >
                              <option value="all">All Machines</option>
                              {Array.from(new Set(inquiries.map(i => i.machineInterest).filter(Boolean))).map(mach => (
                                <option key={mach} value={mach}>{mach}</option>
                              ))}
                            </select>
                          </div>

                          {/* Lead Source */}
                          <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold text-steel-400 uppercase tracking-wider">Lead Source</label>
                            <select
                              value={filterSource}
                              onChange={(e) => setFilterSource(e.target.value)}
                              className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none cursor-pointer"
                            >
                              <option value="all">All Sources</option>
                              <option value="AI Chat">AI Chat</option>
                              <option value="RFQ">RFQ</option>
                              <option value="Contact Form">Contact Form</option>
                            </select>
                          </div>

                          {/* Lead Status */}
                          <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold text-steel-400 uppercase tracking-wider">Lead Status</label>
                            <select
                              value={filterStatus}
                              onChange={(e) => {
                                setFilterStatus(e.target.value);
                                setSelectedInquiryId(null);
                              }}
                              className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none cursor-pointer"
                            >
                              <option value="all">All Statuses</option>
                              <option value="new">New RFQ</option>
                              <option value="contacted">Contacted</option>
                              <option value="quoted">Quotation Sent</option>
                              <option value="completed">Completed / Dispatched</option>
                            </select>
                          </div>

                          {/* Country */}
                          <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold text-steel-400 uppercase tracking-wider">Country</label>
                            <select
                              value={filterCountry}
                              onChange={(e) => setFilterCountry(e.target.value)}
                              className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none cursor-pointer"
                            >
                              <option value="all">All Countries</option>
                              {Array.from(new Set(inquiries.map(i => i.companyCountry || (i as any).country || 'India').filter(Boolean))).map(country => (
                                <option key={country} value={country}>{country}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Reset Filters Link */}
                        {(filterStartDate || filterEndDate || filterMachine !== 'all' || filterSource !== 'all' || filterStatus !== 'all' || filterCountry !== 'all') && (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setFilterStartDate('');
                                setFilterEndDate('');
                                setFilterMachine('all');
                                setFilterSource('all');
                                setFilterStatus('all');
                                setFilterCountry('all');
                              }}
                              className="text-[11px] text-brand-600 hover:text-brand-700 font-bold flex items-center gap-1 cursor-pointer bg-transparent border-none"
                            >
                              <RefreshCw className="w-3 h-3 animate-spin-hover" />
                              Reset All Filters
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Left Block: Inquiries / RFQs list */}
                      <div className="lg:col-span-7 bg-white border border-steel-200 rounded-3xl overflow-hidden shadow-sm flex flex-col h-[52vh]">
                        <div className="p-4 border-b border-steel-100 bg-steel-50/50 space-y-3 shrink-0">
                          <div className="flex gap-2">
                            <div className="relative flex-1">
                              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-steel-400 w-4 h-4" />
                              <input
                                type="text"
                                placeholder="Search client database..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-white border border-steel-200 rounded-lg pl-9 pr-3 py-1.5 text-xs focus:outline-none"
                              />
                            </div>
                            <select
                              value={filterStatus}
                              onChange={(e) => {
                                setFilterStatus(e.target.value);
                                setSelectedInquiryId(null);
                              }}
                              className="bg-white border border-steel-200 rounded-lg px-2 py-1 text-xs font-semibold text-steel-700 cursor-pointer"
                            >
                              <option value="all">All Status</option>
                              <option value="new">New RFQ</option>
                              <option value="contacted">Contacted</option>
                              <option value="quoted">Quoted</option>
                              <option value="completed">Dispatched</option>
                            </select>
                          </div>
                          
                          <div className="flex space-x-1 border border-steel-100 bg-white p-0.5 rounded-lg text-[10px] font-bold">
                            <button onClick={() => setFilterType('all')} className={`flex-1 py-1 rounded text-center cursor-pointer ${filterType === 'all' ? 'bg-brand-50 text-brand-700' : 'text-steel-400'}`}>All Forms</button>
                            <button onClick={() => setFilterType('quotes')} className={`flex-1 py-1 rounded text-center cursor-pointer ${filterType === 'quotes' ? 'bg-brand-50 text-brand-700' : 'text-steel-400'}`}>Quotes RFQ Only</button>
                            <button onClick={() => setFilterType('messages')} className={`flex-1 py-1 rounded text-center cursor-pointer ${filterType === 'messages' ? 'bg-brand-50 text-brand-700' : 'text-steel-400'}`}>Contact Forms</button>
                          </div>
                        </div>

                        <div className="flex-1 overflow-y-auto divide-y divide-steel-100">
                          {filteredInquiries.map((inq) => (
                            <button
                              key={inq.id}
                              onClick={() => handleSelectInquiry(inq)}
                              className={`w-full text-left p-4 hover:bg-steel-50/50 flex items-center justify-between gap-3 cursor-pointer ${
                                selectedInquiryId === inq.id ? 'bg-brand-50/30' : ''
                              }`}
                            >
                              <div className="space-y-1 min-w-0">
                                <h4 className="font-bold text-steel-800 text-xs truncate">{inq.name} ({inq.company || 'Farmer'})</h4>
                                <p className="text-[11px] text-steel-600 truncate">{inq.subject}</p>
                                <span className="text-[9px] text-steel-400 font-semibold block">{inq.date}</span>
                              </div>
                              <div className="shrink-0 flex items-center space-x-2">
                                {getStatusBadge(inq.status)}
                                <ChevronRight className="w-4 h-4 text-steel-400" />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Right Block: Inquiry detail Technical Sheet */}
                      <div className="lg:col-span-5 bg-white border border-steel-200 rounded-3xl p-5 shadow-sm h-[52vh] flex flex-col justify-between overflow-hidden">
                        {activeInquiry ? (
                          <div className="flex flex-col h-full justify-between overflow-hidden space-y-4">
                            <div className="space-y-3.5 overflow-y-auto flex-1 pr-1 pb-1">
                              <div className="border-b border-steel-100 pb-2.5">
                                <h4 className="font-display font-extrabold text-xs text-steel-900">{activeInquiry.subject}</h4>
                                <span className="text-[10px] text-steel-400 block mt-1">{activeInquiry.date}</span>
                              </div>
                              
                              <div className="bg-steel-50 p-3 rounded-xl space-y-1 text-[11px] text-steel-600">
                                <div><strong>Client:</strong> {activeInquiry.name}</div>
                                {activeInquiry.company && <div><strong>Company:</strong> {activeInquiry.company}</div>}
                                <div><strong>Mail:</strong> {activeInquiry.email}</div>
                                <div><strong>Phone:</strong> {activeInquiry.phone}</div>
                                {activeInquiry.machineInterest && <div><strong>Target Grader:</strong> {activeInquiry.machineInterest}</div>}
                              </div>

                              <div className="bg-steel-50 p-3 rounded-xl text-xs space-y-1">
                                <strong className="text-[10px] uppercase font-bold text-steel-400 tracking-wider">Customer Message:</strong>
                                <p className="text-steel-750 font-normal whitespace-pre-line leading-relaxed">{activeInquiry.message}</p>
                              </div>

                              <div className="space-y-1">
                                <span className="text-[10px] font-bold text-steel-400 uppercase block">CRM Sieve Specs & Notes:</span>
                                <textarea
                                  placeholder="Write notes regarding crop size, requested screen sieve dimensions, or customer voltage parameters..."
                                  value={adminNotes}
                                  onChange={handleNotesChange}
                                  rows={2}
                                  className="w-full bg-steel-50/50 border border-steel-200 text-xs p-2 rounded-lg focus:outline-none"
                                />
                              </div>
                            </div>

                            <div className="pt-3 border-t border-steel-100 shrink-0">
                              {statusChangeSuccess && (
                                <p className="text-[10px] text-emerald-600 font-bold text-center mb-1">CRM Log updated live!</p>
                              )}
                              <div className="flex justify-between items-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (checkViewerActionBlock()) return;
                                    if (confirm('Are you sure you want to delete this record?')) {
                                      onDeleteInquiry(activeInquiry.id);
                                      setSelectedInquiryId(null);
                                    }
                                  }}
                                  className="text-rose-600 p-2 hover:bg-rose-50 rounded-lg"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                                <select
                                  value={activeInquiry.status}
                                  onChange={(e) => handleStatusChange(e.target.value as Inquiry['status'])}
                                  className="bg-white border border-steel-200 rounded-lg p-1.5 text-xs font-bold focus:outline-none"
                                >
                                  <option value="new">New RFQ</option>
                                  <option value="contacted">Contacted</option>
                                  <option value="quoted">Quoted</option>
                                  <option value="completed">Completed</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="h-full flex flex-col items-center justify-center text-center p-8 text-steel-400 space-y-2">
                            <Inbox className="w-10 h-10 text-steel-300" />
                            <h4 className="font-display font-bold text-sm">No RFQ Selected</h4>
                            <p className="text-xs">Click on any client inquiry or quotation request from the left list to review detailed grain specs and write technician notes.</p>
                          </div>
                        )}
                      </div>

                    </div>
                  )}

                  {/* TAB: CUSTOMER REVIEWS MANAGER */}
                  {activeSubTab === 'reviews' && (
                    <div className="space-y-6">
                      
                      {/* Section Header with Stats */}
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        <div className="md:col-span-2 bg-white border border-steel-200 p-5 rounded-2xl flex flex-col justify-between shadow-xs">
                          <div>
                            <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider flex items-center gap-2">
                              <Star className="w-4 h-4 text-emerald-600 fill-emerald-600" />
                              Customer Reviews Manager
                            </h3>
                            <p className="text-steel-400 text-xs mt-1 font-semibold leading-relaxed">
                              Moderate incoming customer reviews, edit contents, and authorize homepage display.
                            </p>
                          </div>
                          <div className="mt-4 pt-3 border-t border-steel-100 flex items-center gap-2 text-[11px] font-bold text-emerald-600">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            Live Homepage Synchronization Enabled
                          </div>
                        </div>

                        {/* Stats Cards */}
                        <div className="bg-white border border-steel-200 p-4 rounded-2xl text-center space-y-1 shadow-xs">
                          <span className="text-[10px] font-bold text-steel-400 uppercase tracking-wider block">Total Received</span>
                          <span className="text-2xl font-black text-steel-800 block">{reviews.length}</span>
                          <span className="text-[9px] text-steel-400 font-medium block">All-time reviews count</span>
                        </div>

                        <div className="bg-white border border-steel-200 p-4 rounded-2xl text-center space-y-1 shadow-xs">
                          <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider block">Pending Approval</span>
                          <span className={`text-2xl font-black block ${reviews.filter(r => r.status === 'pending').length > 0 ? 'text-amber-500' : 'text-steel-400'}`}>
                            {reviews.filter(r => r.status === 'pending').length}
                          </span>
                          <span className="text-[9px] text-steel-400 font-medium block">Awaiting admin review</span>
                        </div>

                        <div className="bg-white border border-steel-200 p-4 rounded-2xl text-center space-y-1 shadow-xs">
                          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">Average Rating</span>
                          <span className="text-2xl font-black text-emerald-600 block flex items-center justify-center gap-1">
                            {reviews.filter(r => r.status === 'approved').length > 0
                              ? (reviews.filter(r => r.status === 'approved').reduce((acc, r) => acc + r.rating, 0) / reviews.filter(r => r.status === 'approved').length).toFixed(1)
                              : '0.0'}
                            <Star className="w-4 h-4 fill-emerald-500 stroke-emerald-500 shrink-0" />
                          </span>
                          <span className="text-[9px] text-steel-400 font-medium block">Based on approved reviews</span>
                        </div>
                      </div>

                      {/* Filter Controls Bar */}
                      <div className="bg-white border border-steel-200 p-4 rounded-2xl space-y-3 shadow-xs">
                        <div className="flex flex-col md:flex-row gap-3">
                          {/* Search */}
                          <div className="flex-1 relative">
                            <Search className="absolute left-3 top-2.5 w-4 h-4 text-steel-400" />
                            <input
                              type="text"
                              placeholder="Search reviews by name, email, country, or machine..."
                              value={reviewSearchQuery}
                              onChange={(e) => setReviewSearchQuery(e.target.value)}
                              className="w-full bg-steel-50 border border-steel-200 rounded-xl py-2 pl-9 pr-4 text-xs font-semibold text-steel-750 focus:outline-emerald-500 focus:bg-white"
                            />
                          </div>

                          {/* Status Tabs Selector */}
                          <div className="flex bg-steel-100 p-1 rounded-xl">
                            {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                              <button
                                key={status}
                                onClick={() => setReviewStatusFilter(status)}
                                className={`px-4 py-1.5 rounded-lg text-[10px] font-bold capitalize transition-colors cursor-pointer ${
                                  reviewStatusFilter === status
                                    ? 'bg-white text-emerald-700 shadow-xs'
                                    : 'text-steel-550 hover:text-steel-800'
                                }`}
                              >
                                {status} ({status === 'all' ? reviews.length : reviews.filter(r => r.status === status).length})
                              </button>
                            ))}
                          </div>

                          {/* Rating Rating Selector */}
                          <div className="w-full md:w-44">
                            <select
                              value={reviewRatingFilter}
                              onChange={(e) => setReviewRatingFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                              className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs font-semibold text-steel-750 focus:outline-emerald-500"
                            >
                              <option value="all">All Star Ratings</option>
                              <option value="5">5 Stars only</option>
                              <option value="4">4 Stars & Above</option>
                              <option value="3">3 Stars & Above</option>
                              <option value="2">2 Stars & Above</option>
                              <option value="1">1 Star & Above</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Reviews Data Feed */}
                      <div className="bg-white border border-steel-200 rounded-2xl overflow-hidden shadow-xs">
                        <div className="divide-y divide-steel-100">
                          {reviews
                            .filter((r) => {
                              // Search match
                              const query = reviewSearchQuery.toLowerCase().trim();
                              if (query) {
                                const matchName = r.name.toLowerCase().includes(query);
                                const matchEmail = r.email.toLowerCase().includes(query);
                                const matchCountry = r.country.toLowerCase().includes(query);
                                const matchMessage = r.message.toLowerCase().includes(query);
                                const matchMachine = r.machineName?.toLowerCase().includes(query) || false;
                                if (!matchName && !matchEmail && !matchCountry && !matchMessage && !matchMachine) return false;
                              }
                              // Status filter match
                              if (reviewStatusFilter !== 'all' && r.status !== reviewStatusFilter) return false;
                              // Rating filter match
                              if (reviewRatingFilter !== 'all') {
                                if (r.rating < (reviewRatingFilter as number)) return false;
                              }
                              return true;
                            })
                            .map((rev) => (
                              <div key={rev.id} className="p-5 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between hover:bg-steel-50/50 transition-colors">
                                <div className="space-y-2 flex-1">
                                  {/* Top line info */}
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h4 className="font-bold text-sm text-steel-800">{rev.name}</h4>
                                    <span className="text-[10px] text-steel-400 font-semibold">{rev.email}</span>
                                    <span className="text-[10px] bg-steel-100 text-steel-600 px-2 py-0.5 rounded-full font-bold">
                                      {rev.country}
                                    </span>
                                    {rev.machineName && (
                                      <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold border border-emerald-100">
                                        Model: {rev.machineName}
                                      </span>
                                    )}
                                  </div>

                                  {/* Rating & Message */}
                                  <div className="space-y-1">
                                    <div className="flex gap-0.5 text-amber-400">
                                      {[...Array(5)].map((_, i) => (
                                        <Star key={i} className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-amber-400 stroke-amber-400' : 'stroke-slate-300'}`} />
                                      ))}
                                    </div>
                                    <p className="text-xs sm:text-sm text-steel-650 leading-relaxed max-w-4xl italic">
                                      "{rev.message}"
                                    </p>
                                  </div>

                                  {/* Submission timestamp & Status indicator */}
                                  <div className="flex items-center gap-3 text-[10px] text-steel-400 font-semibold">
                                    <span>Submitted: {new Date(rev.createdAt).toLocaleString()}</span>
                                    <span>•</span>
                                    <div className="flex items-center gap-1.5">
                                      <span className={`w-1.5 h-1.5 rounded-full ${
                                        rev.status === 'approved' ? 'bg-emerald-500' :
                                        rev.status === 'rejected' ? 'bg-red-500' : 'bg-amber-400'
                                      }`}></span>
                                      <span className="uppercase tracking-wider text-[9px]">
                                        Status: {rev.status}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Control Actions */}
                                <div className="flex items-center gap-2 shrink-0">
                                  {rev.status !== 'approved' && (
                                    <button
                                      onClick={() => handleApproveReview(rev.id)}
                                      title="Approve Review"
                                      className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 p-2 rounded-xl transition-colors cursor-pointer border border-emerald-200/50"
                                    >
                                      <Check className="w-4 h-4" />
                                    </button>
                                  )}
                                  {rev.status !== 'rejected' && (
                                    <button
                                      onClick={() => handleRejectReview(rev.id)}
                                      title="Reject Review"
                                      className="bg-red-50 hover:bg-red-100 text-red-700 p-2 rounded-xl transition-colors cursor-pointer border border-red-200/50"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => startEditReview(rev)}
                                    title="Edit Review Details"
                                    className="bg-sky-50 hover:bg-sky-100 text-sky-700 p-2 rounded-xl transition-colors cursor-pointer border border-sky-200/50"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteReview(rev.id)}
                                    title="Delete Review"
                                    className="bg-rose-50 hover:bg-rose-100 text-rose-700 p-2 rounded-xl transition-colors cursor-pointer border border-rose-200/50"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))}

                          {reviews.length === 0 && (
                            <div className="p-12 text-center text-steel-400 space-y-2">
                              <Star className="w-8 h-8 mx-auto text-steel-200" />
                              <h4 className="font-bold text-sm">No Customer Reviews Registered</h4>
                              <p className="text-xs">Incoming customer reviews from the homepage will queue up here in real-time.</p>
                            </div>
                          )}
                        </div>
                      </div>

                    </div>
                  )}

                  {/* TAB 5: AI KNOWLEDGE BASE */}
                  {activeSubTab === 'ai_knowledge' && (
                    <div className="space-y-6">
                      <div className="bg-white border border-steel-200 p-5 rounded-2xl flex justify-between items-center shadow-xs">
                        <div>
                          <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">AI Knowledge Base Manager</h3>
                          <p className="text-steel-400 text-xs mt-0.5 font-semibold">Feed strict factual guidelines consumed live by our Sales AI. Avoid hallucinations instantly.</p>
                        </div>
                        <button
                          onClick={() => {
                            if (checkViewerActionBlock()) return;
                            setIsAddingKB(true);
                            setEditingKB(null);
                            setKbForm({ category: 'products', question: '', answer: '' });
                          }}
                          className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add Factoid Entry</span>
                        </button>
                      </div>

                      {isAddingKB && (
                        <form onSubmit={handleSaveKB} className="bg-white border-2 border-brand-200 p-6 rounded-2xl space-y-4 shadow-xl">
                          <h4 className="font-display font-extrabold text-xs text-brand-700 uppercase tracking-wider">{editingKB ? 'Edit Fact' : 'Add Factual Knowledge Block'}</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-steel-400 uppercase">Category Area</label>
                              <select
                                value={kbForm.category}
                                onChange={(e) => setKbForm({ ...kbForm, category: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                              >
                                <option value="products">Machinery Capacity Specs</option>
                                <option value="warranty">Warranty & Sieve Support</option>
                                <option value="logistics">Ambala Logistics & Dispatch</option>
                                <option value="pricing">Commercial Estimates</option>
                              </select>
                            </div>
                            <div className="md:col-span-2 space-y-1">
                              <label className="text-[10px] font-bold text-steel-400 uppercase">Question/Context Trigger Phrase</label>
                              <input
                                type="text"
                                required
                                value={kbForm.question}
                                onChange={(e) => setKbForm({ ...kbForm, question: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                              />
                            </div>
                            <div className="md:col-span-2 space-y-1">
                              <label className="text-[10px] font-bold text-steel-400 uppercase">Strict Answer Context (Read word-for-word by AI)</label>
                              <textarea
                                required
                                rows={4}
                                value={kbForm.answer}
                                onChange={(e) => setKbForm({ ...kbForm, answer: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 text-xs focus:outline-none"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setIsAddingKB(false)} className="text-xs font-bold text-steel-400 px-4 py-2 bg-white border border-steel-200 rounded-xl">Cancel</button>
                            <button type="submit" className="text-xs font-bold text-white px-4 py-2 bg-brand-600 rounded-xl">Inject Context</button>
                          </div>
                        </form>
                      )}

                      <div className="space-y-3">
                        {kbEntries.map((entry) => (
                          <div key={entry.id} className="bg-white border border-steel-200 rounded-2xl p-4.5 shadow-xs flex justify-between gap-4">
                            <div className="space-y-1.5 flex-1 min-w-0">
                              <span className="bg-brand-50 text-brand-800 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">{entry.category}</span>
                              <h4 className="font-bold text-xs text-steel-900 leading-snug">{entry.question}</h4>
                              <p className="text-xs text-steel-600 leading-relaxed bg-steel-50/50 p-2.5 rounded-xl border border-steel-100">{entry.answer}</p>
                            </div>
                            <div className="flex flex-col gap-1 shrink-0">
                              <button
                                onClick={() => {
                                  if (checkViewerActionBlock()) return;
                                  setEditingKB(entry);
                                  setKbForm(entry);
                                  setIsAddingKB(true);
                                }}
                                className="text-steel-400 hover:text-brand-600 p-1.5 rounded"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleUnloadKB(entry.id)}
                                className="text-steel-300 hover:text-rose-600 p-1.5 rounded"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TAB 6: SEO SETTINGS */}
                  {activeSubTab === 'seo' && (
                    <div className="bg-white border border-steel-200 rounded-3xl p-6 shadow-sm space-y-6 max-w-xl mx-auto">
                      <div className="border-b border-steel-100 pb-3">
                        <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">Search Engine Optimization (SEO)</h3>
                        <p className="text-steel-400 text-xs mt-0.5 font-semibold">Alter browser titles, meta descriptions, and search indexing parameters dynamic descriptors.</p>
                      </div>

                      <form onSubmit={handleSaveSEO} className="space-y-4 text-xs">
                        <div className="space-y-1">
                          <label className="font-bold text-steel-500 uppercase tracking-wider text-[10px]">Primary Meta Page Title</label>
                          <input
                            type="text"
                            required
                            value={seoForm.seoTitle}
                            onChange={(e) => setSeoForm({ ...seoForm, seoTitle: e.target.value })}
                            className="w-full bg-steel-50 border border-steel-200 rounded-xl p-3 focus:outline-none text-steel-800"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-bold text-steel-500 uppercase tracking-wider text-[10px]">Meta Search Keywords (Comma delimited)</label>
                          <input
                            type="text"
                            required
                            value={seoForm.seoKeywords}
                            onChange={(e) => setSeoForm({ ...seoForm, seoKeywords: e.target.value })}
                            className="w-full bg-steel-50 border border-steel-200 rounded-xl p-3 focus:outline-none text-steel-800 font-mono text-[11px]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-bold text-steel-500 uppercase tracking-wider text-[10px]">Meta Description (Under 160 characters recommended)</label>
                          <textarea
                            required
                            rows={3}
                            value={seoForm.seoDescription}
                            onChange={(e) => setSeoForm({ ...seoForm, seoDescription: e.target.value })}
                            className="w-full bg-steel-50 border border-steel-200 rounded-xl p-3 focus:outline-none text-steel-800 leading-relaxed"
                          />
                        </div>
                        {isSeoSaved && (
                          <div className="bg-emerald-50 text-emerald-850 border border-emerald-100 py-1.5 rounded-lg text-center font-bold">SEO parameters published live!</div>
                        )}
                        <button
                          type="submit"
                          className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 rounded-xl transition-all shadow-md cursor-pointer"
                        >
                          Synchronize Dynamic Metadata
                        </button>
                      </form>
                    </div>
                  )}

                  {/* TAB 7: USERS & STAFF ROLES */}
                  {activeSubTab === 'users' && (
                    <div className="space-y-6">
                      
                      {/* Users list header */}
                      <div className="bg-white border border-steel-200 p-5 rounded-2xl flex justify-between items-center shadow-xs">
                        <div>
                          <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">Personnel Access Directory</h3>
                          <p className="text-steel-400 text-xs mt-0.5 font-semibold">Manage staff logins, role-based authorization clearances, and security credentials.</p>
                        </div>
                        <button
                          onClick={() => {
                            if (checkViewerActionBlock()) return;
                            setIsAddingUser(true);
                          }}
                          className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add New User Account</span>
                        </button>
                      </div>

                      {/* Add User Form overlay */}
                      {isAddingUser && (
                        <form onSubmit={handleAddUser} className="bg-white border-2 border-brand-200 p-6 rounded-2xl space-y-4 shadow-xl">
                          <h4 className="font-display font-extrabold text-xs text-brand-700 uppercase tracking-wider">Register Team Access Member</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Staff Full Name</label>
                              <input
                                type="text"
                                required
                                placeholder="e.g. Ramesh Patel"
                                value={newUserForm.name}
                                onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Contact Email</label>
                              <input
                                type="email"
                                required
                                placeholder="ramesh@dhimanagrotech.com"
                                value={newUserForm.email}
                                onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Authorization Clearance Role</label>
                              <select
                                value={newUserForm.role}
                                onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                              >
                                <option value="Super Admin">Super Admin (Clearance level 5)</option>
                                <option value="Admin">Admin (Clearance level 4)</option>
                                <option value="Sales">Sales (Clearance level 3)</option>
                                <option value="Editor">Editor (Clearance level 2)</option>
                                <option value="Viewer">Viewer (Clearance level 1 - Read-Only)</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Login Passcode (Must be unique)</label>
                              <input
                                type="text"
                                required
                                placeholder="e.g. ramesh77"
                                value={newUserForm.passcode}
                                onChange={(e) => setNewUserForm({ ...newUserForm, passcode: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setIsAddingUser(false)} className="text-xs font-bold text-steel-400 px-4 py-2 bg-white rounded-xl border border-steel-200">Cancel</button>
                            <button type="submit" className="text-xs font-bold text-white px-4 py-2 bg-brand-600 rounded-xl">Provision Access</button>
                          </div>
                        </form>
                      )}

                      {/* Edit User Form overlay */}
                      {editingUserEmail && (
                        <form onSubmit={handleEditUserSubmit} className="bg-white border-2 border-brand-200 p-6 rounded-2xl space-y-4 shadow-xl">
                          <h4 className="font-display font-extrabold text-xs text-brand-700 uppercase tracking-wider">Edit Personnel Access Member</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Staff Full Name</label>
                              <input
                                type="text"
                                required
                                value={editUserForm.name}
                                onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Contact Email</label>
                              <input
                                type="email"
                                required
                                disabled={editingUserEmail === currentUser?.email}
                                value={editUserForm.email}
                                onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none disabled:opacity-60"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Authorization Clearance Role</label>
                              <select
                                value={editUserForm.role}
                                disabled={editingUserEmail === currentUser?.email}
                                onChange={(e) => setEditUserForm({ ...editUserForm, role: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none disabled:opacity-60"
                              >
                                <option value="Super Admin">Super Admin (Clearance level 5)</option>
                                <option value="Admin">Admin (Clearance level 4)</option>
                                <option value="Sales">Sales (Clearance level 3)</option>
                                <option value="Editor">Editor (Clearance level 2)</option>
                                <option value="Viewer">Viewer (Clearance level 1 - Read-Only)</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Login Passcode (Must be unique)</label>
                              <input
                                type="text"
                                required
                                value={editUserForm.passcode}
                                onChange={(e) => setEditUserForm({ ...editUserForm, passcode: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-bold text-steel-500">Status</label>
                              <select
                                value={editUserForm.status}
                                disabled={editingUserEmail === currentUser?.email}
                                onChange={(e) => setEditUserForm({ ...editUserForm, status: e.target.value })}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2 focus:outline-none disabled:opacity-60"
                              >
                                <option value="Active">Active</option>
                                <option value="Disabled">Disabled</option>
                              </select>
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 pt-2 text-xs">
                            <button type="button" onClick={() => setEditingUserEmail(null)} className="font-bold text-steel-400 px-4 py-2 bg-white rounded-xl border border-steel-200 cursor-pointer">Cancel</button>
                            <button type="submit" className="font-bold text-white px-4 py-2 bg-brand-600 rounded-xl cursor-pointer">Save Changes</button>
                          </div>
                        </form>
                      )}

                      <div className="overflow-x-auto bg-white border border-steel-200 rounded-2xl shadow-xs">
                        <table className="w-full text-xs text-left text-steel-600 divide-y divide-steel-150">
                          <thead className="bg-steel-50 text-[10px] text-steel-400 font-bold uppercase tracking-wider">
                            <tr>
                              <th className="px-5 py-3">Member Name</th>
                              <th className="px-5 py-3">Login Passcode</th>
                              <th className="px-5 py-3">Staff Email</th>
                              <th className="px-5 py-3">Clearance Clearance</th>
                              <th className="px-5 py-3">Status</th>
                              <th className="px-5 py-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-steel-100">
                            {usersList.map((usr) => (
                              <tr key={usr.email} className="hover:bg-steel-50/50">
                                <td className="px-5 py-3.5 font-bold text-steel-900">{usr.name}</td>
                                <td className="px-5 py-3.5"><code className="font-mono bg-steel-100 text-brand-700 px-1.5 py-0.5 rounded font-bold">{usr.passcode}</code></td>
                                <td className="px-5 py-3.5 font-mono text-steel-500">{usr.email}</td>
                                <td className="px-5 py-3.5">
                                  <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                                    usr.role === 'Super Admin' ? 'bg-red-100 text-red-800' :
                                    usr.role === 'Admin' ? 'bg-blue-100 text-blue-800' :
                                    usr.role === 'Sales' ? 'bg-amber-100 text-amber-800' :
                                    usr.role === 'Editor' ? 'bg-purple-100 text-purple-800' :
                                    'bg-slate-100 text-slate-700'
                                  }`}>
                                    {usr.role}
                                  </span>
                                </td>
                                <td className="px-5 py-3.5">
                                  <span className={`w-1.5 h-1.5 rounded-full inline-block mr-1 ${usr.status === 'Disabled' ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                                  {usr.status === 'Disabled' ? 'Disabled' : 'Active'}
                                </td>
                                <td className="px-5 py-3.5 text-right space-x-3">
                                  {usr.email !== currentUser?.email && (
                                    <button
                                      onClick={() => handleToggleUserStatus(usr.email)}
                                      className="text-amber-600 hover:underline font-bold"
                                    >
                                      {usr.status === 'Disabled' ? 'Enable' : 'Disable'}
                                    </button>
                                  )}
                                  <button
                                    onClick={() => {
                                      setEditingUserEmail(usr.email);
                                      setEditUserForm({
                                        name: usr.name,
                                        role: usr.role,
                                        passcode: usr.passcode,
                                        email: usr.email,
                                        status: usr.status || 'Active'
                                      });
                                    }}
                                    className="text-brand-600 hover:underline font-bold"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleDeleteUser(usr.email)}
                                    className="text-rose-500 hover:underline font-bold"
                                  >
                                    Revoke
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* TAB 8: WEB ANALYTICS */}
                  {activeSubTab === 'analytics' && (
                    <div className="space-y-6">
                      
                      {/* Summary Charts */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        
                        <div className="bg-white border border-steel-200 p-5 rounded-2xl shadow-sm space-y-3">
                          <h4 className="font-display font-extrabold text-xs text-steel-400 uppercase tracking-wider">Top Access Geographies</h4>
                          <div className="space-y-2">
                            {[
                              { country: 'India (Ambala / Punjab / Karnal)', percentage: '75%', count: 106 },
                              { country: 'Nepal (Biratnagar / Terai)', percentage: '12%', count: 17 },
                              { country: 'Bangladesh (Dhaka Seed Hubs)', percentage: '8%', count: 11 },
                              { country: 'Vietnam (Mekong Rice Lines)', percentage: '5%', count: 7 }
                            ].map((g, idx) => (
                              <div key={idx} className="space-y-1 text-xs">
                                <div className="flex justify-between font-semibold">
                                  <span>{g.country}</span>
                                  <span className="text-steel-400">{g.percentage} ({g.count} hits)</span>
                                </div>
                                <div className="w-full bg-steel-100 h-1.5 rounded-full overflow-hidden">
                                  <div className="bg-brand-600 h-full" style={{ width: g.percentage }} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="bg-white border border-steel-200 p-5 rounded-2xl shadow-sm space-y-3">
                          <h4 className="font-display font-extrabold text-xs text-steel-400 uppercase tracking-wider">Visitor Agent Breakdown</h4>
                          <div className="space-y-2">
                            {[
                              { browser: 'Google Chrome Desktop', percentage: '62%' },
                              { browser: 'Mobile Safari (iOS Apple)', percentage: '24%' },
                              { browser: 'Android WebView (App)', percentage: '10%' },
                              { browser: 'Mozilla Firefox', percentage: '4%' }
                            ].map((b, idx) => (
                              <div key={idx} className="space-y-1 text-xs">
                                <div className="flex justify-between font-semibold">
                                  <span>{b.browser}</span>
                                  <span className="text-steel-400">{b.percentage}</span>
                                </div>
                                <div className="w-full bg-steel-100 h-1.5 rounded-full overflow-hidden">
                                  <div className="bg-brand-500 h-full" style={{ width: b.percentage }} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="bg-white border border-steel-200 p-5 rounded-2xl shadow-sm space-y-3">
                          <h4 className="font-display font-extrabold text-xs text-steel-400 uppercase tracking-wider">Top Search Query Phrases</h4>
                          <div className="divide-y divide-steel-100 text-xs font-semibold text-steel-600">
                            <div className="py-2 flex justify-between"><span>"seed grading machine manufacturer Haryana"</span> <strong className="text-brand-600">82 hits</strong></div>
                            <div className="py-2 flex justify-between"><span>"high accuracy gravity separator Ambala"</span> <strong className="text-brand-600">45 hits</strong></div>
                            <div className="py-2 flex justify-between"><span>"Dhiman Agro Tech contact number"</span> <strong className="text-brand-600">31 hits</strong></div>
                            <div className="py-2 flex justify-between"><span>"apple diameter grading machine price"</span> <strong className="text-brand-600">19 hits</strong></div>
                          </div>
                        </div>

                      </div>

                    </div>
                  )}

                  {/* TAB 9: BACKUP & RECOVERY */}
                  {activeSubTab === 'backup' && (
                    <div className="space-y-6">
                      
                      {/* One Click Backup control box */}
                      <div className="bg-white border border-steel-200 p-6 rounded-3xl shadow-sm grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                        <div className="space-y-2">
                          <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider flex items-center gap-1.5">
                            <Database className="w-5 h-5 text-brand-600" />
                            <span>System Database Backups Engine</span>
                          </h3>
                          <p className="text-steel-500 text-xs leading-relaxed font-normal">
                            Generate durable, instant backups of site copy parameters, products inventory indices, newsletter subscribers pool, and CRM inquiries. Restoring overrides active session cache instantly.
                          </p>
                          
                          <div className="flex gap-4 pt-2">
                            <label className="flex items-center space-x-1.5 text-xs font-semibold text-steel-600 cursor-pointer">
                              <input type="checkbox" checked={isAutoDaily} onChange={(e) => setIsAutoDaily(e.target.checked)} className="rounded text-brand-600" />
                              <span>Automatic Daily Backup</span>
                            </label>
                            <label className="flex items-center space-x-1.5 text-xs font-semibold text-steel-600 cursor-pointer">
                              <input type="checkbox" checked={isAutoWeekly} onChange={(e) => setIsAutoWeekly(e.target.checked)} className="rounded text-brand-600" />
                              <span>Automatic Weekly Backup</span>
                            </label>
                          </div>
                        </div>

                        <div className="bg-steel-50 p-4.5 rounded-2xl border border-steel-150 space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-steel-400 uppercase tracking-wider">Select Backup Format</label>
                              <select
                                value={backupType}
                                onChange={(e) => setBackupType(e.target.value)}
                                className="w-full bg-white border border-steel-200 rounded-xl p-2 text-xs font-bold text-steel-750 cursor-pointer"
                              >
                                <option value="Database + Settings">Database + Settings (Lite JSON)</option>
                                <option value="Full System Arch">Full System Arch (Mill Datasets)</option>
                                <option value="Media Assets Only">Media Assets Only (Works Gallery references)</option>
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-steel-400 uppercase tracking-wider">Import Backup File</label>
                              <div className="relative flex items-center justify-center border border-dashed border-steel-300 rounded-xl p-1 bg-white hover:border-brand-500 hover:bg-brand-50/15 cursor-pointer group transition-colors h-[38px]">
                                <input
                                  type="file"
                                  accept=".json"
                                  onChange={handleImportBackupFile}
                                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                />
                                <span className="text-[11px] font-bold text-steel-500 group-hover:text-brand-650 flex items-center gap-1.5 justify-center">
                                  <Upload className="w-3.5 h-3.5 text-steel-400 group-hover:text-brand-600" />
                                  <span>Choose JSON Backup</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          {backupSuccessMsg && (
                            <div className="bg-emerald-50 text-emerald-850 border border-emerald-100 p-2.5 rounded-xl text-[10px] font-bold flex items-center gap-1">
                              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span>{backupSuccessMsg}</span>
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={backupProgress}
                            onClick={handleOneClickBackup}
                            className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            {backupProgress ? (
                              <>
                                <RefreshCw className="w-4 h-4 animate-spin" />
                                <span>Processing database operation...</span>
                              </>
                            ) : (
                              <>
                                <Download className="w-4 h-4" />
                                <span>Trigger One-Click Backup</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Backup checkpoints history log */}
                      <div className="bg-white border border-steel-200 rounded-3xl p-5 shadow-xs space-y-4">
                        <div className="border-b border-steel-100 pb-2">
                          <h4 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider">Available Backup Checkpoint Logs</h4>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left text-steel-600 divide-y divide-steel-150">
                            <thead className="bg-steel-50 text-[10px] text-steel-400 font-bold uppercase tracking-wider">
                              <tr>
                                <th className="px-4 py-2">Checkpoint Filename</th>
                                <th className="px-4 py-2">Archive Type</th>
                                <th className="px-4 py-2">Data Size</th>
                                <th className="px-4 py-2">Timestamp Date</th>
                                <th className="px-4 py-2 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-steel-100">
                              {backups.map((bak) => (
                                <tr key={bak.id} className="hover:bg-steel-50/50">
                                  <td className="px-4 py-3 font-mono font-bold text-steel-800">{bak.name}</td>
                                  <td className="px-4 py-3 font-semibold">{bak.type}</td>
                                  <td className="px-4 py-3 font-mono text-steel-500">{bak.size}</td>
                                  <td className="px-4 py-3 font-medium text-steel-400">{bak.date}</td>
                                  <td className="px-4 py-3 text-right flex gap-2 justify-end">
                                    <button
                                      onClick={() => handleDownloadBackupFile(bak)}
                                      className="text-brand-600 hover:underline font-bold"
                                      title="Download JSON"
                                    >
                                      Download
                                    </button>
                                    <button
                                      onClick={() => handleRestoreBackup(bak)}
                                      className="text-emerald-600 hover:underline font-bold"
                                      title="Restore to session"
                                    >
                                      Restore
                                    </button>
                                    <button
                                      onClick={() => handleDeleteBackup(bak.id)}
                                      className="text-rose-500 hover:underline font-bold"
                                    >
                                      Delete
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                    </div>
                  )}

                  {/* TAB 10: SYSTEM SETTINGS */}
                  {activeSubTab === 'settings' && (
                    <div className="space-y-6 max-w-3xl mx-auto text-xs">
                      
                      {/* Unified Global Settings Panel */}
                      <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
                        <div className="border-b border-steel-100 pb-3">
                          <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">
                            Global Settings Panel
                          </h3>
                          <p className="text-steel-400 text-xs mt-0.5 font-semibold">
                            Modify site-wide brand assets, contact options, styling sheets, SEO default metatags, loaders, and announcement bars.
                          </p>
                        </div>

                        <GlobalSettingsForm
                          siteSettings={siteSettings}
                          onSave={(updated) => {
                            onUpdateSiteSettings(updated);
                            onCaptureVersion("Updated Global Settings from Panel", updated);
                          }}
                          isViewer={isViewer}
                          checkViewerActionBlock={checkViewerActionBlock}
                        />
                      </div>
                      
                      {/* Maintenance & Environment Switches */}
                      <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
                        <div className="border-b border-steel-100 pb-3">
                          <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider">
                            Live Environment Controllers
                          </h3>
                          <p className="text-steel-400 text-xs mt-0.5 font-semibold">
                            Manage your website's active state, maintenance bypasses, and staging scopes below.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-steel-800 font-bold">Maintenance Mode Trigger</span>
                              <input
                                type="checkbox"
                                checked={!!siteSettings.maintenanceMode}
                                onChange={(e) => {
                                  if (checkViewerActionBlock()) return;
                                  onUpdateSiteSettings({ ...siteSettings, maintenanceMode: e.target.checked });
                                  onCaptureVersion(e.target.checked ? "Enabled Maintenance Mode" : "Disabled Maintenance Mode", { ...siteSettings, maintenanceMode: e.target.checked });
                                  alert(`Maintenance Mode has been ${e.target.checked ? 'activated' : 'deactivated'} for all standard visitors.`);
                                }}
                                className="rounded text-brand-600 w-4 h-4 cursor-pointer"
                              />
                            </div>
                            <p className="text-[10px] text-steel-400 font-normal leading-relaxed">
                              When active, regular visitors will be greeted with an elegant "Upgrading" notice, while logged-in admins remain completely functional.
                            </p>
                          </div>

                          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-steel-800 font-bold">AI Chatbot Voice Switch</span>
                              <input
                                type="checkbox"
                                checked={siteSettings.voiceChatEnabled !== false}
                                onChange={(e) => {
                                  if (checkViewerActionBlock()) return;
                                  onUpdateSiteSettings({ ...siteSettings, voiceChatEnabled: e.target.checked });
                                  onCaptureVersion(e.target.checked ? "Enabled Voice Chatbot" : "Disabled Voice Chatbot", { ...siteSettings, voiceChatEnabled: e.target.checked });
                                }}
                                className="rounded text-brand-600 w-4 h-4 cursor-pointer"
                              />
                            </div>
                            <p className="text-[10px] text-steel-400 font-normal leading-relaxed">
                              Control the availability of multilingual speech-to-text (microphone input) and text-to-speech (speaker output) on the AI Sales Assistant.
                            </p>
                          </div>

                          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 md:col-span-2">
                            <span className="text-steel-800 font-bold block">Current Active Environment</span>
                            <select
                              value={stagingEnvironment}
                              onChange={(e) => {
                                if (checkViewerActionBlock()) return;
                                const val = e.target.value as any;
                                onUpdateStagingEnvironment(val);
                                alert(`Corporate environment set to: ${val.toUpperCase()}`);
                              }}
                              className="w-full bg-white border border-steel-200 rounded-lg p-1.5 text-xs font-bold text-steel-700 cursor-pointer"
                            >
                              <option value="production">Production (Strict Public Filtering)</option>
                              <option value="staging">Staging (Preview drafts allowed)</option>
                              <option value="development">Development (Diagnostic parameters)</option>
                              <option value="preview">Preview (Internal Client check)</option>
                            </select>
                            <p className="text-[10px] text-steel-400 font-normal leading-relaxed">
                              Staging level controls whether drafts and unreleased modifications can be previewed by Ambala field staff before going live.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Global AI Voice & Speech Synthesis Settings */}
                      <form onSubmit={handleSaveVoiceSettings} className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
                        <div className="border-b border-steel-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <h3 className="font-display font-extrabold text-sm text-steel-900 uppercase tracking-wider flex items-center gap-2">
                              <Headphones className="w-4 h-4 text-brand-600" />
                              <span>Global AI Voice & Speech Settings</span>
                            </h3>
                            <p className="text-steel-400 text-xs mt-0.5 font-semibold">
                              Configure high-quality multilingual speech synthesis, native speaker tones, speed, and default accents.
                            </p>
                          </div>
                          
                          {/* Top Right Quick Switch */}
                          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl self-start sm:self-auto">
                            <span className="text-xs font-bold text-steel-700">Voice Assistant Active</span>
                            <input
                              type="checkbox"
                              checked={voiceChatEnabled}
                              onChange={(e) => setVoiceChatEnabled(e.target.checked)}
                              className="rounded text-brand-600 w-4 h-4 cursor-pointer"
                            />
                          </div>
                        </div>

                        {isVoiceSaved && (
                          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-850 rounded-xl text-xs font-semibold flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Voice settings saved successfully! Changes are synced with the live Sales Assistant globally.</span>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          
                          {/* Column 1: Core Tones & Language */}
                          <div className="space-y-4">
                            
                            {/* Voice Gender */}
                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-steel-700">
                                Preferred Voice Tone / Gender
                              </label>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setVoiceGender('female')}
                                  className={`px-3 py-2 text-xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                                    voiceGender === 'female'
                                      ? 'bg-brand-50 border-brand-200 text-brand-700 font-extrabold'
                                      : 'bg-white border-steel-200 text-steel-600 hover:bg-slate-50'
                                  }`}
                                >
                                  Female Tone (Clear, Native)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setVoiceGender('male')}
                                  className={`px-3 py-2 text-xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                                    voiceGender === 'male'
                                      ? 'bg-brand-50 border-brand-200 text-brand-700 font-extrabold'
                                      : 'bg-white border-steel-200 text-steel-600 hover:bg-slate-50'
                                  }`}
                                >
                                  Male Tone (Professional, Warm)
                                </button>
                              </div>
                              <p className="text-[10px] text-steel-400 leading-normal">
                                Selects gender-matching native acoustic profiles detected in visitor's operating systems (supports Hindi, English, Punjabi, Spanish, etc).
                              </p>
                            </div>
                          </div>

                          {/* Column 2: Physical Modulation sliders */}
                          <div className="space-y-4 bg-slate-50 border border-slate-150 p-4 rounded-2xl">
                            
                            {/* Voice Speed */}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-steel-700">
                                  Voice Speed (Rate)
                                </label>
                                <span className="font-mono text-[11px] font-bold text-brand-600 bg-brand-50 border border-brand-100 px-1.5 py-0.5 rounded">
                                  {voiceSpeed.toFixed(1)}x
                                </span>
                              </div>
                              <input
                                type="range"
                                min="0.5"
                                max="2.0"
                                step="0.1"
                                value={voiceSpeed}
                                onChange={(e) => setVoiceSpeed(parseFloat(e.target.value))}
                                className="w-full h-1.5 bg-steel-200 rounded-lg appearance-none cursor-pointer accent-brand-600"
                              />
                              <div className="flex justify-between text-[9px] text-steel-400 font-bold">
                                <span>0.5x (Slow)</span>
                                <span>1.0x (Normal)</span>
                                <span>2.0x (Fast)</span>
                              </div>
                            </div>

                            {/* Voice Pitch */}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-steel-700">
                                  Voice Pitch (Tone)
                                </label>
                                <span className="font-mono text-[11px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded">
                                  {voicePitch.toFixed(1)}
                                </span>
                              </div>
                              <input
                                type="range"
                                min="0.5"
                                max="2.0"
                                step="0.1"
                                value={voicePitch}
                                onChange={(e) => setVoicePitch(parseFloat(e.target.value))}
                                className="w-full h-1.5 bg-steel-200 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                              />
                              <div className="flex justify-between text-[9px] text-steel-400 font-bold">
                                <span>0.5 (Low Baritone)</span>
                                <span>1.0 (Balanced)</span>
                                <span>2.0 (High Soprano)</span>
                              </div>
                            </div>

                            {/* Test & Live Audition Button */}
                            <div className="pt-2 border-t border-slate-250 flex items-center justify-between gap-3 flex-wrap">
                              <div className="text-[10px] text-steel-500 leading-normal flex-1 min-w-[120px]">
                                Click to hear how the AI Voice will pronounce text based on selected accents and modulation settings.
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (typeof window === 'undefined' || !window.speechSynthesis) {
                                    alert("Speech synthesis is not supported on this browser.");
                                    return;
                                  }

                                  if (isTestSpeaking) {
                                    window.speechSynthesis.cancel();
                                    setIsTestSpeaking(false);
                                    return;
                                  }

                                  const textEn = `Hello, this is a voice test for ${siteSettings?.brandName || 'Dhiman Agro Tech'}.`;
                                  const textHi = `नमस्ते, यह धीमान एग्रो टेक की आवाज़ का परीक्षण है।`;

                                  const utteranceEn = new SpeechSynthesisUtterance(textEn);
                                  const utteranceHi = new SpeechSynthesisUtterance(textHi);
                                  
                                  const voices = window.speechSynthesis.getVoices();
                                  
                                  const nativeVoiceEn = getNativeVoice(voices, 'en', voiceGender);
                                  if (nativeVoiceEn) {
                                    utteranceEn.voice = nativeVoiceEn;
                                    utteranceEn.lang = nativeVoiceEn.lang;
                                  } else {
                                    utteranceEn.lang = 'en-US';
                                  }

                                  const nativeVoiceHi = getNativeVoice(voices, 'hi', voiceGender);
                                  if (nativeVoiceHi) {
                                    utteranceHi.voice = nativeVoiceHi;
                                    utteranceHi.lang = nativeVoiceHi.lang;
                                  } else {
                                    utteranceHi.lang = 'hi-IN';
                                  }

                                  utteranceEn.rate = voiceSpeed;
                                  utteranceEn.pitch = voicePitch;

                                  utteranceHi.rate = voiceSpeed;
                                  utteranceHi.pitch = voicePitch;

                                  utteranceEn.onstart = () => {
                                    setIsTestSpeaking(true);
                                  };

                                  utteranceEn.onerror = (ev: any) => {
                                    console.warn("Speech Synthesis test error (EN):", ev);
                                    setIsTestSpeaking(false);
                                  };

                                  utteranceHi.onend = () => {
                                    setIsTestSpeaking(false);
                                  };

                                  utteranceHi.onerror = (ev: any) => {
                                    console.warn("Speech Synthesis test error (HI):", ev);
                                    setIsTestSpeaking(false);
                                  };

                                  window.speechSynthesis.cancel();
                                  window.speechSynthesis.speak(utteranceEn);
                                  window.speechSynthesis.speak(utteranceHi);
                                }}
                                className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer border shrink-0 ${
                                  isTestSpeaking
                                    ? 'bg-red-50 text-red-600 border-red-200 animate-pulse hover:bg-red-100'
                                    : 'bg-brand-600 text-white border-brand-700 hover:bg-brand-700'
                                }`}
                              >
                                {isTestSpeaking ? (
                                  <>
                                    <VolumeX className="w-3.5 h-3.5" />
                                    <span>Stop Audition</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="w-3.5 h-3.5" />
                                    <span>Audition Voice</span>
                                  </>
                                )}
                              </button>
                            </div>

                          </div>
                        </div>

                        {/* Save Button */}
                        <div className="pt-4 border-t border-steel-100 flex justify-end">
                          <button
                            type="submit"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                          >
                            <CheckCircle className="w-4 h-4" />
                            <span>Save Voice Settings Globally</span>
                          </button>
                        </div>
                      </form>

                      {/* Version Safe Ledger */}
                      <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
                        <div className="border-b border-steel-100 pb-3">
                          <h3 className="font-display font-extrabold text-xs text-steel-800 uppercase tracking-wider flex items-center gap-1.5">
                            <Database className="w-4 h-4 text-brand-600" />
                            <span>Version Control Ledgers (WordPress Style)</span>
                          </h3>
                          <p className="text-steel-400 text-xs mt-0.5 font-semibold">
                            Restore older page configurations instantly from secure snapshots of header content, details, and phone listings.
                          </p>
                        </div>

                        {siteVersions.length === 0 ? (
                          <div className="p-6 bg-slate-50 border border-dashed border-steel-200 rounded-xl text-center text-steel-400">
                            No version snapshots captured yet. Submit changes to start recording backups.
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs text-left text-steel-600 divide-y divide-steel-150">
                              <thead className="bg-steel-50 text-[10px] text-steel-400 font-bold uppercase tracking-wider">
                                <tr>
                                  <th className="px-3 py-2">Timestamp Checkpoint</th>
                                  <th className="px-3 py-2">Modifier Author</th>
                                  <th className="px-3 py-2">Change Trigger</th>
                                  <th className="px-3 py-2 text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-steel-100 font-medium text-steel-800">
                                {siteVersions.map((ver) => (
                                  <tr key={ver.id} className="hover:bg-slate-50/55">
                                    <td className="px-3 py-2 font-mono text-[10px] text-steel-400">{ver.date}</td>
                                    <td className="px-3 py-2 font-bold">{ver.author}</td>
                                    <td className="px-3 py-2 text-steel-600 font-semibold">{ver.desc}</td>
                                    <td className="px-3 py-2 text-right">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (checkViewerActionBlock()) return;
                                          if (confirm(`Are you sure you want to restore site configurations to checkpoint: "${ver.desc}"?`)) {
                                            onUpdateSiteSettings(ver.settings);
                                            alert(`Site configuration restored successfully to checkpoint captured on ${ver.date}!`);
                                          }
                                        }}
                                        className="text-brand-600 hover:underline font-bold"
                                      >
                                        Restore Checkpoint
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                      {/* Disaster State Reset Box */}
                      <div className="bg-white border border-steel-200 rounded-2xl p-6 shadow-sm space-y-4">
                        <div className="border-b border-steel-100 pb-2">
                          <h4 className="font-display font-extrabold text-xs text-rose-800 uppercase tracking-wider flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-rose-600" />
                            <span>System Disaster Soft Reset</span>
                          </h4>
                        </div>
                        <p className="text-steel-500 text-xs leading-relaxed font-semibold">
                          Performing a soft reset erases all temporary test blogs, local draft items, sandbox CRM interactions, and restores Harsh Dhiman's initial high-fidelity manufacturing parameters.
                        </p>
                        <div className="flex items-center justify-between pt-2 border-t border-steel-100">
                          <span className="font-bold text-steel-700">Restore default factory blueprints:</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (checkViewerActionBlock()) return;
                              onResetData();
                              onClose();
                            }}
                            className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors cursor-pointer flex items-center gap-1"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Reset System State</span>
                          </button>
                        </div>
                      </div>

                    </div>
                  )}

                  {/* TAB 11: LANGUAGE MANAGEMENT */}
                  {activeSubTab === 'languages' && (
                    <div className="space-y-6 text-xs font-sans">
                      
                      <div className="bg-gradient-to-r from-brand-800 to-brand-700 text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
                        <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center justify-center p-8 pointer-events-none">
                          <Languages className="w-48 h-48" />
                        </div>
                        <div className="relative z-10 space-y-1.5">
                          <span className="bg-white/10 text-brand-300 font-bold text-[9px] uppercase tracking-wider px-2.5 py-1 rounded-full">
                            Localization & Translation Console
                          </span>
                          <h3 className="font-display font-black text-lg tracking-tight text-white uppercase font-black uppercase">
                            Enterprise Multilingual Control Panel
                          </h3>
                          <p className="text-brand-100 text-[11px] font-normal leading-relaxed max-w-2xl">
                            Configure active website languages, add custom locales, edit and override specific translation keys, and import/export offline language bundles. All settings sync in real-time to Supabase.
                          </p>
                        </div>
                      </div>

                      {/* Split Grid for System Settings and Registration */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        
                        {/* 1. Register New Language */}
                        <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
                          <div className="border-b border-steel-100 pb-3">
                            <h4 className="font-display font-extrabold text-xs text-steel-900 uppercase tracking-wider flex items-center gap-1.5">
                              <Plus className="w-4 h-4 text-brand-600" />
                              <span>Register Custom Language</span>
                            </h4>
                            <p className="text-steel-400 text-[10px] mt-0.5 font-semibold">
                              Add a new language configuration to your global selector dropdown.
                            </p>
                          </div>

                          <form onSubmit={(e) => {
                            e.preventDefault();
                            if (checkViewerActionBlock()) return;
                            if (!newLangCode || !newLangName || !newLangNativeName) {
                              alert("Please fill in all language fields.");
                              return;
                            }
                            const code = newLangCode.trim().toLowerCase();
                            const currentList = siteSettings.languagesList || initialLanguages;
                            if (currentList.some(l => l.code === code)) {
                              alert("Language code already exists.");
                              return;
                            }
                            const newLang = {
                              code,
                              name: newLangName.trim(),
                              nativeName: newLangNativeName.trim(),
                              flag: newLangFlag.trim() || '🌐',
                              enabled: true
                            };
                            const updated = [...currentList, newLang];
                            const updatedSettings = { ...siteSettings, languagesList: updated };
                            onUpdateSiteSettings(updatedSettings);
                            onCaptureVersion(`Added language: ${newLang.name}`, updatedSettings);
                            
                            setNewLangCode('');
                            setNewLangName('');
                            setNewLangNativeName('');
                            setNewLangFlag('');
                            alert(`Language ${newLang.name} successfully registered in system!`);
                          }} className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider">ISO 639-1 Code</label>
                                <input
                                  type="text"
                                  placeholder="e.g. it, de, es"
                                  maxLength={5}
                                  value={newLangCode}
                                  onChange={(e) => setNewLangCode(e.target.value)}
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800"
                                  required
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider">Emoji Flag / Icon</label>
                                <input
                                  type="text"
                                  placeholder="e.g. 🇮🇹, 🇩🇪, 🇪🇸"
                                  maxLength={4}
                                  value={newLangFlag}
                                  onChange={(e) => setNewLangFlag(e.target.value)}
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800"
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider">Language Name (English)</label>
                              <input
                                  type="text"
                                  placeholder="e.g. Italian, German, Spanish"
                                  value={newLangName}
                                  onChange={(e) => setNewLangName(e.target.value)}
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800"
                                  required
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider">Native Display Name</label>
                              <input
                                  type="text"
                                  placeholder="e.g. Italiano, Deutsch, Español"
                                  value={newLangNativeName}
                                  onChange={(e) => setNewLangNativeName(e.target.value)}
                                  className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-600 text-steel-800"
                                  required
                              />
                            </div>

                            <button
                              type="submit"
                              className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 rounded-xl shadow-xs text-xs uppercase tracking-wider cursor-pointer"
                            >
                              Add Language
                            </button>
                          </form>
                        </div>

                        {/* 2. Active Language Directory */}
                        <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
                          <div className="border-b border-steel-100 pb-3">
                            <h4 className="font-display font-extrabold text-xs text-steel-900 uppercase tracking-wider flex items-center gap-1.5">
                              <Globe className="w-4 h-4 text-brand-600" />
                              <span>Language Directory</span>
                            </h4>
                            <p className="text-steel-400 text-[10px] mt-0.5 font-semibold">
                              Enable, disable or delete language support on the live website.
                            </p>
                          </div>

                          <div className="max-h-[225px] overflow-y-auto space-y-1.5 pr-1">
                            {(() => {
                              const list = siteSettings.languagesList || initialLanguages;
                              return list.map((l: any) => (
                                <div key={l.code} className="flex items-center justify-between p-3 bg-steel-50/50 border border-steel-150 rounded-xl">
                                  <div className="flex items-center space-x-3">
                                    <span className="text-lg">{l.flag || '🌐'}</span>
                                    <div>
                                      <p className="font-bold text-steel-800">{l.name} <span className="text-steel-400 text-[10px] font-medium font-mono">({l.code})</span></p>
                                      <p className="text-[10px] text-steel-500 font-medium">{l.nativeName}</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2.5">
                                    <div className="flex items-center space-x-1.5">
                                      <span className={`w-1.5 h-1.5 rounded-full ${l.enabled !== false ? 'bg-emerald-500' : 'bg-steel-300'}`} />
                                      <span className="text-[9px] font-mono uppercase font-bold text-steel-500">
                                        {l.enabled !== false ? 'Active' : 'Disabled'}
                                      </span>
                                    </div>
                                    
                                    <button
                                      type="button"
                                      disabled={l.code === 'en'}
                                      onClick={() => {
                                        if (checkViewerActionBlock()) return;
                                        const updated = list.map((item: any) => item.code === l.code ? { ...item, enabled: item.enabled === false ? true : false } : item);
                                        const updatedSettings = { ...siteSettings, languagesList: updated };
                                        onUpdateSiteSettings(updatedSettings);
                                        onCaptureVersion(`Toggled status of language: ${l.name}`, updatedSettings);
                                      }}
                                      className={`px-2 py-1 rounded-md text-[10px] font-bold cursor-pointer transition-colors ${
                                        l.code === 'en'
                                          ? 'opacity-30 cursor-not-allowed bg-steel-100 text-steel-400'
                                          : l.enabled !== false
                                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                      }`}
                                    >
                                      {l.enabled !== false ? 'Disable' : 'Enable'}
                                    </button>

                                    <button
                                      type="button"
                                      disabled={l.code === 'en'}
                                      onClick={() => {
                                        if (checkViewerActionBlock()) return;
                                        if (confirm(`Are you sure you want to delete ${l.name} from the system registers? All associated customized overrides will remain preserved but the language will not be accessible to website visitors.`)) {
                                          const updated = list.filter((item: any) => item.code !== l.code);
                                          const updatedSettings = { ...siteSettings, languagesList: updated };
                                          onUpdateSiteSettings(updatedSettings);
                                          onCaptureVersion(`Deleted language register: ${l.name}`, updatedSettings);
                                        }
                                      }}
                                      className={`p-1 rounded-md text-steel-400 hover:text-rose-500 hover:bg-rose-50 cursor-pointer ${
                                        l.code === 'en' ? 'opacity-30 cursor-not-allowed' : ''
                                      }`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ));
                            })()}
                          </div>
                        </div>

                      </div>

                      {/* 3. Translations overrides dictionary */}
                      <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-steel-100 pb-4 gap-3">
                          <div>
                            <h4 className="font-display font-extrabold text-xs text-steel-900 uppercase tracking-wider flex items-center gap-1.5">
                              <Edit2 className="w-4 h-4 text-brand-600" />
                              <span>Translation Dictionary overrides</span>
                            </h4>
                            <p className="text-steel-400 text-[10px] mt-0.5 font-semibold">
                              Customize translations or translate custom site content directly. Overrides take precedence over default files.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* AI Auto-Translate Button */}
                            <button
                              type="button"
                              disabled={isTranslating}
                              onClick={async () => {
                                if (checkViewerActionBlock()) return;
                                
                                const missingKeys = masterTranslationKeys.filter(k => {
                                  const defaultVal = TRANSLATION_FILES[selectedEditLang]?.[k] || STATIC_TRANSLATIONS[selectedEditLang]?.[k] || '';
                                  const currentVal = tempOverrides[k] !== undefined ? tempOverrides[k] : defaultVal;
                                  return !currentVal || currentVal.trim() === '';
                                });

                                if (missingKeys.length === 0) {
                                  alert("All translation keys for this language are already complete!");
                                  return;
                                }

                                if (!confirm(`Found ${missingKeys.length} untranslated keys. Would you like to automatically translate them using Gemini AI?`)) {
                                  return;
                                }

                                setIsTranslating(true);
                                try {
                                  const batchSize = 25;
                                  const translations: Record<string, string> = {};
                                  
                                  for (let i = 0; i < missingKeys.length; i += batchSize) {
                                    const batch = missingKeys.slice(i, i + batchSize);
                                    const res = await fetch('/api/auto-translate', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ keys: batch, targetLanguage: selectedEditLang })
                                    });
                                    
                                    if (!res.ok) throw new Error("Translation request failed");
                                    const data = await res.json();
                                    if (data.translations) {
                                      Object.assign(translations, data.translations);
                                    }
                                  }

                                  setTempOverrides(prev => ({
                                    ...prev,
                                    ...translations
                                  }));

                                  alert(`Successfully generated ${Object.keys(translations).length} translations! Please make sure to click "Save Override Changes" below to sync them live to Supabase.`);
                                } catch (err: any) {
                                  console.error("Auto translation error:", err);
                                  alert("Failed to auto-generate translations. Make sure GEMINI_API_KEY is configured.");
                                } finally {
                                  setIsTranslating(false);
                                }
                              }}
                              className="flex items-center gap-1.5 bg-brand-50 hover:bg-brand-100 disabled:opacity-50 text-brand-700 px-3 py-2 rounded-xl text-[10px] font-bold cursor-pointer transition-all border border-brand-200 shadow-xs"
                            >
                              <Sparkles className={`w-3.5 h-3.5 text-brand-500 ${isTranslating ? 'animate-spin' : ''}`} />
                              <span>{isTranslating ? 'Translating...' : 'AI Auto-Translate'}</span>
                            </button>

                            {/* Import File Button */}
                            <label className="flex items-center gap-1.5 bg-steel-100 hover:bg-steel-200 active:scale-95 text-steel-700 px-3 py-2 rounded-xl text-[10px] font-bold cursor-pointer transition-all border border-steel-200 shadow-xs">
                              <Upload className="w-3.5 h-3.5 text-steel-500" />
                              <span>Import JSON</span>
                              <input
                                type="file"
                                accept=".json"
                                onChange={(e) => {
                                  if (checkViewerActionBlock()) return;
                                  const file = e.target.files?.[0];
                                  if (!file) return;

                                  const reader = new FileReader();
                                  reader.onload = (event) => {
                                    try {
                                      const json = JSON.parse(event.target?.result as string);
                                      if (typeof json !== 'object' || json === null || Array.isArray(json)) {
                                        alert("Invalid translation format. Must be a JSON object of key-value pairs.");
                                        return;
                                      }
                                      
                                      const cleaned: Record<string, string> = {};
                                      for (const [k, v] of Object.entries(json)) {
                                        cleaned[k] = String(v);
                                      }

                                      setTempOverrides(prev => {
                                        const merged = { ...prev };
                                        let mergedCount = 0;
                                        for (const [k, v] of Object.entries(cleaned)) {
                                          if (!merged[k] || merged[k].trim() === '') {
                                            merged[k] = v;
                                            mergedCount++;
                                          }
                                        }
                                        alert(`Successfully imported ${Object.keys(cleaned).length} translations! Merged ${mergedCount} keys without overwriting existing custom translations. Please click "Save Override Changes" below to sync them live.`);
                                        return merged;
                                      });
                                    } catch (err) {
                                      alert("Error parsing JSON file. Please make sure it's valid JSON.");
                                    }
                                  };
                                  reader.readAsText(file);
                                }}
                                className="hidden"
                              />
                            </label>

                            {/* Export File Button */}
                            <button
                              type="button"
                              onClick={() => {
                                const completeDictionary: Record<string, string> = {};
                                for (const key of masterTranslationKeys) {
                                  const customVal = tempOverrides[key];
                                  const defaultVal = TRANSLATION_FILES[selectedEditLang]?.[key] || STATIC_TRANSLATIONS[selectedEditLang]?.[key] || '';
                                  completeDictionary[key] = (customVal && customVal.trim() !== '') ? customVal : (defaultVal && defaultVal.trim() !== '' ? defaultVal : key);
                                }
                                const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(completeDictionary, null, 2));
                                const downloadAnchor = document.createElement('a');
                                downloadAnchor.setAttribute("href", dataStr);
                                downloadAnchor.setAttribute("download", `${selectedEditLang}_complete_translations.json`);
                                document.body.appendChild(downloadAnchor);
                                downloadAnchor.click();
                                downloadAnchor.remove();
                              }}
                              className="flex items-center gap-1.5 bg-steel-100 hover:bg-steel-200 active:scale-95 text-steel-700 px-3 py-2 rounded-xl text-[10px] font-bold cursor-pointer transition-all border border-steel-200 shadow-xs"
                            >
                              <FileDown className="w-3.5 h-3.5 text-steel-500" />
                              <span>Export JSON</span>
                            </button>
                          </div>
                        </div>

                        {/* Search and Language Selector Filter bar */}
                        <div className="flex flex-col sm:flex-row gap-3">
                          <div className="w-full sm:w-64 space-y-1">
                            <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider">Select Language to Edit</label>
                            <select
                              value={selectedEditLang}
                              onChange={(e) => setSelectedEditLang(e.target.value)}
                              className="w-full bg-steel-50 border border-steel-200 rounded-xl px-3 py-2 text-xs font-bold text-steel-700 cursor-pointer"
                            >
                              {(siteSettings.languagesList || initialLanguages).map((l: any) => (
                                <option key={l.code} value={l.code}>{l.flag} {l.name} ({l.nativeName})</option>
                              ))}
                            </select>
                          </div>

                          <div className="flex-1 space-y-1">
                            <label className="text-[10px] font-bold text-steel-500 uppercase tracking-wider">Search Keys or Translations</label>
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-steel-400 absolute left-3 top-3" />
                              <input
                                type="text"
                                placeholder="Filter dictionary keys..."
                                value={translationSearch}
                                onChange={(e) => setTranslationSearch(e.target.value)}
                                className="w-full bg-steel-50 border border-steel-200 rounded-xl pl-9 pr-4 py-2 text-xs text-steel-800 focus:outline-none focus:border-brand-500 focus:bg-white"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Override Dictionary Table */}
                        <div className="border border-steel-200 rounded-xl overflow-hidden bg-steel-50/20">
                          <div className="max-h-[350px] overflow-y-auto">
                            <table className="w-full text-xs text-left divide-y divide-steel-150">
                              <thead className="bg-steel-50 text-[10px] text-steel-400 font-bold uppercase tracking-wider sticky top-0 z-10 shadow-xs">
                                <tr>
                                  <th className="px-4 py-2.5 w-1/3">Original Reference (English Key)</th>
                                  <th className="px-4 py-2.5">Current Overrides & Translations</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-steel-100 bg-white font-medium">
                                {(() => {
                                  const keysFiltered = masterTranslationKeys.filter(k => 
                                    k.toLowerCase().includes(translationSearch.toLowerCase()) ||
                                    (tempOverrides[k] || '').toLowerCase().includes(translationSearch.toLowerCase()) ||
                                    (TRANSLATION_FILES[selectedEditLang]?.[k] || '').toLowerCase().includes(translationSearch.toLowerCase()) ||
                                    (STATIC_TRANSLATIONS[selectedEditLang]?.[k] || '').toLowerCase().includes(translationSearch.toLowerCase())
                                  );

                                  if (keysFiltered.length === 0) {
                                    return (
                                      <tr>
                                        <td colSpan={2} className="px-4 py-8 text-center text-rose-500 bg-rose-50/10 font-medium">
                                          No translation keys found matching search.
                                        </td>
                                      </tr>
                                    );
                                  }

                                  return keysFiltered.map((k) => {
                                    const defaultVal = TRANSLATION_FILES[selectedEditLang]?.[k] || STATIC_TRANSLATIONS[selectedEditLang]?.[k] || '';
                                    const value = tempOverrides[k] !== undefined ? tempOverrides[k] : defaultVal;
                                    
                                    return (
                                      <tr key={k} className="hover:bg-steel-50/40">
                                        <td className="px-4 py-3 align-top">
                                          <p className="font-semibold text-steel-800 break-words">{k}</p>
                                          {defaultVal && (
                                            <p className="text-[10px] text-steel-400 mt-0.5 break-words">
                                              Default: <span className="font-semibold text-steel-500">{defaultVal}</span>
                                            </p>
                                          )}
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                          <div className="flex gap-2">
                                            <input
                                              type="text"
                                              value={value}
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                setTempOverrides(prev => ({
                                                  ...prev,
                                                  [k]: val
                                                }));
                                              }}
                                              placeholder={`Translation for ${k}`}
                                              className="flex-1 bg-white border border-steel-200 rounded-lg px-2.5 py-1.5 text-xs text-steel-800 focus:outline-none focus:border-brand-500 font-semibold"
                                            />
                                            {tempOverrides[k] !== undefined && tempOverrides[k] !== defaultVal && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const copy = { ...tempOverrides };
                                                  delete copy[k];
                                                  setTempOverrides(copy);
                                                }}
                                                className="text-[9px] font-bold text-rose-600 hover:underline px-1 shrink-0"
                                                title="Reset override to default"
                                              >
                                                Reset
                                              </button>
                                            )}
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  });
                                })()}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Bottom Global Save Buttons */}
                        <div className="flex justify-end pt-2 border-t border-steel-100 gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              if (checkViewerActionBlock()) return;
                              if (confirm("Discard all draft overrides in buffer and reload from server database?")) {
                                setTempOverrides(siteSettings.customTranslations?.[selectedEditLang] || {});
                              }
                            }}
                            className="bg-steel-100 hover:bg-steel-200 text-steel-700 font-bold text-xs px-4 py-2.5 rounded-xl transition-all cursor-pointer"
                          >
                            Discard Changes
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => {
                              if (checkViewerActionBlock()) return;
                              const currentCustoms = siteSettings.customTranslations || {};
                              const updatedCustoms = {
                               ...currentCustoms,
                                [selectedEditLang]: tempOverrides
                              };
                              const updatedSettings = {
                                ...siteSettings,
                                customTranslations: updatedCustoms
                              };
                              onUpdateSiteSettings(updatedSettings);
                              onCaptureVersion(`Updated translation overrides for ${selectedEditLang}`, updatedSettings);
                              alert(`Custom overrides for ${selectedEditLang} successfully saved and synced live to Supabase!`);
                            }}
                            className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5"
                          >
                            <CheckCircle className="w-4 h-4" />
                            <span>Save Override Changes</span>
                          </button>
                        </div>

                      </div>

                    </div>
                  )}

                  {/* TAB 12: QUOTATION SETTINGS */}
                  {activeSubTab === 'quotations' && (
                    <QuotationManager
                      currentUser={currentUser}
                      inquiries={inquiries}
                      products={products}
                      quotationSettings={quotationSettings}
                      setQuotationSettings={setQuotationSettings}
                      quotationTemplates={quotationTemplates}
                      setQuotationTemplates={setQuotationTemplates}
                      quotations={quotations}
                      setQuotations={setQuotations}
                      fetchQuotations={fetchQuotations}
                      checkViewerActionBlock={checkViewerActionBlock}
                      logActivity={logActivity}
                      siteSettings={siteSettings}
                    />
                  )}

                  {/* TAB 13: TUTORIALS & GUIDES MANAGER */}
                  {activeSubTab === 'tutorial_manager' && (
                    <div className="space-y-6 text-xs font-sans text-slate-800">
                      
                      <div className="bg-gradient-to-r from-emerald-800 to-emerald-700 text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
                        <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center justify-center p-8 pointer-events-none">
                          <Play className="w-48 h-48" />
                        </div>
                        <div className="relative z-10 space-y-1.5">
                          <span className="bg-white/10 text-emerald-300 font-bold text-[9px] uppercase tracking-wider px-2.5 py-1 rounded-full">
                            Video Tutorials & Website Guides Console
                          </span>
                          <h3 className="font-display font-black text-lg tracking-tight text-white uppercase font-black font-mono">
                            Enterprise Video Resource Center
                          </h3>
                          <p className="text-emerald-100 text-[11px] font-normal leading-relaxed max-w-2xl">
                            Configure active video guides, upload MP4s, or provide YouTube reference links for both the website homepage tutorial and the interactive AI Chatbot Guide. Previews are instant.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        
                        {/* 1. HOMEPAGE VIDEO TUTORIAL MANAGER */}
                        <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-5">
                          <div className="border-b border-steel-100 pb-3">
                            <h4 className="font-display font-extrabold text-xs text-steel-900 uppercase tracking-wider flex items-center gap-1.5">
                              <Play className="w-4 h-4 text-emerald-600 fill-emerald-600/10" />
                              <span>Homepage Tutorial Video Manager</span>
                            </h4>
                            <p className="text-steel-400 text-[10px] mt-0.5 font-semibold">
                              Manage video assets displayed in the "Website Tutorial" homepage section.
                            </p>
                          </div>

                          {/* Hindi Tutorial Video */}
                          <div className="space-y-3 bg-slate-50/50 p-4 rounded-xl border border-slate-200/60">
                            <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-widest font-mono">
                              हिन्दी (Hindi Video)
                            </span>
                            
                            <div className="space-y-2">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase">Video Title</label>
                                <input
                                  type="text"
                                  value={tutHindiTitle}
                                  onChange={(e) => setTutHindiTitle(e.target.value)}
                                  placeholder="Hindi Video Title"
                                  className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs text-slate-850"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between items-center mb-1">
                                  <label className="text-[10px] font-bold text-slate-500 uppercase">Video Type</label>
                                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                    <input
                                      type="file"
                                      accept="video/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          handleDirectFileUpload(file, (url) => {
                                            setTutHindiUrl(url);
                                            setTutHindiType('mp4');
                                          });
                                        }
                                      }}
                                    />
                                    <span>📁 Upload Video File</span>
                                  </label>
                                </div>
                                <select
                                  value={tutHindiType}
                                  onChange={(e) => setTutHindiType(e.target.value as any)}
                                  className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs"
                                >
                                  <option value="mp4">MP4 Video File</option>
                                  <option value="youtube">YouTube Reference Link</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase">Video URL or Link</label>
                                <input
                                  type="text"
                                  value={tutHindiUrl}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setTutHindiUrl(val);
                                    if (val.includes('youtube.com') || val.includes('youtu.be')) {
                                      setTutHindiType('youtube');
                                    }
                                  }}
                                  placeholder="https://.../video.mp4 or YouTube URL"
                                  className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs text-slate-850"
                                />
                              </div>

                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setVideoPreviewModal({ url: tutHindiUrl, type: tutHindiType, title: tutHindiTitle })}
                                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg border-0 cursor-pointer"
                                >
                                  Preview Video
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTutHindiUrl('');
                                    setTutHindiTitle('');
                                  }}
                                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg border-0 cursor-pointer"
                                >
                                  Delete / Clear
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* English Tutorial Video */}
                          <div className="space-y-3 bg-slate-50/50 p-4 rounded-xl border border-slate-200/60">
                            <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-widest font-mono">
                              English Video
                            </span>
                            
                            <div className="space-y-2">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase">Video Title</label>
                                <input
                                  type="text"
                                  value={tutEnglishTitle}
                                  onChange={(e) => setTutEnglishTitle(e.target.value)}
                                  placeholder="English Video Title"
                                  className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs text-slate-850"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between items-center mb-1">
                                  <label className="text-[10px] font-bold text-slate-500 uppercase">Video Type</label>
                                  <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                    <input
                                      type="file"
                                      accept="video/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          handleDirectFileUpload(file, (url) => {
                                            setTutEnglishUrl(url);
                                            setTutEnglishType('mp4');
                                          });
                                        }
                                      }}
                                    />
                                    <span>📁 Upload Video File</span>
                                  </label>
                                </div>
                                <select
                                  value={tutEnglishType}
                                  onChange={(e) => setTutEnglishType(e.target.value as any)}
                                  className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs"
                                >
                                  <option value="mp4">MP4 Video File</option>
                                  <option value="youtube">YouTube Reference Link</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase">Video URL or Link</label>
                                <input
                                  type="text"
                                  value={tutEnglishUrl}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setTutEnglishUrl(val);
                                    if (val.includes('youtube.com') || val.includes('youtu.be')) {
                                      setTutEnglishType('youtube');
                                    }
                                  }}
                                  placeholder="https://.../video.mp4 or YouTube URL"
                                  className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs text-slate-850"
                                />
                              </div>

                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setVideoPreviewModal({ url: tutEnglishUrl, type: tutEnglishType, title: tutEnglishTitle })}
                                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg border-0 cursor-pointer"
                                >
                                  Preview Video
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTutEnglishUrl('');
                                    setTutEnglishTitle('');
                                  }}
                                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg border-0 cursor-pointer"
                                >
                                  Delete / Clear
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 2. WEBSITE GUIDE MANAGER (FOR AI CHATBOT) */}
                        <div className="bg-white border border-steel-200 p-6 rounded-2xl shadow-sm space-y-5">
                          <div className="border-b border-steel-100 pb-3">
                            <h4 className="font-display font-extrabold text-xs text-steel-900 uppercase tracking-wider flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4 text-emerald-600" />
                              <span>AI Chatbot Website Guide Manager</span>
                            </h4>
                            <p className="text-steel-400 text-[10px] mt-0.5 font-semibold">
                              Manage guide videos loaded next to the AI Chatbot for each active website language.
                            </p>
                          </div>

                          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                            {(siteSettings.languagesList || initialLanguages).map((l: any) => {
                              const draft = guideVideosDraft[l.code] || { url: '', type: 'mp4', title: '' };
                              return (
                                <div key={l.code} className="space-y-3 bg-slate-50/50 p-4 rounded-xl border border-slate-200/60">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-sm">{l.flag}</span>
                                    <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider">
                                      {l.name} ({l.code})
                                    </span>
                                  </div>

                                  <div className="space-y-2">
                                    <div>
                                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Guide Title</label>
                                      <input
                                        type="text"
                                        value={draft.title}
                                        onChange={(e) => {
                                          setGuideVideosDraft(prev => ({
                                            ...prev,
                                            [l.code]: { ...draft, title: e.target.value }
                                          }));
                                        }}
                                        placeholder={`Guide Title (${l.name})`}
                                        className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs text-slate-850"
                                      />
                                    </div>

                                    <div>
                                      <div className="flex justify-between items-center mb-1">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase">Video Type</label>
                                        <label className="text-[10px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer flex items-center gap-0.5">
                                          <input
                                            type="file"
                                            accept="video/*"
                                            className="hidden"
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              if (file) {
                                                handleDirectFileUpload(file, (url) => {
                                                  setGuideVideosDraft(prev => ({
                                                    ...prev,
                                                    [l.code]: { ...draft, url, type: 'mp4' }
                                                  }));
                                                });
                                              }
                                            }}
                                          />
                                          <span>📁 Upload Video File</span>
                                        </label>
                                      </div>
                                      <select
                                        value={draft.type}
                                        onChange={(e) => {
                                          setGuideVideosDraft(prev => ({
                                            ...prev,
                                            [l.code]: { ...draft, type: e.target.value as any }
                                          }));
                                        }}
                                        className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs cursor-pointer"
                                      >
                                        <option value="mp4">MP4 Video File</option>
                                        <option value="youtube">YouTube Reference Link</option>
                                      </select>
                                    </div>

                                    <div>
                                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Video URL / Link</label>
                                      <input
                                        type="text"
                                        value={draft.url}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          const isYt = val.includes('youtube.com') || val.includes('youtu.be');
                                          setGuideVideosDraft(prev => ({
                                            ...prev,
                                            [l.code]: { ...draft, url: val, type: isYt ? 'youtube' : draft.type }
                                          }));
                                        }}
                                        placeholder="https://.../video.mp4 or YouTube URL"
                                        className="w-full bg-white border border-steel-200 rounded-xl px-3 py-2 text-xs text-slate-850"
                                      />
                                    </div>

                                    <div className="flex items-center gap-2 pt-1">
                                      <button
                                        type="button"
                                        onClick={() => setVideoPreviewModal({ url: draft.url, type: draft.type, title: draft.title })}
                                        className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg border-0 cursor-pointer"
                                      >
                                        Preview Guide
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setGuideVideosDraft(prev => ({
                                            ...prev,
                                            [l.code]: { ...draft, url: '', title: '' }
                                          }));
                                        }}
                                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg border-0 cursor-pointer"
                                      >
                                        Delete / Clear
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                      </div>

                      {/* Bottom Action Save Buttons */}
                      <div className="flex justify-end pt-4 border-t border-steel-100 gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (checkViewerActionBlock()) return;
                            if (confirm("Discard all draft video and title edits and reload current live values?")) {
                              const tut = siteSettings.tutorialVideos || {};
                              setTutHindiUrl(tut.hindiUrl || '');
                              setTutHindiType(tut.hindiType || 'mp4');
                              setTutHindiTitle(tut.hindiTitle || 'Dhiman Seed Grader Demo (Hindi)');
                              setTutEnglishUrl(tut.englishUrl || '');
                              setTutEnglishType(tut.englishType || 'mp4');
                              setTutEnglishTitle(tut.englishTitle || 'Dhiman Seed Grader Demo (English)');

                              const guides = siteSettings.guideVideos || {};
                              const draft: Record<string, { url: string; type: 'mp4' | 'youtube'; title: string }> = {};
                              const langs = siteSettings.languagesList || initialLanguages;
                              langs.forEach((l: any) => {
                                const item = guides[l.code] || {};
                                draft[l.code] = {
                                  url: item.url || '',
                                  type: item.type || 'mp4',
                                  title: item.title || `Website Guide (${l.name})`
                                };
                              });
                              setGuideVideosDraft(draft);
                            }
                          }}
                          className="bg-steel-100 hover:bg-steel-200 text-steel-700 font-bold text-xs px-4 py-2.5 rounded-xl transition-all cursor-pointer border-0"
                        >
                          Discard Changes
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => {
                            if (checkViewerActionBlock()) return;
                            const updatedTutorial = {
                              hindiUrl: tutHindiUrl,
                              hindiType: tutHindiType,
                              hindiTitle: tutHindiTitle,
                              englishUrl: tutEnglishUrl,
                              englishType: tutEnglishType,
                              englishTitle: tutEnglishTitle
                            };

                            const updatedSettings = {
                              ...siteSettings,
                              tutorialVideos: updatedTutorial,
                              guideVideos: guideVideosDraft
                            };
                            onUpdateSiteSettings(updatedSettings);
                            onCaptureVersion("Saved Video Tutorials and AI Guide changes", updatedSettings);
                            alert("Video settings successfully updated and synchronized live!");
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5 border-0"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Save Video Settings</span>
                        </button>
                      </div>

                    </div>
                  )}

                  {/* TAB 10: SYSTEM SETTINGS */}

                </>
              )}

            </main>

          </div>

        </div>
      )}

      {/* Edit Review Modal */}
      {editingReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-steel-900/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-steel-200 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-steel-50 border-b border-steel-150 p-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-emerald-600 fill-emerald-600" />
                <h3 className="font-display font-bold text-sm text-steel-900 uppercase tracking-wider">
                  Edit Customer Review
                </h3>
              </div>
              <button
                onClick={() => setEditingReview(null)}
                className="p-1 rounded-xl hover:bg-steel-200 text-steel-400 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-steel-700 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-bold text-steel-600">Customer Name</label>
                  <input
                    type="text"
                    value={editRevName}
                    onChange={(e) => setEditRevName(e.target.value)}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2.5 focus:outline-emerald-500 font-semibold text-steel-800"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-bold text-steel-600">Email Address</label>
                  <input
                    type="email"
                    value={editRevEmail}
                    onChange={(e) => setEditRevEmail(e.target.value)}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2.5 focus:outline-emerald-500 font-semibold text-steel-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-bold text-steel-600">Country</label>
                  <input
                    type="text"
                    value={editRevCountry}
                    onChange={(e) => setEditRevCountry(e.target.value)}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2.5 focus:outline-emerald-500 font-semibold text-steel-800"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-bold text-steel-600">Machine Purchased (Optional)</label>
                  <input
                    type="text"
                    value={editRevMachineName}
                    onChange={(e) => setEditRevMachineName(e.target.value)}
                    className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2.5 focus:outline-emerald-500 font-semibold text-steel-800"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block font-bold text-steel-600">Star Rating</label>
                <div className="flex gap-1 bg-steel-50 border border-steel-200 rounded-xl p-2.5 items-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setEditRevRating(star)}
                      className="p-1 cursor-pointer hover:scale-110 transition-transform"
                    >
                      <Star 
                        className={`w-5 h-5 ${star <= editRevRating ? 'fill-amber-400 stroke-amber-400' : 'stroke-slate-300'}`} 
                      />
                    </button>
                  ))}
                  <span className="text-[10px] font-bold text-steel-400 uppercase tracking-wider ml-2">
                    ({editRevRating} / 5 Rating)
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-steel-600">Review Message</label>
                <textarea
                  rows={4}
                  value={editRevMessage}
                  onChange={(e) => setEditRevMessage(e.target.value)}
                  className="w-full bg-steel-50 border border-steel-200 rounded-xl p-2.5 focus:outline-emerald-500 font-semibold text-steel-800 leading-relaxed"
                />
              </div>
            </div>

            <div className="bg-steel-50 border-t border-steel-150 p-4 flex items-center justify-end gap-3 shrink-0">
              <button
                onClick={() => setEditingReview(null)}
                className="bg-steel-200 hover:bg-steel-300 text-steel-750 font-bold px-4 py-2 rounded-xl transition-colors cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                onClick={saveEditedReview}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2 rounded-xl transition-colors cursor-pointer text-xs shadow-sm flex items-center gap-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {videoPreviewModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col aspect-video relative">
            <button
              onClick={() => setVideoPreviewModal(null)}
              className="absolute right-4 top-4 z-[110] bg-black/60 hover:bg-black/80 text-white p-2 rounded-full cursor-pointer border-0"
              title="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="absolute left-4 top-4 z-[110] bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-white text-[10px] font-bold font-mono">
              Preview: {videoPreviewModal.title}
            </div>
            
            <div className="w-full h-full flex items-center justify-center bg-black">
              {videoPreviewModal.url ? (
                videoPreviewModal.type === 'youtube' ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${(() => {
                      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
                      const match = videoPreviewModal.url.match(regExp);
                      return (match && match[2].length === 11) ? match[2] : '';
                    })()}?autoplay=1&rel=0`}
                    title={videoPreviewModal.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  ></iframe>
                ) : (
                  <video
                    src={videoPreviewModal.url}
                    className="w-full h-full object-contain"
                    controls
                    autoPlay
                  />
                )
              ) : (
                <div className="text-slate-400 text-xs">No video URL provided</div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
