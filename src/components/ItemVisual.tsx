import { useState } from 'react';
import { Laptop, Smartphone, Wrench } from 'lucide-react';
import type { CatalogItem } from '../types/store';

interface ItemVisualProps {
  item: CatalogItem;
  className?: string;
}

function TechnicalBlueprint({ type }: { type: 'port' | 'camera' | 'diagnostics' }) {
  if (type === 'port') {
    return (
      <svg
        viewBox="0 0 320 240"
        className="h-full w-full text-slate-700"
        fill="none"
        aria-hidden="true"
      >
        <rect width="320" height="240" fill="#F1F5F9" />
        <g stroke="#CBD5E1" strokeWidth="1">
          <line x1="40" y1="0" x2="40" y2="240" />
          <line x1="160" y1="0" x2="160" y2="240" />
          <line x1="280" y1="0" x2="280" y2="240" />
          <line x1="0" y1="60" x2="320" y2="60" />
          <line x1="0" y1="180" x2="320" y2="180" />
        </g>
        {/* USB-C Flex Module Blueprint */}
        <rect x="92" y="54" width="136" height="92" rx="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.75" />
        <rect x="122" y="138" width="76" height="32" rx="6" fill="#1E293B" />
        <rect x="134" y="148" width="52" height="12" rx="6" fill="#94A3B8" />
        <rect x="139" y="152" width="42" height="4" rx="2" fill="#0F172A" />
        {/* Gold PCB traces */}
        <rect x="114" y="74" width="92" height="44" rx="4" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
        <path d="M126 84 V108 M138 84 V108 M150 84 V108 M162 84 V108 M174 84 V108 M186 84 V108 M198 84 V108" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
        <circle cx="106" cy="68" r="3" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
        <circle cx="214" cy="68" r="3" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
        <text x="160" y="204" textAnchor="middle" fill="#475569" fontSize="11" fontFamily="JetBrains Mono, monospace">
          USB-C PD DOCK FLEX · 24-PIN
        </text>
      </svg>
    );
  }

  if (type === 'camera') {
    return (
      <svg
        viewBox="0 0 320 240"
        className="h-full w-full text-slate-700"
        fill="none"
        aria-hidden="true"
      >
        <rect width="320" height="240" fill="#F1F5F9" />
        <g stroke="#CBD5E1" strokeWidth="1">
          <line x1="60" y1="0" x2="60" y2="240" />
          <line x1="160" y1="0" x2="160" y2="240" />
          <line x1="260" y1="0" x2="260" y2="240" />
          <line x1="0" y1="120" x2="320" y2="120" />
        </g>
        {/* Triple-lens Camera Island */}
        <rect x="102" y="48" width="116" height="118" rx="22" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.75" />
        <circle cx="136" cy="84" r="22" fill="#0F172A" stroke="#64748B" strokeWidth="2" />
        <circle cx="136" cy="84" r="11" fill="#1E293B" stroke="#0F766E" strokeWidth="1.5" />
        <circle cx="136" cy="84" r="4" fill="#2DD4BF" />

        <circle cx="136" cy="134" r="20" fill="#0F172A" stroke="#64748B" strokeWidth="2" />
        <circle cx="136" cy="134" r="9" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />

        <circle cx="186" cy="108" r="20" fill="#0F172A" stroke="#64748B" strokeWidth="2" />
        <circle cx="186" cy="108" r="9" fill="#1E293B" stroke="#0F766E" strokeWidth="1.5" />

        <circle cx="186" cy="70" r="6" fill="#FDE68A" stroke="#94A3B8" strokeWidth="1" />
        <text x="160" y="204" textAnchor="middle" fill="#475569" fontSize="11" fontFamily="JetBrains Mono, monospace">
          SAPPHIRE OPTICS &amp; OIS SEAL
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 320 240"
      className="h-full w-full text-slate-700"
      fill="none"
      aria-hidden="true"
    >
      <rect width="320" height="240" fill="#F1F5F9" />
      <g stroke="#CBD5E1" strokeWidth="1">
        <line x1="80" y1="0" x2="80" y2="240" />
        <line x1="160" y1="0" x2="160" y2="240" />
        <line x1="240" y1="0" x2="240" y2="240" />
        <line x1="0" y1="80" x2="320" y2="80" />
        <line x1="0" y1="160" x2="320" y2="160" />
      </g>
      {/* Logic Board Diagnostic Schematic */}
      <rect x="86" y="48" width="148" height="118" rx="8" fill="#1E293B" stroke="#0F172A" strokeWidth="1.75" />
      <rect x="110" y="72" width="48" height="48" rx="4" fill="#0F172A" stroke="#475569" strokeWidth="1.25" />
      <rect x="122" y="84" width="24" height="24" rx="2" fill="#0F766E" fillOpacity="0.25" stroke="#2DD4BF" strokeWidth="1.2" />
      <rect x="174" y="72" width="40" height="20" rx="3" fill="#334155" stroke="#64748B" strokeWidth="1" />
      <rect x="174" y="102" width="40" height="44" rx="3" fill="#0F172A" stroke="#475569" strokeWidth="1" />
      <path d="M100 138 H162 M100 148 H148" stroke="#2DD4BF" strokeWidth="1.5" strokeLinecap="round" />
      <text x="160" y="204" textAnchor="middle" fill="#475569" fontSize="11" fontFamily="JetBrains Mono, monospace">
        PMIC RAIL &amp; LIQUID INSPECTION
      </text>
    </svg>
  );
}

export function ItemVisual({ item, className = '' }: ItemVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (item.image && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={item.image}
          alt={item.title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  if (item.illustrationType) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <TechnicalBlueprint type={item.illustrationType} />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 px-4 text-center ${className}`}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700">
        {item.category.startsWith('laptop_') ? (
          <Laptop className="h-5 w-5" />
        ) : item.category === 'repair' || item.category === 'software' ? (
          <Wrench className="h-5 w-5" />
        ) : (
          <Smartphone className="h-5 w-5" />
        )}
      </div>
      <span className="text-xs font-medium text-slate-600 line-clamp-1">{item.title}</span>
    </div>
  );
}
