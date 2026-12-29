import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Cpu,
  ExternalLink,
  HardDrive,
  Laptop,
  Link2,
  Mail,
  MessageCircle,
  MonitorCog,
  Phone,
  Search,
  SlidersHorizontal,
  Wrench,
  X,
} from 'lucide-react';
import { formatINR } from '../data/catalog';
import {
  LAPTOP_BRANDS,
  LAPTOP_CATEGORIES,
  LAPTOP_IMAGES,
  isLaptopCategory,
} from '../data/laptops';
import type {
  CatalogItem,
  DeliveryZone,
  LaptopCategory,
  OwnerLinkSettings,
} from '../types/store';
import { ItemVisual } from './ItemVisual';
import { LaptopBrandLogo } from './LaptopBrandLogo';

interface LaptopsCatalogProps {
  catalogItems: CatalogItem[];
  activeZone: DeliveryZone;
  ownerLink: OwnerLinkSettings;
  onInspectItem: (item: CatalogItem, preferredModel?: string) => void;
  onQuickAdd: (item: CatalogItem, preferredModel?: string) => void;
  recentAddedId: string | null;
}

function getSafeExternalHttpsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function LaptopsCatalog({
  catalogItems,
  activeZone,
  ownerLink,
  onInspectItem,
  onQuickAdd,
  recentAddedId,
}: LaptopsCatalogProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [activeBrandId, setActiveBrandId] = useState<string>('all');
  const [selectedModel, setSelectedModel] = useState<string>('All Models');
  const [brandSearch, setBrandSearch] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<LaptopCategory>('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc'>('recommended');

  const laptopItems = useMemo(
    () => catalogItems.filter((item) => isLaptopCategory(item.category)),
    [catalogItems]
  );

  const activeBrandGroup = useMemo(
    () => LAPTOP_BRANDS.find((b) => b.id === activeBrandId) ?? null,
    [activeBrandId]
  );

  const totalLaptopModels = useMemo(
    () => LAPTOP_BRANDS.reduce((sum, g) => sum + g.models.length, 0),
    []
  );

  const countByCategory = useMemo(() => {
    const counts: Record<string, number> = { all: laptopItems.length };
    for (const tab of LAPTOP_CATEGORIES) {
      if (tab.id === 'all') continue;
      counts[tab.id] = laptopItems.filter((item) => item.category === tab.id).length;
    }
    return counts;
  }, [laptopItems]);

  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return LAPTOP_BRANDS;
    return LAPTOP_BRANDS.filter(
      (b) =>
        b.brand.toLowerCase().includes(q) ||
        b.seriesHint.toLowerCase().includes(q) ||
        b.origin.toLowerCase().includes(q) ||
        b.models.some((m) => m.toLowerCase().includes(q))
    );
  }, [brandSearch]);

  const filteredModels = useMemo(() => {
    if (!activeBrandGroup) return [];
    const q = modelSearch.trim().toLowerCase();
    if (!q) return activeBrandGroup.models;
    return activeBrandGroup.models.filter((m) => m.toLowerCase().includes(q));
  }, [activeBrandGroup, modelSearch]);

  const quickModelHits = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits: Array<{ brandId: string; brand: string; model: string }> = [];
    for (const group of LAPTOP_BRANDS) {
      for (const m of group.models) {
        if (m.toLowerCase().includes(q)) {
          hits.push({ brandId: group.id, brand: group.brand, model: m });
          if (hits.length >= 10) return hits;
        }
      }
    }
    return hits;
  }, [brandSearch]);

  const filteredItems = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    const list = laptopItems.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (activeBrandGroup && !item.compatibleBrands.includes(activeBrandGroup.brand)) {
        return false;
      }
      if (
        selectedModel !== 'All Models' &&
        item.compatibleModels.length > 0 &&
        !item.compatibleModels.includes(selectedModel)
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.categoryLabel} ${item.shortDesc} ${item.sku} ${item.specs.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [laptopItems, activeCategory, activeBrandGroup, selectedModel, catalogSearch, sortBy]);

  const handleSelectBrand = (brandId: string) => {
    setActiveBrandId(brandId);
    setModelSearch('');
    const nextGroup = LAPTOP_BRANDS.find((b) => b.id === brandId);
    if (nextGroup) {
      setSelectedModel(nextGroup.models[0] ?? 'All Models');
      const panel = document.getElementById('laptop-models-panel');
      if (panel) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } else {
      setSelectedModel('All Models');
    }
  };

  const handleQuickJumpModel = (brandId: string, model: string) => {
    setActiveBrandId(brandId);
    setSelectedModel(model);
    setBrandSearch('');
    setModelSearch('');
    const target = document.getElementById('laptop-catalog-grid');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleJumpCategory = (category: LaptopCategory) => {
    setActiveCategory(category);
    const el = document.getElementById('laptop-catalog-grid');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const preferredOrderModel =
    selectedModel !== 'All Models' ? selectedModel : activeBrandGroup?.models[0];

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-8 border-b border-slate-200 pb-10 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-6 lg:py-2">
          <div>
            <p className="text-xs font-medium text-teal-700">
              Criftix · {LAPTOP_BRANDS.length} Laptop Brands · {totalLaptopModels}+ Models
            </p>
            <h1 className="mt-2.5 max-w-xl font-display text-[clamp(2rem,3.5vw,3rem)] font-bold leading-[1.1] tracking-tight text-slate-900 text-balance">
              Laptop repair, Windows updates, chips &amp; storage upgrades.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
              Doorstep laptop servicing across {activeZone.name}. Fresh Windows 11 installs,
              Intel &amp; Ryzen processor service, motherboard IC chips, NVMe SSDs, hard disks,
              RAM, screen panels, hinges, and everyday accessories.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleJumpCategory('all')}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
              >
                <span>Browse Laptop Catalog</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleJumpCategory('laptop_software')}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 whitespace-nowrap"
              >
                <MonitorCog className="h-4 w-4 text-teal-700" />
                <span>Windows &amp; Software</span>
              </button>
            </div>
          </div>

          {/* Quiet Capability Strip */}
          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => handleJumpCategory('laptop_repair')}
              className="group text-left"
            >
              <Wrench className="h-4 w-4 text-teal-700" />
              <div className="mt-1.5 text-xs font-semibold text-slate-900 group-hover:text-teal-700">
                All Repairs
              </div>
              <div className="text-[11px] text-slate-500">Screen, keys, hinge</div>
            </button>
            <button
              type="button"
              onClick={() => handleJumpCategory('laptop_processor')}
              className="group text-left"
            >
              <Cpu className="h-4 w-4 text-teal-700" />
              <div className="mt-1.5 text-xs font-semibold text-slate-900 group-hover:text-teal-700">
                Chips &amp; CPUs
              </div>
              <div className="text-[11px] text-slate-500">Intel, Ryzen, IC</div>
            </button>
            <button
              type="button"
              onClick={() => handleJumpCategory('laptop_storage')}
              className="group text-left"
            >
              <HardDrive className="h-4 w-4 text-teal-700" />
              <div className="mt-1.5 text-xs font-semibold text-slate-900 group-hover:text-teal-700">
                HDD, SSD &amp; RAM
              </div>
              <div className="text-[11px] text-slate-500">NVMe, SATA, DDR5</div>
            </button>
            <button
              type="button"
              onClick={() => handleJumpCategory('laptop_accessory')}
              className="group text-left"
            >
              <Laptop className="h-4 w-4 text-teal-700" />
              <div className="mt-1.5 text-xs font-semibold text-slate-900 group-hover:text-teal-700">
                Accessories
              </div>
              <div className="text-[11px] text-slate-500">Chargers, hubs, kits</div>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-64 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:h-80 lg:h-full lg:min-h-[340px]">
            {!heroImgError ? (
              <img
                src={LAPTOP_IMAGES.hero}
                alt="Laptop repair, NVMe SSD upgrade, and USB-C hardware service workbench"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-100 to-slate-200 p-6 text-center">
                <Laptop className="h-10 w-10 text-teal-700" />
                <span className="text-sm font-semibold text-slate-800">
                  Laptop Repairs, Upgrades &amp; Accessories
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Laptop Brands & Models Module */}
      <section className="mt-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Laptop Brand Module · Step 1
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
              Choose Your Laptop Brand &amp; Model
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeBrandId !== 'all' && (
              <button
                type="button"
                onClick={() => handleSelectBrand('all')}
                className="h-10 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                Show All Brands
              </button>
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={brandSearch}
                onChange={(e) => setBrandSearch(e.target.value)}
                placeholder="Search brand or model (e.g. ThinkPad)"
                aria-label="Search laptop brands or models"
                className="h-10 w-72 max-w-full rounded-lg border border-slate-300 bg-white pl-9 pr-8 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              {brandSearch && (
                <button
                  type="button"
                  onClick={() => setBrandSearch('')}
                  aria-label="Clear laptop brand search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Instant Model Search Matches */}
        {quickModelHits.length > 0 && (
          <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/50 p-4">
            <div className="text-xs font-medium text-teal-900">
              Matching Laptop Models ({quickModelHits.length})
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {quickModelHits.map((hit) => (
                <button
                  key={`${hit.brandId}-${hit.model}`}
                  type="button"
                  onClick={() => handleQuickJumpModel(hit.brandId, hit.model)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 text-xs font-medium text-slate-800 hover:border-teal-600 hover:text-teal-800"
                >
                  <span className="font-semibold text-teal-700">{hit.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span>{hit.model}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 9 Laptop Brands Grid */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBrands.map((group) => {
            const isSelected = activeBrandId === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => handleSelectBrand(isSelected ? 'all' : group.id)}
                className={`flex items-start gap-4 rounded-xl border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-teal-700 bg-teal-50/40 ring-1 ring-teal-700'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <LaptopBrandLogo brandId={group.id} brandName={group.brand} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-base font-semibold text-slate-900 truncate">
                      {group.brand}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500 shrink-0">
                      {group.models.length} models
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 truncate">{group.origin}</div>
                  <div className="mt-1.5 text-xs leading-snug text-slate-600 line-clamp-1">
                    {group.seriesHint}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Brand Models Drawer Panel */}
        {activeBrandGroup && (
          <div
            id="laptop-models-panel"
            className="mt-5 rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <LaptopBrandLogo
                  brandId={activeBrandGroup.id}
                  brandName={activeBrandGroup.brand}
                  size="sm"
                />
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {activeBrandGroup.brand} Models
                  </h3>
                  <p className="text-xs text-slate-500">
                    {activeBrandGroup.osHint} · Select your model to attach it to repairs &amp; orders
                  </p>
                </div>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={modelSearch}
                  onChange={(e) => setModelSearch(e.target.value)}
                  placeholder={`Filter ${activeBrandGroup.brand} models...`}
                  className="h-9 w-60 max-w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedModel('All Models')}
                className={`h-9 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedModel === 'All Models'
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                }`}
              >
                All {activeBrandGroup.brand}
              </button>
              {filteredModels.map((model) => {
                const active = selectedModel === model;
                return (
                  <button
                    key={model}
                    type="button"
                    onClick={() => setSelectedModel(model)}
                    className={`h-9 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-teal-600 hover:text-teal-800'
                    }`}
                  >
                    {model}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Catalog Grid */}
      <section id="laptop-catalog-grid" className="mt-12 scroll-mt-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {activeBrandGroup
                ? `${activeBrandGroup.brand}${selectedModel !== 'All Models' ? ` · ${selectedModel}` : ''}`
                : 'All 9 Laptop Brands Supported'}
              {' · '}
              <span className="font-mono tabular-nums">{filteredItems.length}</span> items shown
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
              Laptop Parts, Software, Chips &amp; Repairs
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search Windows, SSD, Ryzen, charger..."
                aria-label="Search laptop parts and services"
                className="h-10 w-64 max-w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div className="relative inline-flex items-center">
              <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'recommended' | 'price_asc' | 'price_desc')
                }
                aria-label="Sort laptop catalog"
                className="h-10 rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
              >
                <option value="recommended">Recommended</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Laptop service categories"
          className="mt-5 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1.5"
        >
          {LAPTOP_CATEGORIES.map((tab) => {
            const active = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(tab.id)}
                className={`h-9 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label} ({countByCategory[tab.id] ?? 0})
              </button>
            );
          })}
        </div>

        {/* 3-Column Product & Service Cards */}
        {filteredItems.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center">
            <Laptop className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-slate-900">
              No laptop items match your current filter.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Note: Windows-specific OS/CPU packages are filtered out for Apple MacBook. Try
              switching brand or clearing your search.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveBrandId('all');
                setSelectedModel('All Models');
                setActiveCategory('all');
                setCatalogSearch('');
              }}
              className="mt-4 inline-flex h-10 items-center rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Reset Laptop Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const justAdded = recentAddedId === item.id;
              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:border-slate-300 hover:shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => onInspectItem(item, preferredOrderModel)}
                    className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-700"
                  >
                    <ItemVisual item={item} className="aspect-[4/3] w-full" />
                  </button>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">{item.categoryLabel}</span>
                      <span
                        className={`shrink-0 font-medium ${
                          item.inStock ? 'text-teal-700' : 'text-amber-700'
                        }`}
                      >
                        {item.inStock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onInspectItem(item, preferredOrderModel)}
                      className="mt-1.5 text-left font-display text-base font-semibold leading-snug text-slate-900 hover:text-teal-800"
                    >
                      {item.title}
                    </button>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {item.shortDesc}
                    </p>

                    <div className="mt-3 text-[11px] text-slate-500">
                      <span>{item.turnaround}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{item.warranty}</span>
                    </div>

                    <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
                      <div>
                        <div className="font-mono text-lg font-semibold tabular-nums text-slate-900">
                          {formatINR(item.price)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {item.installFee > 0
                            ? `+${formatINR(item.installFee)} install optional`
                            : item.supportsDoorstepInstall && !item.supportsPartOnly
                            ? 'Doorstep service'
                            : 'Part / delivery'}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onInspectItem(item, preferredOrderModel)}
                          className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          disabled={!item.inStock}
                          onClick={() => onQuickAdd(item, preferredOrderModel)}
                          className={`inline-flex h-9 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-white transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:bg-slate-300 ${
                            justAdded
                              ? 'bg-emerald-700 hover:bg-emerald-800'
                              : 'bg-teal-700 hover:bg-teal-800'
                          }`}
                        >
                          {justAdded ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Added</span>
                            </>
                          ) : (
                            <span>Add</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Direct Criftix Owner Connect Card */}
      <section className="mx-auto max-w-[1280px] px-6 pb-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-medium text-teal-700">
                <Link2 className="h-3.5 w-3.5" />
                <span>Direct Criftix Owner Desk · Laptop Parts &amp; Upgrades</span>
              </div>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-slate-900">
                Connect with {ownerLink.ownerLabel || 'Criftix Owner'}
              </h2>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {ownerLink.businessRole || 'Criftix · Authorized Owner'}
              </p>
              {ownerLink.note && (
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{ownerLink.note}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {ownerLink.phone && (
                <a
                  href={`tel:${ownerLink.phone}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Phone className="h-3.5 w-3.5 text-teal-700" />
                  <span className="font-mono tabular-nums">Call {ownerLink.phone}</span>
                </a>
              )}
              {ownerLink.whatsapp.replace(/\D/g, '').length >= 7 && (
                <a
                  href={`https://wa.me/${ownerLink.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp Criftix</span>
                </a>
              )}
              {ownerLink.email && (
                <a
                  href={`mailto:${ownerLink.email}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Mail className="h-3.5 w-3.5 text-slate-600" />
                  <span>Email Owner</span>
                </a>
              )}
              {getSafeExternalHttpsUrl(ownerLink.externalUrl) && (
                <a
                  href={getSafeExternalHttpsUrl(ownerLink.externalUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open Criftix Store</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
