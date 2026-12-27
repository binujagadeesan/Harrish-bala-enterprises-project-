import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { ProductCard } from './ProductCard';
import { QuickViewModal } from './QuickViewModal';
import type { CollectionGroupKey } from './Header';
import type { BusinessSettings, Category, Product } from '../types';

const ITEMS_PER_PAGE = 6; // 18 seeded products = exact 3 balanced pages (3x2 desktop, 2x3 mobile)

const PLATE_CAT_IDS = new Set(['cat-areca-plates', 'cat-paper-plates', 'cat-aluminium-plates']);
const CUP_CAT_IDS = new Set([
  'cat-bio-paper-cups',
  'cat-rippled-cups',
  'cat-cone-bio-cups',
  'cat-custom-printed-cups',
  'cat-bagasse-lids',
  'cat-tea-cups',
]);

const GROUP_TABS: Array<{ key: CollectionGroupKey; label: string }> = [
  { key: 'all', label: 'All Tableware' },
  { key: 'plates', label: 'Plates' },
  { key: 'cups', label: 'Cups & Lids' },
  { key: 'essentials', label: 'Containers & Essentials' },
];

type SortOption = 'featured' | 'name-asc' | 'name-desc';

interface ProductGridProps {
  products: Product[];
  categories: Category[];
  settings: BusinessSettings;
  selectedGroup: CollectionGroupKey;
  onGroupChange: (group: CollectionGroupKey) => void;
  currentPage: number;
  onPageChange: (page: number) => void;
}

export function ProductGrid({
  products,
  categories,
  settings,
  selectedGroup,
  onGroupChange,
  currentPage,
  onPageChange,
}: ProductGridProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedGroup === 'plates' && !PLATE_CAT_IDS.has(p.categoryId)) return false;
      if (selectedGroup === 'cups' && !CUP_CAT_IDS.has(p.categoryId)) return false;
      if (selectedGroup === 'essentials' && (PLATE_CAT_IDS.has(p.categoryId) || CUP_CAT_IDS.has(p.categoryId))) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.description} ${p.sizeOrSpecification} ${categoryNameMap.get(p.categoryId) || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'name-asc') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'name-desc') {
      return [...list].sort((a, b) => b.name.localeCompare(a.name));
    }
    return [...list].sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
  }, [products, selectedGroup, searchQuery, sortBy, categoryNameMap]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  useEffect(() => {
    if (currentPage !== safePage) {
      onPageChange(safePage);
    }
  }, [currentPage, safePage, onPageChange]);

  const pageStart = (safePage - 1) * ITEMS_PER_PAGE;
  const pageItems = filteredProducts.slice(pageStart, pageStart + ITEMS_PER_PAGE);

  const handleSelectPage = (page: number) => {
    const clamped = Math.min(Math.max(1, page), totalPages);
    onPageChange(clamped);
    const el = document.getElementById('products');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectGroup = (group: CollectionGroupKey) => {
    onGroupChange(group);
    onPageChange(1);
  };

  return (
    <section id="products" className="w-full bg-white py-12 sm:py-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
        {/* Collection Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#e3e6dd]">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#2c7a4b] mb-1.5">
              Catalogue
            </p>
            <h2 className="font-serif-brand text-[26px] sm:text-[32px] font-bold text-[#16422a] leading-tight">
              Eco-Friendly Tableware
            </h2>
          </div>
          <p className="text-[12.5px] sm:text-[13px] text-[#5c665e] tabular-nums">
            {filteredProducts.length === 0
              ? 'No matching products'
              : `Showing ${pageStart + 1}–${Math.min(pageStart + ITEMS_PER_PAGE, filteredProducts.length)} of ${filteredProducts.length} products · Page ${safePage} of ${totalPages}`}
          </p>
        </div>

        {/* Filter Tabs + Search + Sort Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-5 border-b border-[#eef0ea] mb-8">
          <div className="flex flex-wrap items-center gap-1.5">
            {GROUP_TABS.map((tab) => {
              const active = selectedGroup === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleSelectGroup(tab.key)}
                  className={`px-3.5 py-2 rounded-sm text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#16422a] text-white'
                      : 'bg-[#f6f7f2] text-[#1e2420] hover:bg-[#e8ede3]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 sm:w-[220px]">
              <Search className="w-4 h-4 text-[#7c857d] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  onPageChange(1);
                }}
                placeholder="Search tableware..."
                aria-label="Search products"
                className="w-full bg-white border border-[#d6dbd1] rounded-sm pl-9 pr-8 py-2 text-[12.5px] text-[#1e2420] placeholder:text-[#869087] focus:border-[#16422a] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    onPageChange(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7c857d] hover:text-[#1e2420] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="bg-white border border-[#d6dbd1] rounded-sm px-3 py-2 text-[12.5px] text-[#1e2420] focus:border-[#16422a] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="name-asc">Sort: Name A–Z</option>
              <option value="name-desc">Sort: Name Z–A</option>
            </select>
          </div>
        </div>

        {/* 3x2 Desktop / 2x3 Mobile Product Grid */}
        {pageItems.length === 0 ? (
          <div className="py-16 text-center bg-[#f6f7f2] rounded-sm">
            <p className="font-serif-brand text-lg font-semibold text-[#16422a]">
              No products found
            </p>
            <p className="text-[13px] text-[#5c665e] mt-1">
              Try clearing your search or choosing another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                handleSelectGroup('all');
              }}
              className="mt-4 bg-[#16422a] hover:bg-[#0f2f1e] text-white rounded-sm px-5 py-2 text-[12px] font-semibold cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8 sm:gap-x-7 sm:gap-y-11">
            {pageItems.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryLabel={categoryNameMap.get(product.categoryId)}
                settings={settings}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        )}

        {/* Pagination Bar (Pages 1, 2, 3) */}
        {totalPages > 1 && (
          <nav
            aria-label="Product catalogue pagination"
            className="mt-12 pt-8 border-t border-[#e3e6dd] flex flex-col sm:flex-row items-center justify-between gap-4"
          >
            <p className="text-[12px] text-[#5c665e] tabular-nums">
              Page <span className="font-semibold text-[#16422a]">{safePage}</span> of{' '}
              <span className="font-semibold text-[#16422a]">{totalPages}</span>
            </p>

            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectPage(safePage - 1)}
                disabled={safePage <= 1}
                aria-label="Previous page"
                className="inline-flex items-center gap-1 px-3 py-2 border border-[#d6dbd1] rounded-sm text-[12px] font-medium text-[#1e2420] hover:bg-[#f6f7f2] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Previous</span>
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
                const isActive = pageNum === safePage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => handleSelectPage(pageNum)}
                    aria-label={`Go to page ${pageNum}`}
                    aria-current={isActive ? 'page' : undefined}
                    className={`min-w-[38px] h-[36px] px-2.5 rounded-sm text-[12.5px] font-semibold tabular-nums transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#16422a] text-white border border-[#16422a]'
                        : 'bg-white text-[#1e2420] border border-[#d6dbd1] hover:bg-[#f6f7f2]'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handleSelectPage(safePage + 1)}
                disabled={safePage >= totalPages}
                aria-label="Next page"
                className="inline-flex items-center gap-1 px-3 py-2 border border-[#d6dbd1] rounded-sm text-[12px] font-medium text-[#1e2420] hover:bg-[#f6f7f2] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </nav>
        )}
      </div>

      <QuickViewModal
        product={quickViewProduct}
        categoryName={quickViewProduct ? categoryNameMap.get(quickViewProduct.categoryId) : undefined}
        settings={settings}
        onClose={() => setQuickViewProduct(null)}
      />
    </section>
  );
}
