import React from 'react';
import type { BusinessSettings } from '../types';

interface FooterProps {
  settings: BusinessSettings;
}

function renderPhoneNumbers(raw: string) {
  const parts = raw.split(/([/|])/);
  return parts.map((part, idx) => {
    const trimmed = part.trim();
    if (trimmed === '/' || trimmed === '|') {
      return (
        <span key={idx} className="mx-1.5 opacity-60">
          {trimmed}
        </span>
      );
    }
    const digits = trimmed.replace(/\D+/g, '');
    if (digits.length >= 8) {
      return (
        <a key={idx} href={`tel:${digits}`} className="hover:underline whitespace-nowrap">
          {trimmed}
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function Footer({ settings }: FooterProps) {
  const websiteHref = settings.website
    ? /^https?:\/\//i.test(settings.website)
      ? settings.website
      : `https://${settings.website}`
    : '';

  return (
    <footer className="w-full bg-[#16422a] text-white pt-12 pb-8">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/15">
          {/* Brand column with undisturbed crisp Harrish Bala logo */}
          <div className="md:col-span-5 flex flex-col items-start">
            {settings.logo && (
              <div className="bg-white rounded-sm px-4 py-3 mb-4">
                <img
                  src={settings.logo}
                  alt={`${settings.companyName} logo`}
                  referrerPolicy="no-referrer"
                  className="h-24 w-auto object-contain"
                />
              </div>
            )}
            {settings.tagline && (
              <p className="text-[12.5px] text-white/80 italic">{settings.tagline}</p>
            )}
          </div>

          {/* Contact column */}
          <div className="md:col-span-4 space-y-2 text-[13px] leading-relaxed">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60 mb-3">
              Contact
            </h3>
            {settings.primaryBusinessName && (
              <p className="font-semibold text-white">
                {settings.primaryBusinessName}
                {settings.primaryContactNumbers && (
                  <span className="block font-normal text-white/85 tabular-nums">
                    {renderPhoneNumbers(settings.primaryContactNumbers)}
                  </span>
                )}
              </p>
            )}
            {settings.secondaryBusinessName && (
              <p className="font-semibold text-white pt-1">
                {settings.secondaryBusinessName}
                {settings.secondaryContactNumbers && (
                  <span className="block font-normal text-white/85 tabular-nums">
                    {renderPhoneNumbers(settings.secondaryContactNumbers)}
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Reach & Locations */}
          <div className="md:col-span-3 space-y-2 text-[13px] text-white/85 leading-relaxed">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60 mb-3">
              Reach Us
            </h3>
            {settings.email && (
              <p>
                <a href={`mailto:${settings.email}`} className="hover:underline">
                  {settings.email}
                </a>
              </p>
            )}
            {settings.website && (
              <p>
                <a href={websiteHref} target="_blank" rel="noopener noreferrer" className="hover:underline">
                  {settings.website}
                </a>
              </p>
            )}
            {settings.address && <p className="text-white/75 pt-1">{settings.address}</p>}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11.5px] text-white/65">
          <span>&copy; {new Date().getFullYear()} {settings.companyName}. All rights reserved.</span>
          {settings.footerNote && <span>{settings.footerNote}</span>}
        </div>
      </div>
    </footer>
  );
}
