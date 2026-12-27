import React, { useState } from 'react';
import { Leaf, MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { buildWhatsappLink, formatPrice } from '../services/api';
import type { BusinessSettings, Product } from '../types';

interface QuickViewModalProps {
  product: Product | null;
  categoryName?: string;
  settings: BusinessSettings;
  onClose: () => void;
}

export function QuickViewModal({ product, categoryName, settings, onClose }: QuickViewModalProps) {
  const { addProduct, openCart } = useCart();
  const [qty, setQty] = useState(1);
  const [imgFailed, setImgFailed] = useState(false);

  if (!product) return null;

  const displayPrice = formatPrice(product.price, product.priceUnit, product.isStartingPrice);
  const estimatedLine = (product.price * qty).toFixed(2);
  const waMessage = `Hello ${settings.primaryBusinessName || settings.companyName}, I am interested in:\n- Product: ${product.name}\n- Specification: ${product.sizeOrSpecification || 'Standard'}\n- Indicative Rate: ${displayPrice}\n- Quantity: ${qty} ${product.priceUnit}\n- Est. Amount: Rs.${estimatedLine}\nPlease share wholesale quote and delivery details.`;
  const waUrl = buildWhatsappLink(settings.whatsappNumber, waMessage);

  const handleAdd = () => {
    addProduct(product, qty);
    onClose();
    openCart();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${product.name} details`}
    >
      <div
        className="absolute inset-0 bg-black/45 animate-hbe-fade"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-[760px] bg-white rounded-sm overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2 animate-hbe-modal">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product preview"
          className="absolute top-3 right-3 z-20 p-2 rounded-full bg-white/90 hover:bg-white text-[#1e2420] shadow-sm cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="bg-[#f4f5f0] aspect-[4/3] md:aspect-auto md:min-h-[380px] overflow-hidden flex items-center justify-center">
          {!imgFailed && product.image ? (
            <img
              src={product.image}
              alt={product.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-8 text-[#16422a] text-center">
              <Leaf className="w-8 h-8 text-[#2c7a4b] mb-2" />
              <span className="font-serif-brand text-base font-bold">{product.name}</span>
            </div>
          )}
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#5c665e]">
              {categoryName || 'Eco Tableware'}
            </p>
            <h2 className="font-serif-brand text-[24px] font-bold text-[#16422a] leading-tight mt-1.5">
              {product.name}
            </h2>
            {product.sizeOrSpecification && (
              <p className="text-[13px] font-medium text-[#2c7a4b] mt-1">
                {product.sizeOrSpecification}
              </p>
            )}

            <p className="text-[19px] font-bold text-[#16422a] tabular-nums mt-3">
              {displayPrice}
            </p>

            <p className="text-[13.5px] text-[#454f47] leading-relaxed mt-3">
              {product.description || 'Food-grade, eco-friendly tableware crafted for hotels, caterers, tea shops, and events.'}
            </p>

            <div className="mt-5 pt-4 border-t border-[#e3e6dd] text-[12px] text-[#5c665e] space-y-1">
              <p>
                Estimated Total:{' '}
                <span className="text-[#16422a] font-bold tabular-nums">Rs.{estimatedLine}</span>
              </p>
              <p>
                Recommended MOQ:{' '}
                <span className="text-[#1e2420] font-medium tabular-nums">
                  {product.minimumOrderQuantity} {product.priceUnit}
                </span>
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#cfd5cb] rounded-sm">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-3 py-2 text-[#1e2420] hover:bg-[#f6f7f2] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (Number.isFinite(v) && v > 0) setQty(v);
                  }}
                  aria-label="Quantity"
                  className="w-14 text-center text-[13px] font-semibold text-[#1e2420] tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="px-3 py-2 text-[#1e2420] hover:bg-[#f6f7f2] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#16422a] hover:bg-[#0f2f1e] text-white rounded-sm py-2.5 px-4 text-[12px] font-semibold uppercase tracking-[0.06em] cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add to Cart</span>
              </button>
            </div>

            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-[#f6f7f2] text-[#16422a] border border-[#16422a] rounded-sm py-2.5 px-4 text-[12px] font-semibold tracking-[0.04em]"
              >
                <MessageCircle className="w-4 h-4 text-[#25a55a]" />
                <span>Get Wholesale Quote on WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
