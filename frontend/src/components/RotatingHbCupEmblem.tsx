import React, { useEffect, useId, useRef, useState } from 'react';

interface RotatingHbCupEmblemProps {
  /** Pixel diameter or CSS class controlled size */
  sizeClassName?: string;
  /** Angular rotation speed in radians per second (default ~1.55 rad/s -> ~4s per turn) */
  speed?: number;
  /** Show the green circular recycling arrow orbiting the plate */
  showOrbitArrow?: boolean;
  /** Accessible label for screen readers */
  label?: string;
  className?: string;
}

interface CylindricalItem {
  key: string;
  angleOffset: number;
  renderType: 'H' | 'B' | 'leaf';
}

const TOP_BAND_ITEMS: CylindricalItem[] = [
  // Front pair
  { key: 'h-front', angleOffset: -0.34, renderType: 'H' },
  { key: 'b-front', angleOffset: 0.34, renderType: 'B' },
  // Back pair so text wraps continuously with no empty side
  { key: 'h-back', angleOffset: Math.PI - 0.34, renderType: 'H' },
  { key: 'b-back', angleOffset: Math.PI + 0.34, renderType: 'B' },
];

const SLEEVE_ITEMS: CylindricalItem[] = [
  { key: 'leaf-front', angleOffset: 0, renderType: 'leaf' },
  { key: 'leaf-back', angleOffset: Math.PI, renderType: 'leaf' },
];

const PLATE_TICKS = [0, 45, 90, 135, 180, 225, 270, 315];

function projectOnCylinder(angle: number, radiusX: number) {
  const z = Math.cos(angle);
  const x = Math.sin(angle) * radiusX;
  const scaleX = Math.max(0.06, z);
  const visible = z > -0.02;
  const opacity = visible ? Math.min(1, Math.max(0, (z + 0.02) * 3.1)) : 0;
  return { x, z, scaleX, opacity, visible };
}

export function RotatingHbCupEmblem({
  sizeClassName = 'w-24 h-24',
  speed = 1.55,
  showOrbitArrow = true,
  label = 'Harrish Bala Enterprises rotating eco cup emblem',
  className = '',
}: RotatingHbCupEmblemProps) {
  const uid = useId().replace(/:/g, '');
  const cupClipId = `hbe-cup-clip-${uid}`;
  const cupShadeId = `hbe-cup-shade-${uid}`;
  const plateGradId = `hbe-plate-grad-${uid}`;
  const leafGradId = `hbe-leaf-grad-${uid}`;

  const [rotation, setRotation] = useState(0);
  const [hovered, setHovered] = useState(false);
  const speedRef = useRef(speed);
  const hoveredRef = useRef(false);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setRotation(0);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let angle = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const mult = hoveredRef.current ? 1.85 : 1;
      angle = (angle + dt * speedRef.current * mult) % (Math.PI * 2);
      setRotation(angle);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Subtle traveling gloss across the cup cylinder
  const glossX = 110 + Math.sin(rotation * 1.0) * 18;

  return (
    <div
      className={`relative select-none ${sizeClassName} ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="img"
      aria-label={label}
    >
      <svg
        viewBox="0 0 220 220"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={cupClipId}>
            <path d="M77,67 L143,67 L134,151 L86,151 Z" />
          </clipPath>

          <linearGradient id={cupShadeId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#143a24" stopOpacity="0.22" />
            <stop offset="16%" stopColor="#143a24" stopOpacity="0.06" />
            <stop offset="48%" stopColor="#ffffff" stopOpacity="0.32" />
            <stop offset="82%" stopColor="#143a24" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#143a24" stopOpacity="0.26" />
          </linearGradient>

          <radialGradient id={plateGradId} cx="45%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#ecc785" />
            <stop offset="68%" stopColor="#d8a252" />
            <stop offset="100%" stopColor="#bc8130" />
          </radialGradient>

          <linearGradient id={leafGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3ec15c" />
            <stop offset="100%" stopColor="#126e32" />
          </linearGradient>
        </defs>

        {/* Outer soft botanical halo */}
        <circle cx="110" cy="112" r="95" fill="#1fa344" opacity="0.05" />

        {/* Layer 1: Rotating golden areca leaf plate */}
        <g
          className="animate-hbe-plate-spin"
          style={{ transformOrigin: '110px 112px' }}
        >
          <circle
            cx="110"
            cy="112"
            r="74"
            fill={`url(#${plateGradId})`}
            stroke="#a97024"
            strokeWidth="2.5"
          />
          <circle
            cx="110"
            cy="112"
            r="61"
            fill="#e4b76e"
            stroke="#c18838"
            strokeWidth="1.4"
            opacity="0.9"
          />
          <circle
            cx="110"
            cy="112"
            r="46"
            fill="none"
            stroke="#b77e30"
            strokeWidth="1"
            opacity="0.45"
          />
          {PLATE_TICKS.map((deg) => (
            <line
              key={deg}
              x1="110"
              y1="44"
              x2="110"
              y2="52"
              stroke="#a97024"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.55"
              transform={`rotate(${deg} 110 112)`}
            />
          ))}
        </g>

        {/* Layer 2: Orbiting green eco-recycle arrow */}
        {showOrbitArrow && (
          <g
            className="animate-hbe-arrow-spin"
            style={{ transformOrigin: '110px 112px' }}
          >
            <path
              d="M 167.28 54.72 A 81 81 0 1 1 38.48 150.03"
              fill="none"
              stroke="#1ca644"
              strokeWidth="4.8"
              strokeLinecap="round"
            />
            <polygon
              points="0,-13 -9,6 9,6"
              fill="#1ca644"
              transform="translate(38.48, 150.03) rotate(-28)"
            />
          </g>
        )}

        {/* Layer 3: Upper small floating leaves */}
        <g
          className="animate-hbe-leaf-left"
          style={{ transformOrigin: '92px 44px' }}
        >
          <path
            d="M91,44 C82,36 81,23 90,15 C97,23 97,36 91,44 Z"
            fill={`url(#${leafGradId})`}
          />
          <line x1="90.5" y1="42" x2="90" y2="19" stroke="#d9f4df" strokeWidth="1" opacity="0.7" />
        </g>

        <g
          className="animate-hbe-leaf-right"
          style={{ transformOrigin: '128px 44px' }}
        >
          <path
            d="M129,44 C123,36 123,23 130,15 C139,23 138,36 129,44 Z"
            fill={`url(#${leafGradId})`}
          />
          <line x1="129.5" y1="42" x2="130" y2="19" stroke="#d9f4df" strokeWidth="1" opacity="0.7" />
        </g>

        {/* Subtle grounding shadow behind cup on plate */}
        <ellipse cx="110" cy="154" rx="28" ry="5.5" fill="#7a4c14" opacity="0.28" />

        {/* Layer 4: Center white eco paper cup */}
        <g>
          {/* Cup white base silhouette */}
          <path
            d="M77,67 L143,67 L134,151 L86,151 Z"
            fill="#ffffff"
            stroke="#166b32"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          <g clipPath={`url(#${cupClipId})`}>
            {/* Rotating Blue H and Red B on top white band */}
            {TOP_BAND_ITEMS.map((item) => {
              const proj = projectOnCylinder(rotation + item.angleOffset, 27);
              if (!proj.visible) return null;
              const isH = item.renderType === 'H';
              return (
                <g
                  key={item.key}
                  transform={`translate(${110 + proj.x}, 91) scale(${proj.scaleX}, 1)`}
                  opacity={proj.opacity}
                >
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fill={isH ? '#1b4fa8' : '#d8292f'}
                    fontFamily="Lora, Georgia, serif"
                    fontWeight="800"
                    fontSize="24"
                    letterSpacing="-0.5"
                  >
                    {item.renderType}
                  </text>
                </g>
              );
            })}

            {/* Green middle cup sleeve */}
            <path d="M78,100 L142,100 L139,130 L81,130 Z" fill="#167035" />
            <line x1="78" y1="100" x2="142" y2="100" stroke="#0f5126" strokeWidth="1" opacity="0.55" />
            <line x1="81" y1="130" x2="139" y2="130" stroke="#0f5126" strokeWidth="1" opacity="0.55" />

            {/* White leaf emblem rotating on the green sleeve in sync with H B */}
            {SLEEVE_ITEMS.map((item) => {
              const proj = projectOnCylinder(rotation + item.angleOffset, 25);
              if (!proj.visible) return null;
              return (
                <g
                  key={item.key}
                  transform={`translate(${110 + proj.x}, 115) scale(${proj.scaleX}, 1)`}
                  opacity={proj.opacity}
                >
                  <path
                    d="M-9,7 C-10,-4 -1,-10 10,-9 C10,2 2,10 -9,7 Z"
                    fill="#ffffff"
                  />
                  <path
                    d="M-7,6 Q1,0 8,-7"
                    fill="none"
                    stroke="#167035"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* Cylindrical 3D shading overlay */}
            <path d="M77,67 L143,67 L134,151 L86,151 Z" fill={`url(#${cupShadeId})`} />

            {/* Traveling soft specular sheen */}
            <rect
              x={glossX - 7}
              y="66"
              width="14"
              height="86"
              fill="#ffffff"
              opacity="0.16"
            />
          </g>

          {/* Crisp green cup outline re-drawn over clip */}
          <path
            d="M77,67 L143,67 L134,151 L86,151 Z"
            fill="none"
            stroke="#166b32"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Top dark green lid/rim */}
          <rect
            x="72"
            y="59"
            width="76"
            height="9"
            rx="4.5"
            fill="#146b31"
            stroke="#0e4f24"
            strokeWidth="1.4"
          />
          <line
            x1="80"
            y1="62.2"
            x2="138"
            y2="62.2"
            stroke="#6ad289"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.55"
          />
        </g>

        {/* Layer 5: Side rim leaves gently swaying */}
        <g
          className="animate-hbe-leaf-left"
          style={{ transformOrigin: '78px 63px' }}
        >
          <path
            d="M78,63 C59,62 49,50 48,37 C62,36 74,47 78,63 Z"
            fill={`url(#${leafGradId})`}
          />
          <path
            d="M76,61 Q64,51 52,41"
            fill="none"
            stroke="#dcf7e2"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.72"
          />
        </g>

        <g
          className="animate-hbe-leaf-right"
          style={{ transformOrigin: '142px 63px' }}
        >
          <path
            d="M142,63 C161,62 171,50 172,37 C158,36 146,47 142,63 Z"
            fill={`url(#${leafGradId})`}
          />
          <path
            d="M144,61 Q156,51 168,41"
            fill="none"
            stroke="#dcf7e2"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.72"
          />
        </g>
      </svg>
    </div>
  );
}
