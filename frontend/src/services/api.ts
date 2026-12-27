import type {
  AdminUser,
  BusinessSettings,
  Category,
  DashboardStats,
  Enquiry,
  EnquiryStatus,
  PriceListItem,
  Product,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '/api';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
  errors?: Record<string, string[]>;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<ApiEnvelope<T>> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    throw new Error('Server returned an unexpected response');
  }
  if (!res.ok || !json?.success) {
    const err: any = new Error(json?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.errors = json?.errors;
    err.unavailableIds = json?.unavailableIds;
    throw err;
  }
  return json as ApiEnvelope<T>;
}

export function buildWhatsappLink(rawNumber: string, message: string): string {
  const digits = (rawNumber || '').replace(/\D+/g, '').slice(0, 15);
  if (!digits) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatPrice(amount: number, unit: string, isStartingPrice = false): string {
  const base = `Rs.${Number(amount).toFixed(2)} / ${unit}`;
  return isStartingPrice ? `${base} onwards` : base;
}

// ---------- Public API ----------
export async function fetchStorefrontData(): Promise<{
  settings: BusinessSettings;
  categories: Category[];
  products: Product[];
  priceList: PriceListItem[];
}> {
  const [settingsRes, categoriesRes, productsRes, priceListRes] = await Promise.all([
    request<BusinessSettings>('/settings'),
    request<Category[]>('/categories'),
    request<Product[]>('/products'),
    request<PriceListItem[]>('/price-list'),
  ]);
  return {
    settings: settingsRes.data,
    categories: categoriesRes.data,
    products: productsRes.data,
    priceList: priceListRes.data,
  };
}

export interface CustomerProfile {
  ownerName: string;
  mobileNumber: string;
  email: string;
  emailDomainVerified?: boolean;
  signedInAt: string;
}

export async function customerSignIn(payload: {
  ownerName: string;
  mobileNumber: string;
  email: string;
}) {
  return request<CustomerProfile>('/customer/sign-in', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitBulkEnquiry(payload: {
  businessName: string;
  productRequirement: string;
  quantity: number;
  quantityUnit?: string;
  phone?: string;
  email?: string;
  notes?: string;
}) {
  return request<{ id: string; referenceNumber: string; whatsappUrl: string; createdAt: string }>(
    '/enquiries',
    { method: 'POST', body: JSON.stringify({ ...payload, enquiryType: 'bulk' }) }
  );
}

export async function submitCartEnquiry(payload: {
  businessName?: string;
  phone?: string;
  notes?: string;
  items: Array<{ source: 'product' | 'pricelist'; id: string; quantity: number }>;
}) {
  return request<{
    id: string;
    referenceNumber: string;
    estimatedTotal: number;
    whatsappUrl: string;
    createdAt: string;
  }>('/enquiries/cart', { method: 'POST', body: JSON.stringify(payload) });
}

// ---------- Admin Auth ----------
export const adminAuthApi = {
  status: () => request<{ needsSetup: boolean }>('/admin/auth/status'),
  setup: (payload: { name: string; email: string; password: string }) =>
    request<{ token: string; admin: AdminUser }>('/admin/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; admin: AdminUser }>('/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: (token: string) => request<AdminUser>('/admin/auth/me', {}, token),
  logout: (token: string) => request<null>('/admin/auth/logout', { method: 'POST' }, token),
};

// ---------- Admin CRUD ----------
export const adminApi = {
  stats: (token: string) => request<DashboardStats>('/admin/dashboard/stats', {}, token),

  listCategories: (token: string) => request<Category[]>('/admin/categories', {}, token),
  createCategory: (token: string, payload: Partial<Category>) =>
    request<Category>('/admin/categories', { method: 'POST', body: JSON.stringify(payload) }, token),
  updateCategory: (token: string, id: string, payload: Partial<Category>) =>
    request<Category>(`/admin/categories/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }, token),
  deleteCategory: (token: string, id: string) =>
    request<null>(`/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  listProducts: (token: string) => request<Product[]>('/admin/products', {}, token),
  createProduct: (token: string, payload: Partial<Product>) =>
    request<Product>('/admin/products', { method: 'POST', body: JSON.stringify(payload) }, token),
  updateProduct: (token: string, id: string, payload: Partial<Product>) =>
    request<Product>(`/admin/products/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }, token),
  deleteProduct: (token: string, id: string) =>
    request<null>(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  listPriceList: (token: string) => request<PriceListItem[]>('/admin/price-list', {}, token),
  createPriceListItem: (token: string, payload: Partial<PriceListItem>) =>
    request<PriceListItem>('/admin/price-list', { method: 'POST', body: JSON.stringify(payload) }, token),
  updatePriceListItem: (token: string, id: string, payload: Partial<PriceListItem>) =>
    request<PriceListItem>(
      `/admin/price-list/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  deletePriceListItem: (token: string, id: string) =>
    request<null>(`/admin/price-list/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  listEnquiries: (token: string, params?: { status?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Enquiry[]>(`/admin/enquiries${suffix}`, {}, token);
  },
  updateEnquiryStatus: (token: string, id: string, status: EnquiryStatus) =>
    request<Enquiry>(
      `/admin/enquiries/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token
    ),
  updateEnquiryNotes: (token: string, id: string, adminNotes: string) =>
    request<Enquiry>(
      `/admin/enquiries/${encodeURIComponent(id)}/notes`,
      { method: 'PATCH', body: JSON.stringify({ adminNotes }) },
      token
    ),

  getSettings: (token: string) => request<BusinessSettings>('/admin/settings', {}, token),
  updateSettings: (token: string, payload: Partial<BusinessSettings>) =>
    request<BusinessSettings>('/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }, token),

  uploadImage: (token: string, file: File) => {
    const fd = new FormData();
    fd.append('image', file);
    return request<{ url: string; filename: string }>('/admin/upload', { method: 'POST', body: fd }, token);
  },
};
