import React, { useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { buildWhatsappLink } from '../services/api';
import { RotatingHbCupEmblem } from './RotatingHbCupEmblem';
import type { CollectionGroupKey } from './Header';
import type { BusinessSettings, Product } from '../types';

interface HeroProps {
  settings: BusinessSettings;
  featuredProduct?: Product;
  onSelectCollection?: (group: CollectionGroupKey) => void;
  onReplayIntro?: () => void;
}

const COLLAGE_TILES: Array<{
  label: string;
  image: string;
  group: CollectionGroupKey;
  alt: string;
}> = [
  {
    label: 'Areca Plates',
    image: '/images/areca-leaf-plates.jpg?v=3',
    group: 'plates',
    alt: 'Natural round areca palm leaf plates stack',
  },
  {
    label: 'Rippled Cups',
    image: '/images/rippled-cups.jpg?v=3',
    group: 'cups',
    alt: 'Insulated kraft rippled paper hot beverage cups',
  },
  {
    label: 'Printed Cups',
    image: '/images/custom-printed-cups.jpg?v=4',
    group: 'cups',
    alt: 'Botanical custom printed disposable paper cups',
  },
  {
    label: 'Bowls & Boxes',
    image: '/images/food-containers.jpg?v=3',
    group: 'essentials',
    alt: 'Sugarcane bagasse food containers and bowls',
  },
];

export function Hero({ settings, featuredProduct, onSelectCollection, onReplayIntro }: HeroProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const scrollToCollection = (group?: CollectionGroupKey) => {
    if (group && onSelectCollection) {
      onSelectCollection(group);
    }
    const el = document.getElementById('products');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const waMessage = featuredProduct
    ? `Hello ${settings.primaryBusinessName || settings.companyName}, I would like to enquire about your eco-friendly tableware collection including ${featuredProduct.name}.`
    : `Hello ${settings.primaryBusinessName || settings.companyName}, I would like to enquire about your eco-friendly tableware collection for bulk supply.`;

  const waUrl = buildWhatsappLink(settings.whatsappNumber, waMessage);

  return (
    <section id="home" className="w-full bg-[#eef2ea] border-b border-[#e3e6dd]">
      <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left editorial column */}
        <div className="lg:col-span-6 px-5 sm:px-10 lg:px-12 py-10 sm:py-14 lg:py-16 flex flex-col justify-center items-start">
          {/* Undisturbed crisp Harrish Bala logo + live rotating HB cup emblem */}
          <div className="flex items-center gap-4 sm:gap-5 mb-6">
            {settings.logo && (
              <div className="bg-white border border-[#e3e6dd] px-4 py-3">
                <img
                  src={settings.logo}
                  alt={`${settings.companyName} logo`}
                  referrerPolicy="no-referrer"
                  className="h-20 sm:h-[104px] w-auto object-contain"
                />
              </div>
            )}

            <button
              type="button"
              onClick={onReplayIntro}
              title="Tap to replay welcome cup animation"
              aria-label="Replay Harrish Bala rotating cup intro animation"
              className="group relative flex flex-col items-center justify-center rounded-full p-1 transition-transform duration-200 hover:scale-105 cursor-pointer shrink-0"
            >
              <RotatingHbCupEmblem
                sizeClassName="w-[88px] h-[88px] sm:w-[108px] sm:h-[108px]"
                speed={1.45}
                showOrbitArrow={true}
                label="Rotating H B eco cup emblem"
              />
            </button>
          </div>

          <p className="text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.14em] text-[#2c7a4b] mb-3">
            Eco-Friendly Tableware Collection
          </p>

          <h1
            className="font-serif-brand text-[32px] sm:text-[42px] lg:text-[46px] font-bold text-[#16422a] leading-[1.12] tracking-[-0.01em] mb-4 max-w-[520px]"
            style={{ textWrap: 'balance' }}
          >
            {settings.heroTitleLine1} {settings.heroTitleLine2}
          </h1>

          <p className="text-[14.5px] sm:text-[15.5px] text-[#454f47] leading-[1.65] max-w-[460px] mb-7">
            {settings.heroDescription}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => scrollToCollection('all')}
              className="inline-flex items-center justify-center gap-2 bg-[#16422a] hover:bg-[#0f2f1e] text-white rounded-sm px-6 py-3 text-[12.5px] font-semibold tracking-[0.04em] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Explore Collection</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-[#f6f7f2] text-[#16422a] border border-[#16422a] rounded-sm px-6 py-3 text-[12.5px] font-semibold tracking-[0.04em] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#25a55a]" />
                <span>WhatsApp Order</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('bulk-enquiry');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-[#f6f7f2] text-[#16422a] border border-[#16422a] rounded-sm px-6 py-3 text-[12.5px] font-semibold tracking-[0.04em] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Bulk Enquiry</span>
              </button>
            )}
          </div>
        </div>

        {/* Right EcoSoul-inspired multi-product collage showcase */}
        <div className="lg:col-span-6 p-3 sm:p-4 lg:py-6 lg:pr-8 lg:pl-2 flex flex-col justify-center gap-2">
          {/* Flagship full tableware collection photograph */}
          <button
            type="button"
            onClick={() => scrollToCollection('all')}
            className="group relative w-full aspect-[4/3] lg:aspect-[16/11] bg-[#dfe6d6] overflow-hidden cursor-pointer border border-[#d8ded1]"
            aria-label="Explore full eco-friendly tableware collection"
          >
            {!heroImgFailed && settings.heroImage ? (
              <img
                src={settings.heroImage}
                alt="Complete eco-friendly tableware showcase with areca plates, bio cups, rippled cups, bowls, lids, and napkins"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center text-[#16422a]">
                <span className="font-serif-brand text-2xl font-bold">{settings.companyName}</span>
                <span className="text-sm mt-2 text-[#2c7a4b]">Natural Areca Leaf &amp; Bio Tableware</span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0f2f1e]/60 to-transparent pointer-events-none" />
            <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white">
              <span className="text-[11px] sm:text-[11.5px] font-medium tracking-[0.06em] uppercase">
                Plates • Cups • Containers • Bowls • Napkins
              </span>
              <span className="text-[11px] font-semibold tracking-[0.04em] underline underline-offset-4 opacity-95 group-hover:opacity-100">
                Shop All
              </span>
            </div>
          </button>

          {/* 4-tile category quick-jump photo collage */}
          <div className="grid grid-cols-4 gap-2">
            {COLLAGE_TILES.map((tile) => (
              <button
                key={tile.label}
                type="button"
                onClick={() => scrollToCollection(tile.group)}
                className="group relative aspect-[4/3] bg-[#dfe6d6] overflow-hidden cursor-pointer border border-[#d8ded1]"
                aria-label={`View ${tile.label}`}
              >
                <img
                  src={tile.image}
                  alt={tile.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.06]"
                />
                <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0f2f1e]/75 to-transparent pointer-events-none" />
                <span className="absolute bottom-1.5 inset-x-1 text-center text-[9.5px] sm:text-[10.5px] font-medium text-white tracking-[0.02em] leading-tight truncate">
                  {tile.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
