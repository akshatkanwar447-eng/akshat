import { useEffect, useState } from 'react';
import { CheckCircle2, WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [showReadyToast, setShowReadyToast] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleOfflineReady = () => {
      setShowReadyToast(true);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setShowReadyToast(false), 4000);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('pwa-offline-ready', handleOfflineReady);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('pwa-offline-ready', handleOfflineReady);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  if (!isOnline) {
    return (
      <div
        role="status"
        className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 shadow-lg"
      >
        <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700" />
        <span>Offline mode — browsing saved catalog</span>
      </div>
    );
  }

  if (showReadyToast) {
    return (
      <div
        role="status"
        className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 shadow-lg"
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700" />
        <span>Ready to use offline</span>
      </div>
    );
  }

  return null;
}
