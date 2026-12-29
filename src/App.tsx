import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ExternalLink,
  MapPin,
  Phone,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Truck,
  Wrench,
} from 'lucide-react';
import { AccessoriesCatalog } from './components/AccessoriesCatalog';
import { AppDownloadQR } from './components/AppDownloadQR';
import { BookingsModal } from './components/BookingsModal';
import { CheckoutDrawer, type CheckoutOrderPayload } from './components/CheckoutDrawer';
import { HelpdeskView } from './components/HelpdeskView';
import { ItemVisual } from './components/ItemVisual';
import { LaptopsCatalog } from './components/LaptopsCatalog';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PhoneBrandsCatalog } from './components/PhoneBrandsCatalog';
import { ProductDetailModal } from './components/ProductDetailModal';
import { RiderLiveCatalog } from './components/RiderLiveCatalog';
import { ShimlaFixLogo } from './components/ShimlaFixLogo';
import { LAPTOP_CATALOG_ITEMS, isLaptopCategory } from './data/laptops';
import {
  CATALOG_ITEMS,
  CUSTOMER_PROOF,
  DELIVERY_ZONES,
  HELPDESK_PHONE,
  INITIAL_SHIMLA_RIDERS,
  PHONE_BRANDS,
  SHIMLA_LOCALITIES,
  calculateDeliveryQuote,
  formatINR,
  resolveZoneByPostalCode,
} from './data/catalog';
import type {
  AccessorySubcategory,
  BookingOrder,
  BrandMediaSettings,
  CartItem,
  CatalogItem,
  DeliverySpeed,
  FulfillmentMode,
  OwnerLinkSettings,
  PaymentSettings,
  RiderLocation,
  ServiceCategory,
} from './types/store';

type CatalogView =
  | 'storefront'
  | 'brands'
  | 'laptops'
  | 'accessories'
  | 'riders'
  | 'helpdesk';

const VALID_VIEWS: ReadonlySet<CatalogView> = new Set([
  'storefront',
  'brands',
  'laptops',
  'accessories',
  'riders',
  'helpdesk',
]);

function parseViewFromLocation(): CatalogView {
  if (typeof window === 'undefined') return 'storefront';
  const params = new URLSearchParams(window.location.search);
  const queryView = params.get('view')?.trim().toLowerCase();
  if (queryView && VALID_VIEWS.has(queryView as CatalogView)) {
    return queryView as CatalogView;
  }
  const hashView = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  if (hashView && VALID_VIEWS.has(hashView as CatalogView)) {
    return hashView as CatalogView;
  }
  return 'storefront';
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

const DEFAULT_OWNER_LINK: OwnerLinkSettings = {
  ownerLabel: 'Criftix Owner',
  businessRole: 'Criftix · Authorized Owner',
  phone: HELPDESK_PHONE,
  whatsapp: '',
  email: '',
  externalUrl: '',
  note: 'Direct link to Criftix Owner for bulk spare parts, priority repairs & workshop partnerships.',
};

const CATEGORY_TABS: { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'screen', label: 'Screens' },
  { id: 'combo', label: 'Display Combos' },
  { id: 'battery', label: 'Batteries' },
  { id: 'repair', label: 'Repairment' },
  { id: 'software', label: 'Software Update' },
  { id: 'accessory', label: 'Accessories' },
];

const OFFLINE_STORAGE_KEYS = {
  catalog: 'shimlafix_offline_catalog_v1',
  riders: 'shimlafix_offline_riders_v1',
  orders: 'shimlafix_offline_orders_v1',
  cart: 'shimlafix_offline_cart_v1',
  brandMedia: 'shimlafix_offline_brand_media_v1',
  paymentSettings: 'shimlafix_offline_payment_settings_v1',
  ownerLink: 'shimlafix_offline_owner_link_v1',
} as const;

function readOfflineJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    return parsed as T;
  } catch {
    return fallback;
  }
}

function writeOfflineJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export default function App() {
  // Active Top-Level Catalog View
  const [activeCatalogView, setActiveCatalogView] = useState<CatalogView>(parseViewFromLocation);

  // Google Maps Quota Banner State
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState<boolean>(false);

  // Live Storefront Inventory, Riders & Bookings (synced with backend /api/* and cached for offline)
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(() => {
    const cached = readOfflineJSON<CatalogItem[]>(OFFLINE_STORAGE_KEYS.catalog, []);
    if (Array.isArray(cached) && cached.length > 0) {
      const hasLaptops = cached.some((item) => isLaptopCategory(item.category));
      return hasLaptops ? cached : [...cached, ...LAPTOP_CATALOG_ITEMS];
    }
    return [...CATALOG_ITEMS, ...LAPTOP_CATALOG_ITEMS];
  });
  const [preferredLaptopModel, setPreferredLaptopModel] = useState<string>('');
  const [riders, setRiders] = useState<RiderLocation[]>(() => {
    const cached = readOfflineJSON<RiderLocation[]>(OFFLINE_STORAGE_KEYS.riders, []);
    return Array.isArray(cached) && cached.length > 0 ? cached : INITIAL_SHIMLA_RIDERS;
  });
  const [bookings, setBookings] = useState<BookingOrder[]>(() => {
    const cached = readOfflineJSON<BookingOrder[]>(OFFLINE_STORAGE_KEYS.orders, []);
    return Array.isArray(cached) ? cached : [];
  });
  const [brandMedia, setBrandMedia] = useState<BrandMediaSettings>(() => {
    const cached = readOfflineJSON<BrandMediaSettings>(OFFLINE_STORAGE_KEYS.brandMedia, {
      brandPhotos: {},
      modelPhotos: {},
    });
    return {
      brandPhotos: cached?.brandPhotos && typeof cached.brandPhotos === 'object' ? cached.brandPhotos : {},
      modelPhotos: cached?.modelPhotos && typeof cached.modelPhotos === 'object' ? cached.modelPhotos : {},
    };
  });
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(() => {
    const cached = readOfflineJSON<PaymentSettings>(OFFLINE_STORAGE_KEYS.paymentSettings, {
      upiId: '',
      payeeName: 'Criftix',
    });
    return {
      upiId: typeof cached?.upiId === 'string' ? cached.upiId : '',
      payeeName:
        typeof cached?.payeeName === 'string' && cached.payeeName.trim()
          ? cached.payeeName
          : 'Criftix',
    };
  });
  const [ownerLink, setOwnerLink] = useState<OwnerLinkSettings>(() => {
    const cached = readOfflineJSON<Partial<OwnerLinkSettings>>(
      OFFLINE_STORAGE_KEYS.ownerLink,
      DEFAULT_OWNER_LINK
    );
    return {
      ownerLabel:
        typeof cached?.ownerLabel === 'string' && cached.ownerLabel.trim()
          ? cached.ownerLabel
          : DEFAULT_OWNER_LINK.ownerLabel,
      businessRole:
        typeof cached?.businessRole === 'string' && cached.businessRole.trim()
          ? cached.businessRole
          : DEFAULT_OWNER_LINK.businessRole,
      phone: typeof cached?.phone === 'string' ? cached.phone : DEFAULT_OWNER_LINK.phone,
      whatsapp: typeof cached?.whatsapp === 'string' ? cached.whatsapp : '',
      email: typeof cached?.email === 'string' ? cached.email : '',
      externalUrl: typeof cached?.externalUrl === 'string' ? cached.externalUrl : '',
      note: typeof cached?.note === 'string' ? cached.note : DEFAULT_OWNER_LINK.note,
    };
  });
  const [focusedRiderId, setFocusedRiderId] = useState<string | null>(null);

  // Device Finder State
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [selectedModel, setSelectedModel] = useState<string>('All Models');

  // Shimla Destination & Delivery Charge State
  const [selectedLocalityId, setSelectedLocalityId] = useState<string>('mall-road');
  const [postalCode, setPostalCode] = useState<string>('171001');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('shimla-central');
  const [deliverySpeed, setDeliverySpeed] = useState<DeliverySpeed>('standard');

  // Catalog Filters State
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>('all');
  const [accessorySubcategory, setAccessorySubcategory] = useState<'all' | AccessorySubcategory>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc'>('recommended');

  // Bag, Modals & UI Feedback State
  const [cart, setCart] = useState<CartItem[]>(() => {
    const cached = readOfflineJSON<CartItem[]>(OFFLINE_STORAGE_KEYS.cart, []);
    return Array.isArray(cached) ? cached : [];
  });
  const [detailItem, setDetailItem] = useState<CatalogItem | null>(null);
  const [isBagOpen, setIsBagOpen] = useState<boolean>(false);
  const [isBookingsOpen, setIsBookingsOpen] = useState<boolean>(false);
  const [recentAddedId, setRecentAddedId] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState<boolean>(false);

  useEffect(() => {
    writeOfflineJSON(OFFLINE_STORAGE_KEYS.catalog, catalogItems);
  }, [catalogItems]);

  useEffect(() => {
    writeOfflineJSON(OFFLINE_STORAGE_KEYS.riders, riders);
  }, [riders]);

  useEffect(() => {
    writeOfflineJSON(OFFLINE_STORAGE_KEYS.orders, bookings);
  }, [bookings]);

  useEffect(() => {
    writeOfflineJSON(OFFLINE_STORAGE_KEYS.cart, cart);
  }, [cart]);

  useEffect(() => {
    writeOfflineJSON(OFFLINE_STORAGE_KEYS.brandMedia, brandMedia);
  }, [brandMedia]);

  useEffect(() => {
    writeOfflineJSON(OFFLINE_STORAGE_KEYS.paymentSettings, paymentSettings);
  }, [paymentSettings]);

  useEffect(() => {
    writeOfflineJSON(OFFLINE_STORAGE_KEYS.ownerLink, ownerLink);
  }, [ownerLink]);

  useEffect(() => {
    const syncFromUrl = () => {
      setActiveCatalogView(parseViewFromLocation());
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const viewSuffix = activeCatalogView === 'storefront' ? '' : `?view=${activeCatalogView}`;
    const canonicalUrl = `${window.location.origin}${window.location.pathname}${viewSuffix}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;
  }, [activeCatalogView]);

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog');
      if (!res.ok) return;
      const data = (await res.json()) as { items?: CatalogItem[] };
      if (Array.isArray(data.items) && data.items.length > 0) {
        setCatalogItems(data.items);
      }
    } catch {
      // Retain current catalog state on transient network failure
    }
  }, []);

  const refreshRiders = useCallback(async () => {
    try {
      const res = await fetch('/api/riders');
      if (!res.ok) return;
      const data = (await res.json()) as { riders?: RiderLocation[] };
      if (Array.isArray(data.riders) && data.riders.length > 0) {
        setRiders(data.riders);
      }
    } catch {
      // Retain current rider coordinates on transient network failure
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders');
      if (!res.ok) return;
      const data = (await res.json()) as { orders?: BookingOrder[] };
      if (Array.isArray(data.orders)) {
        setBookings(data.orders);
      }
    } catch {
      // Ignore transient error
    }
  }, []);

  const refreshBrandMedia = useCallback(async () => {
    try {
      const res = await fetch('/api/brand-media');
      if (!res.ok) return;
      const data = (await res.json()) as Partial<BrandMediaSettings>;
      if (data && typeof data === 'object') {
        setBrandMedia({
          brandPhotos: data.brandPhotos && typeof data.brandPhotos === 'object' ? data.brandPhotos : {},
          modelPhotos: data.modelPhotos && typeof data.modelPhotos === 'object' ? data.modelPhotos : {},
        });
      }
    } catch {
      // Retain cached brand/model photos offline
    }
  }, []);

  const refreshPaymentSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/payment-settings');
      if (!res.ok) return;
      const data = (await res.json()) as Partial<PaymentSettings>;
      if (data && typeof data === 'object') {
        setPaymentSettings({
          upiId: typeof data.upiId === 'string' ? data.upiId : '',
          payeeName:
            typeof data.payeeName === 'string' && data.payeeName.trim()
              ? data.payeeName
              : 'Criftix',
        });
      }
    } catch {
      // Retain cached payment settings offline
    }
  }, []);

  const refreshOwnerLink = useCallback(async () => {
    try {
      const res = await fetch('/api/owner-link');
      if (!res.ok) return;
      const data = (await res.json()) as Partial<OwnerLinkSettings>;
      if (data && typeof data === 'object') {
        setOwnerLink({
          ownerLabel:
            typeof data.ownerLabel === 'string' && data.ownerLabel.trim()
              ? data.ownerLabel
              : DEFAULT_OWNER_LINK.ownerLabel,
          businessRole:
            typeof data.businessRole === 'string' && data.businessRole.trim()
              ? data.businessRole
              : DEFAULT_OWNER_LINK.businessRole,
          phone: typeof data.phone === 'string' ? data.phone : DEFAULT_OWNER_LINK.phone,
          whatsapp: typeof data.whatsapp === 'string' ? data.whatsapp : '',
          email: typeof data.email === 'string' ? data.email : '',
          externalUrl: typeof data.externalUrl === 'string' ? data.externalUrl : '',
          note: typeof data.note === 'string' ? data.note : DEFAULT_OWNER_LINK.note,
        });
      }
    } catch {
      // Retain cached Criftix Owner link offline
    }
  }, []);

  const refreshLiveTracking = useCallback(async () => {
    await Promise.all([refreshRiders(), refreshOrders()]);
  }, [refreshRiders, refreshOrders]);

  useEffect(() => {
    void refreshCatalog();
    void refreshRiders();
    void refreshOrders();
    void refreshBrandMedia();
    void refreshPaymentSettings();
    void refreshOwnerLink();
  }, [
    refreshCatalog,
    refreshRiders,
    refreshOrders,
    refreshBrandMedia,
    refreshPaymentSettings,
    refreshOwnerLink,
  ]);

  const activeZone = useMemo(
    () => DELIVERY_ZONES.find((z) => z.id === selectedZoneId) ?? DELIVERY_ZONES[0],
    [selectedZoneId]
  );

  const availableModels = useMemo(() => {
    if (selectedBrand === 'All') {
      return PHONE_BRANDS.flatMap((g) => g.models);
    }
    return PHONE_BRANDS.find((g) => g.brand === selectedBrand)?.models ?? [];
  }, [selectedBrand]);

  const handleBrandChange = (brand: string) => {
    setSelectedBrand(brand);
    if (brand === 'All') {
      setSelectedModel('All Models');
      return;
    }
    const brandModels = PHONE_BRANDS.find((g) => g.brand === brand)?.models ?? [];
    if (!brandModels.includes(selectedModel)) {
      setSelectedModel(brandModels[0] ?? 'All Models');
    }
  };

  const handleLocalityChange = (localityId: string) => {
    setSelectedLocalityId(localityId);
    const loc = SHIMLA_LOCALITIES.find((l) => l.id === localityId);
    if (loc) {
      setPostalCode(loc.pinCode);
      setSelectedZoneId(loc.zoneId);
    }
  };

  const handlePostalChange = (val: string) => {
    setPostalCode(val);
    if (val.trim().length >= 3) {
      const resolved = resolveZoneByPostalCode(val);
      setSelectedZoneId(resolved.id);
      const matchingLoc = SHIMLA_LOCALITIES.find((l) => l.pinCode === val.trim());
      if (matchingLoc) {
        setSelectedLocalityId(matchingLoc.id);
      }
    }
  };

  const handleZoneSelect = (zoneId: string) => {
    setSelectedZoneId(zoneId);
    const matchingLoc = SHIMLA_LOCALITIES.find((l) => l.zoneId === zoneId);
    if (matchingLoc) {
      setSelectedLocalityId(matchingLoc.id);
      setPostalCode(matchingLoc.pinCode);
      return;
    }
    const zone = DELIVERY_ZONES.find((z) => z.id === zoneId);
    if (zone) {
      const samplePin = zone.postalPrefixes[0];
      setPostalCode(samplePin.length === 6 ? samplePin : '171212');
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = catalogItems.filter((item) => {
      if (isLaptopCategory(item.category)) return false;
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (selectedBrand !== 'All' && !item.compatibleBrands.includes(selectedBrand)) {
        return false;
      }
      if (
        selectedModel !== 'All Models' &&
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
  }, [catalogItems, activeCategory, selectedBrand, selectedModel, searchQuery, sortBy]);

  const addToBag = ({
    item,
    selectedModel: chosenModel,
    fulfillmentMode,
  }: {
    item: CatalogItem;
    selectedModel: string;
    fulfillmentMode: FulfillmentMode;
  }) => {
    if (!item.inStock) return;
    const installFee = fulfillmentMode === 'doorstep_install' ? item.installFee : 0;
    const cartKey = `${item.id}::${chosenModel}::${fulfillmentMode}`;

    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === cartKey);
      if (existing) {
        return prev.map((c) =>
          c.cartKey === cartKey ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          cartKey,
          itemId: item.id,
          title: item.title,
          sku: item.sku,
          categoryLabel: item.categoryLabel,
          selectedModel: chosenModel,
          fulfillmentMode,
          unitPrice: item.price,
          installFee,
          quantity: 1,
          image: item.image,
          illustrationType: item.illustrationType,
        },
      ];
    });

    setRecentAddedId(item.id);
    window.setTimeout(() => {
      setRecentAddedId((curr) => (curr === item.id ? null : curr));
    }, 1500);
  };

  const quickAddItem = (item: CatalogItem, overrideModel?: string) => {
    if (!item.inStock) return;
    const candidateModel =
      overrideModel && item.compatibleModels.includes(overrideModel)
        ? overrideModel
        : selectedModel !== 'All Models' && item.compatibleModels.includes(selectedModel)
        ? selectedModel
        : item.compatibleModels[0];

    const isRepairPart =
      item.category !== 'accessory' && item.category !== 'laptop_accessory';
    const defaultMode: FulfillmentMode = isRepairPart
      ? item.supportsPartOnly
        ? 'doorstep_install'
        : 'doorstep_service'
      : 'part_only';

    addToBag({
      item,
      selectedModel: candidateModel,
      fulfillmentMode: defaultMode,
    });
  };

  const handleUpdateQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.cartKey === cartKey ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveItem = (cartKey: string) => {
    setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
  };

  const handleConfirmOrder = async (
    payload: CheckoutOrderPayload
  ): Promise<{ order?: BookingOrder; error?: string }> => {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { order?: BookingOrder; error?: string };
      if (!res.ok || !data.order) {
        if (res.status === 409) {
          void refreshCatalog();
        }
        return { error: data.error ?? 'Failed to place doorstep order.' };
      }
      setBookings((prev) => [data.order!, ...prev]);
      setCart([]);
      return { order: data.order };
    } catch {
      return {
        error: `Network error confirming order. Please retry or call Helpdesk ${HELPDESK_PHONE}.`,
      };
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setBookings((prev) => prev.filter((o) => o.orderId !== orderId));
    try {
      await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
      });
    } catch {
      // Ignore transient network errors
    }
  };

  const switchView = (view: CatalogView) => {
    setActiveCatalogView(view);
    if (typeof window !== 'undefined') {
      const nextUrl = view === 'storefront' ? '/' : `/?view=${view}`;
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (view === 'storefront' || view === 'brands' || view === 'accessories') {
      void refreshCatalog();
    } else if (view === 'riders') {
      void refreshLiveTracking();
    }
  };

  const handleJumpToRepairs = (brand: string, model: string) => {
    setSelectedBrand(brand);
    setSelectedModel(model);
    setActiveCategory('all');
    setActiveCatalogView('storefront');
    window.setTimeout(() => {
      const el = document.getElementById('catalog');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleJumpToAccessories = (
    brand: string,
    model: string,
    sub: 'all' | AccessorySubcategory = 'all'
  ) => {
    setSelectedBrand(brand);
    setSelectedModel(model);
    setAccessorySubcategory(sub);
    setActiveCatalogView('accessories');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void refreshCatalog();
  };

  const handleTrackRider = (riderId: string) => {
    setFocusedRiderId(riderId);
    setActiveCatalogView('riders');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void refreshLiveTracking();
  };

  const totalBagCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const previewQuote = calculateDeliveryQuote({
    zone: activeZone,
    speed: deliverySpeed,
    partsSubtotal: 999,
    hasDoorstepTechnician: false,
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Google Maps Platform Case A Quota Notice */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Bar Contract: 3 zones — Wordmark | 5 single-line nav links | Bag button */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-6 px-6">
          <button
            type="button"
            onClick={() => switchView('storefront')}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-xl whitespace-nowrap shrink-0"
            aria-label="Criftix home"
          >
            <ShimlaFixLogo />
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[13px] xl:text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => switchView('storefront')}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activeCatalogView === 'storefront'
                  ? 'font-semibold text-teal-700 underline underline-offset-4'
                  : 'hover:text-slate-900'
              }`}
            >
              Repairs
            </button>
            <button
              type="button"
              onClick={() => switchView('brands')}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activeCatalogView === 'brands'
                  ? 'font-semibold text-teal-700 underline underline-offset-4'
                  : 'hover:text-slate-900'
              }`}
            >
              Phones
            </button>
            <button
              type="button"
              onClick={() => switchView('laptops')}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activeCatalogView === 'laptops'
                  ? 'font-semibold text-teal-700 underline underline-offset-4'
                  : 'hover:text-slate-900'
              }`}
            >
              Laptops
            </button>
            <button
              type="button"
              onClick={() => switchView('accessories')}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activeCatalogView === 'accessories'
                  ? 'font-semibold text-teal-700 underline underline-offset-4'
                  : 'hover:text-slate-900'
              }`}
            >
              Accessories
            </button>
            <button
              type="button"
              onClick={() => switchView('riders')}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activeCatalogView === 'riders'
                  ? 'font-semibold text-teal-700 underline underline-offset-4'
                  : 'hover:text-slate-900'
              }`}
            >
              Riders
            </button>
            <button
              type="button"
              onClick={() => switchView('helpdesk')}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activeCatalogView === 'helpdesk'
                  ? 'font-semibold text-teal-700 underline underline-offset-4'
                  : 'hover:text-slate-900'
              }`}
            >
              Helpdesk
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsBookingsOpen(true)}
              className="text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Bookings{bookings.length > 0 ? ` (${bookings.length})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setIsBagOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="font-mono tabular-nums">Bag ({totalBagCount})</span>
            </button>
          </div>
        </div>

        {/* Tablet & Mobile Section Switcher */}
        <div className="flex lg:hidden items-center gap-2 overflow-x-auto border-t border-slate-100 bg-slate-50 px-4 py-2 text-xs font-medium">
          {(
            [
              { id: 'storefront', label: 'Repairs & Parts' },
              { id: 'brands', label: 'Phone Brands' },
              { id: 'laptops', label: 'Laptops' },
              { id: 'accessories', label: 'Accessories' },
              { id: 'riders', label: 'Rider Live' },
              { id: 'helpdesk', label: 'Helpdesk 7807001164' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchView(tab.id)}
              className={`rounded-md px-3 py-1.5 whitespace-nowrap shrink-0 ${
                activeCatalogView === tab.id
                  ? 'bg-white font-semibold text-teal-700 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main id="top">
        {activeCatalogView === 'brands' ? (
          <PhoneBrandsCatalog
            catalogItems={catalogItems}
            brandMedia={brandMedia}
            activeZone={activeZone}
            selectedBrand={selectedBrand}
            selectedModel={selectedModel}
            onSelectBrand={setSelectedBrand}
            onSelectModel={setSelectedModel}
            onJumpToRepairs={handleJumpToRepairs}
            onJumpToAccessories={handleJumpToAccessories}
            onInspectItem={setDetailItem}
            onQuickAdd={quickAddItem}
            recentAddedId={recentAddedId}
          />
        ) : activeCatalogView === 'laptops' ? (
          <LaptopsCatalog
            catalogItems={catalogItems}
            activeZone={activeZone}
            ownerLink={ownerLink}
            onInspectItem={(item, preferredModel) => {
              setPreferredLaptopModel(preferredModel ?? '');
              setDetailItem(item);
            }}
            onQuickAdd={(item, preferredModel) => quickAddItem(item, preferredModel)}
            recentAddedId={recentAddedId}
          />
        ) : activeCatalogView === 'accessories' ? (
          <AccessoriesCatalog
            catalogItems={catalogItems}
            activeZone={activeZone}
            selectedBrand={selectedBrand}
            selectedModel={selectedModel}
            initialSubcategory={accessorySubcategory}
            onSubcategoryChange={setAccessorySubcategory}
            onBrandChange={handleBrandChange}
            onModelChange={setSelectedModel}
            onInspectItem={setDetailItem}
            onQuickAdd={quickAddItem}
            recentAddedId={recentAddedId}
            onOpenBrandsCatalog={() => switchView('brands')}
          />
        ) : activeCatalogView === 'riders' ? (
          <RiderLiveCatalog
            riders={riders}
            orders={bookings}
            focusedRiderId={focusedRiderId}
            onRefreshRiders={refreshLiveTracking}
            onOpenHelpdesk={() => switchView('helpdesk')}
          />
        ) : activeCatalogView === 'helpdesk' ? (
          <HelpdeskView ownerLink={ownerLink} />
        ) : (
          <>
            {/* Section 1: Storefront Hero & Shimla Device + Destination Finder */}
            <section className="mx-auto max-w-[1280px] px-6 pb-12 pt-10 md:pt-14">
              <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
                {/* Hero Editorial Copy */}
                <div className="flex flex-col justify-between lg:col-span-6 lg:py-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Shimla Doorstep Phone Care · Mall Road to Kufri Coverage
                    </p>
                    <h1 className="mt-3 max-w-xl font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-slate-900 text-balance">
                      Phone repair, parts &amp; accessories across Shimla.
                    </h1>
                    <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                      Pick your phone company and model across 12 brands for OLED screens, display
                      combos, batteries, software updates, covers, tempered glass, chargers,
                      earbuds, and earbud cases—delivered or fitted at your Shimla doorstep.
                    </p>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => switchView('brands')}
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
                    >
                      <span>Phone Brands ({PHONE_BRANDS.length})</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => switchView('accessories')}
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-800 transition-colors hover:border-slate-400 hover:text-slate-900 whitespace-nowrap shrink-0"
                    >
                      <span>Accessories</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchView('riders')}
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 whitespace-nowrap shrink-0"
                    >
                      <MapPin className="h-4 w-4 text-teal-700" />
                      <span>Rider Live</span>
                    </button>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 pt-5 text-xs text-slate-500">
                    <span>6-Month Display &amp; Repair Warranty</span>
                    <span aria-hidden="true">·</span>
                    <span>Express 90-Min Hill Courier</span>
                    <span aria-hidden="true">·</span>
                    <a
                      href={`tel:${HELPDESK_PHONE}`}
                      className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-teal-700"
                    >
                      <Phone className="h-3 w-3" />
                      <span className="font-mono">{HELPDESK_PHONE}</span>
                    </a>
                  </div>
                </div>

                {/* Hero Image */}
                <div className="lg:col-span-6">
                  <div className="h-full min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    {!heroImgError ? (
                      <img
                        src="/src/assets/images/hero_doorstep_repair_1796654656952.jpg"
                        alt="Smartphone on precision repair mat beside replacement OLED display, battery, and precision screwdriver"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgError(true)}
                        className="h-full w-full object-cover lg:h-full"
                      />
                    ) : (
                      <div className="flex h-full min-h-[300px] flex-col items-center justify-center bg-slate-100 p-8 text-center">
                        <Wrench className="h-8 w-8 text-slate-500" />
                        <p className="mt-3 font-display text-sm font-semibold text-slate-800">
                          Criftix Mobile &amp; Laptop Doorstep Service Bench
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Full-Width 4-Column Interactive Device & Shimla Destination Bar */}
              <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label
                      htmlFor="finder-brand"
                      className="block text-xs font-medium text-slate-600"
                    >
                      1. Phone Brand
                    </label>
                    <select
                      id="finder-brand"
                      value={selectedBrand}
                      onChange={(e) => handleBrandChange(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    >
                      <option value="All">All Phone Brands</option>
                      {PHONE_BRANDS.map((group) => (
                        <option key={group.brand} value={group.brand}>
                          {group.brand}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="finder-model"
                      className="block text-xs font-medium text-slate-600"
                    >
                      2. Phone Model
                    </label>
                    <select
                      id="finder-model"
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    >
                      <option value="All Models">All Compatible Models</option>
                      {availableModels.map((model) => (
                        <option key={model} value={model}>
                          {model}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="finder-locality"
                      className="block text-xs font-medium text-slate-600"
                    >
                      3. Shimla Locality &amp; PIN
                    </label>
                    <div className="mt-1.5 grid grid-cols-12 gap-2">
                      <select
                        id="finder-locality"
                        aria-label="Select Shimla locality"
                        value={selectedLocalityId}
                        onChange={(e) => handleLocalityChange(e.target.value)}
                        className="col-span-7 h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      >
                        {SHIMLA_LOCALITIES.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.label}
                          </option>
                        ))}
                      </select>
                      <input
                        id="finder-postal"
                        aria-label="Shimla PIN code"
                        type="text"
                        value={postalCode}
                        onChange={(e) => handlePostalChange(e.target.value)}
                        placeholder="171001"
                        className="col-span-5 h-10 rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col justify-between rounded-lg bg-slate-50 px-4 py-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="truncate font-medium text-slate-700">{activeZone.name}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatINR(previewQuote.deliveryCharge)} std
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs">
                      <span className="text-slate-600">
                        Express:{' '}
                        <span className="font-mono tabular-nums">
                          {formatINR(activeZone.expressFee)}
                        </span>
                        {' · '}Tech:{' '}
                        <span className="font-mono tabular-nums">
                          +{formatINR(activeZone.technicianVisitFee)}
                        </span>
                      </span>
                      <a
                        href="#catalog"
                        className="font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap"
                      >
                        View {filteredItems.length}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Catalog — Screens, Combos, Batteries, Repairment, Software, Accessories */}
            <section
              id="catalog"
              className="mx-auto max-w-[1280px] border-t border-slate-200 px-6 py-12"
            >
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                    Shimla Doorstep Parts, Repairs &amp; Accessories
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Showing {filteredItems.length} item{filteredItems.length === 1 ? '' : 's'}
                    {selectedModel !== 'All Models' ? ` for ${selectedModel}` : ''}
                    {' · '}Live stock synced with Criftix Owner Inventory.
                  </p>
                </div>

                {/* Search & Sort Controls */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search screen, battery, cover..."
                      aria-label="Search parts and repairs"
                      className="h-10 w-60 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    <select
                      aria-label="Sort catalog"
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as 'recommended' | 'price_asc' | 'price_desc')
                      }
                      className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:border-teal-700 focus:outline-none"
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
                aria-label="Part and repair categories"
                className="mt-6 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1.5"
              >
                {CATEGORY_TABS.map((tab) => {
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
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* 3-Column Product & Repair Grid */}
              {filteredItems.length === 0 ? (
                <div className="mt-8 rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
                  <p className="font-display text-base font-semibold text-slate-900">
                    No matching parts or repair services found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Try clearing your search query or switching to All Categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('all');
                      setSelectedBrand('All');
                      setSelectedModel('All Models');
                      setSearchQuery('');
                    }}
                    className="mt-4 inline-flex h-10 items-center rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredItems.map((item) => {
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
                            onClick={() => setDetailItem(item)}
                            className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-700"
                          >
                            <ItemVisual
                              item={item}
                              className={`aspect-[4/3] w-full ${!item.inStock ? 'opacity-75' : ''}`}
                            />
                          </button>

                          <div className="p-5 pb-0">
                            {/* Unboxed Metadata Line (Zero-Pill Discipline) */}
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
                                onClick={() => setDetailItem(item)}
                                className="text-left hover:text-teal-700 focus-visible:outline-none"
                              >
                                {item.title}
                              </button>
                            </h3>

                            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                              {item.shortDesc}
                            </p>
                          </div>
                        </div>

                        {/* Price Baseline & Actions */}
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
                              onClick={() => setDetailItem(item)}
                              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0"
                            >
                              Options
                            </button>
                            <button
                              type="button"
                              disabled={!item.inStock}
                              onClick={() => quickAddItem(item)}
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
              )}
            </section>

            {/* Section 3: Shimla Delivery Zones & Verified Doorstep Proof */}
            <section
              id="delivery-zones"
              className="mx-auto max-w-[1280px] border-t border-slate-200 px-6 py-12"
            >
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Delivery Charge Matrix */}
                <div className="lg:col-span-7">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                    Shimla Doorstep Delivery Zones &amp; Charges
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Select a Shimla zone row or choose your locality above to update delivery
                    charges across your bag. Standard parts orders meeting the zone threshold ship
                    free.
                  </p>

                  <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                            <th className="px-4 py-3">Shimla Zone</th>
                            <th className="px-4 py-3 text-right">Delivery Rate (₹12/km)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {DELIVERY_ZONES.map((zone) => {
                            const isSelected = zone.id === activeZone.id;
                            return (
                              <tr
                                key={zone.id}
                                onClick={() => handleZoneSelect(zone.id)}
                                className={`cursor-pointer transition-colors ${
                                  isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                                }`}
                              >
                                <td className="px-4 py-3.5">
                                  <div className="flex items-center gap-2 font-medium text-slate-900">
                                    <Truck className="h-4 w-4 shrink-0 text-slate-400" />
                                    <span>{zone.name}</span>
                                  </div>
                                  <div className="mt-0.5 text-xs text-slate-500">
                                    {zone.coverageNote}
                                  </div>
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-900">
                                  ₹12/km
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Adjacent Verified Doorstep Proof */}
                <div className="lg:col-span-5">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                    Recent Shimla Dispatches
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Verified hardware installations, OS recoveries, and protective accessory drops.
                  </p>

                  <div className="mt-5 space-y-4">
                    {CUSTOMER_PROOF.map((entry) => (
                      <div
                        key={entry.name}
                        className="rounded-xl border border-slate-200 bg-white p-4"
                      >
                        <p className="text-sm leading-relaxed text-slate-700">“{entry.quote}”</p>
                        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-semibold text-slate-900">{entry.name}</span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.detail}</span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.location}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Section 5: Scan QR Code to Visit & Share Criftix Website */}
            <AppDownloadQR />
          </>
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-4 px-6 py-8 text-xs text-slate-500 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <ShimlaFixLogo size="sm" />
            <span aria-hidden="true">·</span>
            <span>Doorstep Phone &amp; Laptop Repair, Spare Parts &amp; Accessories across Shimla</span>
            <span aria-hidden="true">·</span>
            <a
              href={`tel:${HELPDESK_PHONE}`}
              className="font-mono font-semibold text-slate-800 hover:text-teal-700"
            >
              Helpdesk: {HELPDESK_PHONE}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => switchView('storefront')}
              className="hover:text-slate-900"
            >
              Repairs &amp; Parts
            </button>
            <button
              type="button"
              onClick={() => switchView('brands')}
              className="hover:text-slate-900"
            >
              Phone Brands
            </button>
            <button
              type="button"
              onClick={() => switchView('laptops')}
              className="hover:text-slate-900"
            >
              Laptops
            </button>
            <button
              type="button"
              onClick={() => switchView('accessories')}
              className="hover:text-slate-900"
            >
              Accessories
            </button>
            <button
              type="button"
              onClick={() => switchView('riders')}
              className="hover:text-slate-900"
            >
              Rider Live
            </button>
            {getSafeExternalHttpsUrl(ownerLink.externalUrl) && (
              <a
                href={getSafeExternalHttpsUrl(ownerLink.externalUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-teal-700"
              >
                <span>Criftix Store</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <button
              type="button"
              onClick={() => switchView('helpdesk')}
              className="hover:text-slate-900"
            >
              Helpdesk
            </button>
            <button
              type="button"
              onClick={() => setIsBookingsOpen(true)}
              className="hover:text-slate-900"
            >
              Bookings
            </button>
          </div>
        </div>
        <div className="border-t border-slate-100">
          <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-2 px-6 py-4 text-[11px] text-slate-500 sm:flex-row sm:items-center">
            <span>
              © {new Date().getFullYear()} Criftix. All rights reserved.
            </span>
            <span>
              Original spare parts, repairs &amp; accessories catalog · Unauthorized copying or resale of brand assets prohibited.
            </span>
          </div>
        </div>
      </footer>

      <OfflineIndicator />

      {/* Modals & Drawers */}
      <ProductDetailModal
        item={detailItem}
        defaultModel={
          detailItem && isLaptopCategory(detailItem.category) && preferredLaptopModel
            ? preferredLaptopModel
            : selectedModel
        }
        activeZone={activeZone}
        onClose={() => {
          setDetailItem(null);
          setPreferredLaptopModel('');
        }}
        onAddToBag={addToBag}
        onOpenHelpdesk={() => switchView('helpdesk')}
      />

      <CheckoutDrawer
        isOpen={isBagOpen}
        items={cart}
        catalogItems={catalogItems}
        paymentSettings={paymentSettings}
        postalCode={postalCode}
        activeZone={activeZone}
        deliverySpeed={deliverySpeed}
        onPostalCodeChange={handlePostalChange}
        onZoneChange={handleZoneSelect}
        onSpeedChange={setDeliverySpeed}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onConfirmOrder={handleConfirmOrder}
        onClose={() => setIsBagOpen(false)}
        onOpenBookings={() => setIsBookingsOpen(true)}
      />

      <BookingsModal
        isOpen={isBookingsOpen}
        orders={bookings}
        riders={riders}
        onClose={() => setIsBookingsOpen(false)}
        onDeleteOrder={(id) => void handleDeleteOrder(id)}
        onTrackRider={handleTrackRider}
      />
    </div>
  );
}
