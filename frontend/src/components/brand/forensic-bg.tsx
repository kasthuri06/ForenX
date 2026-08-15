'use client';

export function ForensicBackground() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      {/* Top-left: Magnifying glass */}
      <svg
        style={{ position: 'absolute', top: -10, left: -10, opacity: 0.12 }}
        width="200" height="200" viewBox="0 0 160 160" fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="62" cy="62" r="48" stroke="#7dd3fc" strokeWidth="2.5"/>
        <circle cx="62" cy="62" r="34" stroke="#7dd3fc" strokeWidth="1.5"/>
        <circle cx="62" cy="62" r="20" stroke="#7dd3fc" strokeWidth="1"/>
        <line x1="62" y1="14" x2="62" y2="110" stroke="#7dd3fc" strokeWidth="0.8"/>
        <line x1="14"  y1="62" x2="110" y2="62"  stroke="#7dd3fc" strokeWidth="0.8"/>
        <line x1="100" y1="100" x2="148" y2="148" stroke="#7dd3fc" strokeWidth="8" strokeLinecap="round"/>
        <line x1="107" y1="95"  x2="143" y2="143" stroke="#93c5fd" strokeWidth="3" strokeLinecap="round" opacity="0.4"/>
      </svg>

      {/* Top-right: DNA Double Helix */}
      <svg
        style={{ position: 'absolute', top: 0, right: 80, opacity: 0.10 }}
        width="70" height="240" viewBox="0 0 60 200" fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M30 0C10 20 10 40 30 60 50 80 50 100 30 120 10 140 10 160 30 180"
          stroke="#7dd3fc" strokeWidth="2" fill="none"/>
        <path d="M30 0C50 20 50 40 30 60 10 80 10 100 30 120 50 140 50 160 30 180"
          stroke="#7dd3fc" strokeWidth="2" fill="none"/>
        {[12,25,38,51,64,77,90,103,116,129,142,155,168].map((y, i) => (
          <line key={i}
            x1={30 + Math.sin((y/30)*Math.PI)*19} y1={y}
            x2={30 - Math.sin((y/30)*Math.PI)*19} y2={y}
            stroke="#93c5fd" strokeWidth="1.2" opacity="0.9"
          />
        ))}
      </svg>

      {/* Top-right corner: CCTV camera */}
      <svg
        style={{ position: 'absolute', top: 16, right: 16, opacity: 0.12 }}
        width="100" height="80" viewBox="0 0 90 70" fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="4" y="18" width="44" height="28" rx="4" stroke="#93c5fd" strokeWidth="2"/>
        <circle cx="26" cy="32" r="10" stroke="#93c5fd" strokeWidth="1.8"/>
        <circle cx="26" cy="32" r="5"  stroke="#93c5fd" strokeWidth="1.2"/>
        <circle cx="26" cy="32" r="2"  fill="#93c5fd" opacity="0.5"/>
        <path d="M48 22L86 8 86 56 48 42Z" stroke="#93c5fd" strokeWidth="1.2" fill="none" opacity="0.7"/>
        <rect x="18" y="4" width="16" height="14" rx="2" stroke="#93c5fd" strokeWidth="1.5"/>
      </svg>

      {/* Left side middle: Fingerprint */}
      <svg
        style={{ position: 'absolute', top: '35%', left: -20, opacity: 0.10 }}
        width="170" height="190" viewBox="0 0 100 110" fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M50 98C18 98 4 76 4 55 4 29 24 6 50 6c26 0 46 23 46 49 0 21-14 43-46 43z"
          stroke="#7dd3fc" strokeWidth="2"/>
        <path d="M50 87C28 87 14 70 14 55c0-21 15-38 36-38s36 17 36 38c0 15-14 32-36 32z"
          stroke="#7dd3fc" strokeWidth="1.8"/>
        <path d="M50 76C34 76 24 64 24 55c0-15 11-27 26-27s26 12 26 27c0 9-10 21-26 21z"
          stroke="#7dd3fc" strokeWidth="1.5"/>
        <path d="M50 65C40 65 34 58 34 55c0-9 7-16 16-16s16 7 16 16c0 3-6 10-16 10z"
          stroke="#7dd3fc" strokeWidth="1.2"/>
        <path d="M50 54C46 54 43 51 43 49c0-4 3-7 7-7s7 3 7 7c0 2-3 5-7 5z"
          stroke="#7dd3fc" strokeWidth="1"/>
      </svg>

      {/* Right side: Microscope */}
      <svg
        style={{ position: 'absolute', top: '30%', right: 10, opacity: 0.11 }}
        width="110" height="155" viewBox="0 0 90 130" fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="36" y="4"  width="18" height="12" rx="3" stroke="#93c5fd" strokeWidth="2"/>
        <rect x="38" y="16" width="14" height="44" rx="2" stroke="#93c5fd" strokeWidth="2"/>
        <path d="M45 60L45 84 22 84" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round"/>
        <rect x="37" y="57" width="16" height="14" rx="2" stroke="#93c5fd" strokeWidth="1.8"/>
        <rect x="14" y="84" width="62" height="7"  rx="2" stroke="#93c5fd" strokeWidth="2"/>
        <path d="M20 118L70 118 66 91 24 91Z" stroke="#93c5fd" strokeWidth="2" fill="none"/>
        <circle cx="70" cy="74" r="6"  stroke="#93c5fd" strokeWidth="1.8"/>
      </svg>

      {/* Center-left: Evidence marker */}
      <svg
        style={{ position: 'absolute', top: '55%', left: 30, opacity: 0.13 }}
        width="64" height="76" viewBox="0 0 50 60" fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M25 3L48 57H2Z" stroke="#7dd3fc" strokeWidth="2.2" strokeLinejoin="round"/>
        <text x="25" y="42" textAnchor="middle" fontSize="20" fontWeight="bold"
          fill="#7dd3fc" fontFamily="monospace">1</text>
      </svg>

      {/* Bottom-left: Case document */}
      <svg
        style={{ position: 'absolute', bottom: 60, left: 20, opacity: 0.10 }}
        width="110" height="130" viewBox="0 0 90 110" fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="6" y="4" width="74" height="102" rx="4" stroke="#93c5fd" strokeWidth="2"/>
        <path d="M60 4L82 26H60Z" stroke="#93c5fd" strokeWidth="1.5" fill="none"/>
        <line x1="60" y1="4"  x2="60" y2="26"  stroke="#93c5fd" strokeWidth="1.5"/>
        <line x1="16" y1="38" x2="74" y2="38" stroke="#93c5fd" strokeWidth="1.5"/>
        <line x1="16" y1="50" x2="74" y2="50" stroke="#93c5fd" strokeWidth="1.5"/>
        <line x1="16" y1="62" x2="54" y2="62" stroke="#93c5fd" strokeWidth="1.5"/>
        <line x1="16" y1="74" x2="74" y2="74" stroke="#93c5fd" strokeWidth="1.5"/>
        <line x1="16" y1="86" x2="60" y2="86" stroke="#93c5fd" strokeWidth="1.5"/>
        <circle cx="42" cy="16" r="8" stroke="#7dd3fc" strokeWidth="1.2"/>
        <circle cx="42" cy="16" r="4" stroke="#7dd3fc" strokeWidth="1"/>
      </svg>

      {/* Bottom-right: Neural network nodes */}
      <svg
        style={{ position: 'absolute', bottom: 20, right: 0, opacity: 0.11 }}
        width="240" height="170" viewBox="0 0 240 170" fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {(() => {
          const nodes = [
            [20,85],[70,35],[70,135],[120,60],[120,15],[120,110],[120,155],[175,85],[175,35],[175,135],[220,85]
          ];
          const lines: React.ReactElement[] = [];
          const circles: React.ReactElement[] = [];
          nodes.forEach(([x1,y1], i) => {
            nodes.slice(i+1).forEach(([x2,y2], j) => {
              const d = Math.hypot(x2-x1, y2-y1);
              if (d < 90) lines.push(
                <line key={`l${i}-${j}`} x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke="#7dd3fc" strokeWidth="1" opacity="0.7"/>
              );
            });
            circles.push(
              <circle key={`n${i}`} cx={x1} cy={y1} r={i===0||i===10?6:4}
                fill="none" stroke="#7dd3fc" strokeWidth="1.5"/>
            );
          });
          return [...lines, ...circles];
        })()}
        <circle cx="20"  cy="85" r="3.5" fill="#38bdf8" opacity="0.6"/>
        <circle cx="220" cy="85" r="3.5" fill="#38bdf8" opacity="0.6"/>
      </svg>

      {/* Bottom center: Forensic ruler */}
      <svg
        style={{ position: 'absolute', bottom: 6, left: '50%', transform: 'translateX(-50%)', opacity: 0.09 }}
        width="520" height="34" viewBox="0 0 520 34" fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <line x1="0" y1="17" x2="520" y2="17" stroke="#7dd3fc" strokeWidth="1.5"/>
        {Array.from({ length: 53 }, (_, i) => {
          const x = i * 10;
          const major = i % 5 === 0;
          return <line key={i} x1={x} y1={major?6:11} x2={x} y2={28}
            stroke="#7dd3fc" strokeWidth={major?1.6:0.9}/>;
        })}
      </svg>

      {/* Top center: Flask */}
      <svg
        style={{ position: 'absolute', top: 20, left: '50%', transform: 'translateX(-50%)', opacity: 0.09 }}
        width="68" height="100" viewBox="0 0 60 90" fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="22" y="2"  width="16" height="26" rx="2" stroke="#93c5fd" strokeWidth="2"/>
        <rect x="20" y="0"  width="20" height="5"  rx="2" stroke="#93c5fd" strokeWidth="1.5"/>
        <path d="M22 28L5 74Q5 88 30 88 55 88 55 74L38 28Z"
          stroke="#93c5fd" strokeWidth="2" fill="none"/>
        <path d="M9 66Q30 58 51 66" stroke="#93c5fd" strokeWidth="1.4" opacity="0.8"/>
        <circle cx="18" cy="74" r="3.2" stroke="#93c5fd" strokeWidth="1.3"/>
        <circle cx="34" cy="78" r="2.4" stroke="#93c5fd" strokeWidth="1.2"/>
        <circle cx="44" cy="72" r="2"   stroke="#93c5fd" strokeWidth="1.2"/>
      </svg>
    </div>
  );
}
