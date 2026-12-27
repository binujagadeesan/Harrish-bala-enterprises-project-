import React from 'react';
import { Leaf, ShieldCheck, Sparkles, Truck } from 'lucide-react';

const PROMISES = [
  { icon: Leaf, title: '100% Plant-Based', detail: 'Areca palm leaf & compostable bio paper' },
  { icon: ShieldCheck, title: 'Chemical & Plastic Free', detail: 'Safe food-grade dining without coatings' },
  { icon: Sparkles, title: 'Durable & Leak Safe', detail: 'Built for hot meals, gravies, and beverages' },
  { icon: Truck, title: 'Bulk Wholesale Supply', detail: 'Hotels, caterers, tea shops, and events' },
];

export function EcoPromiseStrip() {
  return (
    <section aria-label="Product guarantees" className="w-full bg-white border-b border-[#e3e6dd]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-7 sm:py-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {PROMISES.map(({ icon: Icon, title, detail }) => (
            <div key={title} className="flex items-start gap-3">
              <Icon className="w-5 h-5 text-[#2c7a4b] shrink-0 mt-0.5" strokeWidth={1.75} />
              <div>
                <h2 className="text-[13px] sm:text-[13.5px] font-semibold text-[#16422a] leading-snug">
                  {title}
                </h2>
                <p className="text-[11.5px] sm:text-[12px] text-[#5c665e] leading-snug mt-0.5">
                  {detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
