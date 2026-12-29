interface LaptopBrandLogoProps {
  brandId: string;
  brandName: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<LaptopBrandLogoProps['size']>, string> = {
  sm: 'h-9 w-9 rounded-lg',
  md: 'h-12 w-12 rounded-xl',
  lg: 'h-14 w-14 rounded-xl',
};

export function LaptopBrandLogo({
  brandId,
  brandName,
  size = 'md',
  className = '',
}: LaptopBrandLogoProps) {
  const box = `inline-flex shrink-0 items-center justify-center overflow-hidden ${SIZE_CLASSES[size]} ${className}`;

  switch (brandId) {
    case 'apple':
      return (
        <span
          className={`${box} border border-slate-200 bg-white text-slate-900`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 32 32" className="h-[60%] w-[60%]" fill="currentColor" aria-hidden="true">
            <path d="M21.9 16.9c0-2.9 2.4-4.3 2.5-4.4-1.4-2-3.5-2.3-4.2-2.3-1.8-.2-3.5 1.1-4.4 1.1-.9 0-2.3-1-3.8-1-1.9 0-3.7 1.1-4.7 2.9-2 3.5-.5 8.7 1.4 11.5 1 1.4 2.1 2.9 3.6 2.8 1.4-.1 2-.9 3.7-.9s2.2.9 3.7.9c1.5 0 2.5-1.4 3.5-2.8 1.1-1.6 1.5-3.1 1.6-3.2-.1 0-2.9-1.1-2.9-4.6z" />
            <path d="M18.9 8.2c.8-1 1.3-2.3 1.2-3.7-1.2.1-2.6.8-3.4 1.8-.7.9-1.4 2.2-1.2 3.5 1.3.1 2.6-.7 3.4-1.6z" />
          </svg>
        </span>
      );

    case 'hp':
      return (
        <span
          className={`${box} bg-[#0096D6] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 40 40" className="h-[72%] w-[72%]" aria-hidden="true">
            <circle cx="20" cy="20" r="18" fill="none" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.35" />
            <text
              x="20"
              y="25.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="16"
              fontWeight="800"
              fontStyle="italic"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              hp
            </text>
          </svg>
        </span>
      );

    case 'dell':
      return (
        <span
          className={`${box} bg-[#007DB8] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 56 28" className="h-[60%] w-[88%]" aria-hidden="true">
            <text
              x="28"
              y="19.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="14.5"
              fontWeight="800"
              letterSpacing="0.8"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              DELL
            </text>
          </svg>
        </span>
      );

    case 'lenovo':
      return (
        <span
          className={`${box} bg-[#E2231A] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 68 28" className="h-[58%] w-[90%]" aria-hidden="true">
            <text
              x="34"
              y="19"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12.5"
              fontWeight="800"
              letterSpacing="0.3"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              Lenovo
            </text>
          </svg>
        </span>
      );

    case 'asus':
      return (
        <span
          className={`${box} bg-[#00539B] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 60 28" className="h-[58%] w-[88%]" aria-hidden="true">
            <text
              x="30"
              y="19.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="13.5"
              fontWeight="800"
              letterSpacing="1.2"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              ASUS
            </text>
          </svg>
        </span>
      );

    case 'acer':
      return (
        <span
          className={`${box} bg-[#83B81A] text-white`}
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
              fontWeight="800"
              letterSpacing="0.4"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              acer
            </text>
          </svg>
        </span>
      );

    case 'msi':
      return (
        <span
          className={`${box} bg-[#0F172A] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 56 28" className="h-[60%] w-[86%]" aria-hidden="true">
            <text
              x="28"
              y="19.5"
              textAnchor="middle"
              fill="#F87171"
              fontSize="15.5"
              fontWeight="900"
              letterSpacing="1.1"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              MSI
            </text>
          </svg>
        </span>
      );

    case 'samsung_lg':
      return (
        <span
          className={`${box} bg-[#1428A0] text-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 60 28" className="h-[60%] w-[88%]" aria-hidden="true">
            <text
              x="30"
              y="19"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11.5"
              fontWeight="800"
              letterSpacing="0.6"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              SM · LG
            </text>
          </svg>
        </span>
      );

    case 'surface':
      return (
        <span
          className={`${box} border border-slate-200 bg-white`}
          role="img"
          aria-label={`${brandName} logo`}
        >
          <svg viewBox="0 0 28 28" className="h-[58%] w-[58%]" aria-hidden="true">
            <rect x="2" y="2" width="11" height="11" fill="#F25022" />
            <rect x="15" y="2" width="11" height="11" fill="#7FBA00" />
            <rect x="2" y="15" width="11" height="11" fill="#00A4EF" />
            <rect x="15" y="15" width="11" height="11" fill="#FFB900" />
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
