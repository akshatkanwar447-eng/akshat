import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Google Maps Platform quota & auth failure listener (registered before render)
(window as unknown as Record<string, unknown>).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origError = console.error;
console.error = (...args: unknown[]) => {
  origError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

const OFFLINE_IMAGE_ASSETS = [
  '/logo-mark.png',
  '/pwa-192x192.png',
  '/src/assets/images/hero_doorstep_repair_1796654656952.jpg',
  '/src/assets/images/part_oled_screen_combo_1796654658843.jpg',
  '/src/assets/images/part_phone_battery_1796654657633.jpg',
  '/src/assets/images/service_software_repair_1796654657507.jpg',
  '/src/assets/images/accessory_cover_glass_1796654657390.jpg',
  '/src/assets/images/accessory_fast_charger_1797645973362.jpg',
  '/src/assets/images/accessory_wireless_earbuds_1797645973714.jpg',
  '/src/assets/images/accessory_earbud_case_1797645974623.jpg',
  '/src/assets/images/phone_apple_showcase_1797666624438.jpg',
  '/src/assets/images/phone_samsung_showcase_1797666623120.jpg',
  '/src/assets/images/phone_oneplus_showcase_1797666624612.jpg',
  '/src/assets/images/phone_xiaomi_showcase_1797666624322.jpg',
  '/src/assets/images/phone_vivo_oppo_showcase_1797666623292.jpg',
  '/src/assets/images/phone_pixel_nothing_showcase_1797666625131.jpg',
  '/src/assets/images/iphone_16_pro_series_1797666813388.jpg',
  '/src/assets/images/iphone_16_base_series_1797666812329.jpg',
  '/src/assets/images/iphone_16_ultramarine_1797693728837.jpg',
  '/src/assets/images/iphone_15_14_13_dual_1797666813011.jpg',
  '/src/assets/images/iphone_14_13_pro_series_1797666814336.jpg',
  '/src/assets/images/iphone_12_flat_series_1797666814496.jpg',
  '/src/assets/images/iphone_11_xr_se_classic_1797666814338.jpg',
  '/src/assets/images/phone_foldable_series_1797671032210.jpg',
  '/src/assets/images/phone_samsung_a_series_1797671033814.jpg',
  '/src/assets/images/phone_oneplus_nord_series_1797671032234.jpg',
  '/src/assets/images/phone_xiaomi_redmi_note_1797671035482.jpg',
  '/src/assets/images/phone_nothing_transparent_1797671035156.jpg',
  '/src/assets/images/phone_motorola_edge_vegan_1797671034075.jpg',
  '/src/assets/images/phone_vivo_zeiss_series_1797954329242.jpg',
  '/src/assets/images/phone_oppo_reno_series_1797954327506.jpg',
  '/src/assets/images/phone_realme_gt_series_1797954330949.jpg',
  '/src/assets/images/phone_pixel_visor_series_1797954334126.jpg',
  '/src/assets/images/phone_iqoo_performance_series_1797954333943.jpg',
  '/src/assets/images/phone_poco_series_studio_1797954331599.jpg',
];

async function prewarmOfflineImages() {
  if (!('caches' in window) || !navigator.onLine) return;
  try {
    const cache = await caches.open('shimlafix-images-cache');
    await Promise.allSettled(
      OFFLINE_IMAGE_ASSETS.map(async (url) => {
        const existing = await cache.match(url);
        if (!existing) {
          await cache.add(url);
        }
      })
    );
  } catch {
    // Skip silently if Cache Storage is unavailable
  }
}

if (import.meta.env.DEV) {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => Promise.all(registrations.map((reg) => reg.unregister())))
      .catch(() => {
        // Ignore cleanup errors
      });
  }
} else {
  try {
    registerSW({
      immediate: true,
      onOfflineReady() {
        window.dispatchEvent(new CustomEvent('pwa-offline-ready'));
      },
    });
  } catch {
    // Service worker registration skipped if unsupported in this environment
  }
}

if (typeof window !== 'undefined' && !import.meta.env.DEV) {
  window.setTimeout(() => {
    void prewarmOfflineImages();
  }, 1500);
}

createRoot(document.getElementById('root')!).render(<App />);
