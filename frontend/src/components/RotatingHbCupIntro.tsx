import React, { useEffect, useState } from 'react';
import { Leaf } from 'lucide-react';
import { RotatingHbCupEmblem } from './RotatingHbCupEmblem';

interface RotatingHbCupIntroProps {
  visible: boolean;
  onFinish: () => void;
  durationMs?: number;
}

export function RotatingHbCupIntro({
  visible,
  onFinish,
  durationMs = 3150,
}: RotatingHbCupIntroProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) {
      setExiting(false);
      return;
    }

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      onFinish();
      return;
    }

    setExiting(false);

    const fadeTimer = window.setTimeout(() => {
      setExiting(true);
    }, durationMs);

    const doneTimer = window.setTimeout(() => {
      onFinish();
    }, durationMs + 520);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [visible, durationMs, onFinish]);

  if (!visible) return null;

  const handleSkip = () => {
    setExiting(true);
    window.setTimeout(() => {
      onFinish();
    }, 280);
  };

  return (
    <div
      role="dialog"
      aria-label="Harrish Bala Enterprises welcome animation"
      aria-modal="false"
      onClick={handleSkip}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#f6f7f2] px-6 cursor-pointer transition-opacity duration-500 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Top-right quiet skip button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className="absolute top-5 right-5 sm:top-7 sm:right-8 border border-[#d4dcd0] bg-white/85 hover:bg-white text-[#2f3d33] hover:text-[#16422a] rounded-sm px-4 py-2 text-[12px] font-medium tracking-[0.04em] transition-colors cursor-pointer"
      >
        Enter Store
      </button>

      {/* Center rotating HB cup showcase */}
      <div className="flex flex-col items-center text-center animate-hbe-intro-rise">
        <RotatingHbCupEmblem
          sizeClassName="w-[210px] h-[210px] sm:w-[270px] sm:h-[270px]"
          speed={2.1}
          showOrbitArrow={true}
          label="Harrish Bala Enterprises rotating H B eco paper cup"
        />

        <div className="mt-4 sm:mt-5">
          <h2 className="font-serif-brand text-[26px] sm:text-[36px] font-bold text-[#16422a] tracking-[0.04em] leading-tight">
            HARRISH BALA
          </h2>
          <p className="text-[12px] sm:text-[14px] font-bold tracking-[0.38em] text-[#d62828] mt-1 pl-[0.38em]">
            ENTERPRISES
          </p>

          <div className="flex items-center justify-center gap-3 my-3.5 max-w-[260px] mx-auto">
            <span className="h-px flex-1 bg-[#2c7a4b]/45" />
            <Leaf className="w-4 h-4 text-[#1ca644] shrink-0" />
            <span className="h-px flex-1 bg-[#2c7a4b]/45" />
          </div>

          <p className="font-serif-brand italic text-[13.5px] sm:text-[15px] text-[#4c5b50]">
            Quality Products... Better Tomorrow...
          </p>
        </div>

        {/* Subtle progress track */}
        <div className="mt-7 w-40 sm:w-48 h-[2px] bg-[#dde3d8] overflow-hidden rounded-full">
          <div
            className="h-full bg-[#1ca644] origin-left animate-hbe-intro-bar"
            style={{ animationDuration: `${durationMs}ms` }}
          />
        </div>
      </div>
    </div>
  );
}
