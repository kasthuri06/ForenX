'use client';

interface ForenXLogoProps {
  size?: number;
  showText?: boolean;
  className?: string;
}

export function ForenXLogo({ size = 36, showText = false, className = '' }: ForenXLogoProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* ── Icon ── */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 110"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0"
      >
        <defs>
          <linearGradient id="fpGrad" x1="10" y1="0" x2="90" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%"   stopColor="#7dd3fc" />
            <stop offset="50%"  stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
          <linearGradient id="xGrad" x1="20" y1="20" x2="70" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%"   stopColor="#bae6fd" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>

        {/* ── Fingerprint ridges (concentric teardrop/oval arcs) ── */}
        {/* Outer to inner, stroke only */}
        <path d="M50 95 C20 95 5 75 5 55 C5 30 25 8 50 8 C75 8 95 30 95 55 C95 75 80 95 50 95 Z"
          fill="none" stroke="url(#fpGrad)" strokeWidth="1.8" opacity="0.35"/>
        <path d="M50 90 C24 90 11 72 11 55 C11 33 28 14 50 14 C72 14 89 33 89 55 C89 72 76 90 50 90 Z"
          fill="none" stroke="url(#fpGrad)" strokeWidth="1.8" opacity="0.45"/>
        <path d="M50 84 C28 84 17 68 17 55 C17 36 31 20 50 20 C69 20 83 36 83 55 C83 68 72 84 50 84 Z"
          fill="none" stroke="url(#fpGrad)" strokeWidth="1.8" opacity="0.55"/>
        <path d="M50 78 C32 78 23 64 23 55 C23 39 34 26 50 26 C66 26 77 39 77 55 C77 64 68 78 50 78 Z"
          fill="none" stroke="url(#fpGrad)" strokeWidth="1.8" opacity="0.65"/>
        <path d="M50 72 C36 72 29 61 29 55 C29 43 37 32 50 32 C63 32 71 43 71 55 C71 61 64 72 50 72 Z"
          fill="none" stroke="url(#fpGrad)" strokeWidth="1.8" opacity="0.72"/>
        <path d="M50 66 C40 66 35 58 35 55 C35 47 41 38 50 38 C59 38 65 47 65 55 C65 58 60 66 50 66 Z"
          fill="none" stroke="url(#fpGrad)" strokeWidth="1.8" opacity="0.80"/>
        <path d="M50 60 C44 60 41 57 41 55 C41 50 44 44 50 44 C56 44 59 50 59 55 C59 57 56 60 50 60 Z"
          fill="none" stroke="url(#fpGrad)" strokeWidth="1.8" opacity="0.88"/>

        {/* ── X shape (circuit / crossed lines inside fingerprint) ── */}
        {/* Top-left to bottom-right */}
        <line x1="28" y1="25" x2="72" y2="82" stroke="url(#xGrad)" strokeWidth="3.5" strokeLinecap="round" opacity="0.95"/>
        {/* Top-right to bottom-left */}
        <line x1="72" y1="25" x2="28" y2="82" stroke="url(#xGrad)" strokeWidth="3.5" strokeLinecap="round" opacity="0.95"/>

        {/* Circuit node dots on the X */}
        <circle cx="50" cy="53" r="3.5" fill="#38bdf8" opacity="0.95"/>
        <circle cx="28" cy="25" r="2.5" fill="#7dd3fc" opacity="0.85"/>
        <circle cx="72" cy="25" r="2.5" fill="#7dd3fc" opacity="0.85"/>
        <circle cx="28" cy="82" r="2.5" fill="#7dd3fc" opacity="0.85"/>
        <circle cx="72" cy="82" r="2.5" fill="#7dd3fc" opacity="0.85"/>

        {/* ── Neural network nodes top-right ── */}
        {/* Nodes */}
        <circle cx="78" cy="14" r="2.5" fill="#7dd3fc" opacity="0.9"/>
        <circle cx="90" cy="24" r="2"   fill="#7dd3fc" opacity="0.8"/>
        <circle cx="86" cy="8"  r="2"   fill="#38bdf8" opacity="0.8"/>
        <circle cx="95" cy="14" r="1.8" fill="#38bdf8" opacity="0.75"/>
        <circle cx="88" cy="34" r="2"   fill="#7dd3fc" opacity="0.7"/>
        {/* Connections */}
        <line x1="78" y1="14" x2="90" y2="24" stroke="#7dd3fc" strokeWidth="0.9" opacity="0.6"/>
        <line x1="78" y1="14" x2="86" y2="8"  stroke="#7dd3fc" strokeWidth="0.9" opacity="0.6"/>
        <line x1="86" y1="8"  x2="95" y2="14" stroke="#7dd3fc" strokeWidth="0.9" opacity="0.55"/>
        <line x1="90" y1="24" x2="95" y2="14" stroke="#7dd3fc" strokeWidth="0.9" opacity="0.55"/>
        <line x1="90" y1="24" x2="88" y2="34" stroke="#7dd3fc" strokeWidth="0.9" opacity="0.5"/>
        <line x1="78" y1="14" x2="88" y2="34" stroke="#38bdf8" strokeWidth="0.7" opacity="0.4"/>
      </svg>

      {/* ── Text ── */}
      {showText && (
        <div className="flex flex-col leading-none">
          {/* ForenX with gradient X */}
          <div
            className="font-bold tracking-wide leading-none"
            style={{ fontSize: size * 0.55 }}
          >
            <span
              style={{
                background: 'linear-gradient(90deg, #e0f2fe, #38bdf8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Foren
            </span>
            <span
              style={{
                background: 'linear-gradient(135deg, #38bdf8, #6366f1)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              X
            </span>
          </div>
          <span
            className="tracking-[0.2em] uppercase font-semibold mt-0.5"
            style={{
              fontSize: size * 0.19,
              background: 'linear-gradient(90deg, #93c5fd, #38bdf8)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Forensic AI
          </span>
        </div>
      )}
    </div>
  );
}
