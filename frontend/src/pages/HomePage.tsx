import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { AnnouncementBar } from '../components/AnnouncementBar';
import { Header, type CollectionGroupKey } from '../components/Header';
import { Hero } from '../components/Hero';
import { EcoPromiseStrip } from '../components/EcoPromiseStrip';
import { ProductGrid } from '../components/ProductGrid';
import { BulkEnquiryForm } from '../components/BulkEnquiryForm';
import { Footer } from '../components/Footer';
import { CartDrawer } from '../components/CartDrawer';
import { FloatingWhatsAppButton } from '../components/FloatingWhatsAppButton';
import { CustomerSignInModal } from '../components/CustomerSignInModal';
import { RotatingHbCupIntro } from '../components/RotatingHbCupIntro';
import { useCart } from '../context/CartContext';
import { fetchStorefrontData, type CustomerProfile } from '../services/api';
import type { BusinessSettings, Category, PriceListItem, Product } from '../types';

const CUSTOMER_STORAGE_KEY = 'hbe_customer_session_v1';

function readStoredCustomer(): CustomerProfile | null {
  try {
    const raw = sessionStorage.getItem(CUSTOMER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomerProfile;
    if (parsed?.ownerName && parsed?.mobileNumber && parsed?.email) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function HomePage() {
  const { lastAddedLabel } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [priceList, setPriceList] = useState<PriceListItem[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<CollectionGroupKey>('all');
  const [customer, setCustomer] = useState<CustomerProfile | null>(() => readStoredCustomer());
  const [signInOpen, setSignInOpen] = useState(false);
  const [signInToast, setSignInToast] = useState<string | null>(null);
  const [introVisible, setIntroVisible] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleIntroFinish = useCallback(() => {
    setIntroVisible(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIntroVisible(true);
  }, []);

  const handleCustomerSignedIn = useCallback((profile: CustomerProfile) => {
    setCustomer(profile);
    try {
      sessionStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore storage errors
    }
    setSignInToast(`Welcome, ${profile.ownerName}`);
    window.setTimeout(() => setSignInToast(null), 3200);
  }, []);

  const handleCustomerSignOut = useCallback(() => {
    setCustomer(null);
    try {
      sessionStorage.removeItem(CUSTOMER_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setSignInToast('Signed out');
    window.setTimeout(() => setSignInToast(null), 2200);
  }, []);

  const rawPage = Number(searchParams.get('page'));
  const currentPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const handlePageChange = useCallback(
    (page: number) => {
      const next = new URLSearchParams(searchParams);
      if (page <= 1) {
        next.delete('page');
      } else {
        next.set('page', String(page));
      }
      setSearchParams(next, { replace: false });
    },
    [searchParams, setSearchParams]
  );

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchStorefrontData();
      setSettings(data.settings);
      setCategories(data.categories);
      setProducts(data.products);
      setPriceList(data.priceList);
    } catch (err) {
      setError((err as Error).message || 'Unable to load storefront data right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const featuredProduct = useMemo(() => {
    if (!settings) return products[0];
    return (
      products.find((p) => p.id === settings.featuredProductId) ||
      products.find((p) => p.isFeatured) ||
      products[0]
    );
  }, [products, settings]);

  return (
    <>
      <RotatingHbCupIntro visible={introVisible} onFinish={handleIntroFinish} />

      {loading ? (
        <div className="min-h-screen flex flex-col bg-white">
          <div className="h-8 bg-[#16422a]" />
          <div className="h-[72px] border-b border-[#e3e6dd] bg-white" />
          <div className="bg-[#eef2ea] py-20 px-6 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-[#16422a]">
              <div className="w-7 h-7 border-2 border-[#16422a]/25 border-t-[#16422a] rounded-full animate-spin" />
              <p className="text-sm font-medium">Loading tableware collection...</p>
            </div>
          </div>
        </div>
      ) : error || !settings ? (
        <div className="min-h-screen flex items-center justify-center bg-[#f6f7f2] px-4">
          <div className="max-w-md w-full bg-white border border-[#e3e6dd] rounded-sm p-7 text-center">
            <h1 className="font-serif-brand text-xl font-bold text-[#16422a]">Storefront Unavailable</h1>
            <p className="text-sm text-[#5c665e] mt-2">{error || 'Unable to connect to the server.'}</p>
            <button
              type="button"
              onClick={loadData}
              className="mt-5 inline-flex items-center gap-2 bg-[#16422a] hover:bg-[#0f2f1e] text-white rounded-sm px-5 py-2.5 text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="min-h-screen flex flex-col bg-white text-[#1e2420]">
          <AnnouncementBar text={settings.announcementText} />
          <Header
            settings={settings}
            customer={customer}
            onOpenSignIn={() => setSignInOpen(true)}
            onSelectCollection={(group) => {
              setSelectedGroup(group);
              handlePageChange(1);
            }}
          />

          <main className="flex-1">
            <Hero
              settings={settings}
              featuredProduct={featuredProduct}
              onReplayIntro={handleReplayIntro}
              onSelectCollection={(group) => {
                setSelectedGroup(group);
                handlePageChange(1);
              }}
            />
            <EcoPromiseStrip />
            <ProductGrid
              products={products}
              categories={categories}
              settings={settings}
              selectedGroup={selectedGroup}
              onGroupChange={setSelectedGroup}
              currentPage={currentPage}
              onPageChange={handlePageChange}
            />
            <BulkEnquiryForm
              settings={settings}
              products={products}
              priceList={priceList}
              customer={customer}
            />
          </main>

          <Footer settings={settings} />
          <CartDrawer settings={settings} />
          <FloatingWhatsAppButton settings={settings} />
          <CustomerSignInModal
            open={signInOpen}
            onClose={() => setSignInOpen(false)}
            customer={customer}
            onSignedIn={handleCustomerSignedIn}
            onSignOut={handleCustomerSignOut}
          />

          {(lastAddedLabel || signInToast) && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 bg-[#16422a] text-white text-[12.5px] font-medium px-5 py-2.5 rounded-sm shadow-lg animate-hbe-fade whitespace-nowrap"
            >
              {lastAddedLabel || signInToast}
            </div>
          )}
        </div>
      )}
    </>
  );
}
