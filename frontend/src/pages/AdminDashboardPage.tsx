import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  Search,
  Settings,
  Trash2,
  Edit3,
  X,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminApi, buildWhatsappLink, formatPrice } from '../services/api';
import type {
  BusinessSettings,
  Category,
  DashboardStats,
  Enquiry,
  EnquiryStatus,
  PriceListItem,
  Product,
} from '../types';

type TabKey = 'overview' | 'products' | 'pricelist' | 'enquiries' | 'settings';

const ENQUIRY_STATUSES: EnquiryStatus[] = ['New', 'Contacted', 'In Progress', 'Completed', 'Cancelled'];

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { token, admin, isAuthenticated, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [priceList, setPriceList] = useState<PriceListItem[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [settings, setSettings] = useState<BusinessSettings | null>(null);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState<string>('All');
  const [enquirySearch, setEnquirySearch] = useState('');

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Price list modal state
  const [priceModalOpen, setPriceModalOpen] = useState(false);
  const [editingPrice, setEditingPrice] = useState<Partial<PriceListItem> | null>(null);

  // Enquiry notes draft
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<BusinessSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const flash = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  };

  const loadAll = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [statsRes, catsRes, prodsRes, plRes, enqRes, setRes] = await Promise.all([
        adminApi.stats(token),
        adminApi.listCategories(token),
        adminApi.listProducts(token),
        adminApi.listPriceList(token),
        adminApi.listEnquiries(token, { status: enquiryStatusFilter, search: enquirySearch }),
        adminApi.getSettings(token),
      ]);
      setStats(statsRes.data);
      setCategories(catsRes.data);
      setProducts(prodsRes.data);
      setPriceList(plRes.data);
      setEnquiries(enqRes.data);
      setSettings(setRes.data);
      setSettingsDraft(setRes.data);
    } catch (err: any) {
      if (err?.status === 401) {
        await logout();
        navigate('/admin/login', { replace: true });
        return;
      }
      flash('err', err?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [token, enquiryStatusFilter, enquirySearch, logout, navigate]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      navigate('/admin/login', { replace: true });
      return;
    }
    loadAll();
  }, [isAuthenticated, token, navigate, loadAll]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const handleImageUpload = async (file: File, onUrl: (url: string) => void) => {
    if (!token) return;
    setUploadingImage(true);
    try {
      const res = await adminApi.uploadImage(token, file);
      onUrl(res.data.url);
      flash('ok', 'Image uploaded successfully.');
    } catch (err) {
      flash('err', (err as Error).message || 'Image upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  const openNewProduct = () => {
    setEditingProduct({
      name: '',
      description: '',
      categoryId: categories[0]?.id || '',
      image: '',
      sizeOrSpecification: '',
      price: 0,
      priceUnit: 'pc',
      isStartingPrice: false,
      minimumOrderQuantity: 100,
      isPriceConfirmed: false,
      isActive: true,
      isFeatured: false,
      displayOrder: products.length + 1,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingProduct) return;
    try {
      const payload = {
        name: editingProduct.name || '',
        description: editingProduct.description || '',
        categoryId: editingProduct.categoryId || categories[0]?.id || 'cat-areca-plates',
        image: editingProduct.image || '',
        sizeOrSpecification: editingProduct.sizeOrSpecification || '',
        price: Number(editingProduct.price) || 0,
        priceUnit: editingProduct.priceUnit || 'pc',
        isStartingPrice: Boolean(editingProduct.isStartingPrice),
        minimumOrderQuantity: Math.max(1, Number(editingProduct.minimumOrderQuantity) || 1),
        isPriceConfirmed: Boolean(editingProduct.isPriceConfirmed),
        isActive: editingProduct.isActive !== false,
        isFeatured: Boolean(editingProduct.isFeatured),
        displayOrder: Number(editingProduct.displayOrder) || 0,
      };
      if (editingProduct.id) {
        await adminApi.updateProduct(token, editingProduct.id, payload);
        flash('ok', 'Product updated.');
      } else {
        await adminApi.createProduct(token, payload);
        flash('ok', 'Product created.');
      }
      setProductModalOpen(false);
      setEditingProduct(null);
      await loadAll();
    } catch (err) {
      flash('err', (err as Error).message || 'Failed to save product');
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!token) return;
    if (!window.confirm(`Delete product "${name}"?`)) return;
    try {
      await adminApi.deleteProduct(token, id);
      flash('ok', 'Product deleted.');
      await loadAll();
    } catch (err) {
      flash('err', (err as Error).message || 'Failed to delete product');
    }
  };

  const openNewPrice = () => {
    setEditingPrice({
      productId: products[0]?.id || '',
      displayName: '',
      specification: '',
      amount: 0,
      unit: 'pc',
      isStartingPrice: false,
      isPriceConfirmed: false,
      isActive: true,
      displayOrder: priceList.length + 1,
    });
    setPriceModalOpen(true);
  };

  const handleSavePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingPrice) return;
    try {
      const payload = {
        productId: editingPrice.productId || '',
        displayName: editingPrice.displayName || '',
        specification: editingPrice.specification || '',
        amount: Number(editingPrice.amount) || 0,
        unit: editingPrice.unit || 'pc',
        isStartingPrice: Boolean(editingPrice.isStartingPrice),
        isPriceConfirmed: Boolean(editingPrice.isPriceConfirmed),
        isActive: editingPrice.isActive !== false,
        displayOrder: Number(editingPrice.displayOrder) || 0,
      };
      if (editingPrice.id) {
        await adminApi.updatePriceListItem(token, editingPrice.id, payload);
        flash('ok', 'Price list item updated.');
      } else {
        await adminApi.createPriceListItem(token, payload);
        flash('ok', 'Price list item added.');
      }
      setPriceModalOpen(false);
      setEditingPrice(null);
      await loadAll();
    } catch (err) {
      flash('err', (err as Error).message || 'Failed to save price list item');
    }
  };

  const handleDeletePrice = async (id: string, name: string) => {
    if (!token) return;
    if (!window.confirm(`Delete "${name}" from price list?`)) return;
    try {
      await adminApi.deletePriceListItem(token, id);
      flash('ok', 'Price list item deleted.');
      await loadAll();
    } catch (err) {
      flash('err', (err as Error).message || 'Failed to delete item');
    }
  };

  const handleStatusChange = async (id: string, status: EnquiryStatus) => {
    if (!token) return;
    try {
      await adminApi.updateEnquiryStatus(token, id, status);
      flash('ok', `Status updated to ${status}.`);
      if (selectedEnquiry?.id === id) {
        setSelectedEnquiry({ ...selectedEnquiry, status });
      }
      await loadAll();
    } catch (err) {
      flash('err', (err as Error).message || 'Failed to update status');
    }
  };

  const handleSaveNotes = async () => {
    if (!token || !selectedEnquiry) return;
    try {
      await adminApi.updateEnquiryNotes(token, selectedEnquiry.id, notesDraft);
      setSelectedEnquiry({ ...selectedEnquiry, adminNotes: notesDraft });
      flash('ok', 'Notes saved.');
      await loadAll();
    } catch (err) {
      flash('err', (err as Error).message || 'Failed to save notes');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !settingsDraft) return;
    setSavingSettings(true);
    try {
      const res = await adminApi.updateSettings(token, settingsDraft);
      setSettings(res.data);
      setSettingsDraft(res.data);
      flash('ok', 'Business settings updated on storefront.');
    } catch (err) {
      flash('err', (err as Error).message || 'Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  if (!isAuthenticated || !token) return null;

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'products', label: 'Products', icon: <Package className="w-4 h-4" /> },
    { key: 'pricelist', label: 'Price List', icon: <ListOrdered className="w-4 h-4" /> },
    { key: 'enquiries', label: 'Enquiries', icon: <MessageSquare className="w-4 h-4" /> },
    { key: 'settings', label: 'Business Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#f6f8f5] flex flex-col">
      {/* Top Bar */}
      <header className="bg-[#0b4c2a] text-white px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-serif-brand text-[16px] sm:text-[18px] font-bold tracking-[0.01em] whitespace-nowrap">
            Harrish Bala Admin
          </span>
          <span className="hidden sm:inline text-white/40">|</span>
          <span className="hidden sm:inline text-[12px] text-white/80 truncate">{admin?.email}</span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white/90 hover:text-white whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Store</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 flex-1">
        {/* Tabs */}
        <nav className="flex flex-wrap items-center gap-1.5 border-b border-[#dfe5dc] pb-3 mb-6">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0b4c2a] text-white'
                    : 'text-[#374151] hover:bg-[#e9efe6]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {feedback && (
          <div
            role="status"
            className={`mb-5 rounded-md px-4 py-2.5 text-[12.5px] font-medium border ${
              feedback.type === 'ok'
                ? 'bg-[#f0fdf4] border-[#bbf7d0] text-[#166534]'
                : 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-7 h-7 border-2 border-[#0b4c2a]/20 border-t-[#0b4c2a] rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && stats && (
              <div className="space-y-6">
                {(!stats.detailsVerified || stats.unconfirmedProducts > 0 || stats.unconfirmedPriceListItems > 0) && (
                  <div className="bg-[#fffbeb] border border-[#fde68a] rounded-lg p-4 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" />
                    <div className="text-[12.5px] text-[#78350f] leading-relaxed">
                      <p className="font-semibold">Owner Verification Reminder</p>
                      <p className="mt-0.5">
                        Initial product rates ({stats.unconfirmedProducts} products, {stats.unconfirmedPriceListItems} price-list rows) and contact details were seeded from the reference screenshot. Please confirm exact rates, phone numbers, and WhatsApp number in the Products, Price List, and Business Settings tabs before going live.
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-[#e3e8e1] rounded-lg p-4">
                    <p className="text-[11.5px] text-[#6b7280] font-medium">Total Products</p>
                    <p className="text-[26px] font-bold text-[#0b4c2a] tabular-nums mt-1">{stats.totalProducts}</p>
                    <p className="text-[11px] text-[#6b7280] mt-0.5 tabular-nums">{stats.activeProducts} active</p>
                  </div>
                  <div className="bg-white border border-[#e3e8e1] rounded-lg p-4">
                    <p className="text-[11.5px] text-[#6b7280] font-medium">Price List Entries</p>
                    <p className="text-[26px] font-bold text-[#0b4c2a] tabular-nums mt-1">{stats.totalPriceListItems}</p>
                    <p className="text-[11px] text-[#6b7280] mt-0.5 tabular-nums">
                      {stats.unconfirmedPriceListItems} pending check
                    </p>
                  </div>
                  <div className="bg-white border border-[#e3e8e1] rounded-lg p-4">
                    <p className="text-[11.5px] text-[#6b7280] font-medium">Total Enquiries</p>
                    <p className="text-[26px] font-bold text-[#0b4c2a] tabular-nums mt-1">{stats.totalEnquiries}</p>
                    <p className="text-[11px] text-[#6b7280] mt-0.5">Bulk &amp; cart orders</p>
                  </div>
                  <div className="bg-white border border-[#e3e8e1] rounded-lg p-4">
                    <p className="text-[11.5px] text-[#6b7280] font-medium">New Enquiries</p>
                    <p className="text-[26px] font-bold text-[#249e54] tabular-nums mt-1">{stats.newEnquiries}</p>
                    <p className="text-[11px] text-[#6b7280] mt-0.5">Awaiting follow-up</p>
                  </div>
                </div>

                <div className="bg-white border border-[#e3e8e1] rounded-lg overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#eef1ec] flex items-center justify-between">
                    <h2 className="font-serif-brand text-[16px] font-bold text-[#0b4c2a]">Recent Enquiries</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('enquiries')}
                      className="text-[12px] font-medium text-[#0b4c2a] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  {stats.recentEnquiries.length === 0 ? (
                    <p className="px-5 py-8 text-[13px] text-[#6b7280] text-center">
                      No enquiries yet. Submissions from the Bulk Order form and Cart drawer will appear here.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[12.5px]">
                        <thead className="bg-[#fafbf6] text-[#4b5563] border-b border-[#eef1ec]">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Reference</th>
                            <th className="px-4 py-2.5 font-semibold">Business / Name</th>
                            <th className="px-4 py-2.5 font-semibold">Requirement</th>
                            <th className="px-4 py-2.5 font-semibold">Qty</th>
                            <th className="px-4 py-2.5 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#eef1ec]">
                          {stats.recentEnquiries.map((e) => (
                            <tr key={e.id} className="hover:bg-[#fafbf6]">
                              <td className="px-4 py-2.5 font-medium tabular-nums text-[#0b4c2a] whitespace-nowrap">
                                {e.referenceNumber}
                              </td>
                              <td className="px-4 py-2.5">{e.businessName}</td>
                              <td className="px-4 py-2.5 text-[#4b5563] max-w-[260px] truncate">{e.productRequirement}</td>
                              <td className="px-4 py-2.5 tabular-nums whitespace-nowrap">
                                {e.quantity} {e.quantityUnit}
                              </td>
                              <td className="px-4 py-2.5 font-medium whitespace-nowrap">{e.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PRODUCTS TAB */}
            {activeTab === 'products' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-serif-brand text-[18px] font-bold text-[#0b4c2a]">
                    Products ({products.length})
                  </h2>
                  <button
                    type="button"
                    onClick={openNewProduct}
                    className="inline-flex items-center gap-1.5 bg-[#0b4c2a] hover:bg-[#093e24] text-white rounded-full px-4 py-2 text-[11.5px] font-bold uppercase tracking-[0.04em] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Product</span>
                  </button>
                </div>

                <div className="bg-white border border-[#e3e8e1] rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[12.5px]">
                      <thead className="bg-[#fafbf6] text-[#4b5563] border-b border-[#eef1ec]">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Product</th>
                          <th className="px-4 py-2.5 font-semibold">Size / Spec</th>
                          <th className="px-4 py-2.5 font-semibold">Price</th>
                          <th className="px-4 py-2.5 font-semibold">Status</th>
                          <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef1ec]">
                        {products.map((p) => (
                          <tr key={p.id} className="hover:bg-[#fafbf6]">
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-3">
                                {p.image ? (
                                  <img
                                    src={p.image}
                                    alt={p.name}
                                    className="w-11 h-8 rounded object-cover border border-[#e5e7eb] shrink-0"
                                  />
                                ) : (
                                  <div className="w-11 h-8 rounded bg-[#eff3e5] flex items-center justify-center shrink-0">
                                    <ImageIcon className="w-4 h-4 text-[#0b4c2a]" />
                                  </div>
                                )}
                                <div>
                                  <p className="font-semibold text-[#1f2937]">{p.name}</p>
                                  <p className="text-[11px] text-[#6b7280]">
                                    Order #{p.displayOrder}
                                    {p.isFeatured ? ' · Featured' : ''}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-[#4b5563]">{p.sizeOrSpecification || '—'}</td>
                            <td className="px-4 py-2.5 font-semibold text-[#0b4c2a] tabular-nums whitespace-nowrap">
                              {formatPrice(p.price, p.priceUnit, p.isStartingPrice)}
                            </td>
                            <td className="px-4 py-2.5 text-[11.5px] whitespace-nowrap">
                              <span className={p.isActive ? 'text-[#166534]' : 'text-[#9ca3af]'}>
                                {p.isActive ? 'Active' : 'Hidden'}
                              </span>
                              <span className="mx-1.5 text-[#d1d5db]">·</span>
                              <span className={p.isPriceConfirmed ? 'text-[#166534]' : 'text-[#b45309]'}>
                                {p.isPriceConfirmed ? 'Verified' : 'Pending check'}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct(p);
                                  setProductModalOpen(true);
                                }}
                                aria-label={`Edit ${p.name}`}
                                className="inline-flex items-center justify-center p-1.5 text-[#374151] hover:text-[#0b4c2a] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p.id, p.name)}
                                aria-label={`Delete ${p.name}`}
                                className="inline-flex items-center justify-center p-1.5 text-[#6b7280] hover:text-[#dc2626] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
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

            {/* PRICE LIST TAB */}
            {activeTab === 'pricelist' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-serif-brand text-[18px] font-bold text-[#0b4c2a]">
                    Price List ({priceList.length})
                  </h2>
                  <button
                    type="button"
                    onClick={openNewPrice}
                    className="inline-flex items-center gap-1.5 bg-[#0b4c2a] hover:bg-[#093e24] text-white rounded-full px-4 py-2 text-[11.5px] font-bold uppercase tracking-[0.04em] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Row</span>
                  </button>
                </div>

                <div className="bg-white border border-[#e3e8e1] rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[12.5px]">
                      <thead className="bg-[#fafbf6] text-[#4b5563] border-b border-[#eef1ec]">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Display Name</th>
                          <th className="px-4 py-2.5 font-semibold">Rate</th>
                          <th className="px-4 py-2.5 font-semibold">Order</th>
                          <th className="px-4 py-2.5 font-semibold">Status</th>
                          <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef1ec]">
                        {priceList.map((pl) => (
                          <tr key={pl.id} className="hover:bg-[#fafbf6]">
                            <td className="px-4 py-2.5 font-medium text-[#1f2937]">{pl.displayName}</td>
                            <td className="px-4 py-2.5 font-semibold text-[#0b4c2a] tabular-nums whitespace-nowrap">
                              {formatPrice(pl.amount, pl.unit, pl.isStartingPrice)}
                            </td>
                            <td className="px-4 py-2.5 tabular-nums text-[#6b7280]">{pl.displayOrder}</td>
                            <td className="px-4 py-2.5 text-[11.5px] whitespace-nowrap">
                              <span className={pl.isActive ? 'text-[#166534]' : 'text-[#9ca3af]'}>
                                {pl.isActive ? 'Active' : 'Hidden'}
                              </span>
                              <span className="mx-1.5 text-[#d1d5db]">·</span>
                              <span className={pl.isPriceConfirmed ? 'text-[#166534]' : 'text-[#b45309]'}>
                                {pl.isPriceConfirmed ? 'Verified' : 'Pending check'}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPrice(pl);
                                  setPriceModalOpen(true);
                                }}
                                aria-label={`Edit ${pl.displayName}`}
                                className="inline-flex items-center justify-center p-1.5 text-[#374151] hover:text-[#0b4c2a] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePrice(pl.id, pl.displayName)}
                                aria-label={`Delete ${pl.displayName}`}
                                className="inline-flex items-center justify-center p-1.5 text-[#6b7280] hover:text-[#dc2626] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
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

            {/* ENQUIRIES TAB */}
            {activeTab === 'enquiries' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {['All', ...ENQUIRY_STATUSES].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setEnquiryStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-md text-[11.5px] font-semibold cursor-pointer ${
                          enquiryStatusFilter === st
                            ? 'bg-[#0b4c2a] text-white'
                            : 'bg-white border border-[#d1d5db] text-[#374151] hover:bg-[#eff3e5]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-[240px]">
                    <Search className="w-3.5 h-3.5 text-[#9ca3af] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={enquirySearch}
                      onChange={(e) => setEnquirySearch(e.target.value)}
                      placeholder="Search ref, name, product..."
                      className="w-full bg-white border border-[#d1d5db] rounded-md pl-8 pr-3 py-1.5 text-[12px] focus:border-[#0b4c2a] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="bg-white border border-[#e3e8e1] rounded-lg overflow-hidden">
                  {enquiries.length === 0 ? (
                    <p className="px-5 py-10 text-[13px] text-[#6b7280] text-center">
                      No enquiries match your filter.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[12.5px]">
                        <thead className="bg-[#fafbf6] text-[#4b5563] border-b border-[#eef1ec]">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Ref</th>
                            <th className="px-4 py-2.5 font-semibold">Type</th>
                            <th className="px-4 py-2.5 font-semibold">Business / Name</th>
                            <th className="px-4 py-2.5 font-semibold">Product</th>
                            <th className="px-4 py-2.5 font-semibold">Qty</th>
                            <th className="px-4 py-2.5 font-semibold">Status</th>
                            <th className="px-4 py-2.5 font-semibold text-right">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#eef1ec]">
                          {enquiries.map((eq) => (
                            <tr key={eq.id} className="hover:bg-[#fafbf6]">
                              <td className="px-4 py-2.5 font-semibold text-[#0b4c2a] tabular-nums whitespace-nowrap">
                                {eq.referenceNumber}
                              </td>
                              <td className="px-4 py-2.5 capitalize text-[#6b7280]">{eq.enquiryType}</td>
                              <td className="px-4 py-2.5 font-medium">{eq.businessName}</td>
                              <td className="px-4 py-2.5 max-w-[220px] truncate text-[#4b5563]">{eq.productRequirement}</td>
                              <td className="px-4 py-2.5 tabular-nums whitespace-nowrap">
                                {eq.quantity} {eq.quantityUnit}
                              </td>
                              <td className="px-4 py-2.5">
                                <select
                                  value={eq.status}
                                  onChange={(e) => handleStatusChange(eq.id, e.target.value as EnquiryStatus)}
                                  aria-label={`Status for ${eq.referenceNumber}`}
                                  className="border border-[#d1d5db] rounded px-2 py-1 text-[11.5px] bg-white focus:border-[#0b4c2a] focus:outline-none"
                                >
                                  {ENQUIRY_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-2.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedEnquiry(eq);
                                    setNotesDraft(eq.adminNotes || '');
                                  }}
                                  className="text-[11.5px] font-semibold text-[#0b4c2a] hover:underline cursor-pointer"
                                >
                                  View / Notes
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SETTINGS TAB */}
            {activeTab === 'settings' && settingsDraft && (
              <form onSubmit={handleSaveSettings} className="bg-white border border-[#e3e8e1] rounded-lg p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[#eef1ec] pb-3">
                  <div>
                    <h2 className="font-serif-brand text-[18px] font-bold text-[#0b4c2a]">Business Settings</h2>
                    <p className="text-[12px] text-[#6b7280]">Changes update the live storefront immediately.</p>
                  </div>
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="bg-[#0b4c2a] hover:bg-[#093e24] disabled:opacity-60 text-white rounded-full px-5 py-2 text-[11.5px] font-bold uppercase tracking-[0.04em] cursor-pointer"
                  >
                    {savingSettings ? 'Saving...' : 'Save Settings'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Company Name</label>
                    <input
                      type="text"
                      value={settingsDraft.companyName}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, companyName: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">WhatsApp Number (digits with country code)</label>
                    <input
                      type="text"
                      value={settingsDraft.whatsappNumber}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })}
                      placeholder="919043548257"
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Header Brand Title</label>
                    <input
                      type="text"
                      value={settingsDraft.headerBrandTitle}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, headerBrandTitle: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Header Brand Subtitle</label>
                    <input
                      type="text"
                      value={settingsDraft.headerBrandSubtitle}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, headerBrandSubtitle: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Announcement Bar Text</label>
                    <input
                      type="text"
                      value={settingsDraft.announcementText}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, announcementText: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Hero Heading Line 1</label>
                    <input
                      type="text"
                      value={settingsDraft.heroTitleLine1}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, heroTitleLine1: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Hero Heading Line 2</label>
                    <input
                      type="text"
                      value={settingsDraft.heroTitleLine2}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, heroTitleLine2: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Hero Description</label>
                    <textarea
                      rows={2}
                      value={settingsDraft.heroDescription}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, heroDescription: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Featured Product (Hero Add to Cart)</label>
                    <select
                      value={settingsDraft.featuredProductId}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, featuredProductId: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px] bg-white"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Tagline</label>
                    <input
                      type="text"
                      value={settingsDraft.tagline}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Primary Business Name</label>
                    <input
                      type="text"
                      value={settingsDraft.primaryBusinessName}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, primaryBusinessName: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Primary Contact Numbers</label>
                    <input
                      type="text"
                      value={settingsDraft.primaryContactNumbers}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, primaryContactNumbers: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Secondary Business Name</label>
                    <input
                      type="text"
                      value={settingsDraft.secondaryBusinessName}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, secondaryBusinessName: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Secondary Contact Numbers</label>
                    <input
                      type="text"
                      value={settingsDraft.secondaryContactNumbers}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, secondaryContactNumbers: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Email</label>
                    <input
                      type="email"
                      value={settingsDraft.email}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Website</label>
                    <input
                      type="text"
                      value={settingsDraft.website}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, website: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Address / Locations</label>
                    <input
                      type="text"
                      value={settingsDraft.address}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, address: e.target.value })}
                      className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Hero Image URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={settingsDraft.heroImage}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, heroImage: e.target.value })}
                        className="flex-1 border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                      />
                      <label className="inline-flex items-center gap-1 border border-[#d1d5db] rounded-md px-3 py-2 text-[11.5px] font-semibold text-[#374151] hover:bg-[#eff3e5] cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingImage ? '...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleImageUpload(file, (url) => setSettingsDraft({ ...settingsDraft, heroImage: url }));
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Logo Image URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={settingsDraft.logo}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, logo: e.target.value })}
                        className="flex-1 border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                      />
                      <label className="inline-flex items-center gap-1 border border-[#d1d5db] rounded-md px-3 py-2 text-[11.5px] font-semibold text-[#374151] hover:bg-[#eff3e5] cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingImage ? '...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleImageUpload(file, (url) => setSettingsDraft({ ...settingsDraft, logo: url }));
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#1f2937] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settingsDraft.detailsVerified)}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, detailsVerified: e.target.checked })}
                    className="rounded border-[#d1d5db] text-[#0b4c2a]"
                  />
                  <span>I have verified all business phone numbers, email, WhatsApp number, and address</span>
                </label>
              </form>
            )}
          </>
        )}
      </div>

      {/* Product Modal */}
      {productModalOpen && editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white rounded-lg max-w-[520px] w-full max-h-[90vh] overflow-y-auto p-5 space-y-3.5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#eef1ec] pb-3">
              <h3 className="font-serif-brand text-[17px] font-bold text-[#0b4c2a]">
                {editingProduct.id ? 'Edit Product' : 'Add Product'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1 text-[#6b7280] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Category</label>
                <select
                  value={editingProduct.categoryId || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, categoryId: e.target.value })}
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px] bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Size / Spec</label>
                <input
                  type="text"
                  value={editingProduct.sizeOrSpecification || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, sizeOrSpecification: e.target.value })}
                  placeholder='e.g. 5" - 12" Round'
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Price (Rs.)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={editingProduct.price ?? 0}
                  onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Unit</label>
                <input
                  type="text"
                  required
                  value={editingProduct.priceUnit || 'pc'}
                  onChange={(e) => setEditingProduct({ ...editingProduct, priceUnit: e.target.value })}
                  placeholder="pc, pack, roll, bottle"
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Min Order Qty</label>
                <input
                  type="number"
                  min={1}
                  value={editingProduct.minimumOrderQuantity ?? 1}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, minimumOrderQuantity: Number(e.target.value) })
                  }
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Display Order</label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.displayOrder ?? 0}
                  onChange={(e) => setEditingProduct({ ...editingProduct, displayOrder: Number(e.target.value) })}
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px] tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Image URL or Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingProduct.image || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                    placeholder="/images/areca-leaf-plates.jpg"
                    className="flex-1 border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                  />
                  <label className="inline-flex items-center gap-1 border border-[#d1d5db] rounded-md px-3 py-2 text-[11.5px] font-semibold text-[#374151] hover:bg-[#eff3e5] cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file, (url) => setEditingProduct({ ...editingProduct, image: url }));
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingProduct.description || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-[12px] text-[#374151] pt-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.isStartingPrice)}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isStartingPrice: e.target.checked })}
                />
                <span>Show &ldquo;onwards&rdquo;</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.isPriceConfirmed)}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isPriceConfirmed: e.target.checked })}
                />
                <span>Price verified</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.isActive !== false}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isActive: e.target.checked })}
                />
                <span>Active</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.isFeatured)}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })}
                />
                <span>Featured in Hero</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#eef1ec]">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-4 py-2 text-[12px] font-semibold text-[#4b5563] hover:text-[#111827] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#0b4c2a] hover:bg-[#093e24] text-white rounded-full px-5 py-2 text-[12px] font-bold uppercase tracking-[0.04em] cursor-pointer"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Price List Modal */}
      {priceModalOpen && editingPrice && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form onSubmit={handleSavePrice} className="bg-white rounded-lg max-w-[460px] w-full p-5 space-y-3.5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#eef1ec] pb-3">
              <h3 className="font-serif-brand text-[17px] font-bold text-[#0b4c2a]">
                {editingPrice.id ? 'Edit Price List Entry' : 'Add Price List Entry'}
              </h3>
              <button
                type="button"
                onClick={() => setPriceModalOpen(false)}
                className="p-1 text-[#6b7280] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={editingPrice.displayName || ''}
                  onChange={(e) => setEditingPrice({ ...editingPrice, displayName: e.target.value })}
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Amount (Rs.)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={editingPrice.amount ?? 0}
                  onChange={(e) => setEditingPrice({ ...editingPrice, amount: Number(e.target.value) })}
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Unit</label>
                <input
                  type="text"
                  required
                  value={editingPrice.unit || 'pc'}
                  onChange={(e) => setEditingPrice({ ...editingPrice, unit: e.target.value })}
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Display Order</label>
                <input
                  type="number"
                  min={0}
                  value={editingPrice.displayOrder ?? 0}
                  onChange={(e) => setEditingPrice({ ...editingPrice, displayOrder: Number(e.target.value) })}
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Linked Product</label>
                <select
                  value={editingPrice.productId || ''}
                  onChange={(e) => setEditingPrice({ ...editingPrice, productId: e.target.value })}
                  className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px] bg-white"
                >
                  <option value="">None</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-[12px] text-[#374151] pt-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingPrice.isStartingPrice)}
                  onChange={(e) => setEditingPrice({ ...editingPrice, isStartingPrice: e.target.checked })}
                />
                <span>Show &ldquo;onwards&rdquo;</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingPrice.isPriceConfirmed)}
                  onChange={(e) => setEditingPrice({ ...editingPrice, isPriceConfirmed: e.target.checked })}
                />
                <span>Price verified</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPrice.isActive !== false}
                  onChange={(e) => setEditingPrice({ ...editingPrice, isActive: e.target.checked })}
                />
                <span>Active</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#eef1ec]">
              <button
                type="button"
                onClick={() => setPriceModalOpen(false)}
                className="px-4 py-2 text-[12px] font-semibold text-[#4b5563] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#0b4c2a] hover:bg-[#093e24] text-white rounded-full px-5 py-2 text-[12px] font-bold uppercase tracking-[0.04em] cursor-pointer"
              >
                Save Entry
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Enquiry Detail Modal */}
      {selectedEnquiry && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-[520px] w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#eef1ec] pb-3">
              <div>
                <h3 className="font-serif-brand text-[17px] font-bold text-[#0b4c2a] tabular-nums">
                  {selectedEnquiry.referenceNumber}
                </h3>
                <p className="text-[11.5px] text-[#6b7280] capitalize">
                  {selectedEnquiry.enquiryType} enquiry · {new Date(selectedEnquiry.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEnquiry(null)}
                className="p-1 text-[#6b7280] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-[12.5px] space-y-1.5">
              <p><strong className="text-[#374151]">Business / Name:</strong> {selectedEnquiry.businessName}</p>
              {selectedEnquiry.phone && (
                <p><strong className="text-[#374151]">Phone:</strong> {selectedEnquiry.phone}</p>
              )}
              <p><strong className="text-[#374151]">Requirement:</strong> {selectedEnquiry.productRequirement}</p>
              <p>
                <strong className="text-[#374151]">Quantity:</strong>{' '}
                <span className="tabular-nums">{selectedEnquiry.quantity} {selectedEnquiry.quantityUnit}</span>
              </p>
              {selectedEnquiry.notes && (
                <p><strong className="text-[#374151]">Customer Notes:</strong> {selectedEnquiry.notes}</p>
              )}
            </div>

            {selectedEnquiry.items && selectedEnquiry.items.length > 0 && (
              <div className="border border-[#e3e8e1] rounded-md overflow-hidden">
                <table className="w-full text-left text-[12px]">
                  <thead className="bg-[#fafbf6] text-[#4b5563]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Item</th>
                      <th className="px-3 py-2 font-semibold">Qty</th>
                      <th className="px-3 py-2 font-semibold text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef1ec]">
                    {selectedEnquiry.items.map((it) => (
                      <tr key={it.itemId}>
                        <td className="px-3 py-2">{it.name}</td>
                        <td className="px-3 py-2 tabular-nums">
                          {it.quantity} {it.unit}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">Rs.{it.lineTotal.toFixed(2)}</td>
                      </tr>
                    ))}
                    <tr className="bg-[#fafbf6] font-bold text-[#0b4c2a]">
                      <td className="px-3 py-2" colSpan={2}>Estimated Total</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        Rs.{selectedEnquiry.estimatedTotal.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            <div>
              <label className="block text-[11.5px] font-semibold text-[#374151] mb-1">Internal Admin Notes</label>
              <textarea
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Add follow-up details, quoted rate, dispatch date..."
                className="w-full border border-[#d1d5db] rounded-md px-3 py-2 text-[12.5px]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#eef1ec]">
              {selectedEnquiry.phone ? (
                <a
                  href={buildWhatsappLink(
                    selectedEnquiry.phone,
                    `Hello ${selectedEnquiry.businessName}, regarding your enquiry ${selectedEnquiry.referenceNumber} for ${selectedEnquiry.productRequirement} (${selectedEnquiry.quantity} ${selectedEnquiry.quantityUnit}) from ${settings?.companyName || 'Harrish Bala Enterprises'}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#2dbd65] hover:bg-[#249e54] text-white rounded-full px-4 py-1.5 text-[11.5px] font-semibold"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Reply on WhatsApp</span>
                </a>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedEnquiry(null)}
                  className="px-4 py-2 text-[12px] font-semibold text-[#4b5563] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="bg-[#0b4c2a] hover:bg-[#093e24] text-white rounded-full px-5 py-2 text-[12px] font-bold uppercase tracking-[0.04em] cursor-pointer"
                >
                  Save Notes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
