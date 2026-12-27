export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  image: string;
  sizeOrSpecification: string;
  price: number;
  priceUnit: string;
  isStartingPrice: boolean;
  minimumOrderQuantity: number;
  isPriceConfirmed: boolean;
  isActive: boolean;
  isFeatured: boolean;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PriceListItem {
  id: string;
  productId?: string;
  displayName: string;
  specification: string;
  amount: number;
  unit: string;
  isStartingPrice: boolean;
  isPriceConfirmed: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BusinessSettings {
  companyName: string;
  headerBrandTitle: string;
  headerBrandSubtitle: string;
  logo: string;
  logoIcon: string;
  tagline: string;
  announcementText: string;
  heroBadge: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroDescription: string;
  heroImage: string;
  featuredProductId: string;
  primaryBusinessName: string;
  primaryContactNumbers: string;
  secondaryBusinessName: string;
  secondaryContactNumbers: string;
  whatsappNumber: string;
  email: string;
  website: string;
  address: string;
  footerNote: string;
  detailsVerified: boolean;
  updatedAt: string;
}

export type EnquiryStatus = 'New' | 'Contacted' | 'In Progress' | 'Completed' | 'Cancelled';

export interface EnquiryItem {
  itemId: string;
  name: string;
  unitPrice: number;
  unit: string;
  quantity: number;
  lineTotal: number;
}

export interface Enquiry {
  id: string;
  referenceNumber: string;
  enquiryType: 'product' | 'cart' | 'bulk';
  businessName: string;
  customerName: string;
  phone: string;
  email: string;
  items: EnquiryItem[];
  productRequirement: string;
  quantity: number;
  quantityUnit: string;
  estimatedTotal: number;
  notes: string;
  status: EnquiryStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalProducts: number;
  activeProducts: number;
  unconfirmedProducts: number;
  totalPriceListItems: number;
  unconfirmedPriceListItems: number;
  totalEnquiries: number;
  newEnquiries: number;
  detailsVerified: boolean;
  storageMode: 'mongodb' | 'local';
  recentEnquiries: Enquiry[];
}

export interface CartItem {
  key: string; // `${source}:${id}`
  id: string;
  source: 'product' | 'pricelist';
  name: string;
  unitPrice: number;
  unit: string;
  image?: string;
  quantity: number;
  isStartingPrice?: boolean;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'admin';
}
