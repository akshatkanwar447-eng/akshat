interface BrandLogoProps {
  brandId: string;
  brandName: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-9 w-9 rounded-lg',
  md: 'h-12 w-12 rounded-xl',
  lg: 'h-14 w-14 rounded-xl',
};

export function BrandLogo({ brandId, brandName, size = 'md', className = '' }: BrandLogoProps) {
  const box = `inline-flex shrink-0 items-center justify-center overflow-hidden ${SIZE_CLASSES[size]} ${className}`;

  switch (brandId) {
    case 'apple':
      return (
        <span
          className={`${box} border border-slate-200 bg-white text-slate-900`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 32 32" className="h-[62%] w-[62%]" fill="currentColor" aria-hidden="true">
            <path d="M21.9 16.9c0-2.9 2.4-4.3 2.5-4.4-1.4-2-3.5-2.3-4.2-2.3-1.8-.2-3.5 1.1-4.4 1.1-.9 0-2.3-1-3.8-1-1.9 0-3.7 1.1-4.7 2.9-2 3.5-.5 8.7 1.4 11.5 1 1.4 2.1 2.9 3.6 2.8 1.4-.1 2-.9 3.7-.9s2.2.9 3.7.9c1.5 0 2.5-1.4 3.5-2.8 1.1-1.6 1.5-3.1 1.6-3.2-.1 0-2.9-1.1-2.9-4.6z" />
            <path d="M18.9 8.2c.8-1 1.3-2.3 1.2-3.7-1.2.1-2.6.8-3.4 1.8-.7.9-1.4 2.2-1.2 3.5 1.3.1 2.6-.7 3.4-1.6z" />
          </svg>
        </span>
      );

    case 'samsung':
      return (
        <span
          className={`${box} bg-[#1428A0] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 64 32" className="h-[64%] w-[86%]" aria-hidden="true">
            <ellipse cx="32" cy="16" rx="30" ry="13" fill="none" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.28" />
            <text
              x="32"
              y="19.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10.2"
              fontWeight="800"
              letterSpacing="0.7"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              SAMSUNG
            </text>
          </svg>
        </span>
      );

    case 'oneplus':
      return (
        <span
          className={`${box} bg-[#EB0028] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 36 36" className="h-[72%] w-[72%]" fill="none" aria-hidden="true">
            <path d="M9 11h14v16H9z" stroke="#FFFFFF" strokeWidth="2.4" />
            <path d="M16 14.5v9M13.5 16l2.5-1.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="20.5" y="7" width="8.5" height="8.5" fill="#EB0028" />
            <path d="M24.75 8.5v5.5M22 11.25h5.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </span>
      );

    case 'xiaomi':
      return (
        <span
          className={`${box} bg-[#FF6900] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 36 36" className="h-[68%] w-[68%]" fill="currentColor" aria-hidden="true">
            <path d="M7 11.5h11.5c2.8 0 4.5 1.7 4.5 4.5v8.5h-3.6V16c0-.8-.4-1.2-1.2-1.2h-2.1v9.7h-3.5v-9.7H10.6v9.7H7v-13z" />
            <rect x="25.2" y="11.5" width="3.8" height="13" rx="0.6" />
          </svg>
        </span>
      );

    case 'vivo':
      return (
        <span
          className={`${box} bg-[#415FFF] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 56 28" className="h-[60%] w-[86%]" aria-hidden="true">
            <text
              x="28"
              y="19.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="18"
              fontWeight="700"
              letterSpacing="0.4"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              vivo
            </text>
          </svg>
        </span>
      );

    case 'oppo':
      return (
        <span
          className={`${box} bg-[#008C52] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 58 28" className="h-[58%] w-[88%]" aria-hidden="true">
            <text
              x="29"
              y="19"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="15.5"
              fontWeight="700"
              letterSpacing="0.5"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              oppo
            </text>
          </svg>
        </span>
      );

    case 'realme':
      return (
        <span
          className={`${box} bg-[#FFC915] text-slate-950`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 64 28" className="h-[56%] w-[90%]" aria-hidden="true">
            <text
              x="32"
              y="18.5"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="13.5"
              fontWeight="800"
              letterSpacing="0.2"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              realme
            </text>
          </svg>
        </span>
      );

    case 'google':
      return (
        <span
          className={`${box} border border-slate-200 bg-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0 0 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.28a12 12 0 0 0 0 10.8l4-3.11z"
            />
            <path
              fill="#EA4335"
              d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.6l4 3.11C6.23 6.87 8.88 4.76 12 4.76z"
            />
          </svg>
        </span>
      );

    case 'motorola':
      return (
        <span
          className={`${box} bg-[#001428] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 36 36" className="h-[74%] w-[74%]" aria-hidden="true">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="#5C92FA" strokeWidth="1.6" />
            <path
              d="M18 7.5L11.2 26.5h2.4l2.9-7.8c.5-1.3 1-1.9 1.5-1.9s1 .6 1.5 1.9l2.9 7.8h2.4L18 7.5zm0 5.3l2.2 6c-.6-.9-1.3-1.4-2.2-1.4s-1.6.5-2.2 1.4l2.2-6z"
              fill="#FFFFFF"
            />
          </svg>
        </span>
      );

    case 'nothing':
      return (
        <span
          className={`${box} border border-slate-300 bg-white text-slate-950`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 36 36" className="h-[70%] w-[70%]" aria-hidden="true">
            {/* Minimalist dot-matrix N inspired mark */}
            <circle cx="10" cy="10" r="1.8" fill="#0F172A" />
            <circle cx="10" cy="15.3" r="1.8" fill="#0F172A" />
            <circle cx="10" cy="20.6" r="1.8" fill="#0F172A" />
            <circle cx="10" cy="26" r="1.8" fill="#0F172A" />
            <circle cx="15" cy="14" r="1.8" fill="#0F172A" />
            <circle cx="19" cy="19" r="1.8" fill="#0F172A" />
            <circle cx="24" cy="10" r="1.8" fill="#D71921" />
            <circle cx="24" cy="15.3" r="1.8" fill="#0F172A" />
            <circle cx="24" cy="20.6" r="1.8" fill="#0F172A" />
            <circle cx="24" cy="26" r="1.8" fill="#0F172A" />
          </svg>
        </span>
      );

    case 'iqoo':
      return (
        <span
          className={`${box} bg-[#0F172A] text-[#FBBF24]`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 58 28" className="h-[58%] w-[88%]" aria-hidden="true">
            <text
              x="29"
              y="19.5"
              textAnchor="middle"
              fill="#FBBF24"
              fontSize="15.5"
              fontWeight="800"
              letterSpacing="0.8"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              iQOO
            </text>
          </svg>
        </span>
      );

    case 'poco':
      return (
        <span
          className={`${box} bg-[#FFD400] text-slate-950`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 58 28" className="h-[58%] w-[88%]" aria-hidden="true">
            <text
              x="29"
              y="19.5"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="14.5"
              fontWeight="900"
              letterSpacing="0.6"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              POCO
            </text>
          </svg>
        </span>
      );

    default:
      return (
        <span
          className={`${box} border border-slate-200 bg-slate-100 font-display text-sm font-bold text-slate-900`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          {brandName.slice(0, 2).toUpperCase()}
        </span>
      );
  }
}
