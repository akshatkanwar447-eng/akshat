const PHOTO_FOLDABLE = '/src/assets/images/phone_foldable_series_1797671032210.jpg';
const PHOTO_SAMSUNG_ULTRA = '/src/assets/images/phone_samsung_showcase_1797666623120.jpg';
const PHOTO_SAMSUNG_A = '/src/assets/images/phone_samsung_a_series_1797671033814.jpg';
const PHOTO_ONEPLUS_FLAGSHIP = '/src/assets/images/phone_oneplus_showcase_1797666624612.jpg';
const PHOTO_ONEPLUS_NORD = '/src/assets/images/phone_oneplus_nord_series_1797671032234.jpg';
const PHOTO_XIAOMI_FLAGSHIP = '/src/assets/images/phone_xiaomi_showcase_1797666624322.jpg';
const PHOTO_REDMI_NOTE = '/src/assets/images/phone_xiaomi_redmi_note_1797671035482.jpg';
const PHOTO_VIVO_ZEISS = '/src/assets/images/phone_vivo_zeiss_series_1797954329242.jpg';
const PHOTO_VIVO_PORTRAIT = '/src/assets/images/phone_vivo_oppo_showcase_1797666623292.jpg';
const PHOTO_OPPO_RENO = '/src/assets/images/phone_oppo_reno_series_1797954327506.jpg';
const PHOTO_REALME_GT = '/src/assets/images/phone_realme_gt_series_1797954330949.jpg';
const PHOTO_PIXEL_VISOR = '/src/assets/images/phone_pixel_visor_series_1797954334126.jpg';
const PHOTO_MOTO_EDGE = '/src/assets/images/phone_motorola_edge_vegan_1797671034075.jpg';
const PHOTO_NOTHING = '/src/assets/images/phone_nothing_transparent_1797671035156.jpg';
const PHOTO_IQOO_SERIES = '/src/assets/images/phone_iqoo_performance_series_1797954333943.jpg';
const PHOTO_POCO_SERIES = '/src/assets/images/phone_poco_series_studio_1797954331599.jpg';

export const DEFAULT_PHONE_BRAND_PHOTOS: Record<string, string> = {
  apple: '/src/assets/images/phone_apple_showcase_1797666624438.jpg',
  samsung: PHOTO_SAMSUNG_ULTRA,
  oneplus: PHOTO_ONEPLUS_FLAGSHIP,
  xiaomi: PHOTO_XIAOMI_FLAGSHIP,
  vivo: PHOTO_VIVO_ZEISS,
  oppo: PHOTO_OPPO_RENO,
  realme: PHOTO_REALME_GT,
  google: PHOTO_PIXEL_VISOR,
  motorola: PHOTO_MOTO_EDGE,
  nothing: PHOTO_NOTHING,
  iqoo: PHOTO_IQOO_SERIES,
  poco: PHOTO_POCO_SERIES,
};

export const DEFAULT_APPLE_MODEL_PHOTOS: Record<string, string> = {
  'iPhone 16 Pro Max': '/src/assets/images/iphone_16_pro_series_1797666813388.jpg',
  'iPhone 16 Pro': '/src/assets/images/iphone_16_pro_series_1797666813388.jpg',
  'iPhone 16 Plus': '/src/assets/images/iphone_16_base_series_1797666812329.jpg',
  'iPhone 16': '/src/assets/images/iphone_16_ultramarine_1797693728837.jpg',
  'iPhone 15 Pro Max': '/src/assets/images/phone_apple_showcase_1797666624438.jpg',
  'iPhone 15 Pro': '/src/assets/images/phone_apple_showcase_1797666624438.jpg',
  'iPhone 15 Plus': '/src/assets/images/iphone_15_14_13_dual_1797666813011.jpg',
  'iPhone 15': '/src/assets/images/iphone_15_14_13_dual_1797666813011.jpg',
  'iPhone 14 Pro Max': '/src/assets/images/iphone_14_13_pro_series_1797666814336.jpg',
  'iPhone 14 Pro': '/src/assets/images/iphone_14_13_pro_series_1797666814336.jpg',
  'iPhone 14 Plus': '/src/assets/images/iphone_15_14_13_dual_1797666813011.jpg',
  'iPhone 14': '/src/assets/images/iphone_15_14_13_dual_1797666813011.jpg',
  'iPhone 13 Pro Max': '/src/assets/images/iphone_14_13_pro_series_1797666814336.jpg',
  'iPhone 13 Pro': '/src/assets/images/iphone_14_13_pro_series_1797666814336.jpg',
  'iPhone 13 Mini': '/src/assets/images/iphone_15_14_13_dual_1797666813011.jpg',
  'iPhone 13': '/src/assets/images/iphone_15_14_13_dual_1797666813011.jpg',
  'iPhone 12 Pro Max': '/src/assets/images/iphone_14_13_pro_series_1797666814336.jpg',
  'iPhone 12 Pro': '/src/assets/images/iphone_14_13_pro_series_1797666814336.jpg',
  'iPhone 12': '/src/assets/images/iphone_12_flat_series_1797666814496.jpg',
  'iPhone 11 Pro Max': '/src/assets/images/iphone_11_xr_se_classic_1797666814338.jpg',
  'iPhone 11': '/src/assets/images/iphone_11_xr_se_classic_1797666814338.jpg',
  'iPhone XR': '/src/assets/images/iphone_11_xr_se_classic_1797666814338.jpg',
  'iPhone SE (3rd Gen)': '/src/assets/images/iphone_11_xr_se_classic_1797666814338.jpg',
  'iPhone SE (2nd Gen)': '/src/assets/images/iphone_11_xr_se_classic_1797666814338.jpg',
};

export function resolveDefaultModelPhoto(brandId: string, modelName: string): string {
  const m = modelName.toLowerCase();

  if (brandId === 'apple') {
    return DEFAULT_APPLE_MODEL_PHOTOS[modelName] ?? DEFAULT_PHONE_BRAND_PHOTOS.apple;
  }

  // Foldables & Flips across Samsung, Oppo, Google, Motorola
  if (m.includes('fold') || m.includes('flip') || m.includes('razr')) {
    return PHOTO_FOLDABLE;
  }

  if (brandId === 'samsung') {
    if (m.includes('ultra') || m.includes('s25') || m.includes('s24') || m.includes('s23')) {
      if (m.includes('fe')) return PHOTO_SAMSUNG_A;
      return PHOTO_SAMSUNG_ULTRA;
    }
    return PHOTO_SAMSUNG_A;
  }

  if (brandId === 'oneplus') {
    if (
      m.includes('nord') ||
      m.includes('13r') ||
      m.includes('12r') ||
      m.includes('11r') ||
      m.includes('10r') ||
      m.includes('10t') ||
      m.includes('9r') ||
      m.includes('8t')
    ) {
      return PHOTO_ONEPLUS_NORD;
    }
    return PHOTO_ONEPLUS_FLAGSHIP;
  }

  if (brandId === 'xiaomi') {
    if (m.startsWith('redmi')) {
      return PHOTO_REDMI_NOTE;
    }
    return PHOTO_XIAOMI_FLAGSHIP;
  }

  if (brandId === 'vivo') {
    if (m.startsWith('vivo v') || m.startsWith('vivo y')) {
      return PHOTO_VIVO_PORTRAIT;
    }
    return PHOTO_VIVO_ZEISS;
  }

  if (brandId === 'oppo') {
    return PHOTO_OPPO_RENO;
  }

  if (brandId === 'realme') {
    return PHOTO_REALME_GT;
  }

  if (brandId === 'google') {
    return PHOTO_PIXEL_VISOR;
  }

  if (brandId === 'motorola') {
    return PHOTO_MOTO_EDGE;
  }

  if (brandId === 'nothing') {
    return PHOTO_NOTHING;
  }

  if (brandId === 'iqoo') {
    return PHOTO_IQOO_SERIES;
  }

  if (brandId === 'poco') {
    return PHOTO_POCO_SERIES;
  }

  return DEFAULT_PHONE_BRAND_PHOTOS[brandId] ?? PHOTO_SAMSUNG_A;
}

export const STUDIO_PHONE_PRESETS = [
  { label: 'iPhone 16 Ultramarine', url: '/src/assets/images/iphone_16_ultramarine_1797693728837.jpg' },
  { label: 'Apple Titanium Pro', url: '/src/assets/images/phone_apple_showcase_1797666624438.jpg' },
  { label: 'Samsung S Ultra', url: PHOTO_SAMSUNG_ULTRA },
  { label: 'Samsung A / M / F Series', url: PHOTO_SAMSUNG_A },
  { label: 'Fold & Flip Series', url: PHOTO_FOLDABLE },
  { label: 'OnePlus Flagship', url: PHOTO_ONEPLUS_FLAGSHIP },
  { label: 'OnePlus Nord / R Series', url: PHOTO_ONEPLUS_NORD },
  { label: 'Xiaomi Flagship', url: PHOTO_XIAOMI_FLAGSHIP },
  { label: 'Redmi Note Series', url: PHOTO_REDMI_NOTE },
  { label: 'Vivo X / T Sapphire', url: PHOTO_VIVO_ZEISS },
  { label: 'Vivo V / Y Portrait', url: PHOTO_VIVO_PORTRAIT },
  { label: 'Oppo Reno / F / A Pearl', url: PHOTO_OPPO_RENO },
  { label: 'Realme GT / Pro / Narzo', url: PHOTO_REALME_GT },
  { label: 'Google Pixel Visor', url: PHOTO_PIXEL_VISOR },
  { label: 'Motorola Edge / G', url: PHOTO_MOTO_EDGE },
  { label: 'Nothing Glyph', url: PHOTO_NOTHING },
  { label: 'iQOO Motorsport Series', url: PHOTO_IQOO_SERIES },
  { label: 'Poco Amber Visor', url: PHOTO_POCO_SERIES },
];
