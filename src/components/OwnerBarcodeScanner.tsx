import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Link2,
  Minus,
  Package,
  Plus,
  ScanBarcode,
  Search,
  Volume2,
  VolumeX,
  AlertCircle,
} from 'lucide-react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { formatINR } from '../data/catalog';
import type { CatalogItem } from '../types/store';

export type ScanMode =
  | 'stock_in'
  | 'stock_out'
  | 'set_qty'
  | 'lookup'
  | 'mark_in_stock'
  | 'mark_out_of_stock';

interface ScanHistoryEntry {
  id: string;
  time: string;
  code: string;
  summary: string;
  status: 'updated' | 'found' | 'unmatched' | 'error';
  itemTitle?: string;
}

interface OwnerBarcodeScannerProps {
  items: CatalogItem[];
  ownerToken: string;
  onTokenInvalid: () => void;
  onItemsUpdated: (items: CatalogItem[]) => void;
  onCreateNewWithBarcode: (barcode: string) => void;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.CODABAR,
  Html5QrcodeSupportedFormats.QR_CODE,
];

const MODE_OPTIONS: Array<{ id: ScanMode; label: string; hint: string }> = [
  { id: 'stock_in', label: 'Stock In (+)', hint: 'Add received units to inventory' },
  { id: 'stock_out', label: 'Stock Out (-)', hint: 'Subtract sold or used units' },
  { id: 'set_qty', label: 'Set Exact Qty', hint: 'Overwrite current stock count' },
  { id: 'lookup', label: 'Lookup Only', hint: 'Check product & stock without changing' },
  { id: 'mark_in_stock', label: 'Mark Available', hint: 'Set item Available (In Stock)' },
  { id: 'mark_out_of_stock', label: 'Mark Out of Stock', hint: 'Set qty to 0 and hide from checkout' },
];

function playScanBeep(kind: 'success' | 'warn') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'success' ? 'sine' : 'triangle';
    osc.frequency.value = kind === 'success' ? 1040 : 320;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    const duration = kind === 'success' ? 0.09 : 0.18;
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.stop(ctx.currentTime + duration);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 300);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function OwnerBarcodeScanner({
  items,
  ownerToken,
  onTokenInvalid,
  onItemsUpdated,
  onCreateNewWithBarcode,
  onFeedback,
  onError,
}: OwnerBarcodeScannerProps) {
  const [scanMode, setScanMode] = useState<ScanMode>('stock_in');
  const [batchQty, setBatchQty] = useState(1);
  const [codeInput, setCodeInput] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const [lastMatchedItem, setLastMatchedItem] = useState<CatalogItem | null>(null);
  const [lastSummary, setLastSummary] = useState('');
  const [unmatchedCode, setUnmatchedCode] = useState<string | null>(null);
  const [linkFilter, setLinkFilter] = useState('');
  const [linkTargetId, setLinkTargetId] = useState('');
  const [linkingBusy, setLinkingBusy] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [history, setHistory] = useState<ScanHistoryEntry[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanRef = useRef<{ code: string; ts: number }>({ code: '', ts: 0 });
  const modeRef = useRef<ScanMode>(scanMode);
  const qtyRef = useRef<number>(batchQty);
  const soundRef = useRef<boolean>(soundEnabled);
  const busyRef = useRef<boolean>(isProcessing);

  useEffect(() => {
    modeRef.current = scanMode;
  }, [scanMode]);
  useEffect(() => {
    qtyRef.current = batchQty;
  }, [batchQty]);
  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    busyRef.current = isProcessing;
  }, [isProcessing]);

  // Keep matched card in sync if items refresh from table edits
  useEffect(() => {
    if (!lastMatchedItem) return;
    const latest = items.find((i) => i.id === lastMatchedItem.id);
    if (latest) {
      setLastMatchedItem(latest);
    }
  }, [items, lastMatchedItem]);

  const appendHistory = useCallback((entry: Omit<ScanHistoryEntry, 'id' | 'time'>) => {
    const time = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setHistory((prev) =>
      [{ ...entry, id: `${Date.now()}-${Math.random()}`, time }, ...prev].slice(0, 12)
    );
  }, []);

  const executeScan = useCallback(
    async (rawCode: string, overrideMode?: ScanMode, overrideQty?: number) => {
      const cleaned = rawCode.trim().toUpperCase();
      if (!cleaned) return;
      if (busyRef.current) return;

      const activeMode = overrideMode ?? modeRef.current;
      const activeQty = overrideQty ?? qtyRef.current;

      setIsProcessing(true);
      onError('');
      try {
        const res = await fetch('/api/owner/inventory/scan', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ownerToken}`,
          },
          body: JSON.stringify({
            code: cleaned,
            mode: activeMode,
            qty: activeQty,
          }),
        });

        if (res.status === 401) {
          onTokenInvalid();
          return;
        }

        const data = (await res.json()) as {
          matched?: boolean;
          code?: string;
          item?: CatalogItem;
          items?: CatalogItem[];
          actionSummary?: string;
          error?: string;
        };

        if (!res.ok) {
          const msg = data.error ?? 'Failed to process barcode scan.';
          onError(msg);
          setLastSummary(msg);
          if (soundRef.current) playScanBeep('warn');
          appendHistory({ code: cleaned, summary: msg, status: 'error' });
          return;
        }

        if (Array.isArray(data.items)) {
          onItemsUpdated(data.items);
        }

        if (!data.matched || !data.item) {
          const msg = data.actionSummary ?? `No product linked to "${cleaned}".`;
          setLastMatchedItem(null);
          setUnmatchedCode(data.code ?? cleaned);
          setLastSummary(msg);
          if (soundRef.current) playScanBeep('warn');
          appendHistory({ code: data.code ?? cleaned, summary: msg, status: 'unmatched' });
          return;
        }

        const msg = data.actionSummary ?? `Scanned ${data.item.title}.`;
        setUnmatchedCode(null);
        setLastMatchedItem(data.item);
        setLastSummary(msg);
        if (activeMode !== 'lookup') {
          onFeedback(msg);
        }
        if (soundRef.current) playScanBeep('success');
        appendHistory({
          code: data.code ?? cleaned,
          summary: msg,
          status: activeMode === 'lookup' ? 'found' : 'updated',
          itemTitle: data.item.title,
        });
      } catch {
        const msg = 'Network error while processing barcode scan.';
        onError(msg);
        if (soundRef.current) playScanBeep('warn');
        appendHistory({ code: cleaned, summary: msg, status: 'error' });
      } finally {
        setIsProcessing(false);
        setCodeInput('');
        if (inputRef.current && !cameraActive) {
          inputRef.current.focus();
        }
      }
    },
    [appendHistory, cameraActive, onError, onFeedback, onItemsUpdated, onTokenInvalid, ownerToken]
  );

  // Stop camera helper
  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
        instance.clear();
      } catch {
        // Ignore cleanup errors
      }
    }
    setCameraActive(false);
    setCameraStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    if (cameraActive || cameraStarting) return;
    setCameraError('');
    setCameraStarting(true);
    try {
      const scanner = new Html5Qrcode('shimlafix-barcode-reader', {
        formatsToSupport: SUPPORTED_FORMATS,
        verbose: false,
      });
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 260, height: 150 },
          aspectRatio: 1.777,
        },
        (decodedText) => {
          const code = decodedText.trim().toUpperCase();
          const now = Date.now();
          if (lastScanRef.current.code === code && now - lastScanRef.current.ts < 1800) {
            return;
          }
          lastScanRef.current = { code, ts: now };
          void executeScan(code);
        },
        () => {
          // Ignore frame decode misses
        }
      );

      setCameraActive(true);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Could not start camera. Allow camera access or use a handheld USB/Bluetooth scanner.';
      setCameraError(message);
      await stopCamera();
    } finally {
      setCameraStarting(false);
    }
  };

  // Global keyboard-wedge listener for handheld USB/Bluetooth scanners
  // Only triggers when rapid keystrokes (<65ms gap) end with Enter outside text inputs
  useEffect(() => {
    let buffer = '';
    let lastKeyTime = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      const now = Date.now();
      if (now - lastKeyTime > 80) {
        buffer = '';
      }
      lastKeyTime = now;

      if (e.key === 'Enter') {
        if (buffer.length >= 2) {
          const scanned = buffer;
          buffer = '';
          e.preventDefault();
          void executeScan(scanned);
        } else {
          buffer = '';
        }
        return;
      }

      if (e.key.length === 1 && /^[A-Za-z0-9._\-/]$/.test(e.key)) {
        buffer += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [executeScan]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    void executeScan(codeInput);
  };

  const handleBindBarcodeToExisting = async () => {
    if (!unmatchedCode || !linkTargetId || linkingBusy) return;
    setLinkingBusy(true);
    onError('');
    try {
      const res = await fetch(`/api/owner/inventory/${encodeURIComponent(linkTargetId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          barcode: unmatchedCode,
        }),
      });
      if (res.status === 401) {
        onTokenInvalid();
        return;
      }
      const data = (await res.json()) as {
        item?: CatalogItem;
        items?: CatalogItem[];
        error?: string;
      };
      if (!res.ok || !data.item) {
        onError(data.error ?? 'Could not link barcode to product.');
        return;
      }
      if (Array.isArray(data.items)) {
        onItemsUpdated(data.items);
      }
      const msg = `Linked barcode ${unmatchedCode} to ${data.item.title}.`;
      setLastMatchedItem(data.item);
      setUnmatchedCode(null);
      setLinkTargetId('');
      setLinkFilter('');
      setLastSummary(msg);
      onFeedback(msg);
      if (soundRef.current) playScanBeep('success');
      appendHistory({
        code: unmatchedCode,
        summary: msg,
        status: 'updated',
        itemTitle: data.item.title,
      });
    } finally {
      setLinkingBusy(false);
    }
  };

  const filteredLinkItems = items.filter((item) => {
    const q = linkFilter.trim().toLowerCase();
    if (!q) return true;
    return `${item.title} ${item.sku} ${item.barcode ?? ''} ${item.categoryLabel}`
      .toLowerCase()
      .includes(q);
  });

  const activeModeMeta = MODE_OPTIONS.find((m) => m.id === scanMode) ?? MODE_OPTIONS[0];

  return (
    <div className="space-y-6">
      {/* Scanner Controls Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Mode, Handheld Input & Camera */}
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700">
                <ScanBarcode className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Barcode Inventory Scanner
                </h2>
                <p className="text-xs text-slate-500">
                  Use a USB/Bluetooth handheld scanner, your phone/laptop camera, or enter a SKU
                  manually to update stock instantly.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Mute scan beep' : 'Enable scan beep'}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{soundEnabled ? 'Beep On' : 'Muted'}</span>
            </button>
          </div>

          {/* Scan Action Mode */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">Action on Scan</span>
              <span className="text-[11px] text-slate-500">{activeModeMeta.hint}</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScanMode(opt.id)}
                  className={`h-9 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                    scanMode === opt.id
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity Selector for Stock In / Stock Out / Set Exact */}
          {(scanMode === 'stock_in' || scanMode === 'stock_out' || scanMode === 'set_qty') && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <span className="text-xs font-medium text-slate-700">
                {scanMode === 'set_qty' ? 'Exact Quantity to Set' : 'Units per Scan'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                  <button
                    type="button"
                    aria-label="Decrease scan quantity"
                    onClick={() =>
                      setBatchQty((prev) => Math.max(scanMode === 'set_qty' ? 0 : 1, prev - 1))
                    }
                    className="flex h-8 w-8 items-center justify-center text-slate-600 hover:text-slate-900"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="number"
                    min={scanMode === 'set_qty' ? 0 : 1}
                    max={scanMode === 'set_qty' ? 99999 : 1000}
                    aria-label="Scan quantity"
                    value={batchQty}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      const min = scanMode === 'set_qty' ? 0 : 1;
                      const max = scanMode === 'set_qty' ? 99999 : 1000;
                      setBatchQty(Number.isFinite(val) ? Math.min(max, Math.max(min, val)) : min);
                    }}
                    className="h-8 w-14 border-x border-slate-200 text-center font-mono text-xs font-semibold tabular-nums text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase scan quantity"
                    onClick={() =>
                      setBatchQty((prev) => Math.min(scanMode === 'set_qty' ? 99999 : 1000, prev + 1))
                    }
                    className="flex h-8 w-8 items-center justify-center text-slate-600 hover:text-slate-900"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {[1, 5, 10, 25].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBatchQty(preset)}
                    className={`h-8 rounded-md border px-2 font-mono text-xs font-medium ${
                      batchQty === preset
                        ? 'border-teal-700 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Handheld / Manual Barcode Input */}
          <form onSubmit={handleManualSubmit} className="space-y-2">
            <label htmlFor="owner-barcode-input" className="block text-xs font-medium text-slate-700">
              Scan with Handheld Scanner or Type Barcode / SKU
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                ref={inputRef}
                id="owner-barcode-input"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Focus here & scan, e.g. 8901234567890 or SF-SCR-120"
                autoComplete="off"
                autoFocus
                className="h-11 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 font-mono text-sm uppercase text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              <button
                type="submit"
                disabled={isProcessing || !codeInput.trim()}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                <ScanBarcode className="h-4 w-4" />
                <span>{isProcessing ? 'Updating...' : 'Apply Scan'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              USB/Bluetooth scanners work automatically even when this input is unfocused — just
              pull the trigger.
            </p>
          </form>

          {/* Live Camera Scanner Box */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700">Live Camera Scanner</span>
              {cameraActive ? (
                <button
                  type="button"
                  onClick={() => void stopCamera()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <CameraOff className="h-4 w-4" />
                  <span>Stop Camera</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={cameraStarting}
                  onClick={() => void startCamera()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  <Camera className="h-4 w-4" />
                  <span>{cameraStarting ? 'Starting Camera...' : 'Start Camera Scanner'}</span>
                </button>
              )}
            </div>

            {cameraError && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>{cameraError}</span>
              </div>
            )}

            <div
              className={`overflow-hidden rounded-xl border border-slate-200 bg-slate-950 ${
                cameraActive || cameraStarting ? 'block' : 'hidden'
              }`}
            >
              <div id="shimlafix-barcode-reader" className="w-full" />
              <div className="bg-slate-900 px-3 py-2 text-center text-[11px] text-slate-300">
                Align barcode inside the frame (EAN-13, UPC, Code-128, Code-39, QR supported)
              </div>
            </div>
          </div>
        </div>

        {/* Right: Matched Item Card / Unmatched Linker / Scan History */}
        <div className="space-y-4 lg:col-span-5">
          {/* Active Result Card */}
          {lastMatchedItem ? (
            <div className="rounded-xl border border-emerald-200 bg-white p-5 space-y-4">
              <div className="flex items-start gap-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <span>{lastSummary}</span>
              </div>

              <div className="flex items-start gap-3.5 border-t border-slate-100 pt-3">
                <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  {lastMatchedItem.image ? (
                    <img
                      src={lastMatchedItem.image}
                      alt={lastMatchedItem.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Package className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="font-mono font-semibold text-slate-700">
                      {lastMatchedItem.sku}
                    </span>
                    {lastMatchedItem.barcode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-teal-800">
                          Barcode: {lastMatchedItem.barcode}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">
                    {lastMatchedItem.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatINR(lastMatchedItem.price)}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                        lastMatchedItem.inStock
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-amber-200 bg-amber-50 text-amber-900'
                      }`}
                    >
                      {lastMatchedItem.inStock ? 'Available' : 'Out of Stock'}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      Qty:{' '}
                      {typeof lastMatchedItem.stockQty === 'number'
                        ? lastMatchedItem.stockQty
                        : lastMatchedItem.inStock
                        ? '1+'
                        : '0'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() =>
                    void executeScan(lastMatchedItem.barcode || lastMatchedItem.sku, 'stock_in', 1)
                  }
                  className="h-9 rounded-lg border border-emerald-300 bg-emerald-50 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50"
                >
                  +1 Unit
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() =>
                    void executeScan(lastMatchedItem.barcode || lastMatchedItem.sku, 'stock_out', 1)
                  }
                  className="h-9 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                >
                  -1 Unit
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() =>
                    void executeScan(
                      lastMatchedItem.barcode || lastMatchedItem.sku,
                      'mark_in_stock',
                      1
                    )
                  }
                  className="h-9 rounded-lg border border-teal-200 bg-teal-50 text-xs font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-50"
                >
                  Available
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() =>
                    void executeScan(
                      lastMatchedItem.barcode || lastMatchedItem.sku,
                      'mark_out_of_stock',
                      0
                    )
                  }
                  className="h-9 rounded-lg border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                >
                  Out of Stock
                </button>
              </div>
            </div>
          ) : unmatchedCode ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-5 space-y-4">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div className="text-xs">
                  <div className="font-semibold text-slate-900">
                    Unrecognized Barcode: <span className="font-mono">{unmatchedCode}</span>
                  </div>
                  <p className="mt-0.5 text-slate-600">
                    Link this barcode to an existing product or create a new inventory item with it.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-amber-200/70 pt-3">
                <label className="block text-xs font-medium text-slate-700">
                  Link to Existing Inventory Item
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={linkFilter}
                    onChange={(e) => setLinkFilter(e.target.value)}
                    placeholder="Filter products..."
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900"
                  />
                </div>
                <select
                  value={linkTargetId}
                  onChange={(e) => setLinkTargetId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                >
                  <option value="">Select product to bind barcode...</option>
                  {filteredLinkItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title} ({item.sku})
                      {item.barcode ? ` · [Barcode: ${item.barcode}]` : ''}
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!linkTargetId || linkingBusy}
                    onClick={() => void handleBindBarcodeToExisting()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span>{linkingBusy ? 'Linking...' : 'Link Barcode'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCreateNewWithBarcode(unmatchedCode)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-teal-700 bg-white px-3.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add New Product</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
              <ScanBarcode className="h-8 w-8 text-slate-400" />
              <div className="mt-3 text-sm font-semibold text-slate-800">Ready to scan</div>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Scan any product barcode or SKU (like <span className="font-mono">SF-SCR-120</span>)
                to instantly view details or adjust stock count.
              </p>
            </div>
          )}

          {/* Recent Scan History */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-xs font-semibold text-slate-900">
                Recent Scans ({history.length})
              </h3>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
                >
                  Clear Log
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                No scans recorded in this session yet.
              </p>
            ) : (
              <ul className="mt-2 max-h-60 divide-y divide-slate-100 overflow-y-auto">
                {history.map((entry) => (
                  <li key={entry.id} className="flex items-start justify-between gap-2 py-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-slate-800">{entry.code}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            entry.status === 'updated'
                              ? 'bg-emerald-50 text-emerald-800'
                              : entry.status === 'found'
                              ? 'bg-teal-50 text-teal-800'
                              : entry.status === 'unmatched'
                              ? 'bg-amber-50 text-amber-900'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {entry.status === 'updated'
                            ? 'Updated'
                            : entry.status === 'found'
                            ? 'Lookup'
                            : entry.status === 'unmatched'
                            ? 'Unlinked'
                            : 'Error'}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-slate-600">
                        {entry.summary}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">
                      {entry.time}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
