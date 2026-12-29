import { useMemo, useState } from 'react';
import { Check, Search, SlidersHorizontal, Smartphone } from 'lucide-react';
import {
  ACCESSORY_SUBCATEGORIES,
  PHONE_BRANDS,
  formatINR,
} from '../data/catalog';
import type { AccessorySubcategory, CatalogItem, DeliveryZone } from '../types/store';
import { ItemVisual } from './ItemVisual';

interface AccessoriesCatalogProps {
  catalogItems: CatalogItem[];
  activeZone: DeliveryZone;
  selectedBrand: string;
  selectedModel: string;
  initialSubcategory: 'all' | AccessorySubcategory;
  onSubcategoryChange: (sub: 'all' | AccessorySubcategory) => void;
  onBrandChange: (brand: string) => void;
  onModelChange: (model: string) => void;
  onInspectItem: (item: CatalogItem) => void;
  onQuickAdd: (item: CatalogItem) => void;
  recentAddedId: string | null;
  onOpenBrandsCatalog: () => void;
}

export function AccessoriesCatalog({
  catalogItems,
  activeZone,
  selectedBrand,
  selectedModel,
  initialSubcategory,
  onSubcategoryChange,
  onBrandChange,
  onModelChange,
  onInspectItem,
  onQuickAdd,
  recentAddedId,
  onOpenBrandsCatalog,
}: AccessoriesCatalogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc'>('recommended');

  const accessoryItems = useMemo(
    () => catalogItems.filter((item) => item.category === 'accessory'),
    [catalogItems]
  );

  const countBySub = useMemo(() => {
    const counts: Record<string, number> = { all: accessoryItems.length };
    for (const sub of ACCESSORY_SUBCATEGORIES) {
      if (sub.id === 'all') continue;
      counts[sub.id] = accessoryItems.filter(
        (i) => (i.accessorySubcategory ?? 'cover') === sub.id
      ).length;
    }
    return counts;
  }, [accessoryItems]);

  const modelOptions = useMemo(() => {
    if (initialSubcategory === 'earbud_case') {
      if (selectedBrand === 'All') {
        return PHONE_BRANDS.flatMap((g) => g.earbudModels ?? []);
      }
      return PHONE_BRANDS.find((g) => g.brand === selectedBrand)?.earbudModels ?? [];
    }
    if (selectedBrand === 'All') {
      return PHONE_BRANDS.flatMap((g) => g.models);
    }
    return PHONE_BRANDS.find((g) => g.brand === selectedBrand)?.models ?? [];
  }, [selectedBrand, initialSubcategory]);

  const filteredAccessories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = accessoryItems.filter((item) => {
      const sub = item.accessorySubcategory ?? 'cover';
      if (initialSubcategory !== 'all' && sub !== initialSubcategory) return false;
      if (selectedBrand !== 'All' && !item.compatibleBrands.includes(selectedBrand)) {
        return false;
      }
      if (
        selectedModel !== 'All Models' &&
        modelOptions.includes(selectedModel) &&
        !item.compatibleModels.includes(selectedModel)
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.categoryLabel} ${item.shortDesc} ${item.sku}`.toLowerCase();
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
  }, [accessoryItems, initialSubcategory, selectedBrand, selectedModel, modelOptions, searchQuery, sortBy]);

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-teal-700">
            Criftix Accessories Catalog · All {PHONE_BRANDS.length} Brands Supported
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900">
            Phone Covers, Glass, Chargers, Earbuds &amp; Cases
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Doorstep delivery across {activeZone.name}. Free standard shipping on accessory orders
            of {formatINR(activeZone.freePartsThreshold)} or more.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenBrandsCatalog}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:border-slate-400 whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-4 w-4 text-teal-700" />
          <span>Browse Phone Companies</span>
        </button>
      </div>

      {/* Subcategory Tabs */}
      <div
        role="tablist"
        aria-label="Accessory subcategories"
        className="mt-6 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1.5"
      >
        {ACCESSORY_SUBCATEGORIES.map((tab) => {
          const active = initialSubcategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSubcategoryChange(tab.id)}
              className={`h-9 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label} ({countBySub[tab.id] ?? 0})
            </button>
          );
        })}
      </div>

      {/* Brand, Model, Search & Sort Bar */}
      <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="acc-brand" className="block text-xs font-medium text-slate-600">
              Phone Company
            </label>
            <select
              id="acc-brand"
              value={selectedBrand}
              onChange={(e) => onBrandChange(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            >
              <option value="All">All {PHONE_BRANDS.length} Brands</option>
              {PHONE_BRANDS.map((group) => (
                <option key={group.id} value={group.brand}>
                  {group.brand}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="acc-model" className="block text-xs font-medium text-slate-600">
              {initialSubcategory === 'earbud_case' ? 'Earbud Model' : 'Phone Model'}
            </label>
            <select
              id="acc-model"
              value={modelOptions.includes(selectedModel) ? selectedModel : 'All Models'}
              onChange={(e) => onModelChange(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            >
              <option value="All Models">
                {initialSubcategory === 'earbud_case'
                  ? 'All Earbud Models'
                  : 'All Phone Models'}
              </option>
              {modelOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="acc-search" className="block text-xs font-medium text-slate-600">
              Search Accessory
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="acc-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="65W charger, privacy glass, ANC..."
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="acc-sort" className="block text-xs font-medium text-slate-600">
              Sort By
            </label>
            <div className="relative mt-1 flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <select
                id="acc-sort"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'recommended' | 'price_asc' | 'price_desc')
                }
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:border-teal-700 focus:outline-none"
              >
                <option value="recommended">Recommended</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          Showing <strong className="font-semibold text-slate-900">{filteredAccessories.length}</strong>{' '}
          accessor{filteredAccessories.length === 1 ? 'y' : 'ies'}
          {selectedBrand !== 'All' ? ` for ${selectedBrand}` : ' across all phone brands'}
          {' · '}Live stock synced with Owner Inventory.
        </span>
        {(selectedBrand !== 'All' || searchQuery || initialSubcategory !== 'all') && (
          <button
            type="button"
            onClick={() => {
              onSubcategoryChange('all');
              onBrandChange('All');
              onModelChange('All Models');
              setSearchQuery('');
            }}
            className="font-semibold text-teal-700 hover:text-teal-800"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Accessories Grid */}
      {filteredAccessories.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            No accessories matched these filters
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try switching back to All Accessories or clearing your brand filter.
          </p>
          <button
            type="button"
            onClick={() => {
              onSubcategoryChange('all');
              onBrandChange('All');
              onModelChange('All Models');
              setSearchQuery('');
            }}
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Show All Accessories
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredAccessories.map((item) => {
            const isJustAdded = recentAddedId === item.id;
            const estDelivery =
              item.price >= activeZone.freePartsThreshold ? 0 : activeZone.standardFee;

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

                    <p className="mt-2 text-[11px] text-slate-500">
                      Fits {item.compatibleBrands.length >= PHONE_BRANDS.length
                        ? `all ${PHONE_BRANDS.length} phone brands`
                        : item.compatibleBrands.slice(0, 4).join(', ') +
                          (item.compatibleBrands.length > 4
                            ? ` +${item.compatibleBrands.length - 4} more`
                            : '')}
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
                      className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      Options
                    </button>
                    <button
                      type="button"
                      disabled={!item.inStock}
                      onClick={() => onQuickAdd(item)}
                      className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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
                          <span>Added</span>
                        </>
                      ) : (
                        <span>Add to Bag</span>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
