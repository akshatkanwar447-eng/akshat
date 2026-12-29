import { useMemo, useState } from 'react';
import { ArrowRight, Check, Headphones, Search, Smartphone, Wrench, X } from 'lucide-react';
import { PHONE_BRANDS, formatINR } from '../data/catalog';
import type {
  AccessorySubcategory,
  BrandMediaSettings,
  CatalogItem,
  DeliveryZone,
} from '../types/store';
import {
  DEFAULT_PHONE_BRAND_PHOTOS,
  resolveDefaultModelPhoto,
} from '../data/phonePhotos';
import { BrandLogo } from './BrandLogo';
import { ItemVisual } from './ItemVisual';

interface PhoneBrandsCatalogProps {
  catalogItems: CatalogItem[];
  brandMedia: BrandMediaSettings;
  activeZone: DeliveryZone;
  selectedBrand: string;
  selectedModel: string;
  onSelectBrand: (brand: string) => void;
  onSelectModel: (model: string) => void;
  onJumpToRepairs: (brand: string, model: string) => void;
  onJumpToAccessories: (
    brand: string,
    model: string,
    sub?: 'all' | AccessorySubcategory
  ) => void;
  onInspectItem: (item: CatalogItem) => void;
  onQuickAdd: (item: CatalogItem) => void;
  recentAddedId: string | null;
}

export function PhoneBrandsCatalog({
  catalogItems,
  brandMedia,
  activeZone,
  selectedBrand,
  selectedModel,
  onSelectBrand,
  onSelectModel,
  onJumpToRepairs,
  onJumpToAccessories,
  onInspectItem,
  onQuickAdd,
  recentAddedId,
}: PhoneBrandsCatalogProps) {
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [modelQuery, setModelQuery] = useState('');
  const [activeBrandId, setActiveBrandId] = useState<string>(() => {
    const match = PHONE_BRANDS.find((g) => g.brand === selectedBrand);
    return match ? match.id : PHONE_BRANDS[0].id;
  });

  const activeGroup = useMemo(
    () => PHONE_BRANDS.find((g) => g.id === activeBrandId) ?? PHONE_BRANDS[0],
    [activeBrandId]
  );

  const totalModelsCount = useMemo(
    () => PHONE_BRANDS.reduce((sum, g) => sum + g.models.length, 0),
    []
  );

  const filteredBrands = useMemo(() => {
    const q = directoryQuery.trim().toLowerCase();
    if (!q) return PHONE_BRANDS;
    return PHONE_BRANDS.filter(
      (g) =>
        g.brand.toLowerCase().includes(q) ||
        g.seriesHint.toLowerCase().includes(q) ||
        g.origin.toLowerCase().includes(q) ||
        g.models.some((m) => m.toLowerCase().includes(q)) ||
        (g.earbudModels ?? []).some((e) => e.toLowerCase().includes(q))
    );
  }, [directoryQuery]);

  const filteredModels = useMemo(() => {
    const q = modelQuery.trim().toLowerCase();
    if (!q) return activeGroup.models;
    return activeGroup.models.filter((m) => m.toLowerCase().includes(q));
  }, [activeGroup, modelQuery]);

  const activeModel =
    selectedBrand === activeGroup.brand &&
    selectedModel !== 'All Models' &&
    activeGroup.models.includes(selectedModel)
      ? selectedModel
      : activeGroup.models[0];

  const matchingItems = useMemo(() => {
    return catalogItems.filter((item) => {
      if (!item.compatibleBrands.includes(activeGroup.brand)) return false;
      if (item.accessorySubcategory === 'earbud_case') return true;
      return item.compatibleModels.includes(activeModel);
    });
  }, [catalogItems, activeGroup.brand, activeModel]);

  const handleBrandCardClick = (brandId: string, brandName: string, defaultModel: string) => {
    setActiveBrandId(brandId);
    setModelQuery('');
    onSelectBrand(brandName);
    onSelectModel(defaultModel);
    const panel = document.getElementById('brand-models-panel');
    if (panel) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleModelClick = (model: string) => {
    onSelectBrand(activeGroup.brand);
    onSelectModel(model);
  };

  const quickModelHits = useMemo(() => {
    const q = directoryQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits: Array<{ brandId: string; brand: string; model: string }> = [];
    for (const group of PHONE_BRANDS) {
      for (const m of group.models) {
        if (m.toLowerCase().includes(q)) {
          hits.push({ brandId: group.id, brand: group.brand, model: m });
          if (hits.length >= 12) return hits;
        }
      }
    }
    return hits;
  }, [directoryQuery]);

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-10">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-teal-700">
            Criftix Device Directory · {PHONE_BRANDS.length} Phone Companies · {totalModelsCount}+ Models
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900">
            Phone Companies &amp; Models Catalog
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Click your phone company to browse every supported smartphone model and earbud series,
            then jump directly to compatible OLED screens, batteries, repairs, covers, tempered
            glass, chargers, and earbuds across Shimla.
          </p>
        </div>

        <div className="relative shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={directoryQuery}
            onChange={(e) => setDirectoryQuery(e.target.value)}
            placeholder="Search brand or model (e.g. Nord 4)"
            aria-label="Search phone companies or models"
            className="h-10 w-72 max-w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
          {directoryQuery && (
            <button
              type="button"
              onClick={() => setDirectoryQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Instant Model Search Matches */}
      {quickModelHits.length > 0 && (
        <div className="mt-5 rounded-xl border border-teal-200 bg-teal-50/50 p-4">
          <div className="text-xs font-semibold text-teal-900">
            Quick jump to matching phone models
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {quickModelHits.map((hit) => (
              <button
                key={`${hit.brandId}-${hit.model}`}
                type="button"
                onClick={() => {
                  setActiveBrandId(hit.brandId);
                  onSelectBrand(hit.brand);
                  onSelectModel(hit.model);
                  setDirectoryQuery('');
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 text-xs font-medium text-slate-800 transition-colors hover:border-teal-700 hover:text-teal-800"
              >
                <span className="font-semibold text-teal-700">{hit.brand}</span>
                <span aria-hidden="true">·</span>
                <span>{hit.model}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 12 Phone Company Cards Grid */}
      <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {filteredBrands.map((group) => {
          const isSelected = group.id === activeGroup.id;
          const brandPhoto =
            brandMedia.brandPhotos[group.id] ?? DEFAULT_PHONE_BRAND_PHOTOS[group.id];
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => handleBrandCardClick(group.id, group.brand, group.models[0])}
              className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all duration-150 ${
                isSelected
                  ? 'border-teal-700 bg-teal-50/50 ring-1 ring-teal-700/20'
                  : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm'
              }`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-slate-100 bg-slate-100">
                {brandPhoto && (
                  <img
                    src={brandPhoto}
                    alt={`${group.brand} smartphone lineup`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
                <div className="absolute left-3 top-3">
                  <BrandLogo
                    brandId={group.id}
                    brandName={group.brand}
                    size="sm"
                    className={`shadow-sm ${isSelected ? 'ring-2 ring-teal-700/40' : ''}`}
                  />
                </div>
                <span className="absolute bottom-2.5 right-2.5 rounded-md bg-white/90 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-slate-700 backdrop-blur-[2px]">
                  {group.models.length} models
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="font-display text-base font-bold tracking-tight text-slate-900">
                    {group.brand}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">{group.origin}</div>
                </div>
                <div className="mt-2 line-clamp-1 text-xs text-slate-600">{group.seriesHint}</div>
              </div>
            </button>
          );
        })}
      </div>

      {filteredBrands.length === 0 && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            No phone company matched “{directoryQuery}”
          </p>
          <button
            type="button"
            onClick={() => setDirectoryQuery('')}
            className="mt-3 inline-flex h-9 items-center rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Show All {PHONE_BRANDS.length} Companies
          </button>
        </div>
      )}

      {/* Selected Company Full Models Directory */}
      <div
        id="brand-models-panel"
        className="mt-9 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            {(brandMedia.brandPhotos[activeGroup.id] ?? DEFAULT_PHONE_BRAND_PHOTOS[activeGroup.id]) ? (
              <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:h-24 sm:w-32">
                <img
                  src={
                    brandMedia.brandPhotos[activeGroup.id] ??
                    DEFAULT_PHONE_BRAND_PHOTOS[activeGroup.id]
                  }
                  alt={`${activeGroup.brand} phones`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute bottom-1.5 left-1.5">
                  <BrandLogo
                    brandId={activeGroup.id}
                    brandName={activeGroup.brand}
                    size="sm"
                    className="shadow-xs"
                  />
                </div>
              </div>
            ) : (
              <BrandLogo
                brandId={activeGroup.id}
                brandName={activeGroup.brand}
                size="lg"
                className="shadow-xs"
              />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                <span className="font-medium text-slate-700">{activeGroup.origin}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {activeGroup.models.length} phone models
                </span>
                {(activeGroup.earbudModels?.length ?? 0) > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {activeGroup.earbudModels!.length} earbud models
                    </span>
                  </>
                )}
              </div>
              <h2 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-slate-900">
                {activeGroup.brand} Models
              </h2>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={modelQuery}
              onChange={(e) => setModelQuery(e.target.value)}
              placeholder={`Filter ${activeGroup.brand} models...`}
              aria-label={`Filter ${activeGroup.brand} models`}
              className="h-10 w-64 max-w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
        </div>

        {/* Clickable Phone Models Grid */}
        <div className="mt-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <Smartphone className="h-3.5 w-3.5 text-teal-700" />
            <span>Select your {activeGroup.brand} model:</span>
          </div>

          {filteredModels.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No {activeGroup.brand} model matches “{modelQuery}”.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {filteredModels.map((model) => {
                const isActive = model === activeModel;
                const photo =
                  brandMedia.modelPhotos[model] ??
                  resolveDefaultModelPhoto(activeGroup.id, model);
                return (
                  <button
                    key={model}
                    type="button"
                    onClick={() => handleModelClick(model)}
                    className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all duration-150 ${
                      isActive
                        ? 'border-teal-700 bg-teal-50/70 ring-2 ring-teal-700/20'
                        : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm'
                    }`}
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden border-b border-slate-100 bg-[#F4F6F8]">
                      <img
                        src={photo}
                        alt={model}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      {isActive && (
                        <span className="absolute right-2 top-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-teal-700 text-white shadow-sm">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <div
                      className={`flex min-h-[40px] flex-1 items-center px-2.5 py-2 text-xs font-semibold leading-snug ${
                        isActive ? 'text-teal-900' : 'text-slate-800'
                      }`}
                    >
                      {model}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Earbud Models for this Brand */}
        {(activeGroup.earbudModels?.length ?? 0) > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <Headphones className="h-3.5 w-3.5 text-teal-700" />
                <span>{activeGroup.brand} Earbuds &amp; Case Fit Support:</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onJumpToAccessories(activeGroup.brand, activeModel, 'earbud_case')
                }
                className="text-xs font-semibold text-teal-700 hover:text-teal-800"
              >
                Shop Earbud Cases →
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {activeGroup.earbudModels!.map((bud) => (
                <button
                  key={bud}
                  type="button"
                  onClick={() =>
                    onJumpToAccessories(activeGroup.brand, bud, 'earbud_case')
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 transition-colors hover:border-teal-700 hover:text-teal-800"
                >
                  {bud}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Action Strip for Selected Model */}
        <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl bg-slate-50 p-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5">
            <img
              src={
                brandMedia.modelPhotos[activeModel] ??
                resolveDefaultModelPhoto(activeGroup.id, activeModel)
              }
              alt={activeModel}
              referrerPolicy="no-referrer"
              className="h-14 w-11 shrink-0 rounded-lg border border-slate-200 bg-[#F4F6F8] object-cover"
            />
            <div>
              <div className="text-xs text-slate-500">Selected Device</div>
              <div className="font-display text-lg font-bold text-slate-900">
                {activeGroup.brand} · {activeModel}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onJumpToRepairs(activeGroup.brand, activeModel)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>Find Parts &amp; Repairs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onJumpToAccessories(activeGroup.brand, activeModel, 'cover')}
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:border-slate-400 whitespace-nowrap"
            >
              Covers &amp; Tempered Glass
            </button>
            <button
              type="button"
              onClick={() => onJumpToAccessories(activeGroup.brand, activeModel, 'charger')}
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:border-slate-400 whitespace-nowrap"
            >
              Chargers &amp; Earbuds
            </button>
          </div>
        </div>
      </div>

      {/* Compatible Live Stock Items Preview for the Selected Model */}
      <div className="mt-10">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Ready for {activeModel}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Showing {matchingItems.length} compatible repair, spare part, and accessory options ·{' '}
              {activeZone.name} doorstep rates applied.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpToAccessories(activeGroup.brand, activeModel, 'all')}
            className="text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap"
          >
            Open Full Accessories Catalog →
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {matchingItems.slice(0, 9).map((item) => {
            const isJustAdded = recentAddedId === item.id;
            const includesTech = !item.supportsPartOnly || item.category !== 'accessory';
            const estDelivery =
              item.category === 'accessory' && item.price >= activeZone.freePartsThreshold
                ? 0
                : activeZone.standardFee +
                  (includesTech && item.supportsDoorstepInstall
                    ? activeZone.technicianVisitFee
                    : 0);

            return (
              <article
                key={item.id}
                className={`group flex flex-col justify-between overflow-hidden rounded-xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                  item.inStock ? 'border-slate-200' : 'border-amber-200/90'
                }`}
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onInspectItem(item)}
                    className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-700"
                  >
                    <ItemVisual
                      item={item}
                      className={`aspect-[4/3] w-full ${!item.inStock ? 'opacity-75' : ''}`}
                    />
                  </button>

                  <div className="p-5 pb-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{item.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.turnaround}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.inStock
                            ? 'font-medium text-emerald-700'
                            : 'font-semibold text-amber-800'
                        }
                      >
                        {item.inStock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-base font-semibold leading-snug text-slate-900">
                      <button
                        type="button"
                        onClick={() => onInspectItem(item)}
                        className="text-left hover:text-teal-700"
                      >
                        {item.title}
                      </button>
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {item.shortDesc}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 p-5 pt-4">
                  <div>
                    <div className="font-mono text-lg font-semibold tabular-nums text-slate-900">
                      {formatINR(item.price)}
                    </div>
                    <div className="text-xs text-slate-500">
                      {estDelivery === 0
                        ? 'Free standard delivery'
                        : `+${formatINR(estDelivery)} doorstep (${activeZone.name.match(/Zone [A-D]/)?.[0] ?? activeZone.name})`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInspectItem(item)}
                      className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Options
                    </button>
                    <button
                      type="button"
                      disabled={!item.inStock}
                      onClick={() => onQuickAdd(item)}
                      className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        !item.inStock
                          ? 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-500'
                          : isJustAdded
                          ? 'bg-emerald-700 text-white'
                          : 'bg-teal-700 text-white hover:bg-teal-800'
                      }`}
                    >
                      {!item.inStock ? (
                        <span>Out of Stock</span>
                      ) : isJustAdded ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>{item.category === 'accessory' ? 'Added' : 'Service Added'}</span>
                        </>
                      ) : (
                        <span>{item.category === 'accessory' ? 'Add to Bag' : 'Add Service'}</span>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
