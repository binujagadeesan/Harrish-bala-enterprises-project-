import mongoose, { Schema } from 'mongoose';

const categorySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const productSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, default: '' },
    categoryId: { type: String, required: true, index: true },
    image: { type: String, default: '' },
    sizeOrSpecification: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    priceUnit: { type: String, required: true, trim: true },
    isStartingPrice: { type: Boolean, default: false },
    minimumOrderQuantity: { type: Number, default: 1, min: 1 },
    isPriceConfirmed: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0, index: true },
  },
  { timestamps: true }
);

const priceListSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    productId: { type: String, default: '' },
    displayName: { type: String, required: true, trim: true },
    specification: { type: String, default: '' },
    amount: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true, trim: true },
    isStartingPrice: { type: Boolean, default: false },
    isPriceConfirmed: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0, index: true },
  },
  { timestamps: true }
);

const enquiryItemSchema = new Schema(
  {
    itemId: { type: String, required: true },
    name: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const enquirySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    referenceNumber: { type: String, required: true, unique: true, index: true },
    enquiryType: { type: String, enum: ['product', 'cart', 'bulk'], required: true },
    businessName: { type: String, required: true, trim: true },
    customerName: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    items: { type: [enquiryItemSchema], default: [] },
    productRequirement: { type: String, required: true, trim: true },
    lookingForProduct: { type: String, enum: ['Yes', 'No'], default: 'Yes' },
    productEnquiry: { type: String, enum: ['Yes', 'No'], default: 'Yes' },
    materialEnquiry: { type: String, default: 'None', trim: true },
    remarks: { type: String, default: '', trim: true },
    quantity: { type: Number, required: true, min: 1 },
    quantityUnit: { type: String, default: 'pcs' },
    estimatedTotal: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'In Progress', 'Completed', 'Cancelled'],
      default: 'New',
      index: true,
    },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

const adminSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin'], default: 'admin' },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const businessSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    companyName: { type: String, required: true },
    headerBrandTitle: { type: String, required: true },
    headerBrandSubtitle: { type: String, required: true },
    logo: { type: String, default: '' },
    logoIcon: { type: String, default: '' },
    tagline: { type: String, default: '' },
    announcementText: { type: String, default: '' },
    heroBadge: { type: String, default: '' },
    heroTitleLine1: { type: String, default: '' },
    heroTitleLine2: { type: String, default: '' },
    heroDescription: { type: String, default: '' },
    heroImage: { type: String, default: '' },
    featuredProductId: { type: String, default: '' },
    primaryBusinessName: { type: String, default: '' },
    primaryContactNumbers: { type: String, default: '' },
    secondaryBusinessName: { type: String, default: '' },
    secondaryContactNumbers: { type: String, default: '' },
    whatsappNumber: { type: String, default: '' },
    email: { type: String, default: '' },
    website: { type: String, default: '' },
    address: { type: String, default: '' },
    footerNote: { type: String, default: '' },
    detailsVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const CategoryModel = mongoose.models.Category || mongoose.model('Category', categorySchema);
export const ProductModel = mongoose.models.Product || mongoose.model('Product', productSchema);
export const PriceListModel = mongoose.models.PriceList || mongoose.model('PriceList', priceListSchema);
export const EnquiryModel = mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema);
export const AdminModel = mongoose.models.Admin || mongoose.model('Admin', adminSchema);
export const BusinessSettingsModel =
  mongoose.models.BusinessSettings || mongoose.model('BusinessSettings', businessSettingsSchema);

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true },
    mode: { type: String, enum: ['online', 'offline'], required: true },
    productName: { type: String, required: true },
    qty: { type: Number, required: true },
    payment: { type: String, enum: ['upi', 'debitcard', 'creditcard', 'offline cash'], required: true },
    remarks: { type: String, enum: ['online transaction', 'whatsapp enquiry'] },
  },
  { timestamps: true }
);

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
export const OrderModel = Order;
