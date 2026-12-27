import React from 'react';

interface AnnouncementBarProps {
  text: string;
}

export function AnnouncementBar({ text }: AnnouncementBarProps) {
  const cleanText = text?.trim();
  if (!cleanText) return null;

  // Split by bullet separators so spacing stays uniform across the seamless loop
  const segments = cleanText
    .split('•')
    .map((part) => part.trim())
    .filter(Boolean);

  const renderTrack = (keyPrefix: string, ariaHidden?: boolean) => (
    <div
      className="flex items-center shrink-0"
      aria-hidden={ariaHidden || undefined}
    >
      {[0, 1].map((copyIdx) => (
        <div key={`${keyPrefix}-${copyIdx}`} className="flex items-center shrink-0">
          {segments.map((segment, segIdx) => (
            <span
              key={`${keyPrefix}-${copyIdx}-${segIdx}`}
              className="inline-flex items-center whitespace-nowrap text-[10.5px] sm:text-[11px] font-medium uppercase tracking-[0.14em] leading-none"
            >
              <span>{segment}</span>
              <span
                className="mx-5 sm:mx-7 text-[#86d19a]"
                aria-hidden="true"
              >
                •
              </span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <div
      className="w-full bg-[#16422a] text-white py-2.5 overflow-hidden border-b border-[#0f2f1e]/40"
      role="region"
      aria-label="Store highlights"
    >
      <div className="flex w-max animate-hbe-marquee hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:justify-center">
        {renderTrack('a', false)}
        {renderTrack('b', true)}
      </div>
    </div>
  );
}
