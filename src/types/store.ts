export type ServiceCategory =
  | 'all'
  | 'screen'
  | 'combo'
  | 'battery'
  | 'repair'
  | 'software'
  | 'accessory'
  | 'laptop_repair'
  | 'laptop_software'
  | 'laptop_processor'
  | 'laptop_storage'
  | 'laptop_accessory';

export type LaptopCategory =
  | 'all'
  | 'laptop_repair'
  | 'laptop_software'
  | 'laptop_processor'
  | 'laptop_storage'
  | 'laptop_accessory';

export type AccessorySubcategory =
  | 'cover'
  | 'tempered_glass'
  | 'charger'
  | 'earbuds'
  | 'earbud_case';

export type FulfillmentMode = 'part_only' | 'doorstep_install' | 'doorstep_service';

export type DeliverySpeed = 'standard' | 'express';

export type PaymentMethod = 'cod' | 'card_arrival' | 'upi_online';

export interface PaymentSettings {
  upiId: string;
  payeeName: string;
}

export interface OwnerLinkSettings {
  ownerLabel: string;
  businessRole: string;
  phone: string;
  whatsapp: string;
  email: string;
  externalUrl: string;
  note: string;
}

export interface PhoneBrandGroup {
  id: string;
  brand: string;
  shortCode: string;
  origin: string;
  seriesHint: string;
  models: string[];
  earbudModels?: string[];
}

export interface LaptopBrandGroup {
  id: string;
  brand: string;
  shortCode: string;
  origin: string;
  seriesHint: string;
  osHint: string;
  models: string[];
}

export interface BrandMediaSettings {
  brandPhotos: Record<string, string>;
  modelPhotos: Record<string, string>;
}

export interface CatalogItem {
  id: string;
  sku: string;
  title: string;
  category: Exclude<ServiceCategory, 'all'>;
  categoryLabel: string;
  accessorySubcategory?: AccessorySubcategory;
  compatibleBrands: string[];
  compatibleModels: string[];
  price: number;
  installFee: number;
  supportsPartOnly: boolean;
  supportsDoorstepInstall: boolean;
  warranty: string;
  turnaround: string;
  shortDesc: string;
  specs: string[];
  image?: string;
  illustrationType?: 'port' | 'camera' | 'diagnostics';
  inStock: boolean;
  stockQty?: number;
  barcode?: string;
  stockUpdatedAt?: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  coverageNote: string;
  postalPrefixes: string[];
  standardFee: number;
  expressFee: number;
  technicianVisitFee: number;
  standardEta: string;
  expressEta: string;
  freePartsThreshold: number;
}

export interface CartItem {
  cartKey: string;
  itemId: string;
  title: string;
  sku: string;
  categoryLabel: string;
  selectedModel: string;
  fulfillmentMode: FulfillmentMode;
  unitPrice: number;
  installFee: number;
  quantity: number;
  image?: string;
  illustrationType?: 'port' | 'camera' | 'diagnostics';
}

export interface BookingOrder {
  orderId: string;
  createdAt: string;
  customerName: string;
  phone: string;
  address: string;
  postalCode: string;
  zoneId: string;
  zoneName: string;
  deliverySpeed: DeliverySpeed;
  timeSlot: string;
  paymentMethod: PaymentMethod;
  items: CartItem[];
  subtotal: number;
  installTotal: number;
  deliveryCharge: number;
  freeDeliveryApplied: boolean;
  totalAmount: number;
  status:
    | 'Confirmed — Preparing Dispatch'
    | 'Technician Assigned'
    | 'Out for Delivery'
    | 'At Customer Doorstep'
    | 'Delivered & Completed';
  assignedRiderId?: string;
  assignedRiderCode?: string;
  assignedRiderName?: string;
  liveNote?: string;
  paymentStatus?: 'Pay on Delivery' | 'Pending Verification' | 'Verified Paid';
  paymentRef?: string;
}

export type RiderStatus = 'En Route' | 'At Customer Doorstep' | 'Available at Hub';

export interface RiderLocation {
  id: string;
  name: string;
  code: string;
  phone: string;
  vehicle: string;
  specialty: string;
  zoneId: string;
  zoneName: string;
  currentLandmark: string;
  pinCode: string;
  lat: number;
  lng: number;
  status: RiderStatus;
  etaMinutes: number;
  activeJob: string;
  liveUpdateNote?: string;
  lastUpdated: string;
}

export interface SupportTicket {
  ticketId: string;
  createdAt: string;
  customerName: string;
  phone: string;
  deviceModel: string;
  topic: string;
  message: string;
  status: 'Open — Callback Queued' | 'Resolved';
}
