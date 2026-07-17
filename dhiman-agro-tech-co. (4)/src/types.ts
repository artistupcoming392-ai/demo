export interface ProductSpecification {
  name: string;
  values: string[];
}

export interface MachineCategory {
  id: string;
  name: string;
  order: number;
}

export interface Product {
  id: string;
  name: string;
  tagline: string;
  description: string;
  applications: string[];
  features: string[];
  specifications: any[]; // Supports both legacy string[] and new ProductSpecification[]
  optionsName: string; // e.g. "Available Capacities" or "Models" or "Available Models"
  options: string[]; // e.g. ["1 TPH", "2 TPH"]
  imageUrl: string;
  benefits: string[];
  price?: string;
  brochureUrl?: string;
  status?: 'draft' | 'published' | 'scheduled' | 'archived';
  publishedAt?: string;
  categoryId?: string; // Links to MachineCategory
}

export interface BlogComment {
  id: string;
  authorName: string;
  authorCompany?: string;
  content: string;
  date: string;
}

export interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  date: string;
  author: string;
  readTime: string;
  tags: string[];
  imageUrl: string;
  comments: BlogComment[];
  likes: number;
  status?: 'draft' | 'published' | 'scheduled' | 'archived';
  publishedAt?: string;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  subject: string;
  message: string;
  machineInterest: string;
  capacityInterest?: string;
  customization?: {
    voltage?: string;
    motorBrand?: string;
    automationLevel?: string;
  };
  date: string;
  status: 'new' | 'contacted' | 'quoted' | 'completed';
  isQuoteRequest: boolean;
  notes?: string;
  // Extended fields for Enterprise RFQ
  rfqItems?: RfqItem[];
  companyGst?: string;
  companyAddress?: string;
  companyCity?: string;
  companyState?: string;
  companyPostalCode?: string;
  companyCountry?: string;
  companyWebsite?: string;
  quotation?: Quotation;
}

export interface RfqItem {
  id: string;
  productId: string;
  productName: string;
  capacity: string;
  motorBrand: string;
  voltage: string;
  automationLevel: string;
  accessories: string[];
  customSpecs: string;
  quantity: number;
  unitPrice?: number;
  totalPrice?: number;
  dynamicSpecs?: Record<string, string>;
}

export interface GeneratedQuotation {
  id: string;
  quotationNumber: string;
  date: string;
  expiryDate: string;
  templateVersion: string;
  templateId: string;
  status: 'draft' | 'approved' | 'sent';
  pdfUrl?: string;
  qrCodeUrl?: string;
  termsAndConditions?: string[];
}

export interface Quotation {
  id: string;
  quotationNumber: string;
  customerName: string;
  customerCompany: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress?: string;
  customerGst?: string;
  date: string;
  expiryDate: string;
  items: RfqItem[];
  discount: number;
  taxRate: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: 'Draft' | 'Approved' | 'Sent' | 'Expired' | 'Accepted' | 'Rejected' | 'Revised';
  templateId: string;
  templateVersion: string;
  templateType: 'Standard' | 'Export' | 'Domestic' | 'Dealer' | 'OEM' | 'Custom';
  termsAndConditions?: string[];
  bankDetails?: {
    bankName: string;
    accountHolder: string;
    accountNumber: string;
    ifscCode: string;
  };
  signatureBlock?: {
    name: string;
    title: string;
    signatureText: string;
    stampText: string;
  };
  qrCodeData?: string;
  isStandalone?: boolean;
  linkedInquiryId?: string;
  createdById?: string;
  createdByName?: string;
  notes?: string;
}

export interface QuotationSettings {
  letterheadUrl?: string;
  signatureUrl?: string;
  stampUrl?: string;
  watermarkUrl?: string;
  footerText?: string;
  referencePdfUrl?: string;
  activeTemplateId?: string;
  termsAndConditions?: string[];
  bankDetails?: {
    bankName: string;
    accountHolder: string;
    accountNumber: string;
    ifscCode: string;
  };
  letterhead?: {
    companyName: string;
    address: string;
    phone: string;
    email: string;
    gstNumber: string;
  };
  signatureBlock?: {
    name: string;
    title: string;
    signatureText: string;
    stampText: string;
  };
}

export interface QuotationTemplate {
  id: string;
  name: string;
  version: string;
  isActive: boolean;
  createdAt: string;
  primaryColor: string;
  secondaryColor: string;
  fontSize: 'small' | 'medium' | 'large';
  layoutType: 'corporate' | 'modern' | 'minimalist';
  showQrCode: boolean;
  qrCodeData?: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface KBEntry {
  id: string;
  category: string;
  question: string;
  answer: string;
  lastUpdated?: string;
  resourceLinks?: string[]; // simulated manual links or PDFs
}

export interface AIChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface AIChatLog {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  country: string;
  conversation: AIChatMessage[];
  interestedProduct: string;
  currentPage: string;
  status: 'new' | 'contacted' | 'quoted' | 'completed';
  date: string;
  assignedSalesperson: string;
  consented: boolean;
  priority: 'low' | 'medium' | 'high';
}

export interface SectionStyle {
  id: string;
  name?: string;
  customTitle?: string;
  hidden?: boolean;
  paddingTop?: string; // e.g. "py-12", "py-24"
  paddingBottom?: string;
  marginTop?: string;
  marginBottom?: string;
  backgroundColor?: string; // hex or tailwind class
  textColor?: string; // hex or tailwind class
  buttonColor?: string; // hex or tailwind class
  borderRadius?: string; // "rounded-none", "rounded-xl", "rounded-full" etc
  border?: string; // "border border-steel-200" etc
  shadow?: string; // "shadow-sm", "shadow-xl" etc
  animation?: string; // animation style, e.g. "fade-in", "slide-up"
  bgImage?: string;
  bgVideo?: string;
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string;
  lineHeight?: string;
  letterSpacing?: string;
  opacity?: number | string;
  zIndex?: number | string;
  transform?: string;
  blur?: string;
  alignment?: string;
  visibilityMobile?: string;
  visibilityTablet?: string;
  visibilityDesktop?: string;
}

export interface SocialAccount {
  id: string;
  platform: string; // e.g. "facebook", "instagram", "custom"
  customName?: string;
  profileUrl: string;
  iconUrl?: string; // Custom PNG/JPG url
  customSvg?: string; // Custom SVG string code
  color: string; // Brand hex color
  enabled: boolean;
  openInNewTab: boolean;
  noFollow: boolean;
  enableFollow: boolean;
  enableShare: boolean;
  displayPositions: string[]; // e.g. ["header", "footer", "sidebar", "contact", "floating"]
}

export interface Review {
  id: string;
  name: string;
  email: string;
  country: string;
  rating: number; // 1 to 5
  message: string;
  machineName?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}



