import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {
  SEED_CATEGORIES,
  SEED_PRICE_LIST,
  SEED_PRODUCTS,
  SEED_SETTINGS,
  type SeedBusinessSettings,
  type SeedCategory,
  type SeedPriceListItem,
  type SeedProduct,
} from '../config/seedData.ts';
import {
  AdminModel,
  BusinessSettingsModel,
  CategoryModel,
  EnquiryModel,
  PriceListModel,
  ProductModel,
} from '../models/index.ts';
import { generateId, generateReferenceNumber, slugify } from '../utils/helpers.ts';

export interface EnquiryItemRecord {
  itemId: string;
  name: string;
  unitPrice: number;
  unit: string;
  quantity: number;
  lineTotal: number;
}

export type EnquiryStatus = 'New' | 'Contacted' | 'In Progress' | 'Completed' | 'Cancelled';

export interface EnquiryRecord {
  id: string;
  referenceNumber: string;
  enquiryType: 'product' | 'cart' | 'bulk';
  businessName: string;
  customerName: string;
  phone: string;
  email: string;
  items: EnquiryItemRecord[];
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

export interface AdminRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'admin';
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryRecord extends SeedCategory {
  createdAt: string;
  updatedAt: string;
}

export interface ProductRecord extends SeedProduct {
  createdAt: string;
  updatedAt: string;
}

export interface PriceListRecord extends SeedPriceListItem {
  createdAt: string;
  updatedAt: string;
}

interface LocalStore {
  categories: CategoryRecord[];
  products: ProductRecord[];
  priceList: PriceListRecord[];
  enquiries: EnquiryRecord[];
  admins: AdminRecord[];
  settings: SeedBusinessSettings;
}

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'hb-data')
  : path.resolve(process.cwd(), 'backend', 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

let mode: 'mongodb' | 'local' = 'local';
let localCache: LocalStore | null = null;

function createInitialStore(): LocalStore {
  const now = new Date().toISOString();
  return {
    categories: SEED_CATEGORIES.map((c) => ({ ...c, createdAt: now, updatedAt: now })),
    products: SEED_PRODUCTS.map((p) => ({ ...p, createdAt: now, updatedAt: now })),
    priceList: SEED_PRICE_LIST.map((pl) => ({ ...pl, createdAt: now, updatedAt: now })),
    enquiries: [],
    admins: [],
    settings: { ...SEED_SETTINGS, updatedAt: now },
  };
}

function loadLocalStore(): LocalStore {
  if (localCache) return localCache;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    writeLocalStore(initial);
    localCache = initial;
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as LocalStore;
    if (!parsed.categories || !parsed.products || !parsed.priceList || !parsed.settings) {
      throw new Error('Incomplete store');
    }
    parsed.enquiries = Array.isArray(parsed.enquiries) ? parsed.enquiries : [];
    parsed.admins = Array.isArray(parsed.admins) ? parsed.admins : [];
    localCache = parsed;
    return parsed;
  } catch {
    const initial = createInitialStore();
    writeLocalStore(initial);
    localCache = initial;
    return initial;
  }
}

function writeLocalStore(data: LocalStore): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
  localCache = data;
}

function toPlain<T>(doc: any): T {
  const obj = doc && typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const copy: any = { ...obj };
  delete copy._id;
  delete copy.__v;
  if (copy.createdAt instanceof Date) copy.createdAt = copy.createdAt.toISOString();
  if (copy.updatedAt instanceof Date) copy.updatedAt = copy.updatedAt.toISOString();
  if (copy.lastLoginAt instanceof Date) copy.lastLoginAt = copy.lastLoginAt.toISOString();
  return copy as T;
}

export function getStorageMode(): 'mongodb' | 'local' {
  return mode;
}

export async function initializeDatabase(): Promise<'mongodb' | 'local'> {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      mode = 'mongodb';
      await ensureMongoSeed();
      await ensureEnvAdmin();
      return mode;
    } catch (err) {
      console.error('MongoDB connection failed, falling back to local persistent store:', (err as Error).message);
      mode = 'local';
    }
  } else {
    mode = 'local';
  }
  loadLocalStore();
  await ensureEnvAdmin();
  return mode;
}

export async function ensureMongoSeed(): Promise<void> {
  if (mode !== 'mongodb') return;
  const catCount = await CategoryModel.countDocuments();
  if (catCount === 0) {
    await CategoryModel.insertMany(SEED_CATEGORIES);
  }
  const prodCount = await ProductModel.countDocuments();
  if (prodCount === 0) {
    await ProductModel.insertMany(SEED_PRODUCTS);
  }
  const plCount = await PriceListModel.countDocuments();
  if (plCount === 0) {
    await PriceListModel.insertMany(SEED_PRICE_LIST);
  }
  const settings = await BusinessSettingsModel.findOne({ key: 'default' });
  if (!settings) {
    await BusinessSettingsModel.create({ key: 'default', ...SEED_SETTINGS });
  }
}

async function ensureEnvAdmin(): Promise<void> {
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD;
  if (!envEmail || !envPassword) return;
  const existing = await findAdminByEmail(envEmail);
  if (!existing) {
    const hash = await bcrypt.hash(envPassword, 10);
    await createAdmin({
      name: process.env.ADMIN_NAME?.trim() || 'Store Admin',
      email: envEmail,
      passwordHash: hash,
    });
  }
}

export function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD);
}

// ---------- Settings ----------
export async function getSettings(): Promise<SeedBusinessSettings> {
  if (mode === 'mongodb') {
    const doc = await BusinessSettingsModel.findOne({ key: 'default' }).lean();
    if (doc) {
      const plain = toPlain<any>(doc);
      delete plain.key;
      return plain as SeedBusinessSettings;
    }
    const created = await BusinessSettingsModel.create({ key: 'default', ...SEED_SETTINGS });
    const plain = toPlain<any>(created);
    delete plain.key;
    return plain as SeedBusinessSettings;
  }
  return { ...loadLocalStore().settings };
}

export async function updateSettings(patch: Partial<SeedBusinessSettings>): Promise<SeedBusinessSettings> {
  const updatedAt = new Date().toISOString();
  if (mode === 'mongodb') {
    const doc = await BusinessSettingsModel.findOneAndUpdate(
      { key: 'default' },
      { $set: { ...patch, updatedAt } },
      { new: true, upsert: true }
    );
    const plain = toPlain<any>(doc);
    delete plain.key;
    return plain as SeedBusinessSettings;
  }
  const store = loadLocalStore();
  store.settings = { ...store.settings, ...patch, updatedAt };
  writeLocalStore(store);
  return { ...store.settings };
}

// ---------- Categories ----------
export async function listCategories(onlyActive = false): Promise<CategoryRecord[]> {
  if (mode === 'mongodb') {
    const filter = onlyActive ? { isActive: true } : {};
    const docs = await CategoryModel.find(filter).sort({ displayOrder: 1, name: 1 }).lean();
    return docs.map((d) => toPlain<CategoryRecord>(d));
  }
  const items = loadLocalStore().categories.filter((c) => (onlyActive ? c.isActive : true));
  return [...items].sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
}

export async function createCategory(input: Omit<SeedCategory, 'id' | 'slug'> & { slug?: string }): Promise<CategoryRecord> {
  const now = new Date().toISOString();
  const baseSlug = slugify(input.slug || input.name) || generateId('cat');
  const record: CategoryRecord = {
    id: generateId('cat'),
    name: input.name,
    slug: baseSlug,
    description: input.description || '',
    image: input.image || '',
    isActive: input.isActive ?? true,
    displayOrder: input.displayOrder ?? 0,
    createdAt: now,
    updatedAt: now,
  };
  if (mode === 'mongodb') {
    const existing = await CategoryModel.findOne({ slug: record.slug }).lean();
    if (existing) record.slug = `${record.slug}-${generateId('s').slice(-4)}`;
    const doc = await CategoryModel.create(record);
    return toPlain<CategoryRecord>(doc);
  }
  const store = loadLocalStore();
  if (store.categories.some((c) => c.slug === record.slug)) {
    record.slug = `${record.slug}-${generateId('s').slice(-4)}`;
  }
  store.categories.push(record);
  writeLocalStore(store);
  return record;
}

export async function updateCategory(id: string, patch: Partial<Omit<SeedCategory, 'id'>>): Promise<CategoryRecord | null> {
  const updatedAt = new Date().toISOString();
  if (mode === 'mongodb') {
    const nextPatch: any = { ...patch, updatedAt };
    if (patch.name && !patch.slug) nextPatch.slug = slugify(patch.name);
    const doc = await CategoryModel.findOneAndUpdate({ id }, { $set: nextPatch }, { new: true });
    return doc ? toPlain<CategoryRecord>(doc) : null;
  }
  const store = loadLocalStore();
  const idx = store.categories.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  const current = store.categories[idx];
  const updated: CategoryRecord = {
    ...current,
    ...patch,
    slug: patch.slug ? slugify(patch.slug) : current.slug,
    updatedAt,
  };
  store.categories[idx] = updated;
  writeLocalStore(store);
  return updated;
}

export async function deleteCategory(id: string): Promise<boolean> {
  if (mode === 'mongodb') {
    const res = await CategoryModel.deleteOne({ id });
    return res.deletedCount > 0;
  }
  const store = loadLocalStore();
  const before = store.categories.length;
  store.categories = store.categories.filter((c) => c.id !== id);
  if (store.categories.length === before) return false;
  writeLocalStore(store);
  return true;
}

// ---------- Products ----------
export async function listProducts(opts?: {
  onlyActive?: boolean;
  categoryId?: string;
  search?: string;
}): Promise<ProductRecord[]> {
  const onlyActive = opts?.onlyActive ?? false;
  const categoryId = opts?.categoryId?.trim();
  const search = opts?.search?.trim().toLowerCase();

  if (mode === 'mongodb') {
    const filter: Record<string, any> = {};
    if (onlyActive) filter.isActive = true;
    if (categoryId) filter.categoryId = categoryId;
    const docs = await ProductModel.find(filter).sort({ displayOrder: 1, name: 1 }).lean();
    let list = docs.map((d) => toPlain<ProductRecord>(d));
    if (search) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search) ||
          p.sizeOrSpecification.toLowerCase().includes(search)
      );
    }
    return list;
  }

  let list = loadLocalStore().products.filter((p) => {
    if (onlyActive && !p.isActive) return false;
    if (categoryId && p.categoryId !== categoryId) return false;
    if (search) {
      const hay = `${p.name} ${p.description} ${p.sizeOrSpecification}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });
  return [...list].sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
}

export async function getProductById(id: string): Promise<ProductRecord | null> {
  if (mode === 'mongodb') {
    const doc = await ProductModel.findOne({ id }).lean();
    return doc ? toPlain<ProductRecord>(doc) : null;
  }
  return loadLocalStore().products.find((p) => p.id === id) || null;
}

export async function createProduct(input: Omit<SeedProduct, 'id' | 'slug'> & { slug?: string }): Promise<ProductRecord> {
  const now = new Date().toISOString();
  let slug = slugify(input.slug || input.name) || generateId('prod');
  const record: ProductRecord = {
    id: generateId('prod'),
    name: input.name,
    slug,
    description: input.description || '',
    categoryId: input.categoryId,
    image: input.image || '',
    sizeOrSpecification: input.sizeOrSpecification || '',
    price: input.price,
    priceUnit: input.priceUnit,
    isStartingPrice: input.isStartingPrice ?? false,
    minimumOrderQuantity: input.minimumOrderQuantity ?? 1,
    isPriceConfirmed: input.isPriceConfirmed ?? false,
    isActive: input.isActive ?? true,
    isFeatured: input.isFeatured ?? false,
    displayOrder: input.displayOrder ?? 0,
    createdAt: now,
    updatedAt: now,
  };
  if (mode === 'mongodb') {
    const exists = await ProductModel.findOne({ slug }).lean();
    if (exists) record.slug = `${slug}-${generateId('s').slice(-4)}`;
    if (record.isFeatured) {
      await ProductModel.updateMany({ isFeatured: true }, { $set: { isFeatured: false } });
    }
    const doc = await ProductModel.create(record);
    if (record.isFeatured) {
      await updateSettings({ featuredProductId: record.id });
    }
    return toPlain<ProductRecord>(doc);
  }
  const store = loadLocalStore();
  if (store.products.some((p) => p.slug === record.slug)) {
    record.slug = `${slug}-${generateId('s').slice(-4)}`;
  }
  if (record.isFeatured) {
    store.products = store.products.map((p) => ({ ...p, isFeatured: false }));
    store.settings = { ...store.settings, featuredProductId: record.id, updatedAt: now };
  }
  store.products.push(record);
  writeLocalStore(store);
  return record;
}

export async function updateProduct(id: string, patch: Partial<Omit<SeedProduct, 'id'>>): Promise<ProductRecord | null> {
  const updatedAt = new Date().toISOString();
  if (mode === 'mongodb') {
    const nextPatch: any = { ...patch, updatedAt };
    if (patch.slug) nextPatch.slug = slugify(patch.slug);
    if (patch.isFeatured) {
      await ProductModel.updateMany({ id: { $ne: id }, isFeatured: true }, { $set: { isFeatured: false } });
    }
    const doc = await ProductModel.findOneAndUpdate({ id }, { $set: nextPatch }, { new: true });
    if (doc && patch.isFeatured) {
      await updateSettings({ featuredProductId: id });
    }
    return doc ? toPlain<ProductRecord>(doc) : null;
  }
  const store = loadLocalStore();
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  if (patch.isFeatured) {
    store.products = store.products.map((p) => ({ ...p, isFeatured: p.id === id }));
    store.settings = { ...store.settings, featuredProductId: id, updatedAt };
  }
  const current = store.products[idx];
  const updated: ProductRecord = {
    ...current,
    ...patch,
    slug: patch.slug ? slugify(patch.slug) : current.slug,
    updatedAt,
  };
  store.products[idx] = updated;
  writeLocalStore(store);
  return updated;
}

export async function deleteProduct(id: string): Promise<boolean> {
  if (mode === 'mongodb') {
    const res = await ProductModel.deleteOne({ id });
    return res.deletedCount > 0;
  }
  const store = loadLocalStore();
  const before = store.products.length;
  store.products = store.products.filter((p) => p.id !== id);
  if (store.products.length === before) return false;
  writeLocalStore(store);
  return true;
}

// ---------- Price List ----------
export async function listPriceList(onlyActive = false): Promise<PriceListRecord[]> {
  if (mode === 'mongodb') {
    const filter = onlyActive ? { isActive: true } : {};
    const docs = await PriceListModel.find(filter).sort({ displayOrder: 1, displayName: 1 }).lean();
    return docs.map((d) => toPlain<PriceListRecord>(d));
  }
  const list = loadLocalStore().priceList.filter((item) => (onlyActive ? item.isActive : true));
  return [...list].sort((a, b) => a.displayOrder - b.displayOrder || a.displayName.localeCompare(b.displayName));
}

export async function getPriceListItemById(id: string): Promise<PriceListRecord | null> {
  if (mode === 'mongodb') {
    const doc = await PriceListModel.findOne({ id }).lean();
    return doc ? toPlain<PriceListRecord>(doc) : null;
  }
  return loadLocalStore().priceList.find((item) => item.id === id) || null;
}

export async function createPriceListItem(input: Omit<SeedPriceListItem, 'id'>): Promise<PriceListRecord> {
  const now = new Date().toISOString();
  const record: PriceListRecord = {
    id: generateId('pl'),
    productId: input.productId || '',
    displayName: input.displayName,
    specification: input.specification || '',
    amount: input.amount,
    unit: input.unit,
    isStartingPrice: input.isStartingPrice ?? false,
    isPriceConfirmed: input.isPriceConfirmed ?? false,
    isActive: input.isActive ?? true,
    displayOrder: input.displayOrder ?? 0,
    createdAt: now,
    updatedAt: now,
  };
  if (mode === 'mongodb') {
    const doc = await PriceListModel.create(record);
    return toPlain<PriceListRecord>(doc);
  }
  const store = loadLocalStore();
  store.priceList.push(record);
  writeLocalStore(store);
  return record;
}

export async function updatePriceListItem(
  id: string,
  patch: Partial<Omit<SeedPriceListItem, 'id'>>
): Promise<PriceListRecord | null> {
  const updatedAt = new Date().toISOString();
  if (mode === 'mongodb') {
    const doc = await PriceListModel.findOneAndUpdate({ id }, { $set: { ...patch, updatedAt } }, { new: true });
    return doc ? toPlain<PriceListRecord>(doc) : null;
  }
  const store = loadLocalStore();
  const idx = store.priceList.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  const updated: PriceListRecord = { ...store.priceList[idx], ...patch, updatedAt };
  store.priceList[idx] = updated;
  writeLocalStore(store);
  return updated;
}

export async function deletePriceListItem(id: string): Promise<boolean> {
  if (mode === 'mongodb') {
    const res = await PriceListModel.deleteOne({ id });
    return res.deletedCount > 0;
  }
  const store = loadLocalStore();
  const before = store.priceList.length;
  store.priceList = store.priceList.filter((p) => p.id !== id);
  if (store.priceList.length === before) return false;
  writeLocalStore(store);
  return true;
}

// ---------- Enquiries ----------
export async function createEnquiry(input: {
  enquiryType: 'product' | 'cart' | 'bulk';
  businessName: string;
  customerName?: string;
  phone?: string;
  email?: string;
  items?: EnquiryItemRecord[];
  productRequirement: string;
  quantity: number;
  quantityUnit?: string;
  estimatedTotal?: number;
  notes?: string;
}): Promise<EnquiryRecord> {
  const now = new Date().toISOString();
  const record: EnquiryRecord = {
    id: generateId('enq'),
    referenceNumber: generateReferenceNumber(),
    enquiryType: input.enquiryType,
    businessName: input.businessName,
    customerName: input.customerName || '',
    phone: input.phone || '',
    email: input.email || '',
    items: input.items || [],
    productRequirement: input.productRequirement,
    quantity: input.quantity,
    quantityUnit: input.quantityUnit || 'pcs',
    estimatedTotal: input.estimatedTotal || 0,
    notes: input.notes || '',
    status: 'New',
    adminNotes: '',
    createdAt: now,
    updatedAt: now,
  };
  if (mode === 'mongodb') {
    const doc = await EnquiryModel.create(record);
    return toPlain<EnquiryRecord>(doc);
  }
  const store = loadLocalStore();
  store.enquiries.unshift(record);
  writeLocalStore(store);
  return record;
}

export async function listEnquiries(opts?: { status?: string; search?: string }): Promise<EnquiryRecord[]> {
  const status = opts?.status?.trim();
  const search = opts?.search?.trim().toLowerCase();
  let list: EnquiryRecord[];
  if (mode === 'mongodb') {
    const filter: Record<string, any> = {};
    if (status && status !== 'All') filter.status = status;
    const docs = await EnquiryModel.find(filter).sort({ createdAt: -1 }).lean();
    list = docs.map((d) => toPlain<EnquiryRecord>(d));
  } else {
    list = loadLocalStore().enquiries.filter((e) => (status && status !== 'All' ? e.status === status : true));
    list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  if (search) {
    list = list.filter((e) =>
      `${e.referenceNumber} ${e.businessName} ${e.productRequirement} ${e.phone} ${e.email}`
        .toLowerCase()
        .includes(search)
    );
  }
  return list;
}

export async function getEnquiryById(id: string): Promise<EnquiryRecord | null> {
  if (mode === 'mongodb') {
    const doc = await EnquiryModel.findOne({ id }).lean();
    return doc ? toPlain<EnquiryRecord>(doc) : null;
  }
  return loadLocalStore().enquiries.find((e) => e.id === id) || null;
}

export async function updateEnquiryStatus(id: string, status: EnquiryStatus): Promise<EnquiryRecord | null> {
  const updatedAt = new Date().toISOString();
  if (mode === 'mongodb') {
    const doc = await EnquiryModel.findOneAndUpdate({ id }, { $set: { status, updatedAt } }, { new: true });
    return doc ? toPlain<EnquiryRecord>(doc) : null;
  }
  const store = loadLocalStore();
  const idx = store.enquiries.findIndex((e) => e.id === id);
  if (idx === -1) return null;
  store.enquiries[idx] = { ...store.enquiries[idx], status, updatedAt };
  writeLocalStore(store);
  return store.enquiries[idx];
}

export async function updateEnquiryNotes(id: string, adminNotes: string): Promise<EnquiryRecord | null> {
  const updatedAt = new Date().toISOString();
  if (mode === 'mongodb') {
    const doc = await EnquiryModel.findOneAndUpdate({ id }, { $set: { adminNotes, updatedAt } }, { new: true });
    return doc ? toPlain<EnquiryRecord>(doc) : null;
  }
  const store = loadLocalStore();
  const idx = store.enquiries.findIndex((e) => e.id === id);
  if (idx === -1) return null;
  store.enquiries[idx] = { ...store.enquiries[idx], adminNotes, updatedAt };
  writeLocalStore(store);
  return store.enquiries[idx];
}

// ---------- Admin ----------
export async function countAdmins(): Promise<number> {
  if (mode === 'mongodb') {
    return AdminModel.countDocuments();
  }
  return loadLocalStore().admins.length;
}

export async function findAdminByEmail(email: string): Promise<AdminRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (mode === 'mongodb') {
    const doc = await AdminModel.findOne({ email: normalized }).lean();
    return doc ? toPlain<AdminRecord>(doc) : null;
  }
  return loadLocalStore().admins.find((a) => a.email === normalized) || null;
}

export async function findAdminById(id: string): Promise<AdminRecord | null> {
  if (mode === 'mongodb') {
    const doc = await AdminModel.findOne({ id }).lean();
    return doc ? toPlain<AdminRecord>(doc) : null;
  }
  return loadLocalStore().admins.find((a) => a.id === id) || null;
}

export async function createAdmin(input: { name: string; email: string; passwordHash: string }): Promise<AdminRecord> {
  const now = new Date().toISOString();
  const record: AdminRecord = {
    id: generateId('adm'),
    name: input.name,
    email: input.email.trim().toLowerCase(),
    passwordHash: input.passwordHash,
    role: 'admin',
    isActive: true,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  };
  if (mode === 'mongodb') {
    const doc = await AdminModel.create(record);
    return toPlain<AdminRecord>(doc);
  }
  const store = loadLocalStore();
  store.admins.push(record);
  writeLocalStore(store);
  return record;
}

export async function touchAdminLogin(id: string): Promise<void> {
  const now = new Date().toISOString();
  if (mode === 'mongodb') {
    await AdminModel.updateOne({ id }, { $set: { lastLoginAt: now, updatedAt: now } });
    return;
  }
  const store = loadLocalStore();
  const idx = store.admins.findIndex((a) => a.id === id);
  if (idx !== -1) {
    store.admins[idx] = { ...store.admins[idx], lastLoginAt: now, updatedAt: now };
    writeLocalStore(store);
  }
}

export async function getDashboardStats() {
  const [products, priceList, enquiries, settings] = await Promise.all([
    listProducts({ onlyActive: false }),
    listPriceList(false),
    listEnquiries(),
    getSettings(),
  ]);
  return {
    totalProducts: products.length,
    activeProducts: products.filter((p) => p.isActive).length,
    unconfirmedProducts: products.filter((p) => !p.isPriceConfirmed).length,
    totalPriceListItems: priceList.length,
    unconfirmedPriceListItems: priceList.filter((pl) => !pl.isPriceConfirmed).length,
    totalEnquiries: enquiries.length,
    newEnquiries: enquiries.filter((e) => e.status === 'New').length,
    detailsVerified: settings.detailsVerified,
    storageMode: mode,
    recentEnquiries: enquiries.slice(0, 6),
  };
}
