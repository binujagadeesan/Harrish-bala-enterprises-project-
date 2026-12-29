import React from 'react';
import { buildWhatsappLink } from '../services/api';
import type { BusinessSettings } from '../types';

interface FloatingWhatsAppButtonProps {
  settings: BusinessSettings;
}

export function FloatingWhatsAppButton({ settings }: FloatingWhatsAppButtonProps) {
  const waMessage = `Hello ${settings.primaryBusinessName || settings.companyName}, I would like to enquire about your eco-friendly plates, cups, and bulk order pricing.`;
  const waUrl = buildWhatsappLink(settings.whatsappNumber, waMessage);

  if (!waUrl) return null;

  const handleScrollToEnquiry = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById('bulk-enquiry');
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const nameInput = document.getElementById('hbe-business-name');
      if (nameInput instanceof HTMLInputElement) {
        setTimeout(() => nameInput.focus(), 400);
      }
    }
  };

  return (
    <a
      href="#bulk-enquiry"
      onClick={handleScrollToEnquiry}
      aria-label="Open WhatsApp Enquiry Form"
      className="group fixed bottom-5 right-4 sm:right-6 z-40 flex items-center gap-2.5 focus:outline-none"
    >
      {/* Clean floating label pill on hover / desktop */}
      <span className="hidden sm:inline-flex items-center bg-[#0f2f1e] text-white text-[12px] font-semibold tracking-[0.02em] px-3.5 py-2 rounded-full shadow-lg border border-white/15 opacity-95 group-hover:opacity-100 group-hover:bg-[#16422a] transition-all whitespace-nowrap">
        WhatsApp Us
      </span>

      {/* Vibrant colorful WhatsApp circular badge with gentle ring pulse */}
      <span className="relative flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-[#2ee66f] via-[#25D366] to-[#128C7E] text-white shadow-[0_8px_24px_rgba(37,211,102,0.45)] ring-4 ring-white transition-transform duration-300 group-hover:scale-110 active:scale-95">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#25D366]/50 animate-ping"
          style={{ animationDuration: '2.6s' }}
        />
        <svg
          viewBox="0 0 32 32"
          fill="currentColor"
          aria-hidden="true"
          className="relative w-7 h-7 drop-shadow-sm"
        >
          <path d="M16.004 2.667c-7.356 0-13.337 5.981-13.337 13.337 0 2.349.613 4.642 1.778 6.664L2.667 29.333l6.835-1.792a13.285 13.285 0 0 0 6.502 1.698h.006c7.354 0 13.333-5.982 13.333-13.338 0-3.562-1.387-6.911-3.905-9.429a13.249 13.249 0 0 0-9.434-3.805zm0 24.334h-.005a11.052 11.052 0 0 1-5.636-1.544l-.404-.24-4.056 1.064 1.083-3.954-.263-.418a11.045 11.045 0 0 1-1.694-5.905c0-6.112 4.972-11.084 11.086-11.084 2.961 0 5.744 1.154 7.837 3.248a11.015 11.015 0 0 1 3.244 7.84c0 6.113-4.972 11.085-11.192 11.085zm6.079-8.301c-.333-.167-1.97-.972-2.276-1.083-.305-.111-.528-.167-.75.167-.222.333-.861 1.083-1.055 1.305-.194.222-.389.25-.722.083-.333-.167-1.406-.518-2.678-1.652-.99-.883-1.658-1.974-1.852-2.307-.194-.333-.021-.513.146-.679.15-.149.333-.389.5-.583.167-.194.222-.333.333-.555.111-.222.056-.417-.028-.583-.083-.167-.75-1.805-1.028-2.471-.27-.65-.546-.562-.75-.572-.194-.01-.417-.012-.639-.012s-.583.083-.889.417c-.305.333-1.166 1.139-1.166 2.777s1.194 3.221 1.361 3.443c.167.222 2.35 3.588 5.694 5.032.796.344 1.417.549 1.901.703.799.254 1.526.218 2.101.132.641-.096 1.97-.805 2.248-1.583.278-.777.278-1.444.194-1.583-.083-.139-.305-.222-.638-.389z" />
        </svg>
      </span>
    </a>
  );
}
