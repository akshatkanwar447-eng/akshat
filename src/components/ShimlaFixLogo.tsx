import { useState } from 'react';

interface ShimlaFixLogoProps {
  size?: 'sm' | 'md';
  showTagline?: boolean;
}

export function ShimlaFixLogo({ size = 'md', showTagline = true }: ShimlaFixLogoProps) {
  const [imgError, setImgError] = useState(false);
  const iconBox = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl';

  return (
    <span className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0">
      <span
        className={`relative inline-flex ${iconBox} shrink-0 items-center justify-center overflow-hidden bg-[#0D726C] shadow-xs`}
      >
        {!imgError ? (
          <img
            src="/logo-mark.png"
            alt="Criftix scooter repair logo"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <svg
            viewBox="0 0 64 64"
            className="h-[88%] w-[88%]"
            fill="none"
            aria-hidden="true"
          >
            <path d="M9 30h8M11 35h7M13 40h6" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="19" y="13" width="12" height="17" rx="2.5" fill="#FFFFFF" />
            <path d="M26.8 18.8a2.3 2.3 0 0 1-3 2.2l-2 2a.9.9 0 0 1-1.3-1.3l2-2a2.3 2.3 0 0 1 2.9-2.8l-1.3 1.3 1 1 1.3-1.3c.2.3.3.6.4.9z" fill="#0D726C" />
            <rect x="18" y="31" width="13" height="9" rx="2" fill="#FFFFFF" />
            <circle cx="38.5" cy="18.5" r="4" fill="#FFFFFF" />
            <path d="M35.5 24l4.5 2.5 5 1.5M35.5 24l-2 10 5 3-1 6" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="26" cy="46" r="5" stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="48" cy="46" r="5" stroke="#FFFFFF" strokeWidth="3" />
            <path d="M23 41h21l2.5-10-4-4" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>

      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight text-slate-900 ${
            size === 'sm' ? 'text-sm' : 'text-[17px]'
          }`}
        >
          Crift<span className="text-[#0D726C]">ix</span>
        </span>
        {showTagline && (
          <span
            className={`mt-0.5 font-mono font-semibold uppercase tracking-[0.14em] text-slate-500 ${
              size === 'sm' ? 'text-[9px]' : 'text-[10px]'
            }`}
          >
            OnWheels
          </span>
        )}
      </span>
    </span>
  );
}
