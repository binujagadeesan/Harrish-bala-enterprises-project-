import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { buildWhatsappLink, submitBulkEnquiry, type CustomerProfile } from '../services/api';
import type { BusinessSettings, PriceListItem, Product } from '../types';

interface BulkEnquiryFormProps {
  settings: BusinessSettings;
  products: Product[];
  priceList: PriceListItem[];
  customer?: CustomerProfile | null;
}

interface SelectableOption {
  key: string;
  name: string;
  unit: string;
  price: number;
  defaultQty: number;
}

interface SelectedItem {
  key: string;
  name: string;
  unit: string;
  price: number;
  quantity: string;
}

function parseItemQty(raw: string): number {
  const digits = raw.replace(/\D+/g, '');
  if (!digits) return 0;
  const n = parseInt(digits, 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 10_000_000) : 0;
}

const COUNTRY_CODES = [
  { code: '+91', label: '🇮🇳 +91 (India)' },
  { code: '+1', label: '🇺🇸 +1 (US / Canada)' },
  { code: '+44', label: '🇬🇧 +44 (UK)' },
  { code: '+971', label: '🇦🇪 +971 (UAE)' },
  { code: '+966', label: '🇸🇦 +966 (Saudi Arabia)' },
  { code: '+65', label: '🇸🇬 +65 (Singapore)' },
  { code: '+60', label: '🇲🇾 +60 (Malaysia)' },
  { code: '+61', label: '🇦🇺 +61 (Australia)' },
  { code: '+49', label: '🇩🇪 +49 (Germany)' },
  { code: '+33', label: '🇫🇷 +33 (France)' },
  { code: '+81', label: '🇯🇵 +81 (Japan)' },
  { code: '+82', label: '🇰🇷 +82 (South Korea)' },
  { code: '+86', label: '🇨🇳 +86 (China)' },
  { code: '+94', label: '🇱🇰 +94 (Sri Lanka)' },
  { code: '+977', label: '🇳🇵 +977 (Nepal)' },
  { code: '+880', label: '🇧🇩 +880 (Bangladesh)' },
  { code: '+92', label: '🇵🇰 +92 (Pakistan)' },
  { code: '+974', label: '🇶🇦 +974 (Qatar)' },
  { code: '+968', label: '🇴🇲 +968 (Oman)' },
  { code: '+965', label: '🇰🇼 +965 (Kuwait)' },
  { code: '+973', label: '🇧🇭 +973 (Bahrain)' },
  { code: '+27', label: '🇿🇦 +27 (South Africa)' },
  { code: '+234', label: '🇳🇬 +234 (Nigeria)' },
  { code: '+254', label: '🇰🇪 +254 (Kenya)' },
  { code: '+55', label: '🇧🇷 +55 (Brazil)' },
  { code: '+52', label: '🇲🇽 +52 (Mexico)' },
  { code: '+39', label: '🇮🇹 +39 (Italy)' },
  { code: '+34', label: '🇪🇸 +34 (Spain)' },
  { code: '+31', label: '🇳🇱 +31 (Netherlands)' },
  { code: '+41', label: '🇨🇭 +41 (Switzerland)' },
  { code: '+46', label: '🇸🇪 +46 (Sweden)' },
  { code: '+64', label: '🇳🇿 +64 (New Zealand)' },
  { code: '+62', label: '🇮🇩 +62 (Indonesia)' },
  { code: '+66', label: '🇹🇭 +66 (Thailand)' },
  { code: '+84', label: '🇻🇳 +84 (Vietnam)' },
  { code: '+63', label: '🇵🇭 +63 (Philippines)' },
];

export function BulkEnquiryForm({ settings, products, priceList, customer }: BulkEnquiryFormProps) {
  const [businessName, setBusinessName] = useState(customer?.ownerName || '');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState(customer?.mobileNumber || '');
  const [lookingForProduct, setLookingForProduct] = useState<'yes' | 'no' | null>(null);
  const [remarks, setRemarks] = useState('');
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showQtyErrors, setShowQtyErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ referenceNumber: string; whatsappUrl: string } | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (customer?.ownerName && !businessName.trim()) {
      setBusinessName(customer.ownerName);
    }
  }, [customer, businessName]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  const productOptions = useMemo<SelectableOption[]>(() => {
    const map = new Map<string, SelectableOption>();
    products.forEach((p) => {
      map.set(p.name.toLowerCase(), {
        key: p.id,
        name: p.name,
        unit: p.priceUnit || 'pc',
        price: Number(p.price) || 0,
        defaultQty: p.minimumOrderQuantity > 0 ? p.minimumOrderQuantity : 100,
      });
    });
    priceList.forEach((pl) => {
      const k = pl.displayName.toLowerCase();
      if (!map.has(k)) {
        map.set(k, {
          key: pl.id,
          name: pl.displayName,
          unit: pl.unit || 'pc',
          price: Number(pl.amount) || 0,
          defaultQty: pl.unit === 'pc' ? 100 : 10,
        });
      }
    });
    return Array.from(map.values());
  }, [products, priceList]);

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return productOptions;
    return productOptions.filter((opt) => opt.name.toLowerCase().includes(q));
  }, [productOptions, searchQuery]);

  const selectedKeys = useMemo(() => new Set(selectedItems.map((i) => i.key)), [selectedItems]);

  const totalQuantity = useMemo(
    () => selectedItems.reduce((sum, item) => sum + parseItemQty(item.quantity), 0),
    [selectedItems]
  );

  const estimatedTotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * parseItemQty(item.quantity), 0),
    [selectedItems]
  );

  const toggleProduct = (option: SelectableOption) => {
    setError(null);
    setShowQtyErrors(false);
    setSelectedItems((prev) => {
      const exists = prev.some((i) => i.key === option.key);
      if (exists) {
        return prev.filter((i) => i.key !== option.key);
      }
      return [
        ...prev,
        {
          key: option.key,
          name: option.name,
          unit: option.unit,
          price: option.price,
          quantity: '',
        },
      ];
    });
  };

  const adjustQty = (key: string, delta: number) => {
    setError(null);
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item;
        const current = parseItemQty(item.quantity);
        const nextQty = current + delta;
        if (nextQty <= 0) {
          return { ...item, quantity: '' };
        }
        return { ...item, quantity: String(Math.min(nextQty, 10_000_000)) };
      })
    );
  };

  const setExactQty = (key: string, raw: string) => {
    setError(null);
    const digits = raw.replace(/\D+/g, '').slice(0, 7);
    setSelectedItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity: digits } : item))
    );
  };

  const removeItem = (key: string) => {
    setSelectedItems((prev) => prev.filter((item) => item.key !== key));
  };

  const directWaUrl = buildWhatsappLink(
    settings.whatsappNumber,
    `Hello ${settings.primaryBusinessName || settings.companyName}, I would like to discuss wholesale bulk pricing.`
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSuccess(null);

    const cleanName = businessName.trim();
    if (cleanName.length < 2) {
      setError('Please enter your name or hotel / business name.');
      return;
    }
    const phoneDigits = phoneNumber.replace(/\D/g, '');
    if (phoneDigits.length < 6 || phoneDigits.length > 15) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (!lookingForProduct) {
      setError('Please select Yes or No for "Looking for a product?".');
      return;
    }
    if (lookingForProduct === 'yes' && selectedItems.length === 0) {
      setError('Please select at least one product.');
      return;
    }
    const cleanRemarks = remarks.trim();
    if (cleanRemarks.length < 3) {
      setError('Please enter your remarks before sending to WhatsApp.');
      return;
    }
    const missingQtyItems = selectedItems.filter((i) => parseItemQty(i.quantity) <= 0);
    if (missingQtyItems.length > 0) {
      setShowQtyErrors(true);
      const names = missingQtyItems.map((i) => i.name).join(', ');
      setError(`Please enter a quantity (required) for: ${names}`);
      return;
    }

    setShowQtyErrors(false);

    const hasProducts = lookingForProduct === 'yes' && selectedItems.length > 0;
    const summaryText = hasProducts
      ? selectedItems
          .map((i) => `${i.name} (${parseItemQty(i.quantity)} ${i.unit})`)
          .join(', ')
          .slice(0, 480)
      : 'General WhatsApp Enquiry (No specific product selected)';

    const breakdownNotes = hasProducts
      ? [
          'Selected Products:',
          ...selectedItems.map((i) => {
            const q = parseItemQty(i.quantity);
            return `- ${i.name}: ${q} ${i.unit} x Rs.${i.price.toFixed(2)} = Rs.${(i.price * q).toFixed(2)}`;
          }),
          `Estimated Subtotal: Rs.${estimatedTotal.toFixed(2)} (indicative)`,
          `Remarks: ${cleanRemarks}`,
        ].join('\n')
      : `General WhatsApp enquiry (no specific product).\nRemarks: ${cleanRemarks}`;

    setSubmitting(true);
    try {
      const res = await submitBulkEnquiry({
        businessName: cleanName,
        productRequirement: summaryText,
        lookingForProduct: lookingForProduct === 'yes' ? 'Yes' : 'No',
        productEnquiry: lookingForProduct === 'yes' ? 'Yes' : 'No',
        materialEnquiry: hasProducts ? summaryText : 'None',
        remarks: cleanRemarks,
        quantity: hasProducts ? totalQuantity : 1,
        quantityUnit: hasProducts ? (selectedItems.length === 1 ? selectedItems[0].unit : 'items') : 'enquiry',
        phone: `${countryCode} ${phoneDigits}`,
        email: customer?.email,
        notes: breakdownNotes,
      });
      setSuccess({
        referenceNumber: res.data.referenceNumber,
        whatsappUrl: res.data.whatsappUrl,
      });
      if (res.data.whatsappUrl) {
        window.open(res.data.whatsappUrl, '_blank', 'noopener,noreferrer');
      }
      setSelectedItems([]);
      setSearchQuery('');
      setRemarks('');
      setLookingForProduct(null);
      setDropdownOpen(false);
      setShowQtyErrors(false);
    } catch (err) {
      setError((err as Error).message || 'Could not save your enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="bulk-enquiry" className="w-full bg-[#f6f7f2] border-t border-[#e3e6dd] py-14 sm:py-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Wholesale Info */}
          <div className="lg:col-span-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#2c7a4b] mb-2">
              Wholesale &amp; Catering
            </p>
            <h2 className="font-serif-brand text-[28px] sm:text-[32px] font-bold text-[#16422a] leading-tight">
              Bulk Order Enquiry
            </h2>
            <p className="text-[14px] text-[#454f47] leading-relaxed mt-3 max-w-[420px]">
              Supplying {settings.footerNote || 'Hotels · Caterers · Tea Shops · Events'} with custom quantities, printed cups, and timely regional dispatch.
            </p>

            <div className="mt-7 space-y-3 text-[13px] text-[#1e2420]">
              {settings.primaryContactNumbers && (
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#2c7a4b] shrink-0 mt-0.5" />
                  <span>{settings.primaryContactNumbers}</span>
                </div>
              )}
              {settings.email && (
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#2c7a4b] shrink-0 mt-0.5" />
                  <a href={`mailto:${settings.email}`} className="hover:text-[#16422a] hover:underline">
                    {settings.email}
                  </a>
                </div>
              )}
              {settings.address && (
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#2c7a4b] shrink-0 mt-0.5" />
                  <span>{settings.address}</span>
                </div>
              )}
            </div>

            {directWaUrl && (
              <a
                href={directWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#16422a] border-b border-[#16422a] pb-0.5 hover:text-[#2c7a4b] hover:border-[#2c7a4b] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#25a55a]" />
                <span>Chat directly on WhatsApp</span>
              </a>
            )}
          </div>

          {/* Right Clean Multi-Product Form Card */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-[#e3e6dd] rounded-sm p-6 sm:p-8 flex flex-col gap-4"
              noValidate
            >
              <div>
                <label htmlFor="hbe-business-name" className="block text-[12px] font-semibold text-[#1e2420] mb-1.5">
                  Hotel / Business Name
                </label>
                <input
                  id="hbe-business-name"
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Unga peru / Business name"
                  autoComplete="organization"
                  className="w-full bg-white border border-[#d1d7cc] rounded-sm px-3.5 py-2.5 text-[13.5px] text-[#1e2420] placeholder:text-[#869087] focus:border-[#16422a] focus:outline-none focus:ring-1 focus:ring-[#16422a]"
                />
              </div>

              <div>
                <label htmlFor="hbe-phone-number" className="block text-[12px] font-semibold text-[#1e2420] mb-1.5">
                  Phone / WhatsApp Number <span className="text-[#c0392b]">*</span>
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="bg-white border border-[#d1d7cc] rounded-sm px-2.5 py-2.5 text-[13px] text-[#1e2420] focus:border-[#16422a] focus:outline-none focus:ring-1 focus:ring-[#16422a]"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    id="hbe-phone-number"
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="Enter phone number"
                    autoComplete="tel-national"
                    className="flex-1 bg-white border border-[#d1d7cc] rounded-sm px-3.5 py-2.5 text-[13.5px] text-[#1e2420] placeholder:text-[#869087] focus:border-[#16422a] focus:outline-none focus:ring-1 focus:ring-[#16422a]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#1e2420] mb-1.5">
                  Looking for a product? <span className="text-[#c0392b]">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setLookingForProduct('yes');
                      setError(null);
                    }}
                    className={`py-2.5 px-3 rounded-sm border text-[13px] font-semibold transition-colors cursor-pointer ${
                      lookingForProduct === 'yes'
                        ? 'bg-[#16422a] text-white border-[#16422a]'
                        : 'bg-white text-[#1e2420] border-[#d1d7cc] hover:border-[#16422a]'
                    }`}
                  >
                    Yes (Select Product)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLookingForProduct('no');
                      setSelectedItems([]);
                      setDropdownOpen(false);
                      setShowQtyErrors(false);
                      setError(null);
                    }}
                    className={`py-2.5 px-3 rounded-sm border text-[13px] font-semibold transition-colors cursor-pointer ${
                      lookingForProduct === 'no'
                        ? 'bg-[#16422a] text-white border-[#16422a]'
                        : 'bg-white text-[#1e2420] border-[#d1d7cc] hover:border-[#16422a]'
                    }`}
                  >
                    No (General Enquiry)
                  </button>
                </div>
              </div>

              {lookingForProduct === 'yes' && (
              <>
              {/* Multi-Select Product Picker */}
              <div ref={dropdownRef} className="relative">
                <label className="block text-[12px] font-semibold text-[#1e2420] mb-1.5">
                  Product Requirement (select multiple)
                </label>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((o) => !o)}
                  aria-expanded={dropdownOpen}
                  className="w-full flex items-center justify-between gap-2 bg-white border border-[#d1d7cc] rounded-sm px-3.5 py-2.5 text-[13.5px] text-left focus:border-[#16422a] focus:outline-none focus:ring-1 focus:ring-[#16422a] cursor-pointer"
                >
                  <span className={selectedItems.length > 0 ? 'text-[#1e2420] font-medium' : 'text-[#869087]'}>
                    {selectedItems.length === 0
                      ? 'Product select pannunga (multiple options)'
                      : `${selectedItems.length} product${selectedItems.length > 1 ? 's' : ''} selected — tap to add / remove`}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#5c665e] shrink-0 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {dropdownOpen && (
                  <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-[#d1d7cc] rounded-sm shadow-xl overflow-hidden">
                    <div className="p-2 border-b border-[#eef0ea] bg-[#f9faf7] flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 text-[#7c857d] absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search products..."
                          className="w-full bg-white border border-[#d1d7cc] rounded-sm pl-8 pr-3 py-1.5 text-[12.5px] text-[#1e2420] focus:border-[#16422a] focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setDropdownOpen(false)}
                        aria-label="Close product list"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-[#eef2ea] border border-[#d1d7cc] rounded-sm text-[11.5px] font-semibold text-[#16422a] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Close</span>
                      </button>
                    </div>
                    <div className="max-h-60 overflow-y-auto divide-y divide-[#f2f4ef]">
                      {filteredOptions.length === 0 ? (
                        <p className="text-[12.5px] text-[#6d776f] text-center py-4">No matching products</p>
                      ) : (
                        filteredOptions.map((opt) => {
                          const checked = selectedKeys.has(opt.key);
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => {
                                toggleProduct(opt);
                              }}
                              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left text-[13px] transition-colors cursor-pointer ${
                                checked ? 'bg-[#eef5ee] text-[#16422a]' : 'hover:bg-[#f6f7f2] text-[#1e2420]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0 ${
                                    checked
                                      ? 'bg-[#16422a] border-[#16422a] text-white'
                                      : 'border-[#b9c2b4] bg-white'
                                  }`}
                                >
                                  {checked && <Check className="w-3 h-3" />}
                                </span>
                                <span className={`truncate ${checked ? 'font-semibold' : 'font-normal'}`}>
                                  {opt.name}
                                </span>
                              </div>
                              <span className="text-[11.5px] text-[#5c665e] tabular-nums shrink-0">
                                {checked ? 'Added · ' : ''}Rs.{opt.price.toFixed(2)}/{opt.unit}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                    <div className="px-3.5 py-2 bg-[#f9faf7] border-t border-[#eef0ea] flex items-center justify-between gap-2">
                      <span className="text-[11.5px] text-[#5c665e]">
                        {selectedItems.length} selected
                      </span>
                      <button
                        type="button"
                        onClick={() => setDropdownOpen(false)}
                        className="inline-flex items-center gap-1.5 bg-[#16422a] hover:bg-[#0f2f1e] text-white text-[11.5px] font-semibold px-3.5 py-1.5 rounded-sm cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Done &amp; Close</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Selected products list with mandatory empty quantity inputs & +/- steppers */}
              {selectedItems.length > 0 && (
                <div className="border border-[#e3e6dd] rounded-sm bg-[#f9faf7] divide-y divide-[#e6ebe1]">
                  {selectedItems.map((item) => {
                    const qtyNum = parseItemQty(item.quantity);
                    const isMissing = showQtyErrors && qtyNum <= 0;
                    return (
                      <div
                        key={item.key}
                        className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-semibold text-[#16422a] leading-snug truncate">
                            {item.name}
                          </p>
                          <p className="text-[11.5px] text-[#5c665e] tabular-nums">
                            Rs.{item.price.toFixed(2)} / {item.unit}
                            {qtyNum > 0
                              ? ` · Est. Rs.${(item.price * qtyNum).toFixed(2)}`
                              : ' · Enter quantity required *'}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <div className="flex items-center gap-1.5">
                            <div
                              className={`inline-flex items-center border rounded-sm bg-white overflow-hidden ${
                                isMissing ? 'border-[#dc2626] ring-1 ring-[#dc2626]/30' : 'border-[#cfd6c9]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => adjustQty(item.key, -1)}
                                aria-label={`Decrease quantity for ${item.name}`}
                                className="w-7 h-7 flex items-center justify-center text-[#16422a] hover:bg-[#eef2ea] cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input
                                type="text"
                                inputMode="numeric"
                                required
                                value={item.quantity}
                                onChange={(e) => setExactQty(item.key, e.target.value)}
                                placeholder="Qty *"
                                aria-label={`Quantity for ${item.name} (required)`}
                                className="w-16 h-7 text-center text-[12.5px] font-semibold text-[#1e2420] placeholder:text-[#9ca39d] placeholder:font-normal tabular-nums border-x border-[#e3e6dd] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => adjustQty(item.key, 1)}
                                aria-label={`Increase quantity for ${item.name}`}
                                className="w-7 h-7 flex items-center justify-center text-[#16422a] hover:bg-[#eef2ea] cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => adjustQty(item.key, item.unit === 'pc' ? 100 : 10)}
                              className="h-7 px-2 rounded-sm border border-[#cfd6c9] bg-white hover:bg-[#eef2ea] text-[11px] font-semibold text-[#16422a] tabular-nums cursor-pointer whitespace-nowrap"
                            >
                              +{item.unit === 'pc' ? '100' : '10'}
                            </button>

                            <button
                              type="button"
                              onClick={() => removeItem(item.key)}
                              aria-label={`Remove ${item.name}`}
                              className="w-7 h-7 flex items-center justify-center text-[#8a948c] hover:text-[#991b1b] hover:bg-[#fef2f2] rounded-sm cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {isMissing && (
                            <span className="text-[10.5px] font-medium text-[#dc2626]">
                              Quantity required
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <div className="px-3 py-2.5 bg-white flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setDropdownOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#16422a] hover:text-[#2c7a4b] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Another Product</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedItems([])}
                      className="text-[11.5px] font-medium text-[#7a847c] hover:text-[#991b1b] cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>
                </div>
              )}

              {/* Automatic Total Quantity Summary */}
              <div className="bg-[#eef2ea] border border-[#dce3d5] rounded-sm px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#2c7a4b]">
                    Total Quantity (auto-calculated)
                  </span>
                  <span className="text-[16px] font-bold text-[#16422a] tabular-nums">
                    {totalQuantity.toLocaleString('en-IN')}{' '}
                    {selectedItems.length === 1 ? selectedItems[0].unit : 'items'}
                  </span>
                </div>
                {selectedItems.length > 0 && (
                  <div className="text-right">
                    <span className="block text-[11px] text-[#5c665e]">Indicative Subtotal</span>
                    <span className="text-[15px] font-bold text-[#16422a] tabular-nums">
                      Rs.{estimatedTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
              </div>
              </>
              )}

              <div>
                <label htmlFor="hbe-remarks" className="block text-[12px] font-semibold text-[#1e2420] mb-1.5">
                  Remarks <span className="text-[#c0392b]">*</span>
                </label>
                <textarea
                  id="hbe-remarks"
                  required
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter your requirement, delivery location, or message..."
                  className="w-full bg-white border border-[#d1d7cc] rounded-sm px-3.5 py-2.5 text-[13.5px] text-[#1e2420] placeholder:text-[#869087] focus:border-[#16422a] focus:outline-none focus:ring-1 focus:ring-[#16422a]"
                />
              </div>

              {error && (
                <p role="alert" className="text-[12.5px] text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-sm px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#25a55a] hover:bg-[#1e8a4a] disabled:opacity-60 text-white rounded-sm py-3 px-6 text-[12px] font-bold uppercase tracking-[0.06em] transition-colors cursor-pointer mt-1"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{submitting ? 'Saving Enquiry...' : 'WhatsApp-la Enquiry Anuppu'}</span>
              </button>

              {success && (
                <div
                  role="status"
                  className="rounded-sm border border-[#bbf7d0] bg-[#f0fdf4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#166534]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Enquiry saved — Ref: {success.referenceNumber}</span>
                  </div>
                  {success.whatsappUrl && (
                    <a
                      href={success.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 bg-[#16422a] hover:bg-[#0f2f1e] text-white rounded-sm px-4 py-2 text-[11.5px] font-semibold whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Open WhatsApp</span>
                    </a>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
