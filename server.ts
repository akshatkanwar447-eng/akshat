import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const OWNER_AUTH_PATH = path.resolve(DATA_DIR, 'owner_auth.json');

interface InventoryRecord {
  id: string;
  sku: string;
  title: string;
  category:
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
  categoryLabel: string;
  accessorySubcategory?: 'cover' | 'tempered_glass' | 'charger' | 'earbuds' | 'earbud_case';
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
  stockUpdatedAt: string;
}

function sanitizeBarcode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) return '';
  if (!/^[A-Z0-9._\-/]{2,64}$/.test(cleaned)) return null;
  return cleaned;
}

interface RiderRecord {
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
  status: 'En Route' | 'At Customer Doorstep' | 'Available at Hub';
  etaMinutes: number;
  activeJob: string;
  liveUpdateNote?: string;
  lastUpdated: string;
}

interface OrderRecord {
  orderId: string;
  createdAt: string;
  customerName: string;
  phone: string;
  address: string;
  postalCode: string;
  zoneId: string;
  zoneName: string;
  deliverySpeed: 'standard' | 'express';
  timeSlot: string;
  paymentMethod: 'cod' | 'card_arrival' | 'upi_online';
  paymentStatus?: 'Pay on Delivery' | 'Pending Verification' | 'Verified Paid';
  paymentRef?: string;
  items: Array<{
    cartKey: string;
    itemId: string;
    title: string;
    sku: string;
    categoryLabel: string;
    selectedModel: string;
    fulfillmentMode: 'part_only' | 'doorstep_install' | 'doorstep_service';
    unitPrice: number;
    installFee: number;
    quantity: number;
    image?: string;
    illustrationType?: 'port' | 'camera' | 'diagnostics';
  }>;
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
}

interface SupportTicketRecord {
  ticketId: string;
  createdAt: string;
  customerName: string;
  phone: string;
  deviceModel: string;
  topic: string;
  message: string;
  status: 'Open — Callback Queued' | 'Resolved';
}

interface BrandMediaRecord {
  brandPhotos: Record<string, string>;
  modelPhotos: Record<string, string>;
}

interface PaymentSettingsRecord {
  upiId: string;
  payeeName: string;
}

interface OwnerLinkSettingsRecord {
  ownerLabel: string;
  businessRole: string;
  phone: string;
  whatsapp: string;
  email: string;
  externalUrl: string;
  note: string;
}

interface StoreData {
  inventory: InventoryRecord[];
  riders: RiderRecord[];
  orders: OrderRecord[];
  tickets: SupportTicketRecord[];
  brandMedia?: BrandMediaRecord;
  paymentSettings?: PaymentSettingsRecord;
  ownerLink?: OwnerLinkSettingsRecord;
}

interface OwnerAuthFile {
  salt: string;
  hash: string;
  claimedAt: string;
}

const ALL_BRANDS = [
  'Apple',
  'Samsung',
  'OnePlus',
  'Xiaomi & Redmi',
  'Vivo',
  'Oppo',
  'Realme',
  'Google Pixel',
  'Motorola',
  'Nothing & CMF',
  'iQOO',
  'Poco',
];

const ALL_MODELS = [
  // Apple
  'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16',
  'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15',
  'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14',
  'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13 Mini', 'iPhone 13',
  'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12',
  'iPhone 11 Pro Max', 'iPhone 11', 'iPhone XR', 'iPhone SE (3rd Gen)', 'iPhone SE (2nd Gen)',
  // Samsung
  'Galaxy S25 Ultra', 'Galaxy S25+', 'Galaxy S25',
  'Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S24 FE',
  'Galaxy S23 Ultra', 'Galaxy S23+', 'Galaxy S23', 'Galaxy S23 FE',
  'Galaxy S22 Ultra', 'Galaxy S21 FE',
  'Galaxy Z Fold 6', 'Galaxy Z Flip 6', 'Galaxy Z Fold 5', 'Galaxy Z Flip 5',
  'Galaxy A55 5G', 'Galaxy A54 5G', 'Galaxy A35 5G', 'Galaxy A34 5G', 'Galaxy A25 5G', 'Galaxy A15 5G', 'Galaxy A14 5G',
  'Galaxy M55 5G', 'Galaxy M35 5G', 'Galaxy M34 5G', 'Galaxy M15 5G',
  'Galaxy F55 5G', 'Galaxy F34 5G', 'Galaxy F15 5G',
  // OnePlus
  'OnePlus 13', 'OnePlus 13R', 'OnePlus 12', 'OnePlus 12R', 'OnePlus 11', 'OnePlus 11R',
  'OnePlus 10 Pro', 'OnePlus 10T', 'OnePlus 10R', 'OnePlus 9 Pro', 'OnePlus 9R', 'OnePlus 8T',
  'OnePlus Nord 4', 'OnePlus Nord CE 4', 'OnePlus Nord CE 4 Lite', 'OnePlus Nord 3',
  'OnePlus Nord CE 3', 'OnePlus Nord CE 3 Lite', 'OnePlus Nord 2T', 'OnePlus Nord CE 2',
  // Xiaomi & Redmi
  'Xiaomi 15 Ultra', 'Xiaomi 15', 'Xiaomi 14 Ultra', 'Xiaomi 14', 'Xiaomi 14 Civi',
  'Xiaomi 13 Pro', 'Xiaomi 12 Pro', 'Xiaomi 11X Pro',
  'Redmi Note 14 Pro+', 'Redmi Note 14 Pro', 'Redmi Note 14 5G',
  'Redmi Note 13 Pro+', 'Redmi Note 13 Pro', 'Redmi Note 13 5G',
  'Redmi Note 12 Pro+', 'Redmi Note 12 Pro', 'Redmi Note 12 5G',
  'Redmi Note 11 Pro', 'Redmi Note 10 Pro',
  'Redmi 14C 5G', 'Redmi 13 5G', 'Redmi 13C 5G', 'Redmi 12 5G', 'Redmi A3', 'Redmi A2',
  // Vivo
  'Vivo X200 Pro', 'Vivo X200', 'Vivo X100 Pro', 'Vivo X100', 'Vivo X90 Pro',
  'Vivo V40 Pro', 'Vivo V40', 'Vivo V40e', 'Vivo V30 Pro', 'Vivo V30',
  'Vivo V29 Pro', 'Vivo V29', 'Vivo V27 Pro', 'Vivo V27',
  'Vivo T3 Ultra', 'Vivo T3 Pro', 'Vivo T3 5G', 'Vivo T3x 5G', 'Vivo T2 Pro',
  'Vivo Y300 5G', 'Vivo Y200e 5G', 'Vivo Y58 5G', 'Vivo Y28 5G', 'Vivo Y18',
  // Oppo
  'Oppo Find X8 Pro', 'Oppo Find X8', 'Oppo Find N3 Flip',
  'Oppo Reno 13 Pro', 'Oppo Reno 13', 'Oppo Reno 12 Pro', 'Oppo Reno 12',
  'Oppo Reno 11 Pro', 'Oppo Reno 11', 'Oppo Reno 10 Pro+', 'Oppo Reno 10 5G',
  'Oppo F27 Pro+', 'Oppo F27 5G', 'Oppo F25 Pro 5G', 'Oppo F23 5G', 'Oppo K12x 5G',
  'Oppo A3 Pro 5G', 'Oppo A3x 5G', 'Oppo A79 5G', 'Oppo A59 5G',
  // Realme
  'Realme GT 7 Pro', 'Realme GT 6', 'Realme GT 6T', 'Realme GT Neo 3',
  'Realme 14 Pro+', 'Realme 14 Pro', 'Realme 13 Pro+', 'Realme 13 Pro', 'Realme 13+ 5G',
  'Realme 12 Pro+', 'Realme 12 Pro', 'Realme 12 5G', 'Realme 11 Pro+', 'Realme 10 Pro+',
  'Realme Narzo 70 Turbo', 'Realme Narzo 70 Pro', 'Realme Narzo 70 5G', 'Realme Narzo N65', 'Realme Narzo N61',
  'Realme P2 Pro 5G', 'Realme P1 Pro 5G', 'Realme P1 5G', 'Realme C67 5G', 'Realme C65 5G', 'Realme C55',
  // Google Pixel
  'Pixel 9 Pro XL', 'Pixel 9 Pro', 'Pixel 9 Pro Fold', 'Pixel 9',
  'Pixel 8 Pro', 'Pixel 8', 'Pixel 8a', 'Pixel 7 Pro', 'Pixel 7', 'Pixel 7a',
  'Pixel 6 Pro', 'Pixel 6', 'Pixel 6a',
  // Motorola
  'Motorola Edge 50 Ultra', 'Motorola Edge 50 Pro', 'Motorola Edge 50 Fusion', 'Motorola Edge 50 Neo',
  'Motorola Edge 40 Pro', 'Motorola Edge 40', 'Motorola Edge 40 Neo', 'Motorola Edge 30 Fusion',
  'Motorola Razr 50 Ultra', 'Motorola Razr 50', 'Motorola Razr 40',
  'Moto G85 5G', 'Moto G84 5G', 'Moto G64 5G', 'Moto G54 5G', 'Moto G45 5G', 'Moto G34 5G', 'Moto G24 Power', 'Moto G04s',
  // Nothing & CMF
  'Nothing Phone (2a) Plus', 'Nothing Phone (2a)', 'Nothing Phone (2)', 'Nothing Phone (1)', 'CMF Phone 1',
  // iQOO
  'iQOO 13', 'iQOO 12', 'iQOO 11', 'iQOO 9 Pro', 'iQOO Neo 9 Pro', 'iQOO Neo 7 Pro', 'iQOO Neo 7',
  'iQOO Z9s Pro', 'iQOO Z9s', 'iQOO Z9 5G', 'iQOO Z9x 5G', 'iQOO Z7 Pro', 'iQOO Z7s', 'iQOO Z6 Lite',
  // Poco
  'Poco F6 5G', 'Poco F5 5G', 'Poco F4 5G', 'Poco X7 Pro 5G', 'Poco X7 5G',
  'Poco X6 Pro 5G', 'Poco X6 5G', 'Poco X5 Pro 5G', 'Poco X4 Pro 5G',
  'Poco M6 Pro 5G', 'Poco M6 Plus 5G', 'Poco M6 5G', 'Poco M5', 'Poco M4 Pro 5G',
  'Poco C75 5G', 'Poco C65', 'Poco C61', 'Poco C55',
];

const ALL_EARBUD_MODELS = [
  'AirPods Pro (2nd Gen)', 'AirPods Pro (1st Gen)', 'AirPods (4th Gen)', 'AirPods (3rd Gen)', 'AirPods (2nd Gen)',
  'Galaxy Buds 3 Pro', 'Galaxy Buds 3', 'Galaxy Buds 2 Pro', 'Galaxy Buds 2', 'Galaxy Buds FE',
  'OnePlus Buds Pro 3', 'OnePlus Buds 3', 'OnePlus Buds Z2', 'OnePlus Nord Buds 3 Pro', 'OnePlus Nord Buds 2r',
  'Xiaomi Buds 5', 'Redmi Buds 6 Play', 'Redmi Buds 5 Pro', 'Redmi Buds 5', 'Redmi Buds 4 Active',
  'Vivo TWS 3e', 'Vivo TWS Air 2', 'Vivo TWS Neo',
  'Oppo Enco Air 4 Pro', 'Oppo Enco Air 3 Pro', 'Oppo Enco Buds 2',
  'Realme Buds Air 6 Pro', 'Realme Buds Air 6', 'Realme Buds T310', 'Realme Buds T300', 'Realme TechLife Buds T100',
  'Pixel Buds Pro 2', 'Pixel Buds Pro', 'Pixel Buds A-Series',
  'Moto Buds+', 'Moto Buds',
  'Nothing Ear', 'Nothing Ear (a)', 'Nothing Ear (2)', 'CMF Buds Pro 2', 'CMF Buds',
  'iQOO TWS 1e', 'iQOO TWS 2',
  'Poco Pods', 'Redmi Buds Compatible',
];

const ALL_LAPTOP_BRANDS = [
  'Apple MacBook',
  'HP',
  'Dell',
  'Lenovo',
  'Asus',
  'Acer',
  'MSI',
  'Samsung & LG',
  'Microsoft Surface',
];

const WINDOWS_LAPTOP_BRANDS = ALL_LAPTOP_BRANDS.filter((b) => b !== 'Apple MacBook');

const ALL_LAPTOP_MODELS = [
  // Apple MacBook
  'MacBook Air 15" (M3)', 'MacBook Air 13" (M3)', 'MacBook Air 15" (M2)', 'MacBook Air 13" (M2)', 'MacBook Air 13" (M1)',
  'MacBook Pro 16" (M4 Pro / Max)', 'MacBook Pro 14" (M4 / M4 Pro)', 'MacBook Pro 16" (M3 Pro / Max)',
  'MacBook Pro 14" (M3 / M3 Pro)', 'MacBook Pro 14" (M2 Pro)', 'MacBook Pro 13" (M2 / M1)', 'MacBook Pro 16" (Intel i9 / i7)',
  // HP
  'HP Pavilion 15 (13th/14th Gen)', 'HP Pavilion Aero 13', 'HP Pavilion x360 14', 'HP Envy x360 14 / 15',
  'HP Spectre x360 14', 'HP Victus 15 Gaming', 'HP Victus 16 Gaming', 'HP Omen 16 Gaming', 'HP Omen Transcend 14',
  'HP 15s / 14s (Ryzen & Core)', 'HP EliteBook 840 G10 / G11', 'HP ProBook 450 G10',
  // Dell
  'Dell XPS 13 (9340 / 9345)', 'Dell XPS 15 (9530)', 'Dell XPS 16 (9640)', 'Dell Inspiron 14 / 14 Plus',
  'Dell Inspiron 15 (3520 / 3530)', 'Dell Inspiron 16 2-in-1', 'Dell Latitude 5440 / 5450', 'Dell Latitude 7440',
  'Dell Vostro 3520 / 5630', 'Dell G15 Gaming (5530)', 'Dell G16 Gaming (7630)', 'Alienware m16 R2',
  // Lenovo
  'ThinkPad X1 Carbon Gen 12', 'ThinkPad T14 Gen 4 / Gen 5', 'ThinkPad E14 Gen 5 / Gen 6', 'IdeaPad Slim 5 (14" / 16")',
  'IdeaPad Slim 3 (15")', 'IdeaPad Flex 5 2-in-1', 'Yoga Slim 7i Aura Edition', 'Yoga 7i 2-in-1',
  'Lenovo LOQ 15 (RTX Gaming)', 'Legion 5i / Slim 5', 'Legion Pro 5 / Pro 7', 'ThinkBook 14 / 16',
  // Asus
  'Asus Zenbook 14 OLED', 'Asus Zenbook S 14 / S 16', 'Asus Vivobook 15 / 16X', 'Asus Vivobook S 15 OLED',
  'Asus Vivobook Go 15', 'Asus TUF Gaming A15', 'Asus TUF Gaming F15 / F17', 'Asus ROG Zephyrus G14',
  'Asus ROG Zephyrus G16', 'Asus ROG Strix G16 / Scar 16', 'Asus ExpertBook B1 / B5',
  // Acer
  'Acer Aspire 5 (14" / 15")', 'Acer Aspire Lite / Aspire 3', 'Acer Swift Go 14 OLED', 'Acer Swift X 14',
  'Acer Nitro V 15', 'Acer Nitro 5 / Nitro 16', 'Predator Helios Neo 16', 'Predator Helios 16 / 18', 'Acer TravelMate P2',
  // MSI
  'MSI Katana 15 / A15 AI', 'MSI Cyborg 15', 'MSI Thin 15 / GF63', 'MSI Stealth 14 / 16 Studio',
  'MSI Vector 16 HX', 'MSI Prestige 14 / 16 AI', 'MSI Modern 14 / 15', 'MSI Raider GE68',
  // Samsung & LG
  'Samsung Galaxy Book4 Ultra', 'Samsung Galaxy Book4 Pro / 360', 'Samsung Galaxy Book4 / Book3',
  'Samsung Galaxy Book3 Pro', 'LG Gram 16 / 16 Pro', 'LG Gram 14 / 17',
  // Microsoft Surface
  'Surface Laptop 7 (13.8" / 15")', 'Surface Laptop 5 / 4', 'Surface Laptop Go 3',
  'Surface Pro 11', 'Surface Pro 9 / 8', 'Surface Laptop Studio 2',
];

const SHIMLA_ZONES = [
  {
    id: 'shimla-central',
    name: 'Central Shimla (Zone A)',
    standardFee: 0,
    expressFee: 0,
    technicianVisitFee: 0,
    freePartsThreshold: 1999,
    standardEta: 'Same-day evening or next morning',
    expressEta: '60 – 90 mins doorstep dispatch',
  },
  {
    id: 'shimla-inner',
    name: 'Inner Shimla Hills (Zone B)',
    standardFee: 0,
    expressFee: 0,
    technicianVisitFee: 0,
    freePartsThreshold: 1999,
    standardEta: 'Next-day 10 AM – 4 PM',
    expressEta: '90 – 120 mins doorstep dispatch',
  },
  {
    id: 'shimla-outer',
    name: 'Outer Shimla Suburbs (Zone C)',
    standardFee: 0,
    expressFee: 0,
    technicianVisitFee: 0,
    freePartsThreshold: 2499,
    standardEta: '1 – 2 business days',
    expressEta: '2 – 3 hours priority courier',
  },
  {
    id: 'shimla-extended',
    name: 'Kufri & Shimla Valley (Zone D)',
    standardFee: 0,
    expressFee: 0,
    technicianVisitFee: 0,
    freePartsThreshold: 2999,
    standardEta: '2 – 3 business days',
    expressEta: 'Same-day hill courier',
  },
];

const SEED_INVENTORY: InventoryRecord[] = [
  {
    id: 'scr-oled-pro',
    sku: 'SF-SCR-120',
    title: 'Original-Grade 120Hz OLED Display Panel',
    category: 'screen',
    categoryLabel: 'Phone Screen',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 4999,
    installFee: 499,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '6-Month Display Warranty',
    turnaround: '35 min doorstep swap',
    shortDesc: 'Factory-calibrated LTPO / AMOLED glass panel with True Tone & oleophobic coating.',
    specs: [
      '120Hz adaptive refresh rate & HDR brightness parity',
      'Pre-applied waterproof perimeter gasket included',
      '10-point multi-touch digitizer tested before dispatch',
    ],
    image: '/src/assets/images/part_oled_screen_combo_1796654658843.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'cmb-full-frame',
    sku: 'SF-CMB-204',
    title: 'Complete Screen + Frame + Earpiece Combo',
    category: 'combo',
    categoryLabel: 'Display Combo',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 5899,
    installFee: 399,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '6-Month Combo Warranty',
    turnaround: '25 min doorstep swap',
    shortDesc: 'Pre-mounted display, touch glass, aluminum mid-frame, and earpiece mesh assembly.',
    specs: [
      'Zero glue curing needed — drop-in factory chassis frame',
      'Includes front proximity bracket & thermal graphite sheet',
      'Ideal for bent frames alongside cracked screens',
    ],
    image: '/src/assets/images/part_oled_screen_combo_1796654658843.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'bat-zero-cycle',
    sku: 'SF-BAT-088',
    title: 'Zero-Cycle High-Density Li-Ion Battery',
    category: 'battery',
    categoryLabel: 'Battery',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 1699,
    installFee: 349,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '12-Month Battery Warranty',
    turnaround: '25 min doorstep swap',
    shortDesc: 'Fresh 0-cycle OEM-spec lithium cell with BMS protection chip and pull-tab adhesives.',
    specs: [
      'Rated for 800+ charge cycles with thermal cutoff sensor',
      'Includes pre-cut stretch-release adhesive strips',
      'Restores 100% peak battery health & fast-charge wattage',
    ],
    image: '/src/assets/images/part_phone_battery_1796654657633.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'rep-charging-port',
    sku: 'SF-REP-310',
    title: 'Charging Port & Fast-Charge Flex Repair',
    category: 'repair',
    categoryLabel: 'Phone Repairment',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 1199,
    installFee: 0,
    supportsPartOnly: false,
    supportsDoorstepInstall: true,
    warranty: '6-Month Repair Warranty',
    turnaround: '30 min doorstep service',
    shortDesc: 'Doorstep replacement of loose USB-C / Lightning dock flex and micro-cleaning.',
    specs: [
      'Fixes intermittent charging, slow PD wattage & dead data sync',
      'Includes ultrasonic port inspection & primary mic check',
      'Performed inside anti-static mobile toolkit at your door',
    ],
    illustrationType: 'port',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'rep-camera-glass',
    sku: 'SF-REP-342',
    title: 'Rear Camera Module & Sapphire Lens Repair',
    category: 'repair',
    categoryLabel: 'Phone Repairment',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 2199,
    installFee: 0,
    supportsPartOnly: false,
    supportsDoorstepInstall: true,
    warranty: '6-Month Repair Warranty',
    turnaround: '35 min doorstep service',
    shortDesc: 'Replace shattered rear camera glass or hazy OIS main sensor at your doorstep.',
    specs: [
      'Dust-free sensor chamber purge prior to lens sealing',
      'Laser-cut sapphire crystal cover glass with AR coating',
      'Focus, ultrawide & stabilization verification test',
    ],
    illustrationType: 'camera',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'rep-board-diag',
    sku: 'SF-REP-399',
    title: 'Liquid Spill & No-Power Diagnostic Visit',
    category: 'repair',
    categoryLabel: 'Phone Repairment',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 499,
    installFee: 0,
    supportsPartOnly: false,
    supportsDoorstepInstall: true,
    warranty: '90-Day Service Guarantee',
    turnaround: '45 min doorstep check',
    shortDesc: 'On-site current-draw inspection, corrosion cleanup, and short-circuit isolation.',
    specs: [
      'USB-C amperage & PMIC rail check at your location',
      'Diagnostic fee waived toward major board restoration',
      'Clear upfront estimate before any component work',
    ],
    illustrationType: 'diagnostics',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'sw-os-update',
    sku: 'SF-SW-405',
    title: 'Official OS Software Update & Boot-Loop Recovery',
    category: 'software',
    categoryLabel: 'Software Update',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 599,
    installFee: 0,
    supportsPartOnly: false,
    supportsDoorstepInstall: true,
    warranty: '30-Day Stability Cover',
    turnaround: '40 min doorstep session',
    shortDesc: 'Signed iOS / Android firmware upgrade, stuck-logo repair, and encrypted backup.',
    specs: [
      'Official signed IPSW / factory image flash without data loss where viable',
      'Resolves update errors, battery-drain bugs & storage bloat',
      'Full local encrypted backup prior to firmware staging',
    ],
    image: '/src/assets/images/service_software_repair_1796654657507.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  // --- PHONE COVERS (All Brands) ---
  {
    id: 'acc-cover-glass-bundle',
    sku: 'SF-ACC-501',
    title: 'Matte Phone Cover + 9H Tempered Glass Kit',
    category: 'accessory',
    categoryLabel: 'Phone Cover & Glass',
    accessorySubcategory: 'cover',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 699,
    installFee: 99,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '90-Day Replacement Cover',
    turnaround: 'Same-day / Next-day',
    shortDesc: 'Shock-absorbing matte protective case paired with 9H edge-to-edge tempered glass.',
    specs: [
      'Custom precision cutouts for Apple, Samsung, OnePlus, Redmi, Vivo, Oppo & more',
      'Raised 1.2mm camera bezel & microfiber inner lining',
      'Optional bubble-free technician application at doorstep',
    ],
    image: '/src/assets/images/accessory_cover_glass_1796654657390.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'acc-aramid-cover',
    sku: 'SF-ACC-532',
    title: 'Slim Magnetic Armor Phone Cover',
    category: 'accessory',
    categoryLabel: 'Phone Cover',
    accessorySubcategory: 'cover',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 549,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '6-Month Case Warranty',
    turnaround: 'Same-day / Next-day',
    shortDesc: 'Textured grip chassis with integrated N52 magnetic ring and tactile metal buttons.',
    specs: [
      '2.4m drop-tested TPU air-pocket corners',
      'Compatible with magnetic wireless chargers & car mounts',
      'Non-yellowing matte slate polycarbonate backplate',
    ],
    image: '/src/assets/images/accessory_cover_glass_1796654657390.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'acc-silicone-cover',
    sku: 'SF-ACC-540',
    title: 'Liquid Silicone Soft-Touch Back Cover',
    category: 'accessory',
    categoryLabel: 'Phone Cover',
    accessorySubcategory: 'cover',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 399,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '90-Day Finish Warranty',
    turnaround: 'Same-day / Next-day',
    shortDesc: 'Velvet-lined liquid silicone case tailored to every major phone brand and model.',
    specs: [
      'Anti-fingerprint matte silicone exterior with grip edges',
      'Full camera bump lip protection',
      'Available in Slate Black, Alpine Teal, and Stone Gray',
    ],
    image: '/src/assets/images/accessory_cover_glass_1796654657390.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  // --- TEMPERED GLASSES (All Brands) ---
  {
    id: 'acc-tempered-glass',
    sku: 'SF-ACC-518',
    title: '9H Clear HD Tempered Glass (2-Pack)',
    category: 'accessory',
    categoryLabel: 'Tempered Glass',
    accessorySubcategory: 'tempered_glass',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 349,
    installFee: 99,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '60-Day Edge Chip Cover',
    turnaround: 'Same-day / Next-day',
    shortDesc: '0.33mm aluminosilicate tempered glass with auto-align dust-removal tray.',
    specs: [
      'Supports ultrasonic & optical in-display fingerprint readers',
      'Case-friendly 2.5D curved perimeter edge',
      'Includes 2 glass shields, alcohol prep & dust stickers',
    ],
    image: '/src/assets/images/accessory_cover_glass_1796654657390.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'acc-privacy-glass',
    sku: 'SF-ACC-522',
    title: '9H Anti-Spy Privacy Tempered Glass',
    category: 'accessory',
    categoryLabel: 'Tempered Glass',
    accessorySubcategory: 'tempered_glass',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 449,
    installFee: 99,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '60-Day Edge Chip Cover',
    turnaround: 'Same-day / Next-day',
    shortDesc: '28-degree micro-louver privacy glass keeps your screen readable only straight on.',
    specs: [
      'Edge-to-edge black border adhesive with zero halo effect',
      'Oleophobic smudge-resistant gaming glide coating',
      'Bubble-free doorstep installation optional',
    ],
    image: '/src/assets/images/accessory_cover_glass_1796654657390.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'acc-uv-curved-glass',
    sku: 'SF-ACC-529',
    title: '3D UV Curved Edge Tempered Glass Kit',
    category: 'accessory',
    categoryLabel: 'Tempered Glass',
    accessorySubcategory: 'tempered_glass',
    compatibleBrands: ['Samsung', 'OnePlus', 'Vivo', 'Oppo', 'Realme', 'Xiaomi & Redmi', 'Motorola', 'Google Pixel', 'iQOO'],
    compatibleModels: ALL_MODELS,
    price: 599,
    installFee: 149,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '60-Day Fit Warranty',
    turnaround: 'Same-day doorstep',
    shortDesc: 'Full-glue UV curved display shield for edge-screen Galaxy, Vivo V/X, OnePlus & Moto phones.',
    specs: [
      'Includes mini UV curing lamp & speaker-port dust seal',
      'Zero lifted edges on curved AMOLED displays',
      'Ultrasonic fingerprint calibrated clarity',
    ],
    image: '/src/assets/images/accessory_cover_glass_1796654657390.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  // --- CHARGERS & CABLES (All Brands) ---
  {
    id: 'acc-charger-20w-pd',
    sku: 'SF-CHG-601',
    title: '20W / 25W PD Fast Wall Charger + Braided Cable',
    category: 'accessory',
    categoryLabel: 'Charger & Cable',
    accessorySubcategory: 'charger',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 799,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '6-Month Replacement Warranty',
    turnaround: 'Same-day / Next-day',
    shortDesc: 'Compact BIS-certified PD 3.0 adapter paired with 1.2m braided USB-C to C/Lightning cable.',
    specs: [
      'Ideal for Apple iPhone, Samsung Galaxy, Pixel & Nothing phones',
      'Built-in surge, over-voltage & cold-weather thermal control',
      'Includes reinforced nylon braided fast-charge cable',
    ],
    image: '/src/assets/images/accessory_fast_charger_1797645973362.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'acc-charger-65w-gan',
    sku: 'SF-CHG-614',
    title: '65W GaN Triple-Port Fast Charger Adapter',
    category: 'accessory',
    categoryLabel: 'Charger & Cable',
    accessorySubcategory: 'charger',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 1699,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '12-Month Warranty',
    turnaround: 'Same-day / Next-day',
    shortDesc: 'Compact GaN wall charger with dual USB-C + USB-A ports for phones, earbuds, and laptops.',
    specs: [
      'Dynamic power allocation up to 65W PPS/PD 3.0',
      'Compatible with SuperVOOC, Warp, Dash, HyperCharge & PD phones',
      'Includes 100W E-Marker braided USB-C cable (1.5m)',
    ],
    image: '/src/assets/images/accessory_fast_charger_1797645973362.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'acc-charger-80w-turbo',
    sku: 'SF-CHG-628',
    title: '80W / 100W Super-Fast Turbo Charger Kit',
    category: 'accessory',
    categoryLabel: 'Charger & Cable',
    accessorySubcategory: 'charger',
    compatibleBrands: ['OnePlus', 'Xiaomi & Redmi', 'Vivo', 'Oppo', 'Realme', 'iQOO', 'Poco', 'Motorola'],
    compatibleModels: ALL_MODELS,
    price: 1299,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '6-Month Warranty',
    turnaround: 'Same-day / Next-day',
    shortDesc: 'High-current wall brick and 6A thick-core cable tuned for 67W–100W Android flagships.',
    specs: [
      'Smart handshake chip matches phone max wattage safely',
      '6A copper-braided USB-C cable resists fraying',
      'BIS certified multi-layer short-circuit protection',
    ],
    image: '/src/assets/images/accessory_fast_charger_1797645973362.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  // --- EARBUDS (Universal / All Brands) ---
  {
    id: 'acc-earbuds-anc-pro',
    sku: 'SF-EAR-701',
    title: 'ANC Pro True Wireless Earbuds (40h Playtime)',
    category: 'accessory',
    categoryLabel: 'Earbuds',
    accessorySubcategory: 'earbuds',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 1999,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '12-Month Warranty',
    turnaround: 'Same-day / Next-day',
    shortDesc: 'Active noise cancellation earbuds with dual-mic ENC calls and USB-C fast charging.',
    specs: [
      'Bluetooth 5.4 instant pairing with iOS & all Android brands',
      'Up to 35dB hybrid noise cancellation & transparency mode',
      'IPX5 sweat-resistant & 10-min charge gives 3 hours playback',
    ],
    image: '/src/assets/images/accessory_wireless_earbuds_1797645973714.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'acc-earbuds-bass',
    sku: 'SF-EAR-715',
    title: 'Compact Bass True Wireless Earbuds (32h)',
    category: 'accessory',
    categoryLabel: 'Earbuds',
    accessorySubcategory: 'earbuds',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_MODELS,
    price: 1199,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '6-Month Warranty',
    turnaround: 'Same-day / Next-day',
    shortDesc: 'Lightweight pocket-sized TWS earbuds with punchy 12mm drivers and low-latency game mode.',
    specs: [
      'Works seamlessly with Apple, Samsung, OnePlus, Redmi, Vivo, Oppo & Realme',
      'Clear outdoor wind-reduction mic for calls across Shimla',
      'USB-C charging case with LED battery indicator',
    ],
    image: '/src/assets/images/accessory_wireless_earbuds_1797645973714.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  // --- EARBUD CASES (All Brands) ---
  {
    id: 'acc-earbud-case-silicone',
    sku: 'SF-EBC-801',
    title: 'Matte Silicone Earbud Case Cover + Carabiner',
    category: 'accessory',
    categoryLabel: 'Earbud Case',
    accessorySubcategory: 'earbud_case',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_EARBUD_MODELS,
    price: 299,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '90-Day Warranty',
    turnaround: 'Same-day / Next-day',
    shortDesc: 'Soft-grip protective sleeve tailored for AirPods, Galaxy Buds, OnePlus, Redmi & Realme cases.',
    specs: [
      'Dust-cap plug protects USB-C / Lightning charging port',
      'Includes brushed metal clip carabiner for bags & belts',
      'Supports wireless charging without removing the cover',
    ],
    image: '/src/assets/images/accessory_earbud_case_1797645974623.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'acc-earbud-case-rugged',
    sku: 'SF-EBC-812',
    title: 'Rugged Lock-Lid Armor Earbud Case Cover',
    category: 'accessory',
    categoryLabel: 'Earbud Case',
    accessorySubcategory: 'earbud_case',
    compatibleBrands: ALL_BRANDS,
    compatibleModels: ALL_EARBUD_MODELS,
    price: 449,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '6-Month Warranty',
    turnaround: 'Same-day / Next-day',
    shortDesc: 'Drop-proof TPU + polycarbonate hard shell with reinforced hinge and locking latch.',
    specs: [
      'Prevents earbuds from popping out on drops or hikes',
      'Front LED visibility window & heavy-duty carabiner ring',
      'Sized variants for AirPods, Galaxy Buds, OnePlus, Nothing & Realme Buds',
    ],
    image: '/src/assets/images/accessory_earbud_case_1797645974623.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  // --- LAPTOP: SOFTWARE & NEW WINDOWS UPDATES ---
  {
    id: 'lap-sw-win11-fresh',
    sku: 'SF-LSW-101',
    title: 'Fresh Windows 11 24H2 Install + Official Drivers & BIOS',
    category: 'laptop_software',
    categoryLabel: 'Windows & Software',
    compatibleBrands: WINDOWS_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 799,
    installFee: 0,
    supportsPartOnly: false,
    supportsDoorstepInstall: true,
    warranty: '30-Day OS Stability Support',
    turnaround: '45 min doorstep setup',
    shortDesc: 'Clean Windows 11 24H2 upgrade with latest chipset, GPU, Wi-Fi, audio drivers & UEFI BIOS update.',
    specs: [
      'Preserves personal files safely or performs clean NVMe partition install',
      'TPM 2.0, Secure Boot & official Intel / AMD / NVIDIA driver pack',
      'Removes bloatware & tunes startup apps for faster boot times',
    ],
    image: '/src/assets/images/laptop_windows_software_1797858628943.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-sw-dualboot-macos',
    sku: 'SF-LSW-108',
    title: 'OS Recovery, macOS Update & Dual-Boot Setup',
    category: 'laptop_software',
    categoryLabel: 'Windows & Software',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 999,
    installFee: 0,
    supportsPartOnly: false,
    supportsDoorstepInstall: true,
    warranty: '30-Day Boot Warranty',
    turnaround: '60 min doorstep service',
    shortDesc: 'Fixes stuck boot loops, corrupted updates, macOS Sequoia upgrades, or Windows + Ubuntu dual-boot.',
    specs: [
      'BitLocker / APFS recovery & bootloader repair without wiping data',
      'Includes essential office, PDF, browser & security firewall configuration',
      'On-site verification of sleep, display scaling & Wi-Fi stability',
    ],
    image: '/src/assets/images/laptop_windows_software_1797858628943.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-sw-malware-tuneup',
    sku: 'SF-LSW-115',
    title: 'Virus Removal, Speed Tune-Up & Data Migration',
    category: 'laptop_software',
    categoryLabel: 'Windows & Software',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 599,
    installFee: 0,
    supportsPartOnly: false,
    supportsDoorstepInstall: true,
    warranty: '14-Day Re-Check Included',
    turnaround: '40 min doorstep tune-up',
    shortDesc: 'Deep malware & ransomware scan, browser cleanup, registry repair & old-to-new laptop file migration.',
    specs: [
      'Clears adware, crypto-miners & hidden high-CPU background tasks',
      'Transfers photos, documents, Outlook profiles & browser bookmarks',
      'Configures automated cloud/external backup schedule',
    ],
    image: '/src/assets/images/laptop_windows_software_1797858628943.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  // --- LAPTOP: CHIPS & PROCESSORS ---
  {
    id: 'lap-cpu-intel-core',
    sku: 'SF-CPU-201',
    title: 'Intel Core i5 / i7 / Core Ultra Processor Service & Upgrade',
    category: 'laptop_processor',
    categoryLabel: 'Chips & Processors',
    compatibleBrands: WINDOWS_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 4999,
    installFee: 699,
    supportsPartOnly: false,
    supportsDoorstepInstall: true,
    warranty: '6-Month Service Warranty',
    turnaround: 'Same-day / Workshop pickup',
    shortDesc: 'CPU socket upgrades (supported models), BGA processor diagnostics, VRM repair & thermal repaste.',
    specs: [
      'Covers Intel Core i3/i5/i7/i9 & Core Ultra H/U series mobile chips',
      'High-conductivity Honeywell PTM7950 / liquid metal thermal application',
      'Includes stress-test benchmarking for sustained clock stability',
    ],
    image: '/src/assets/images/laptop_processor_chip_1797858631741.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-cpu-amd-ryzen',
    sku: 'SF-CPU-212',
    title: 'AMD Ryzen 5 / 7 Laptop Processor & APU Chip Service',
    category: 'laptop_processor',
    categoryLabel: 'Chips & Processors',
    compatibleBrands: WINDOWS_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 4499,
    installFee: 699,
    supportsPartOnly: false,
    supportsDoorstepInstall: true,
    warranty: '6-Month Service Warranty',
    turnaround: 'Same-day / Workshop pickup',
    shortDesc: 'Board-level diagnostics, power-rail stabilization & thermal cooling overhaul for Ryzen 5000–8000 APUs.',
    specs: [
      'Resolves random shutdowns, WHEA errors & thermal throttling',
      'Replaces dried thermal pads on VRMs, MOSFETs & copper heatpipes',
      'Micro-solder inspection for bent/corroded board capacitors',
    ],
    image: '/src/assets/images/laptop_processor_chip_1797858631741.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-chip-pmic-io',
    sku: 'SF-CHP-224',
    title: 'Motherboard Power IC, Charging Chip & BIOS/EC Chip Flash',
    category: 'laptop_processor',
    categoryLabel: 'Chips & Processors',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 2499,
    installFee: 499,
    supportsPartOnly: false,
    supportsDoorstepInstall: true,
    warranty: '6-Month Chip Warranty',
    turnaround: '1–2 day hub turnaround',
    shortDesc: 'Replaces shorted PMIC, USB-C PD controller, Super I/O chip or reprogrammes corrupted BIOS/EC SPI chips.',
    specs: [
      'Fixes dead laptop, no power LED & charging motherboard faults',
      'Precision hot-air SMD rework & ultrasonic flux cleaning',
      'Full 19V / 20V charging rail load test before delivery',
    ],
    image: '/src/assets/images/laptop_processor_chip_1797858631741.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-chip-gpu-wifi',
    sku: 'SF-CHP-235',
    title: 'Dedicated GPU Chip Reballing (RTX / Radeon) & Wi-Fi 6E Card',
    category: 'laptop_processor',
    categoryLabel: 'Chips & Processors',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 3899,
    installFee: 599,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '90-Day Component Warranty',
    turnaround: '1–2 day precision service',
    shortDesc: 'Discrete graphics chip reball/VRAM check for artifacting screens plus Intel AX210 Wi-Fi 6E + BT 5.3 card.',
    specs: [
      'Eliminates GPU Code 43 errors, vertical lines & sudden black screens',
      'Optional drop-in M.2 Wi-Fi 6E chip upgrade for 2.4 Gbps wireless speed',
      '3D thermal & FurMark stability verification included',
    ],
    image: '/src/assets/images/laptop_processor_chip_1797858631741.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  // --- LAPTOP: HARD DISK, SSD & RAM ---
  {
    id: 'lap-sto-nvme-1tb',
    sku: 'SF-SSD-301',
    title: '1TB PCIe Gen4 NVMe M.2 SSD + Free OS Cloning',
    category: 'laptop_storage',
    categoryLabel: 'Hard Disk, SSD & RAM',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 5499,
    installFee: 349,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '3-Year Drive Warranty',
    turnaround: '40 min doorstep upgrade',
    shortDesc: 'Blazing 5,000+ MB/s M.2 2280 NVMe SSD upgrade with bit-for-bit OS & file cloning from your old drive.',
    specs: [
      'Up to 10x faster boot, app launch & video rendering vs traditional HDD',
      'Compatible with HP, Dell, Lenovo, Asus, Acer, MSI & Intel MacBooks (adapter)',
      'Includes copper thermal pad & drive health verification',
    ],
    image: '/src/assets/images/laptop_ssd_hdd_ram_1797858630914.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-sto-sata-ssd-512',
    sku: 'SF-SSD-312',
    title: '512GB 2.5" SATA SSD Upgrade (Replaces Slow Hard Disk)',
    category: 'laptop_storage',
    categoryLabel: 'Hard Disk, SSD & RAM',
    compatibleBrands: WINDOWS_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 2799,
    installFee: 299,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '3-Year Drive Warranty',
    turnaround: '35 min doorstep swap',
    shortDesc: 'Revives older Windows laptops instantly by replacing mechanical 2.5" hard disks with silent flash storage.',
    specs: [
      '550 MB/s read / 500 MB/s write speeds with shock resistance',
      'Keep your old HDD as an external USB backup drive (enclosure optional)',
      'Zero data loss migration included when doorstep install is selected',
    ],
    image: '/src/assets/images/laptop_ssd_hdd_ram_1797858630914.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-sto-hdd-1tb',
    sku: 'SF-HDD-325',
    title: '1TB / 2TB Internal 2.5" Laptop Hard Disk Drive (HDD)',
    category: 'laptop_storage',
    categoryLabel: 'Hard Disk, SSD & RAM',
    compatibleBrands: WINDOWS_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 3499,
    installFee: 299,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '2-Year Drive Warranty',
    turnaround: 'Same-day doorstep swap',
    shortDesc: 'Reliable SATA 6Gb/s 7mm slim internal hard disk drive for mass document, photo & archive storage.',
    specs: [
      'Direct drop-in replacement for clicking, bad-sector or failed laptop HDDs',
      'Available in 1TB and 2TB capacities (Seagate / WD / Toshiba)',
      'SMART health check & bad-sector scan performed on install',
    ],
    image: '/src/assets/images/laptop_ssd_hdd_ram_1797858630914.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-sto-ram-16gb',
    sku: 'SF-RAM-338',
    title: '16GB DDR4 / DDR5 Laptop RAM Memory Module Upgrade',
    category: 'laptop_storage',
    categoryLabel: 'Hard Disk, SSD & RAM',
    compatibleBrands: WINDOWS_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 2999,
    installFee: 199,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '3-Year Memory Warranty',
    turnaround: '20 min doorstep install',
    shortDesc: 'Matched-speed SO-DIMM memory upgrade (3200 MHz DDR4 or 4800/5600 MHz DDR5) for heavy multitasking.',
    specs: [
      'Dual-channel pairing boosts Chrome, Excel, Adobe & gaming frame rates',
      'Auto-matched voltage & CL timings to your existing laptop RAM stick',
      'Post-install MemTest verification at your desk',
    ],
    image: '/src/assets/images/laptop_ssd_hdd_ram_1797858630914.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  // --- LAPTOP: REPAIRS ---
  {
    id: 'lap-rep-screen',
    sku: 'SF-LREP-401',
    title: 'Laptop FHD / Retina IPS Display Screen Panel Replacement',
    category: 'laptop_repair',
    categoryLabel: 'Laptop Repair',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 4999,
    installFee: 499,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '6-Month Display Warranty',
    turnaround: '60 min doorstep swap',
    shortDesc: 'Replaces cracked, flickering, dead-pixel or black-line 13.3", 14", 15.6" & 16" IPS / 120Hz panels.',
    specs: [
      'Exact 30-pin / 40-pin eDP connector match for bezel-less & Retina lids',
      'Anti-glare matte FHD, 2K OLED & 144Hz gaming panel options stocked',
      'Zero dead-pixel inspection before sealing bezel adhesive',
    ],
    image: '/src/assets/images/laptop_repair_screen_1797858633442.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-rep-keyboard-hinge',
    sku: 'SF-LREP-412',
    title: 'Laptop Keyboard, Trackpad & Broken Hinge Body Repair',
    category: 'laptop_repair',
    categoryLabel: 'Laptop Repair',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 1899,
    installFee: 399,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '6-Month Repair Warranty',
    turnaround: 'Same-day repair',
    shortDesc: 'Fixes stuck/dead keys, faulty backlight keyboards, unresponsive trackpads & cracked laptop hinges.',
    specs: [
      'Rebuilds stripped brass screw mounts with structural epoxy reinforcement',
      'Re-tensions metal hinges so lids open smoothly without cracking bezels',
      'Backlit & non-backlit OEM layout replacements available',
    ],
    image: '/src/assets/images/laptop_repair_screen_1797858633442.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-rep-battery',
    sku: 'SF-LREP-424',
    title: 'Original-Grade Laptop Battery Replacement',
    category: 'laptop_repair',
    categoryLabel: 'Laptop Repair',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 2699,
    installFee: 299,
    supportsPartOnly: true,
    supportsDoorstepInstall: true,
    warranty: '6-Month Battery Warranty',
    turnaround: '35 min doorstep swap',
    shortDesc: 'Restores full unplugged runtime for swollen, fast-draining or plugged-in-not-charging batteries.',
    specs: [
      'Fresh zero-cycle lithium-polymer / Li-Ion cells with smart BMS chip',
      'Safe removal & eco-disposal of swollen internal battery packs',
      'Calibrated charge controller test from 0–100% profile',
    ],
    image: '/src/assets/images/laptop_repair_screen_1797858633442.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-rep-thermal-liquid',
    sku: 'SF-LREP-436',
    title: 'Cooling Fan Replacement, Thermal Service & Liquid Cleaning',
    category: 'laptop_repair',
    categoryLabel: 'Laptop Repair',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 1299,
    installFee: 0,
    supportsPartOnly: false,
    supportsDoorstepInstall: true,
    warranty: '90-Day Service Warranty',
    turnaround: '45 min doorstep service',
    shortDesc: 'Stops overheating, loud fan grinding, dust-clogged vents & urgent water/coffee spill corrosion.',
    specs: [
      'Ultrasonic PCB cleaning for liquid-damaged keyboards & logic boards',
      'Replaces noisy/seized cooling fans & applies fresh thermal paste',
      'Lowers peak CPU/GPU temperatures by 12°C–20°C under load',
    ],
    image: '/src/assets/images/laptop_hero_workbench_1797858629201.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  // --- LAPTOP: ACCESSORIES ---
  {
    id: 'lap-acc-charger-65w-100w',
    sku: 'SF-LACC-501',
    title: '65W / 100W GaN Laptop Charger & USB-C / Pin Adapter',
    category: 'laptop_accessory',
    categoryLabel: 'Laptop Accessory',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 1899,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '12-Month Replacement Warranty',
    turnaround: 'Same-day delivery',
    shortDesc: 'BIS-certified USB-C PD 3.0 GaN charger plus HP/Dell/Lenovo/Asus barrel-pin & MagSafe cable options.',
    specs: [
      'Auto-negotiates 45W, 65W, 90W & 100W charging safely',
      'Surge & voltage fluctuation protection built for hill-area power lines',
      'Includes 1.8m braided heavy-duty power cable',
    ],
    image: '/src/assets/images/laptop_accessories_kit_1797858631898.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-acc-usbc-hub',
    sku: 'SF-LACC-514',
    title: '7-in-1 Aluminum USB-C Hub (4K HDMI, Ethernet, SD & PD)',
    category: 'laptop_accessory',
    categoryLabel: 'Laptop Accessory',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 1499,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '12-Month Warranty',
    turnaround: 'Same-day delivery',
    shortDesc: 'Expands MacBooks & slim ultrabooks with 4K HDMI, 3x USB 3.0, SD/TF reader & 100W pass-through charging.',
    specs: [
      'Machined anodized aluminum body dissipates heat silently',
      'Plug-and-play across macOS, Windows 11, Linux & iPadOS',
      'High-speed 5 Gbps data transfers for external hard disks',
    ],
    image: '/src/assets/images/laptop_accessories_kit_1797858631898.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
  {
    id: 'lap-acc-mouse-sleeve-stand',
    sku: 'SF-LACC-528',
    title: 'Laptop Essential Kit: Wireless Mouse, Sleeve & Cooling Stand',
    category: 'laptop_accessory',
    categoryLabel: 'Laptop Accessory',
    compatibleBrands: ALL_LAPTOP_BRANDS,
    compatibleModels: ALL_LAPTOP_MODELS,
    price: 1799,
    installFee: 0,
    supportsPartOnly: true,
    supportsDoorstepInstall: false,
    warranty: '6-Month Warranty',
    turnaround: 'Same-day delivery',
    shortDesc: 'Ergonomic silent dual-mode wireless mouse, padded water-resistant 14"/15.6" sleeve & aluminum riser stand.',
    specs: [
      'Adjustable 6-angle aluminum stand improves posture & bottom airflow',
      'Splash-proof charcoal sleeve with plush fleece lining & charger pocket',
      'USB-C rechargeable Bluetooth + 2.4 GHz ergonomic mouse',
    ],
    image: '/src/assets/images/laptop_accessories_kit_1797858631898.jpg',
    inStock: true,
    stockUpdatedAt: 'Initial stock',
  },
];

const SEED_RIDERS: RiderRecord[] = [
  {
    id: 'rdr-01',
    name: 'Shimla Unit 01',
    code: 'SF-RDR-01',
    phone: '7807001164',
    vehicle: 'EV Scooter · HP-03-C-4102',
    specialty: 'OLED Screens & Display Combos',
    zoneId: 'shimla-central',
    zoneName: 'Central Shimla (Zone A)',
    currentLandmark: 'Near Scandal Point, Mall Road',
    pinCode: '171001',
    lat: 31.1048,
    lng: 77.1734,
    status: 'En Route',
    etaMinutes: 12,
    activeJob: 'iPhone 14 Pro Screen Combo · Sanjauli',
    lastUpdated: 'Just now',
  },
  {
    id: 'rdr-02',
    name: 'Shimla Unit 02',
    code: 'SF-RDR-02',
    phone: '7807001164',
    vehicle: 'Service Bike · HP-03-B-8821',
    specialty: 'Batteries & Charging Ports',
    zoneId: 'shimla-central',
    zoneName: 'Central Shimla (Zone A)',
    currentLandmark: 'Sanjauli Chowk, Tunnel Road',
    pinCode: '171006',
    lat: 31.1072,
    lng: 77.1903,
    status: 'At Customer Doorstep',
    etaMinutes: 0,
    activeJob: 'Galaxy S23 Battery Swap · Sanjauli',
    lastUpdated: '1 min ago',
  },
  {
    id: 'rdr-03',
    name: 'Shimla Unit 03',
    code: 'SF-RDR-03',
    phone: '7807001164',
    vehicle: 'EV Scooter · HP-63-A-2910',
    specialty: 'OS Software Updates & Diagnostics',
    zoneId: 'shimla-inner',
    zoneName: 'Inner Shimla Hills (Zone B)',
    currentLandmark: 'New Shimla Sector 2 Market',
    pinCode: '171009',
    lat: 31.0782,
    lng: 77.1742,
    status: 'En Route',
    etaMinutes: 18,
    activeJob: 'Official OS Recovery · Kasumpti',
    lastUpdated: 'Just now',
  },
  {
    id: 'rdr-04',
    name: 'Shimla Unit 04',
    code: 'SF-RDR-04',
    phone: '7807001164',
    vehicle: 'Service Bike · HP-03-D-5504',
    specialty: 'Covers, 9H Glass & Camera Lenses',
    zoneId: 'shimla-inner',
    zoneName: 'Inner Shimla Hills (Zone B)',
    currentLandmark: 'HPU Campus Gate, Summer Hill',
    pinCode: '171005',
    lat: 31.1117,
    lng: 77.1419,
    status: 'Available at Hub',
    etaMinutes: 8,
    activeJob: 'Ready for Summer Hill & Totu dispatch',
    lastUpdated: '2 mins ago',
  },
  {
    id: 'rdr-05',
    name: 'Shimla Unit 05',
    code: 'SF-RDR-05',
    phone: '7807001164',
    vehicle: 'Hill Utility Van · HP-52-C-1940',
    specialty: 'All Parts & Kufri Express Drops',
    zoneId: 'shimla-outer',
    zoneName: 'Outer Shimla Suburbs (Zone C)',
    currentLandmark: 'Dhalli Bypass Junction',
    pinCode: '171012',
    lat: 31.1063,
    lng: 77.2116,
    status: 'En Route',
    etaMinutes: 24,
    activeJob: 'Tempered Glass + Armor Case · Mashobra Rd',
    lastUpdated: 'Just now',
  },
];

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

const CATEGORY_LABELS: Record<InventoryRecord['category'], string> = {
  screen: 'Phone Screen',
  combo: 'Display Combo',
  battery: 'Battery',
  repair: 'Phone Repairment',
  software: 'Software Update',
  accessory: 'Accessory',
  laptop_repair: 'Laptop Repair',
  laptop_software: 'Windows & Software',
  laptop_processor: 'Chips & Processors',
  laptop_storage: 'Hard Disk, SSD & RAM',
  laptop_accessory: 'Laptop Accessory',
};

const ACCESSORY_SUBCATEGORY_LABELS: Record<
  NonNullable<InventoryRecord['accessorySubcategory']>,
  string
> = {
  cover: 'Phone Cover',
  tempered_glass: 'Tempered Glass',
  charger: 'Charger & Cable',
  earbuds: 'Earbuds',
  earbud_case: 'Earbud Case',
};

function sanitizeAccessorySubcategory(
  raw: unknown
): InventoryRecord['accessorySubcategory'] | undefined {
  if (
    raw === 'cover' ||
    raw === 'tempered_glass' ||
    raw === 'charger' ||
    raw === 'earbuds' ||
    raw === 'earbud_case'
  ) {
    return raw;
  }
  return undefined;
}

function sanitizeImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (
    (trimmed.startsWith('/src/assets/images/') || trimmed.startsWith('/uploads/')) &&
    !trimmed.includes('..') &&
    !trimmed.includes('\\')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function detectImageExtension(buffer: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function formatNowShort(): string {
  return new Date().toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const DEFAULT_OWNER_LINK: OwnerLinkSettingsRecord = {
  ownerLabel: 'Criftix Owner',
  businessRole: 'Criftix · Authorized Owner',
  phone: '7807001164',
  whatsapp: '',
  email: '',
  externalUrl: '',
  note: 'Direct link to Criftix Owner for bulk spare parts, priority repairs & workshop partnerships.',
};

function sanitizeExternalHttpsUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeOwnerPhone(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const compact = raw.trim().replace(/[\s()-]/g, '');
  if (!compact) return '';
  return /^\+?[0-9]{7,15}$/.test(compact) ? compact : '';
}

function sanitizeOwnerEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 100);
  if (!trimmed) return '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) ? trimmed : '';
}

function normalizeOwnerLink(raw: unknown): OwnerLinkSettingsRecord {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_OWNER_LINK };
  }
  const obj = raw as Record<string, unknown>;
  const ownerLabel =
    typeof obj.ownerLabel === 'string' && obj.ownerLabel.trim()
      ? obj.ownerLabel.trim().slice(0, 60)
      : DEFAULT_OWNER_LINK.ownerLabel;
  const businessRole =
    typeof obj.businessRole === 'string' && obj.businessRole.trim()
      ? obj.businessRole.trim().slice(0, 80)
      : DEFAULT_OWNER_LINK.businessRole;
  const phone =
    typeof obj.phone === 'string' && !obj.phone.trim()
      ? ''
      : sanitizeOwnerPhone(obj.phone) || DEFAULT_OWNER_LINK.phone;
  const whatsapp = sanitizeOwnerPhone(obj.whatsapp);
  const email = sanitizeOwnerEmail(obj.email);
  const externalUrl = sanitizeExternalHttpsUrl(obj.externalUrl);
  const note =
    typeof obj.note === 'string'
      ? obj.note.trim().slice(0, 160)
      : DEFAULT_OWNER_LINK.note;

  return {
    ownerLabel,
    businessRole,
    phone,
    whatsapp,
    email,
    externalUrl,
    note,
  };
}

function loadStore(): StoreData {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreData = {
      inventory: SEED_INVENTORY,
      riders: SEED_RIDERS,
      orders: [],
      tickets: [],
      brandMedia: { brandPhotos: {}, modelPhotos: {} },
      ownerLink: { ...DEFAULT_OWNER_LINK },
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<StoreData>;
    const existingInv =
      Array.isArray(parsed.inventory) && parsed.inventory.length > 0
        ? parsed.inventory
        : [];
    let mergedChanged = existingInv.length === 0;
    const seedById = new Map(SEED_INVENTORY.map((s) => [s.id, s]));

    // Preserve owner-edited prices, stock flags, titles, turnaround, and uploaded photos
    const mergedInventory: InventoryRecord[] = existingInv.map((item) => {
      const seed = seedById.get(item.id);
      if (!seed) return item;

      let next = item;
      const needsSubcat = !item.accessorySubcategory && seed.accessorySubcategory;
      const missingBrands = seed.compatibleBrands.some(
        (b) => !Array.isArray(item.compatibleBrands) || !item.compatibleBrands.includes(b)
      );
      const missingModels = seed.compatibleModels.some(
        (m) => !Array.isArray(item.compatibleModels) || !item.compatibleModels.includes(m)
      );

      if (needsSubcat || missingBrands || missingModels) {
        mergedChanged = true;
        const normalizedBrands = (Array.isArray(item.compatibleBrands) ? item.compatibleBrands : []).map(
          (b) => (b === 'Xiaomi' ? 'Xiaomi & Redmi' : b)
        );
        next = {
          ...item,
          accessorySubcategory: item.accessorySubcategory ?? seed.accessorySubcategory,
          compatibleBrands: Array.from(new Set([...normalizedBrands, ...seed.compatibleBrands])),
          compatibleModels: Array.from(
            new Set([
              ...(Array.isArray(item.compatibleModels) ? item.compatibleModels : []),
              ...seed.compatibleModels,
            ])
          ),
        };
      }
      return next;
    });

    const existingIds = new Set(mergedInventory.map((i) => i.id));
    for (const seedItem of SEED_INVENTORY) {
      if (!existingIds.has(seedItem.id)) {
        mergedInventory.push(seedItem);
        mergedChanged = true;
      }
    }

    const legacyRiderNames = new Set([
      'Devender Verma',
      'Suresh Thakur',
      'Pankaj Negi',
      'Ankit Kashyap',
      'Harish Chauhan',
    ]);
    const seedRiderById = new Map(SEED_RIDERS.map((r) => [r.id, r]));
    const rawRiders =
      Array.isArray(parsed.riders) && parsed.riders.length > 0 ? parsed.riders : SEED_RIDERS;
    const normalizedRiders = rawRiders.map((rider) => {
      if (legacyRiderNames.has(rider.name)) {
        mergedChanged = true;
        const seedMatch = seedRiderById.get(rider.id);
        return {
          ...rider,
          name: seedMatch?.name ?? rider.code,
        };
      }
      return rider;
    });

    const rawMedia = parsed.brandMedia;
    const brandPhotos: Record<string, string> = {};
    const modelPhotos: Record<string, string> = {};
    if (rawMedia && typeof rawMedia === 'object') {
      if (rawMedia.brandPhotos && typeof rawMedia.brandPhotos === 'object') {
        for (const [key, val] of Object.entries(rawMedia.brandPhotos)) {
          const cleanUrl = sanitizeImageUrl(val);
          if (/^[a-z0-9_-]{2,32}$/i.test(key) && cleanUrl) {
            brandPhotos[key] = cleanUrl;
          }
        }
      }
      if (rawMedia.modelPhotos && typeof rawMedia.modelPhotos === 'object') {
        for (const [key, val] of Object.entries(rawMedia.modelPhotos)) {
          const cleanUrl = sanitizeImageUrl(val);
          if (key.trim().length > 0 && key.length <= 80 && cleanUrl) {
            modelPhotos[key] = cleanUrl;
          }
        }
      }
    }

    const envUpiId = (process.env.STORE_UPI_ID ?? '').trim();
    const rawPay = parsed.paymentSettings;
    const savedUpi =
      rawPay && typeof rawPay === 'object' && typeof rawPay.upiId === 'string'
        ? rawPay.upiId.trim()
        : '';
    const savedPayee =
      rawPay && typeof rawPay === 'object' && typeof rawPay.payeeName === 'string' && rawPay.payeeName.trim()
        ? rawPay.payeeName.trim().slice(0, 60)
        : 'ShimlaFix OnWheels';
    const paymentSettings: PaymentSettingsRecord = {
      upiId: savedUpi || envUpiId,
      payeeName: savedPayee,
    };

    const ownerLink = normalizeOwnerLink(parsed.ownerLink);

    const hydrated: StoreData = {
      inventory: mergedInventory.length > 0 ? mergedInventory : SEED_INVENTORY,
      riders: normalizedRiders,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      brandMedia: { brandPhotos, modelPhotos },
      paymentSettings,
      ownerLink,
    };
    if (mergedChanged) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(hydrated, null, 2), 'utf8');
    }
    return hydrated;
  } catch {
    return {
      inventory: SEED_INVENTORY,
      riders: SEED_RIDERS,
      orders: [],
      tickets: [],
      brandMedia: { brandPhotos: {}, modelPhotos: {} },
      paymentSettings: {
        upiId: (process.env.STORE_UPI_ID ?? '').trim(),
        payeeName: 'ShimlaFix OnWheels',
      },
      ownerLink: { ...DEFAULT_OWNER_LINK },
    };
  }
}

function saveStore(store: StoreData): void {
  ensureDataDir();
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function loadOwnerAuth(): OwnerAuthFile | null {
  if (!fs.existsSync(OWNER_AUTH_PATH)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(OWNER_AUTH_PATH, 'utf8')) as OwnerAuthFile;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function getEnvPasscode(): string {
  return (process.env.OWNER_PASSCODE ?? '').trim();
}

function verifyPasscode(candidate: string): boolean {
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const authRecord = loadOwnerAuth();
  if (!authRecord) return false;
  const derived = crypto.scryptSync(candidate, authRecord.salt, 64);
  const stored = Buffer.from(authRecord.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

// In-memory owner Bearer token store (12h TTL)
const activeSessions = new Map<string, { expiresAt: number }>();

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim() || null;
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const session = activeSessions.get(token);
  if (!session) return false;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

function requireOwnerAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  next();
}

function createSessionToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, { expiresAt: Date.now() + 12 * 60 * 60 * 1000 });
  return token;
}

let store = loadStore();

// Gently drift "En Route" riders along Shimla roads every 10 seconds for live tracking
const SHIMLA_ROUTE_OFFSETS = [
  { dLat: 0.0006, dLng: 0.0009 },
  { dLat: -0.0005, dLng: 0.0007 },
  { dLat: -0.0006, dLng: -0.0008 },
  { dLat: 0.0005, dLng: -0.0008 },
];
let driftStep = 0;

setInterval(() => {
  driftStep = (driftStep + 1) % SHIMLA_ROUTE_OFFSETS.length;
  const delta = SHIMLA_ROUTE_OFFSETS[driftStep];
  let changed = false;
  store.riders = store.riders.map((rider, idx) => {
    if (rider.status !== 'En Route') return rider;
    changed = true;
    const sign = idx % 2 === 0 ? 1 : -1;
    const nextLat = Number((rider.lat + delta.dLat * sign).toFixed(5));
    const nextLng = Number((rider.lng + delta.dLng * sign).toFixed(5));
    return {
      ...rider,
      lat: nextLat,
      lng: nextLng,
      lastUpdated: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  });
  if (changed) {
    saveStore(store);
  }
}, 10000);

async function startServer(): Promise<void> {
  const app = express();
  ensureDataDir();

  // Route-scoped higher limit for authenticated owner photo upload
  app.post(
    '/api/owner/upload-photo',
    express.json({ limit: '4mb' }),
    requireOwnerAuth,
    (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '';
      const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Please upload a valid PNG, JPEG, or WebP photo.' });
        return;
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > 2.5 * 1024 * 1024) {
        res.status(413).json({ error: 'Photo must be under 2.5 MB.' });
        return;
      }

      const detectedExt = detectImageExtension(buffer);
      if (!detectedExt) {
        res.status(400).json({ error: 'Uploaded file does not match a valid PNG, JPEG, or WebP image.' });
        return;
      }

      ensureDataDir();
      const filename = `${crypto.randomUUID()}.${detectedExt}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload path.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ imageUrl: `/uploads/${filename}` });
    }
  );

  // Serve uploaded inventory photos safely
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename ?? '');
    if (!/^[a-f0-9-]{8,64}\.(png|jpg|jpeg|webp)$/i.test(filename)) {
      res.status(400).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  app.use(express.json({ limit: '256kb' }));

  // Public Catalog
  app.get('/api/catalog', (_req: Request, res: Response) => {
    res.json({ items: store.inventory });
  });

  // Public Brand & Model Photos
  app.get('/api/brand-media', (_req: Request, res: Response) => {
    res.json(store.brandMedia ?? { brandPhotos: {}, modelPhotos: {} });
  });

  // Public Store Online UPI Payment Settings
  app.get('/api/payment-settings', (_req: Request, res: Response) => {
    const upiId =
      (store.paymentSettings?.upiId ?? '').trim() || (process.env.STORE_UPI_ID ?? '').trim();
    const payeeName =
      (store.paymentSettings?.payeeName ?? '').trim() || 'ShimlaFix OnWheels';
    res.json({ upiId, payeeName });
  });

  // Public Criftix Owner Link & Contact Settings
  app.get('/api/owner-link', (_req: Request, res: Response) => {
    res.json(normalizeOwnerLink(store.ownerLink));
  });

  // Public Rider Live Location Catalog
  app.get('/api/riders', (_req: Request, res: Response) => {
    res.json({ riders: store.riders });
  });

  // Public Orders List & Creation
  app.get('/api/orders', (_req: Request, res: Response) => {
    res.json({ orders: store.orders });
  });

  app.post('/api/orders', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const postalCode = typeof body.postalCode === 'string' ? body.postalCode.trim() : '';
    const zoneId = typeof body.zoneId === 'string' ? body.zoneId : 'shimla-central';
    const deliverySpeed = body.deliverySpeed === 'express' ? 'express' : 'standard';
    const paymentMethod: OrderRecord['paymentMethod'] =
      body.paymentMethod === 'upi_online'
        ? 'upi_online'
        : body.paymentMethod === 'card_arrival'
        ? 'card_arrival'
        : 'cod';
    const rawPaymentRef =
      typeof body.paymentRef === 'string' ? body.paymentRef.trim().replace(/\s+/g, '') : '';
    const timeSlot =
      typeof body.timeSlot === 'string' && body.timeSlot.trim()
        ? body.timeSlot.trim().slice(0, 80)
        : 'Same-day evening';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !phone || !address || !postalCode || rawItems.length === 0) {
      res.status(400).json({ error: 'Missing required customer or item details.' });
      return;
    }

    let verifiedPaymentRef: string | undefined;
    if (paymentMethod === 'upi_online') {
      if (!/^[A-Za-z0-9]{8,32}$/.test(rawPaymentRef)) {
        res.status(400).json({
          error: 'Please enter a valid 8–32 character UPI Transaction ID / UTR reference number.',
        });
        return;
      }
      verifiedPaymentRef = rawPaymentRef.toUpperCase();
    }

    const zone = SHIMLA_ZONES.find((z) => z.id === zoneId) ?? SHIMLA_ZONES[0];
    const verifiedItems: OrderRecord['items'] = [];

    for (const raw of rawItems) {
      if (!raw || typeof raw !== 'object') {
        res.status(400).json({ error: 'Invalid cart item payload.' });
        return;
      }
      const r = raw as Record<string, unknown>;
      const itemId = typeof r.itemId === 'string' ? r.itemId : '';
      const catalogEntry = store.inventory.find((i) => i.id === itemId);
      if (!catalogEntry) {
        res.status(400).json({ error: `Unknown catalog item: ${itemId}` });
        return;
      }
      if (!catalogEntry.inStock) {
        res.status(409).json({
          error: `${catalogEntry.title} is currently out of stock. Please remove it from your bag.`,
        });
        return;
      }
      const qty = typeof r.quantity === 'number' && Number.isInteger(r.quantity) && r.quantity > 0 && r.quantity <= 20
        ? r.quantity
        : 1;
      const requestedMode =
        r.fulfillmentMode === 'part_only' ||
        r.fulfillmentMode === 'doorstep_install' ||
        r.fulfillmentMode === 'doorstep_service'
          ? r.fulfillmentMode
          : 'doorstep_service';

      const installFee = requestedMode === 'doorstep_install' ? catalogEntry.installFee : 0;
      const selectedModel =
        typeof r.selectedModel === 'string' && r.selectedModel.trim()
          ? r.selectedModel.trim().slice(0, 60)
          : catalogEntry.compatibleModels[0];

      verifiedItems.push({
        cartKey: `${catalogEntry.id}::${selectedModel}::${requestedMode}`,
        itemId: catalogEntry.id,
        title: catalogEntry.title,
        sku: catalogEntry.sku,
        categoryLabel: catalogEntry.categoryLabel,
        selectedModel,
        fulfillmentMode: requestedMode,
        unitPrice: catalogEntry.price,
        installFee,
        quantity: qty,
        image: catalogEntry.image,
        illustrationType: catalogEntry.illustrationType,
      });
    }

    const subtotal = verifiedItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const installTotal = verifiedItems.reduce((s, i) => s + i.installFee * i.quantity, 0);
    const hasDoorstepTechnician = verifiedItems.some((i) => i.fulfillmentMode !== 'part_only');
    const baseCourier = deliverySpeed === 'express' ? zone.expressFee : zone.standardFee;
    const freeDeliveryApplied = deliverySpeed === 'standard' && subtotal >= zone.freePartsThreshold;
    const deliveryCharge =
      (freeDeliveryApplied ? 0 : baseCourier) +
      (hasDoorstepTechnician ? zone.technicianVisitFee : 0);
    const totalAmount = subtotal + installTotal + deliveryCharge;

    const assignedRider =
      store.riders.find((r) => r.zoneId === zone.id && r.status !== 'At Customer Doorstep') ??
      store.riders.find((r) => r.zoneId === zone.id) ??
      store.riders[0];

    const order: OrderRecord = {
      orderId: `SF-${Math.floor(1000 + Math.random() * 8999)}`,
      createdAt: new Date().toLocaleString('en-IN', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }),
      customerName: customerName.slice(0, 80),
      phone: phone.slice(0, 24),
      address: address.slice(0, 180),
      postalCode: postalCode.slice(0, 12),
      zoneId: zone.id,
      zoneName: zone.name,
      deliverySpeed,
      timeSlot: hasDoorstepTechnician
        ? timeSlot
        : deliverySpeed === 'express'
        ? zone.expressEta
        : zone.standardEta,
      paymentMethod,
      paymentStatus:
        paymentMethod === 'upi_online' ? 'Pending Verification' : 'Pay on Delivery',
      ...(verifiedPaymentRef ? { paymentRef: verifiedPaymentRef } : {}),
      items: verifiedItems,
      subtotal,
      installTotal,
      deliveryCharge,
      freeDeliveryApplied,
      totalAmount,
      status: hasDoorstepTechnician ? 'Technician Assigned' : 'Confirmed — Preparing Dispatch',
      assignedRiderId: assignedRider?.id,
      assignedRiderCode: assignedRider?.code,
      assignedRiderName: assignedRider?.name,
      liveNote: assignedRider
        ? `${assignedRider.name} assigned near ${assignedRider.currentLandmark}`
        : 'Queued for Shimla hub dispatch',
    };

    store.orders = [order, ...store.orders];
    saveStore(store);
    res.status(201).json({ order });
  });

  app.delete('/api/orders/:orderId', (req: Request, res: Response) => {
    const orderId = String(req.params.orderId ?? '');
    store.orders = store.orders.filter((o) => o.orderId !== orderId);
    saveStore(store);
    res.json({ ok: true });
  });

  // Helpdesk Customer Support (7807001164)
  app.get('/api/helpdesk', (_req: Request, res: Response) => {
    res.json({ tickets: store.tickets, supportPhone: '7807001164' });
  });

  app.post('/api/helpdesk', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const deviceModel = typeof body.deviceModel === 'string' ? body.deviceModel.trim() : '';
    const topic = typeof body.topic === 'string' ? body.topic.trim() : 'General Repair Support';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!customerName || !phone || !message) {
      res.status(400).json({ error: 'Name, mobile number, and issue details are required.' });
      return;
    }

    const ticket: SupportTicketRecord = {
      ticketId: `SF-SUP-${Math.floor(1000 + Math.random() * 8999)}`,
      createdAt: new Date().toLocaleString('en-IN', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }),
      customerName: customerName.slice(0, 80),
      phone: phone.slice(0, 24),
      deviceModel: deviceModel.slice(0, 60) || 'Unspecified phone',
      topic: topic.slice(0, 60),
      message: message.slice(0, 500),
      status: 'Open — Callback Queued',
    };

    store.tickets = [ticket, ...store.tickets];
    saveStore(store);
    res.status(201).json({ ticket });
  });

  // Owner Auth Routes (Secure First-Run Setup + Passcode Login + Bearer Token)
  app.get('/api/owner/status', (req: Request, res: Response) => {
    const usesEnvPasscode = getEnvPasscode().length > 0;
    const hasClaimedHash = loadOwnerAuth() !== null;
    const authenticated = isTokenValid(extractBearerToken(req));

    res.json({
      isConfigured: usesEnvPasscode || hasClaimedHash,
      usesEnvPasscode,
      authenticated,
    });
  });

  app.post('/api/owner/setup', (req: Request, res: Response) => {
    if (getEnvPasscode().length > 0 || loadOwnerAuth() !== null) {
      res.status(409).json({ error: 'Owner passcode is already configured. Please sign in.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 64) {
      res.status(400).json({ error: 'Owner passcode must be between 6 and 64 characters.' });
      return;
    }

    ensureDataDir();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
    const record: OwnerAuthFile = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    fs.writeFileSync(OWNER_AUTH_PATH, JSON.stringify(record, null, 2), 'utf8');

    const token = createSessionToken();
    res.status(201).json({ token });
  });

  app.post('/api/owner/login', (req: Request, res: Response) => {
    const usesEnvPasscode = getEnvPasscode().length > 0;
    const hasClaimedHash = loadOwnerAuth() !== null;
    if (!usesEnvPasscode && !hasClaimedHash) {
      res.status(412).json({ error: 'Owner passcode not set up yet.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode || !verifyPasscode(passcode)) {
      res.status(401).json({ error: 'Invalid owner passcode.' });
      return;
    }

    const token = createSessionToken();
    res.json({ token });
  });

  app.post('/api/owner/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      activeSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.post('/api/owner/change-password', requireOwnerAuth, (req: Request, res: Response) => {
    if (getEnvPasscode().length > 0) {
      res.status(409).json({
        error:
          'Owner passcode is managed by the OWNER_PASSCODE secret. Update or clear OWNER_PASSCODE in Settings -> Secrets to reset it.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const currentPasscode =
      typeof body.currentPasscode === 'string' ? body.currentPasscode.trim() : '';
    const newPasscode = typeof body.newPasscode === 'string' ? body.newPasscode.trim() : '';

    if (!currentPasscode || !verifyPasscode(currentPasscode)) {
      res.status(401).json({ error: 'Current owner passcode is incorrect.' });
      return;
    }
    if (newPasscode.length < 6 || newPasscode.length > 64) {
      res.status(400).json({ error: 'New owner passcode must be between 6 and 64 characters.' });
      return;
    }

    ensureDataDir();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(newPasscode, salt, 64).toString('hex');
    const record: OwnerAuthFile = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    fs.writeFileSync(OWNER_AUTH_PATH, JSON.stringify(record, null, 2), 'utf8');

    activeSessions.clear();
    const token = createSessionToken();
    res.json({ ok: true, token });
  });

  app.post('/api/owner/reset-claim', requireOwnerAuth, (_req: Request, res: Response) => {
    if (getEnvPasscode().length > 0) {
      res.status(409).json({
        error:
          'Owner passcode is managed by the OWNER_PASSCODE secret. Clear OWNER_PASSCODE in Settings -> Secrets to reset to first-run setup.',
      });
      return;
    }

    if (fs.existsSync(OWNER_AUTH_PATH)) {
      fs.unlinkSync(OWNER_AUTH_PATH);
    }
    activeSessions.clear();
    res.json({ ok: true });
  });

  // Protected Owner: Set or Clear Brand Cover Photo
  app.put('/api/owner/brand-media/brand', requireOwnerAuth, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const brandId = typeof body.brandId === 'string' ? body.brandId.trim().toLowerCase() : '';
    const allowedBrandIds = new Set([
      'apple',
      'samsung',
      'oneplus',
      'xiaomi',
      'vivo',
      'oppo',
      'realme',
      'google',
      'motorola',
      'nothing',
      'iqoo',
      'poco',
    ]);
    if (!allowedBrandIds.has(brandId)) {
      res.status(400).json({ error: 'Invalid phone brand ID.' });
      return;
    }

    const rawUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const currentMedia = store.brandMedia ?? { brandPhotos: {}, modelPhotos: {} };
    if (!rawUrl) {
      delete currentMedia.brandPhotos[brandId];
    } else {
      const safeUrl = sanitizeImageUrl(rawUrl);
      if (!safeUrl) {
        res.status(400).json({ error: 'Please upload a valid photo or pick a studio image.' });
        return;
      }
      currentMedia.brandPhotos[brandId] = safeUrl;
    }

    store.brandMedia = currentMedia;
    saveStore(store);
    res.json(store.brandMedia);
  });

  // Protected Owner: Set or Clear Individual Phone Model Photo
  app.put('/api/owner/brand-media/model', requireOwnerAuth, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const modelName = typeof body.modelName === 'string' ? body.modelName.trim().slice(0, 80) : '';
    if (!modelName || (!ALL_MODELS.includes(modelName) && !ALL_EARBUD_MODELS.includes(modelName))) {
      res.status(400).json({ error: 'Please choose a valid phone model.' });
      return;
    }

    const rawUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const currentMedia = store.brandMedia ?? { brandPhotos: {}, modelPhotos: {} };
    if (!rawUrl) {
      delete currentMedia.modelPhotos[modelName];
    } else {
      const safeUrl = sanitizeImageUrl(rawUrl);
      if (!safeUrl) {
        res.status(400).json({ error: 'Please upload a valid photo or pick a studio image.' });
        return;
      }
      currentMedia.modelPhotos[modelName] = safeUrl;
    }

    store.brandMedia = currentMedia;
    saveStore(store);
    res.json(store.brandMedia);
  });

  // Protected Owner: Set or Clear Photos for Multiple Phone Models at Once
  app.put('/api/owner/brand-media/models', requireOwnerAuth, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const rawModels = Array.isArray(body.modelNames) ? body.modelNames : [];
    const validSet = new Set([...ALL_MODELS, ...ALL_EARBUD_MODELS]);
    const uniqueModels = Array.from(
      new Set(
        rawModels
          .filter((m): m is string => typeof m === 'string')
          .map((m) => m.trim().slice(0, 80))
          .filter((m) => validSet.has(m))
      )
    ).slice(0, 60);

    if (uniqueModels.length === 0) {
      res.status(400).json({ error: 'Please select at least one valid phone model.' });
      return;
    }

    const rawUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const currentMedia = store.brandMedia ?? { brandPhotos: {}, modelPhotos: {} };
    if (!rawUrl) {
      for (const modelName of uniqueModels) {
        delete currentMedia.modelPhotos[modelName];
      }
    } else {
      const safeUrl = sanitizeImageUrl(rawUrl);
      if (!safeUrl) {
        res.status(400).json({
          error: 'Please upload a valid photo, paste an HTTPS image URL, or pick a studio image.',
        });
        return;
      }
      for (const modelName of uniqueModels) {
        currentMedia.modelPhotos[modelName] = safeUrl;
      }
    }

    store.brandMedia = currentMedia;
    saveStore(store);
    res.json({ ...store.brandMedia, updatedCount: uniqueModels.length });
  });

  // Protected Owner: Add New Inventory Item (with photo & stock status)
  app.post('/api/owner/inventory', requireOwnerAuth, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 100) : '';
    const category =
      body.category === 'screen' ||
      body.category === 'combo' ||
      body.category === 'battery' ||
      body.category === 'repair' ||
      body.category === 'software' ||
      body.category === 'accessory' ||
      body.category === 'laptop_repair' ||
      body.category === 'laptop_software' ||
      body.category === 'laptop_processor' ||
      body.category === 'laptop_storage' ||
      body.category === 'laptop_accessory'
        ? body.category
        : null;
    const price = typeof body.price === 'number' ? Math.round(body.price) : NaN;
    const installFee =
      typeof body.installFee === 'number' && Number.isFinite(body.installFee) && body.installFee >= 0
        ? Math.min(20000, Math.round(body.installFee))
        : 0;
    const inStock = typeof body.inStock === 'boolean' ? body.inStock : true;

    if (!title || !category || !Number.isFinite(price) || price < 50 || price > 150000) {
      res.status(400).json({
        error: 'Title, valid category, and price (₹50 – ₹1,50,000) are required.',
      });
      return;
    }

    const rawBrands = Array.isArray(body.compatibleBrands)
      ? body.compatibleBrands.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
      : [];
    const compatibleBrands = rawBrands.length > 0 ? rawBrands.slice(0, 16) : ALL_BRANDS;

    const accessorySubcategory =
      category === 'accessory'
        ? sanitizeAccessorySubcategory(body.accessorySubcategory) ?? 'cover'
        : undefined;

    const rawModels = Array.isArray(body.compatibleModels)
      ? body.compatibleModels.filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
      : [];
    const compatibleModels =
      rawModels.length > 0
        ? rawModels.slice(0, 260)
        : accessorySubcategory === 'earbud_case'
        ? ALL_EARBUD_MODELS
        : ALL_MODELS;

    const rawSpecs = Array.isArray(body.specs)
      ? body.specs.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).map((s) => s.trim().slice(0, 120))
      : [];

    const image = sanitizeImageUrl(body.image);
    const skuInput = typeof body.sku === 'string' ? body.sku.trim().toUpperCase().slice(0, 24) : '';
    const sku = skuInput || `SF-${category.slice(0, 3).toUpperCase()}-${Math.floor(600 + Math.random() * 399)}`;

    let barcode: string | undefined;
    if (body.barcode !== undefined && body.barcode !== null && body.barcode !== '') {
      const cleanedBarcode = sanitizeBarcode(body.barcode);
      if (cleanedBarcode === null) {
        res.status(400).json({
          error: 'Barcode must be 2–64 characters using letters, numbers, or - _ . /',
        });
        return;
      }
      if (cleanedBarcode) {
        const dup = store.inventory.find(
          (i) => i.barcode && i.barcode.toUpperCase() === cleanedBarcode
        );
        if (dup) {
          res.status(409).json({
            error: `Barcode ${cleanedBarcode} is already assigned to "${dup.title}" (${dup.sku}).`,
          });
          return;
        }
        barcode = cleanedBarcode;
      }
    }

    let stockQty: number | undefined;
    if (body.stockQty !== undefined && body.stockQty !== null && body.stockQty !== '') {
      const parsedQty = Number(body.stockQty);
      if (!Number.isInteger(parsedQty) || parsedQty < 0 || parsedQty > 99999) {
        res.status(400).json({ error: 'Stock quantity must be a whole number from 0 to 99,999.' });
        return;
      }
      stockQty = parsedQty;
    }
    const effectiveInStock = stockQty !== undefined ? stockQty > 0 : inStock;

    const supportsPartOnly =
      typeof body.supportsPartOnly === 'boolean'
        ? body.supportsPartOnly
        : category !== 'repair' && category !== 'software';
    const supportsDoorstepInstall =
      typeof body.supportsDoorstepInstall === 'boolean' ? body.supportsDoorstepInstall : true;

    const resolvedCategoryLabel =
      category === 'accessory' && accessorySubcategory
        ? ACCESSORY_SUBCATEGORY_LABELS[accessorySubcategory]
        : CATEGORY_LABELS[category];

    const newItem: InventoryRecord = {
      id: `item-${crypto.randomBytes(4).toString('hex')}`,
      sku,
      title,
      category,
      categoryLabel: resolvedCategoryLabel,
      ...(accessorySubcategory ? { accessorySubcategory } : {}),
      compatibleBrands,
      compatibleModels,
      price,
      installFee,
      supportsPartOnly,
      supportsDoorstepInstall,
      warranty:
        typeof body.warranty === 'string' && body.warranty.trim()
          ? body.warranty.trim().slice(0, 60)
          : '6-Month ShimlaFix Warranty',
      turnaround:
        typeof body.turnaround === 'string' && body.turnaround.trim()
          ? body.turnaround.trim().slice(0, 60)
          : 'Same-day Shimla doorstep',
      shortDesc:
        typeof body.shortDesc === 'string' && body.shortDesc.trim()
          ? body.shortDesc.trim().slice(0, 220)
          : `${resolvedCategoryLabel} supplied and supported across all Shimla zones.`,
      specs:
        rawSpecs.length > 0
          ? rawSpecs
          : ['Quality checked at Central Shimla hub prior to dispatch', 'Available for Shimla doorstep delivery'],
      image,
      inStock: effectiveInStock,
      ...(stockQty !== undefined ? { stockQty } : {}),
      ...(barcode ? { barcode } : {}),
      stockUpdatedAt: formatNowShort(),
    };

    store.inventory = [newItem, ...store.inventory];
    saveStore(store);
    res.status(201).json({ item: newItem, items: store.inventory });
  });

  // Protected Owner: Barcode / SKU Scan Lookup & Stock Update Route
  app.post('/api/owner/inventory/scan', requireOwnerAuth, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const cleanedCode = sanitizeBarcode(body.code);
    if (!cleanedCode) {
      res.status(400).json({
        error: 'Scan or enter a valid barcode or SKU (2–64 characters).',
      });
      return;
    }

    const mode =
      body.mode === 'lookup' ||
      body.mode === 'stock_in' ||
      body.mode === 'stock_out' ||
      body.mode === 'set_qty' ||
      body.mode === 'mark_in_stock' ||
      body.mode === 'mark_out_of_stock'
        ? body.mode
        : 'lookup';

    const index = store.inventory.findIndex(
      (i) =>
        (i.barcode && i.barcode.toUpperCase() === cleanedCode) ||
        i.sku.toUpperCase() === cleanedCode
    );

    if (index === -1) {
      res.json({
        matched: false,
        code: cleanedCode,
        items: store.inventory,
        actionSummary: `No product linked to barcode or SKU "${cleanedCode}".`,
      });
      return;
    }

    const current = store.inventory[index];
    if (mode === 'lookup') {
      res.json({
        matched: true,
        code: cleanedCode,
        item: current,
        items: store.inventory,
        actionSummary: `Found ${current.title} (${current.sku}).`,
      });
      return;
    }

    const rawQty = body.qty === undefined ? 1 : Number(body.qty);
    let nextQty = typeof current.stockQty === 'number' ? current.stockQty : current.inStock ? 1 : 0;
    let nextInStock = current.inStock;
    let actionSummary = '';

    if (mode === 'stock_in') {
      if (!Number.isInteger(rawQty) || rawQty < 1 || rawQty > 1000) {
        res.status(400).json({ error: 'Stock-in quantity must be a whole number between 1 and 1,000.' });
        return;
      }
      nextQty = Math.min(99999, nextQty + rawQty);
      nextInStock = true;
      actionSummary = `Added +${rawQty} to ${current.title} (now ${nextQty} in stock).`;
    } else if (mode === 'stock_out') {
      if (!Number.isInteger(rawQty) || rawQty < 1 || rawQty > 1000) {
        res.status(400).json({ error: 'Stock-out quantity must be a whole number between 1 and 1,000.' });
        return;
      }
      nextQty = Math.max(0, nextQty - rawQty);
      nextInStock = nextQty > 0;
      actionSummary =
        nextQty === 0
          ? `Removed -${rawQty} from ${current.title}. Now 0 left (marked Out of Stock).`
          : `Removed -${rawQty} from ${current.title} (now ${nextQty} in stock).`;
    } else if (mode === 'set_qty') {
      if (!Number.isInteger(rawQty) || rawQty < 0 || rawQty > 99999) {
        res.status(400).json({ error: 'Exact quantity must be a whole number between 0 and 99,999.' });
        return;
      }
      nextQty = rawQty;
      nextInStock = nextQty > 0;
      actionSummary =
        nextQty === 0
          ? `Set ${current.title} quantity to 0 (marked Out of Stock).`
          : `Set ${current.title} quantity to ${nextQty} (Available).`;
    } else if (mode === 'mark_in_stock') {
      nextInStock = true;
      if (nextQty === 0) nextQty = 1;
      actionSummary = `Marked ${current.title} as Available (In Stock).`;
    } else if (mode === 'mark_out_of_stock') {
      nextInStock = false;
      nextQty = 0;
      actionSummary = `Marked ${current.title} as Out of Stock.`;
    }

    const updated: InventoryRecord = {
      ...current,
      inStock: nextInStock,
      stockQty: nextQty,
      stockUpdatedAt: formatNowShort(),
    };

    store.inventory[index] = updated;
    saveStore(store);
    res.json({
      matched: true,
      code: cleanedCode,
      item: updated,
      items: store.inventory,
      actionSummary,
    });
  });

  // Protected Owner Inventory Modification Route (stock, price, turnaround, photo)
  app.patch('/api/owner/inventory/:id', requireOwnerAuth, (req: Request, res: Response) => {
    const id = String(req.params.id ?? '');
    const index = store.inventory.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Inventory item not found.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const current = store.inventory[index];

    let nextInStock = typeof body.inStock === 'boolean' ? body.inStock : current.inStock;
    let nextStockQty = current.stockQty;
    if (body.stockQty !== undefined) {
      if (body.stockQty === null || body.stockQty === '') {
        nextStockQty = undefined;
      } else {
        const parsedQty = Number(body.stockQty);
        if (!Number.isInteger(parsedQty) || parsedQty < 0 || parsedQty > 99999) {
          res.status(400).json({ error: 'Stock quantity must be a whole number between 0 and 99,999.' });
          return;
        }
        nextStockQty = parsedQty;
        if (typeof body.inStock !== 'boolean') {
          nextInStock = parsedQty > 0;
        }
      }
    }

    let nextBarcode = current.barcode;
    if (body.barcode !== undefined) {
      if (body.barcode === null || body.barcode === '') {
        nextBarcode = undefined;
      } else {
        const cleanedBarcode = sanitizeBarcode(body.barcode);
        if (cleanedBarcode === null) {
          res.status(400).json({
            error: 'Barcode must be 2–64 characters using letters, numbers, or - _ . /',
          });
          return;
        }
        if (!cleanedBarcode) {
          nextBarcode = undefined;
        } else {
          const dup = store.inventory.find(
            (i) => i.id !== id && i.barcode && i.barcode.toUpperCase() === cleanedBarcode
          );
          if (dup) {
            res.status(409).json({
              error: `Barcode ${cleanedBarcode} is already assigned to "${dup.title}" (${dup.sku}).`,
            });
            return;
          }
          nextBarcode = cleanedBarcode;
        }
      }
    }

    let nextPrice = current.price;
    if (body.price !== undefined) {
      if (
        typeof body.price !== 'number' ||
        !Number.isFinite(body.price) ||
        body.price < 50 ||
        body.price > 150000
      ) {
        res.status(400).json({ error: 'Price must be a valid amount between ₹50 and ₹1,50,000.' });
        return;
      }
      nextPrice = Math.round(body.price);
    }

    let nextTurnaround = current.turnaround;
    if (typeof body.turnaround === 'string' && body.turnaround.trim()) {
      nextTurnaround = body.turnaround.trim().slice(0, 60);
    }

    let nextTitle = current.title;
    if (typeof body.title === 'string' && body.title.trim()) {
      nextTitle = body.title.trim().slice(0, 100);
    }

    let nextImage = current.image;
    if (body.image === null || body.image === '') {
      nextImage = undefined;
    } else if (body.image !== undefined) {
      const sanitized = sanitizeImageUrl(body.image);
      if (!sanitized) {
        res.status(400).json({ error: 'Image must be an uploaded photo or valid HTTPS URL.' });
        return;
      }
      nextImage = sanitized;
    }

    let nextAccessorySubcategory = current.accessorySubcategory;
    let nextCategoryLabel = current.categoryLabel;
    if (body.accessorySubcategory !== undefined && current.category === 'accessory') {
      const sanitizedSub = sanitizeAccessorySubcategory(body.accessorySubcategory);
      if (sanitizedSub) {
        nextAccessorySubcategory = sanitizedSub;
        nextCategoryLabel = ACCESSORY_SUBCATEGORY_LABELS[sanitizedSub];
      }
    }

    const updated: InventoryRecord = {
      ...current,
      title: nextTitle,
      categoryLabel: nextCategoryLabel,
      ...(nextAccessorySubcategory ? { accessorySubcategory: nextAccessorySubcategory } : {}),
      inStock: nextInStock,
      stockQty: nextStockQty,
      barcode: nextBarcode,
      price: nextPrice,
      turnaround: nextTurnaround,
      image: nextImage,
      stockUpdatedAt: formatNowShort(),
    };
    if (nextStockQty === undefined) delete updated.stockQty;
    if (nextBarcode === undefined) delete updated.barcode;

    store.inventory[index] = updated;
    saveStore(store);
    res.json({ item: updated, items: store.inventory });
  });

  // Protected Owner Delete Inventory Item Route
  app.delete('/api/owner/inventory/:id', requireOwnerAuth, (req: Request, res: Response) => {
    const id = String(req.params.id ?? '');
    const exists = store.inventory.some((i) => i.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Inventory item not found.' });
      return;
    }
    store.inventory = store.inventory.filter((i) => i.id !== id);
    saveStore(store);
    res.json({ items: store.inventory });
  });

  // Protected Owner Rider Dispatch & Live Customer Update Route
  app.patch('/api/owner/riders/:id', requireOwnerAuth, (req: Request, res: Response) => {
    const id = String(req.params.id ?? '');
    const index = store.riders.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Rider not found.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const current = store.riders[index];

    const validStatus =
      body.status === 'En Route' ||
      body.status === 'At Customer Doorstep' ||
      body.status === 'Available at Hub'
        ? body.status
        : current.status;

    const nextLat =
      typeof body.lat === 'number' && Number.isFinite(body.lat) && body.lat >= 30.8 && body.lat <= 31.4
        ? Number(body.lat.toFixed(5))
        : current.lat;
    const nextLng =
      typeof body.lng === 'number' && Number.isFinite(body.lng) && body.lng >= 76.8 && body.lng <= 77.6
        ? Number(body.lng.toFixed(5))
        : current.lng;
    const nextLandmark =
      typeof body.currentLandmark === 'string' && body.currentLandmark.trim()
        ? body.currentLandmark.trim().slice(0, 100)
        : current.currentLandmark;
    const nextZoneId =
      typeof body.zoneId === 'string' && SHIMLA_ZONES.some((z) => z.id === body.zoneId)
        ? body.zoneId
        : current.zoneId;
    const nextZoneName =
      SHIMLA_ZONES.find((z) => z.id === nextZoneId)?.name ?? current.zoneName;
    const nextPinCode =
      typeof body.pinCode === 'string' && body.pinCode.trim()
        ? body.pinCode.trim().slice(0, 10)
        : current.pinCode;
    const nextEta =
      typeof body.etaMinutes === 'number' &&
      Number.isInteger(body.etaMinutes) &&
      body.etaMinutes >= 0 &&
      body.etaMinutes <= 180
        ? body.etaMinutes
        : current.etaMinutes;
    const nextJob =
      typeof body.activeJob === 'string' && body.activeJob.trim()
        ? body.activeJob.trim().slice(0, 100)
        : current.activeJob;
    const nextNote =
      typeof body.liveUpdateNote === 'string'
        ? body.liveUpdateNote.trim().slice(0, 160)
        : current.liveUpdateNote;

    const updated: RiderRecord = {
      ...current,
      status: validStatus,
      zoneId: nextZoneId,
      zoneName: nextZoneName,
      pinCode: nextPinCode,
      lat: nextLat,
      lng: nextLng,
      currentLandmark: nextLandmark,
      etaMinutes: nextEta,
      activeJob: nextJob,
      liveUpdateNote: nextNote,
      lastUpdated: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    store.riders[index] = updated;

    // Sync live note / status onto active customer orders assigned to this rider
    store.orders = store.orders.map((order) => {
      if (order.assignedRiderId !== updated.id || order.status === 'Delivered & Completed') {
        return order;
      }
      const nextOrderStatus =
        updated.status === 'At Customer Doorstep'
          ? 'At Customer Doorstep'
          : updated.status === 'En Route'
          ? 'Out for Delivery'
          : order.status;
      return {
        ...order,
        status: nextOrderStatus,
        liveNote:
          updated.liveUpdateNote ||
          `${updated.name} is ${updated.status.toLowerCase()} near ${updated.currentLandmark}${
            updated.etaMinutes > 0 ? ` (${updated.etaMinutes} min ETA)` : ''
          }`,
      };
    });

    saveStore(store);
    res.json({ rider: updated, riders: store.riders, orders: store.orders });
  });

  // Protected Owner Order Status & Rider Assignment Route
  app.patch('/api/owner/orders/:orderId', requireOwnerAuth, (req: Request, res: Response) => {
    const orderId = String(req.params.orderId ?? '');
    const index = store.orders.findIndex((o) => o.orderId === orderId);
    if (index === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const current = store.orders[index];
    const validStatuses: OrderRecord['status'][] = [
      'Confirmed — Preparing Dispatch',
      'Technician Assigned',
      'Out for Delivery',
      'At Customer Doorstep',
      'Delivered & Completed',
    ];
    const nextStatus =
      typeof body.status === 'string' && validStatuses.includes(body.status as OrderRecord['status'])
        ? (body.status as OrderRecord['status'])
        : current.status;

    let assignedRider = store.riders.find((r) => r.id === current.assignedRiderId);
    if (typeof body.assignedRiderId === 'string') {
      const candidate = store.riders.find((r) => r.id === body.assignedRiderId);
      if (candidate) assignedRider = candidate;
    }

    const nextLiveNote =
      typeof body.liveNote === 'string' && body.liveNote.trim()
        ? body.liveNote.trim().slice(0, 160)
        : current.liveNote;

    const validPaymentStatuses: NonNullable<OrderRecord['paymentStatus']>[] = [
      'Pay on Delivery',
      'Pending Verification',
      'Verified Paid',
    ];
    const nextPaymentStatus =
      typeof body.paymentStatus === 'string' &&
      validPaymentStatuses.includes(body.paymentStatus as NonNullable<OrderRecord['paymentStatus']>)
        ? (body.paymentStatus as NonNullable<OrderRecord['paymentStatus']>)
        : current.paymentStatus;

    store.orders[index] = {
      ...current,
      status: nextStatus,
      assignedRiderId: assignedRider?.id,
      assignedRiderCode: assignedRider?.code,
      assignedRiderName: assignedRider?.name,
      liveNote: nextLiveNote,
      paymentStatus: nextPaymentStatus,
    };

    saveStore(store);
    res.json({ order: store.orders[index], orders: store.orders });
  });

  // Protected Owner: Save Store Online UPI Payment Settings
  app.put('/api/owner/payment-settings', requireOwnerAuth, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const upiId = typeof body.upiId === 'string' ? body.upiId.trim() : '';
    const payeeName =
      typeof body.payeeName === 'string' && body.payeeName.trim()
        ? body.payeeName.trim().slice(0, 60)
        : 'ShimlaFix OnWheels';

    if (upiId && !/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/.test(upiId)) {
      res.status(400).json({ error: 'Please enter a valid UPI ID (example: shopname@okaxis).' });
      return;
    }

    store.paymentSettings = { upiId, payeeName };
    saveStore(store);
    res.json(store.paymentSettings);
  });

  // Protected Owner: Update Criftix Owner Link & Contact Details
  app.put('/api/owner/link-settings', requireOwnerAuth, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const ownerLabel =
      typeof body.ownerLabel === 'string' && body.ownerLabel.trim()
        ? body.ownerLabel.trim().slice(0, 60)
        : 'Criftix Owner';
    const businessRole =
      typeof body.businessRole === 'string' && body.businessRole.trim()
        ? body.businessRole.trim().slice(0, 80)
        : DEFAULT_OWNER_LINK.businessRole;

    const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const cleanPhone = sanitizeOwnerPhone(rawPhone);
    if (rawPhone && !cleanPhone) {
      res.status(400).json({ error: 'Please enter a valid phone number (7–15 digits).' });
      return;
    }

    const rawWhatsapp = typeof body.whatsapp === 'string' ? body.whatsapp.trim() : '';
    const cleanWhatsapp = sanitizeOwnerPhone(rawWhatsapp);
    if (rawWhatsapp && !cleanWhatsapp) {
      res.status(400).json({ error: 'Please enter a valid WhatsApp number (7–15 digits).' });
      return;
    }

    const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const cleanEmail = sanitizeOwnerEmail(rawEmail);
    if (rawEmail && !cleanEmail) {
      res.status(400).json({ error: 'Please enter a valid owner email address.' });
      return;
    }

    const rawExternalUrl = typeof body.externalUrl === 'string' ? body.externalUrl.trim() : '';
    const cleanExternalUrl = sanitizeExternalHttpsUrl(rawExternalUrl);
    if (rawExternalUrl && !cleanExternalUrl) {
      res.status(400).json({
        error: 'Criftix external portal link must be a valid https:// URL.',
      });
      return;
    }

    const note =
      typeof body.note === 'string'
        ? body.note.trim().slice(0, 160)
        : DEFAULT_OWNER_LINK.note;

    store.ownerLink = {
      ownerLabel,
      businessRole,
      phone: cleanPhone,
      whatsapp: cleanWhatsapp,
      email: cleanEmail,
      externalUrl: cleanExternalUrl,
      note,
    };
    saveStore(store);
    res.json({ ownerLink: store.ownerLink });
  });

  // Protected Owner Ticket Status Update Route
  app.patch('/api/owner/tickets/:ticketId', requireOwnerAuth, (req: Request, res: Response) => {
    const ticketId = String(req.params.ticketId ?? '');
    const index = store.tickets.findIndex((t) => t.ticketId === ticketId);
    if (index === -1) {
      res.status(404).json({ error: 'Support ticket not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const status = body.status === 'Resolved' ? 'Resolved' : 'Open — Callback Queued';
    store.tickets[index] = { ...store.tickets[index], status };
    saveStore(store);
    res.json({ ticket: store.tickets[index], tickets: store.tickets });
  });

  const escapeXml = (value: string): string =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const getPublicBaseUrl = (req: Request): string => {
    const envUrl = (process.env.APP_URL || '').trim();
    if (envUrl) {
      try {
        const parsed = new URL(envUrl);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return parsed.origin;
        }
      } catch {
        // Fall through to validated request host
      }
    }
    const rawHost = String(req.get('host') || 'localhost:3000').trim();
    const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : 'localhost:3000';
    const proto = req.protocol === 'https' ? 'https' : 'http';
    return `${proto}://${safeHost}`;
  };

  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = getPublicBaseUrl(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        `Sitemap: ${baseUrl}/sitemap.xml`,
        '',
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = getPublicBaseUrl(req);
    const routes = [
      { path: '/', priority: '1.0', changefreq: 'daily' },
      { path: '/?view=brands', priority: '0.9', changefreq: 'weekly' },
      { path: '/?view=laptops', priority: '0.9', changefreq: 'weekly' },
      { path: '/?view=accessories', priority: '0.8', changefreq: 'weekly' },
      { path: '/?view=riders', priority: '0.6', changefreq: 'daily' },
      { path: '/?view=helpdesk', priority: '0.7', changefreq: 'monthly' },
    ];
    const urlEntries = routes
      .map(
        (r) =>
          `  <url>\n    <loc>${escapeXml(`${baseUrl}${r.path}`)}</loc>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
      )
      .join('\n');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`
    );
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // In proxied HTTPS dev previews, Vite 8's /@vite/client still attempts a
    // WebSocket connection to port 24678 unless transport.connect is disabled.
    // Transform and patch the client module while preserving all exports
    // (updateStyle, removeStyle, createHotContext, injectQuery, ErrorOverlay).
    app.get('/@vite/client', async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in proxied dev environment */',
          )
          .replace(
            'setupForwardConsoleHandler(transport, forwardConsole);',
            '/* Forward console disabled without HMR WebSocket */',
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;',
          )
          .replace(
            'else throw new SendBeforeConnectError("invoke was called before connect");',
            'else return;',
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShimlaFix server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
