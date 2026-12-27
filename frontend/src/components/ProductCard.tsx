import React, { useEffect, useState } from 'react';
import { Eye, Leaf, MessageCircle, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { buildWhatsappLink, formatPrice } from '../services/api';
import type { BusinessSettings, Product } from '../types';

interface ProductCardProps {
  product: Product;
  categoryLabel?: string;
  settings: BusinessSettings;
  onQuickView: (product: Product) => void;
}

export function ProductCard({ product, categoryLabel, settings, onQuickView }: ProductCardProps) {
  const { addProduct } = useCart();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [product.image]);

  const displayPrice = formatPrice(product.price, product.priceUnit, product.isStartingPrice);
  const waMessage = `Hello ${settings.primaryBusinessName || settings.companyName}, I am interested in:\n- Product: ${product.name}\n- Specification: ${product.sizeOrSpecification || 'Standard'}\n- Indicative Rate: ${displayPrice}\nPlease share bulk availability and final quote.`;
  const waUrl = buildWhatsappLink(settings.whatsappNumber, waMessage);

  return (
    <article className="group flex flex-col h-full">
      {/* Uniform EcoSoul image frame */}
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#f4f5f0] mb-3.5">
        <button
          type="button"
          onClick={() => onQuickView(product)}
          aria-label={`Preview ${product.name}`}
          className="block w-full h-full cursor-pointer text-left"
        >
          {!imgFailed && product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#eef2ea] text-[#16422a] px-4 text-center">
              <Leaf className="w-7 h-7 mb-1.5 text-[#2c7a4b]" />
              <span className="text-[12px] font-medium leading-tight">{product.name}</span>
            </div>
          )}
        </button>

        {/* Subtle quick-view trigger appearing on hover */}
        <button
          type="button"
          onClick={() => onQuickView(product)}
          className="hidden sm:inline-flex items-center gap-1.5 absolute bottom-3 right-3 bg-white/95 hover:bg-white text-[#16422a] rounded-sm px-2.5 py-1.5 text-[11px] font-semibold shadow-sm opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Quick View</span>
        </button>
      </div>

      {/* Editorial unboxed metadata */}
      <div className="flex flex-col flex-1 text-left">
        <span className="text-[10.5px] font-medium uppercase tracking-[0.09em] text-[#5c665e]">
          {categoryLabel || 'Eco Tableware'}
        </span>

        <button
          type="button"
          onClick={() => onQuickView(product)}
          className="text-left mt-1 cursor-pointer"
        >
          <h3 className="font-serif-brand text-[15px] sm:text-[16.5px] font-semibold text-[#16422a] leading-snug group-hover:text-[#2c7a4b] transition-colors">
            {product.name}
          </h3>
        </button>

        <p className="text-[12px] sm:text-[12.5px] text-[#5c665e] leading-snug mt-0.5 min-h-[18px]">
          {product.sizeOrSpecification || 'Bulk catering supply'}
        </p>

        <p className="text-[14px] sm:text-[15px] font-bold text-[#16422a] tabular-nums mt-2 mb-3.5">
          {displayPrice}
        </p>

        {/* Action row locked to card bottom */}
        <div className="mt-auto flex flex-col gap-2">
          <button
            type="button"
            onClick={() => addProduct(product, 1)}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#16422a] hover:bg-[#0f2f1e] text-white rounded-sm py-2.5 px-3 text-[11.5px] font-semibold uppercase tracking-[0.06em] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Add to Cart</span>
          </button>

          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-[#1e2420] hover:text-[#25a55a] py-1 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25a55a]" />
              <span>Enquire on WhatsApp</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('bulk-enquiry');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-[#1e2420] hover:text-[#25a55a] py-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25a55a]" />
              <span>Request Bulk Quote</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
