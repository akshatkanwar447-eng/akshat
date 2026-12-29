import { useEffect, useState } from 'react';
import { Check, MapPin, Phone, ShieldCheck, Truck, Wrench, X } from 'lucide-react';
import { HELPDESK_PHONE, formatINR } from '../data/catalog';
import type { CatalogItem, DeliveryZone, FulfillmentMode } from '../types/store';
import { ItemVisual } from './ItemVisual';

interface ProductDetailModalProps {
  item: CatalogItem | null;
  defaultModel: string;
  activeZone: DeliveryZone;
  onClose: () => void;
  onAddToBag: (params: {
    item: CatalogItem;
    selectedModel: string;
    fulfillmentMode: FulfillmentMode;
  }) => void;
  onOpenHelpdesk?: () => void;
}

export function ProductDetailModal({
  item,
  defaultModel,
  activeZone,
  onClose,
  onAddToBag,
  onOpenHelpdesk,
}: ProductDetailModalProps) {
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [fulfillmentMode, setFulfillmentMode] = useState<FulfillmentMode>('doorstep_install');

  useEffect(() => {
    if (!item) return;
    const validDefault = item.compatibleModels.includes(defaultModel)
      ? defaultModel
      : item.compatibleModels[0];
    setSelectedModel(validDefault);

    const isStandaloneAccessory =
      item.category === 'accessory' || item.category === 'laptop_accessory';
    if (!isStandaloneAccessory) {
      setFulfillmentMode(item.supportsPartOnly ? 'doorstep_install' : 'doorstep_service');
    } else if (!item.supportsPartOnly) {
      setFulfillmentMode('doorstep_service');
    } else if (item.supportsDoorstepInstall) {
      setFulfillmentMode('doorstep_install');
    } else {
      setFulfillmentMode('part_only');
    }
  }, [item, defaultModel]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!item) return null;

  const isRepairPart =
    item.category !== 'accessory' && item.category !== 'laptop_accessory';
  const installFee =
    fulfillmentMode === 'doorstep_install' ? item.installFee : 0;
  const includesTechnician =
    fulfillmentMode === 'doorstep_install' || fulfillmentMode === 'doorstep_service';

  const estimatedDelivery =
    activeZone.standardFee + (includesTechnician ? activeZone.technicianVisitFee : 0);
  const freeStandardEligible =
    fulfillmentMode === 'part_only' && item.price >= activeZone.freePartsThreshold;
  const displayDeliveryFee = freeStandardEligible ? 0 : estimatedDelivery;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left: Visual & Specs */}
          <div className="flex flex-col border-b border-slate-200 bg-slate-50 p-6 md:border-b-0 md:border-r">
            <ItemVisual
              item={item}
              className="aspect-[4/3] w-full rounded-lg border border-slate-200"
            />
            <div className="mt-5 space-y-2.5">
              <div className="text-xs font-medium text-slate-500">
                Included Specifications
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {item.specs.map((spec) => (
                  <li key={spec} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-200 pt-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
                {item.warranty}
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.turnaround}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{item.sku}</span>
            </div>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="flex flex-col justify-between p-6">
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                  <span>{item.categoryLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className={item.inStock ? 'text-emerald-700' : 'font-semibold text-amber-800'}>
                    {item.inStock ? 'Available (In Stock)' : 'Currently Out of Stock'}
                  </span>
                </div>
                <h2
                  id="detail-modal-title"
                  className="mt-1.5 font-display text-xl font-semibold tracking-tight text-slate-900"
                >
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.shortDesc}
                </p>
              </div>

              {!item.inStock && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <p className="font-semibold">
                    This item is temporarily marked Out of Stock by the Criftix store owner.
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <a
                      href={`tel:${HELPDESK_PHONE}`}
                      className="inline-flex items-center gap-1.5 font-mono font-semibold text-teal-800 underline"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>Call Helpdesk {HELPDESK_PHONE}</span>
                    </a>
                    {onOpenHelpdesk && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenHelpdesk();
                        }}
                        className="font-semibold text-slate-800 underline hover:text-slate-900"
                      >
                        Request Restock Callback
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Device Model Selector */}
              <div>
                <label
                  htmlFor="detail-model-select"
                  className="block text-xs font-medium text-slate-700"
                >
                  Your Phone Model
                </label>
                <select
                  id="detail-model-select"
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                >
                  {item.compatibleModels.map((model) => (
                    <option key={model} value={model}>
                      {model}
                    </option>
                  ))}
                </select>
              </div>

              {/* Fulfillment Mode Toggle */}
              <div>
                <span className="block text-xs font-medium text-slate-700">
                  Doorstep Fulfillment Option
                </span>
                <div className="mt-2 space-y-2">
                  {!isRepairPart && item.supportsPartOnly && (
                    <button
                      type="button"
                      onClick={() => setFulfillmentMode('part_only')}
                      className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                        fulfillmentMode === 'part_only'
                          ? 'border-teal-700 bg-teal-50/60 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <Truck className="h-4 w-4 text-slate-500" />
                        <span>Part Delivery Only</span>
                      </span>
                      <span className="font-mono text-xs tabular-nums text-slate-600">
                        {formatINR(item.price)}
                      </span>
                    </button>
                  )}

                  {(isRepairPart || item.supportsDoorstepInstall) && (
                    <button
                      type="button"
                      onClick={() =>
                        setFulfillmentMode(
                          item.supportsPartOnly ? 'doorstep_install' : 'doorstep_service'
                        )
                      }
                      className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                        fulfillmentMode !== 'part_only'
                          ? 'border-teal-700 bg-teal-50/60 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <Wrench className="h-4 w-4 text-teal-700" />
                        <span>
                          {item.supportsPartOnly
                            ? 'Part + Doorstep Technician Install'
                            : 'Doorstep Technician Visit'}
                        </span>
                      </span>
                      <span className="font-mono text-xs tabular-nums text-slate-700">
                        {item.installFee > 0 ? `+${formatINR(item.installFee)} install` : 'Included'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Transparent Destination Charge Preview */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <MapPin className="h-3.5 w-3.5 text-slate-500" />
                    Destination: {activeZone.name}
                  </span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {displayDeliveryFee === 0
                      ? 'Free standard delivery'
                      : `+${formatINR(displayDeliveryFee)} delivery`}
                  </span>
                </div>
                <p className="mt-1 text-slate-500">
                  {includesTechnician
                    ? `Includes ${formatINR(activeZone.standardFee)} parts courier + ${formatINR(activeZone.technicianVisitFee)} technician doorstep visit (${activeZone.standardEta}).`
                    : freeStandardEligible
                    ? `Parts order meets ${formatINR(activeZone.freePartsThreshold)} threshold for free standard doorstep shipping.`
                    : `Standard doorstep shipping ${formatINR(activeZone.standardFee)} · Express 90m available at checkout.`}
                </p>
              </div>
            </div>

            {/* Price & Primary CTA */}
            <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-200 pt-5">
              <div>
                <div className="text-xs text-slate-500">Item &amp; Service</div>
                <div className="font-mono text-xl font-semibold tabular-nums text-slate-900">
                  {formatINR(item.price + installFee)}
                </div>
              </div>
              <button
                type="button"
                disabled={!item.inStock}
                onClick={() => {
                  if (!item.inStock) return;
                  onAddToBag({
                    item,
                    selectedModel: selectedModel || item.compatibleModels[0],
                    fulfillmentMode,
                  });
                  onClose();
                }}
                className={`inline-flex h-11 items-center justify-center rounded-lg px-6 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 ${
                  item.inStock
                    ? 'bg-teal-700 text-white hover:bg-teal-800'
                    : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-500'
                }`}
              >
                {!item.inStock
                  ? 'Out of Stock'
                  : isRepairPart
                  ? 'Add Service'
                  : 'Add to Bag'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
