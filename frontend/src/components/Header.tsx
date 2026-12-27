import React from 'react';
import { ShoppingBag, User } from 'lucide-react';
import { useCart } from '../context/CartContext';
import type { CustomerProfile } from '../services/api';
import type { BusinessSettings } from '../types';

export type CollectionGroupKey = 'all' | 'plates' | 'cups' | 'essentials';

interface HeaderProps {
  settings: BusinessSettings;
  onSelectCollection?: (group: CollectionGroupKey) => void;
  customer?: CustomerProfile | null;
  onOpenSignIn?: () => void;
}

export function Header({ settings, onSelectCollection, customer, onOpenSignIn }: HeaderProps) {
  const { totalCount, openCart } = useCart();
  const displayName = customer?.ownerName ? customer.ownerName.split(/\s+/)[0] : '';

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleGroupJump = (group: CollectionGroupKey) => {
    if (onSelectCollection) onSelectCollection(group);
    scrollToSection('products');
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-sm border-b border-[#e3e6dd]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-6">
        {/* Zone 1: Crisp untouched Harrish Bala logo lockup */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('home');
          }}
          className="flex items-center gap-2.5 shrink-0"
        >
          {settings.logoIcon || settings.logo ? (
            <img
              src={settings.logoIcon || settings.logo}
              alt={settings.companyName}
              referrerPolicy="no-referrer"
              className="w-10 h-10 sm:w-11 sm:h-11 object-contain shrink-0"
            />
          ) : null}
          <span className="font-serif-brand text-[16px] sm:text-[18px] font-bold text-[#16422a] tracking-[0.01em] whitespace-nowrap">
            {settings.headerBrandTitle}
          </span>
        </a>

        {/* Zone 2: Clean single-line EcoSoul-style navigation */}
        <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#1e2420]">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
            className="hover:text-[#16422a] transition-colors whitespace-nowrap shrink-0"
          >
            Home
          </a>
          <button
            type="button"
            onClick={() => handleGroupJump('all')}
            className="hover:text-[#16422a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tableware
          </button>
          <button
            type="button"
            onClick={() => handleGroupJump('plates')}
            className="hover:text-[#16422a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Plates
          </button>
          <button
            type="button"
            onClick={() => handleGroupJump('cups')}
            className="hover:text-[#16422a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cups &amp; Lids
          </button>
          <a
            href="#bulk-enquiry"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('bulk-enquiry');
            }}
            className="hover:text-[#16422a] transition-colors whitespace-nowrap shrink-0"
          >
            Bulk Enquiry
          </a>
        </nav>

        {/* Zone 3: Customer Sign In corner trigger + primary Cart action */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {onOpenSignIn && (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#3b473e] hover:text-[#16422a] border border-transparent hover:border-[#d5ddd2] rounded-sm px-2.5 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-[#2c7a4b]" />
              <span>{displayName ? `Hi, ${displayName}` : 'Sign In'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCart}
            aria-label={`Open cart with ${totalCount} items`}
            className="inline-flex items-center justify-center gap-2 bg-[#16422a] hover:bg-[#0f2f1e] text-white rounded-sm px-3.5 sm:px-4 py-2 text-[12px] font-semibold tracking-[0.04em] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Cart ({totalCount})</span>
          </button>
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <nav className="flex md:hidden items-center justify-center gap-5 py-2 border-t border-[#eef0ea] bg-white text-[12px] font-medium text-[#1e2420] overflow-x-auto px-3">
        <button type="button" onClick={() => handleGroupJump('all')} className="hover:text-[#16422a] whitespace-nowrap cursor-pointer">
          Tableware
        </button>
        <button type="button" onClick={() => handleGroupJump('plates')} className="hover:text-[#16422a] whitespace-nowrap cursor-pointer">
          Plates
        </button>
        <button type="button" onClick={() => handleGroupJump('cups')} className="hover:text-[#16422a] whitespace-nowrap cursor-pointer">
          Cups
        </button>
        <a
          href="#bulk-enquiry"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('bulk-enquiry');
          }}
          className="hover:text-[#16422a] whitespace-nowrap"
        >
          Bulk Enquiry
        </a>
      </nav>
    </header>
  );
}
