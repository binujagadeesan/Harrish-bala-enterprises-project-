import React from 'react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../services/api';
import type { PriceListItem } from '../types';

interface PriceListProps {
  items: PriceListItem[];
}

export function PriceList({ items }: PriceListProps) {
  const { addPriceListItem } = useCart();

  return (
    <section id="price-list" className="w-full bg-[#fafbf6] py-10 sm:py-12">
      <div className="max-w-[680px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col items-center mb-6 sm:mb-7">
          <h2 className="font-serif-brand text-[20px] sm:text-[24px] font-bold text-[#0b4c2a] uppercase tracking-[0.02em] text-center">
            PRICE LIST
          </h2>
          <div className="w-10 h-[2.5px] bg-[#2dbd65] mt-1.5 rounded-full" />
        </div>

        {items.length === 0 ? (
          <p className="text-center text-sm text-[#6b7280] py-6">
            Price list is being updated. Please contact us via WhatsApp for current rates.
          </p>
        ) : (
          <div className="divide-y divide-[#e6ece3] border-b border-[#e6ece3]">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 py-2.5 sm:py-3"
              >
                <span className="text-[12px] sm:text-[13.5px] font-medium text-[#1f2937] leading-snug">
                  {item.displayName}
                </span>

                <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
                  <span className="text-[11.5px] sm:text-[13px] font-bold text-[#0b4c2a] tabular-nums whitespace-nowrap">
                    {formatPrice(item.amount, item.unit, item.isStartingPrice)}
                  </span>
                  <button
                    type="button"
                    onClick={() => addPriceListItem(item, 1)}
                    aria-label={`Add ${item.displayName} to cart`}
                    className="bg-[#0b4c2a] hover:bg-[#093e24] text-white rounded-full px-3.5 py-1 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.04em] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    ADD
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
