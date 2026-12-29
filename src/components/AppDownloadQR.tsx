import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Globe,
  Phone,
  QrCode,
  Share,
  Share2,
  Smartphone,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { HELPDESK_PHONE } from '../data/catalog';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function getWebsiteUrl(): string {
  if (typeof window === 'undefined') return 'https://criftix.in/';
  return `${window.location.origin}/`;
}

export function downloadQRPoster(
  sourceCanvas: HTMLCanvasElement | null,
  websiteUrl: string,
  filename = 'criftix-website-qr.png'
): boolean {
  if (!sourceCanvas || typeof document === 'undefined') return false;
  try {
    const poster = document.createElement('canvas');
    poster.width = 720;
    poster.height = 940;
    const ctx = poster.getContext('2d');
    if (!ctx) return false;

    // White card background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, poster.width, poster.height);

    // Subtle outer border
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, poster.width - 4, poster.height - 4);

    // Top teal brand bar
    ctx.fillStyle = '#0D726C';
    ctx.fillRect(0, 0, poster.width, 16);

    // Brand heading
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 54px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Criftix', poster.width / 2, 108);

    // Subtitle
    ctx.fillStyle = '#0D726C';
    ctx.font = '600 22px "DM Sans", system-ui, -apple-system, sans-serif';
    ctx.fillText('Doorstep Phone & Laptop Repair · Shimla', poster.width / 2, 148);

    // QR frame
    const qrFrameSize = 440;
    const qrFrameX = (poster.width - qrFrameSize) / 2;
    const qrFrameY = 194;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(qrFrameX, qrFrameY, qrFrameSize, qrFrameSize);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(qrFrameX, qrFrameY, qrFrameSize, qrFrameSize);

    // Draw QR code centered with quiet zone
    const qrDrawSize = 384;
    const qrX = (poster.width - qrDrawSize) / 2;
    const qrY = qrFrameY + (qrFrameSize - qrDrawSize) / 2;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sourceCanvas, qrX, qrY, qrDrawSize, qrDrawSize);

    // Call to action text
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 30px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.fillText('Scan to Visit Our Website', poster.width / 2, 698);

    ctx.fillStyle = '#475569';
    ctx.font = '400 20px "DM Sans", system-ui, -apple-system, sans-serif';
    ctx.fillText('Point your phone camera at this code to open', poster.width / 2, 740);
    ctx.fillText('the Criftix website in your browser.', poster.width / 2, 768);

    // Short readable URL
    ctx.fillStyle = '#0D726C';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    const shortUrl = websiteUrl.length > 52 ? `${websiteUrl.slice(0, 49)}...` : websiteUrl;
    ctx.fillText(shortUrl, poster.width / 2, 826);

    // Footer helpline
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(100, 858, poster.width - 200, 1);
    ctx.fillStyle = '#334155';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(`Helpdesk: ${HELPDESK_PHONE}`, poster.width / 2, 898);

    const dataUrl = poster.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}

export function AppDownloadQR() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [showInstallSteps, setShowInstallSteps] = useState(false);

  const websiteUrl = getWebsiteUrl();
  const canShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleInstallApp = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowInstallSteps(true);
      return;
    }
    setShowInstallSteps((prev) => !prev);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(websiteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDownloadPoster = () => {
    const ok = downloadQRPoster(qrCanvasRef.current, websiteUrl);
    if (ok) {
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2000);
    }
  };

  const handleShare = async () => {
    if (canShare) {
      try {
        await navigator.share({
          title: 'Criftix – Doorstep Phone & Laptop Repair in Shimla',
          text: 'Book doorstep phone & laptop repairs, parts, and accessories across Shimla on the Criftix website.',
          url: websiteUrl,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    await handleCopy();
  };

  return (
    <section
      id="visit-website-qr"
      className="mx-auto max-w-[1280px] px-6 pb-14"
    >
      <div className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left: Info & Actions */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700">
              <QrCode className="h-3.5 w-3.5" />
              <span>Website &amp; Installable App · Works on Every Phone</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 md:text-3xl text-balance">
              Scan to visit the Criftix website or download the app
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
              Share this QR code on your shop counter, repair receipts, flyers, or WhatsApp.
              Customers can browse instantly in any browser or save Criftix to their phone home
              screen like an app.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Globe className="h-3.5 w-3.5 text-teal-700" />
                  <span>Open on Any Device</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Full phone &amp; laptop catalogs work directly in Chrome, Safari, Edge, and
                  desktop browsers.
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Phone className="h-3.5 w-3.5 text-teal-700" />
                  <span>Direct Shimla Helpdesk</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Open daily 8:30 AM – 9:00 PM IST. Call{' '}
                  <a
                    href={`tel:${HELPDESK_PHONE}`}
                    className="font-mono font-semibold text-teal-700 hover:underline"
                  >
                    {HELPDESK_PHONE}
                  </a>{' '}
                  for urgent doorstep bookings.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => void handleInstallApp()}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
                >
                  <Smartphone className="h-4 w-4" />
                  <span>{isInstallable ? 'Download App' : 'Download / Install App'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadPoster}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {downloaded ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span>QR Poster Saved</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>Download QR Poster (PNG)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-teal-700" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-slate-500" />
                    <span>Copy Website Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-teal-700/30 bg-teal-50 px-4 text-xs font-semibold text-teal-900 transition-colors hover:border-teal-700 hover:bg-teal-100 whitespace-nowrap shrink-0"
              >
                <Share2 className="h-4 w-4 text-teal-700" />
                <span>Share</span>
              </button>
            </div>

            {showInstallSteps && (
              <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 sm:grid-cols-2">
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                    <Smartphone className="h-3.5 w-3.5 text-teal-700" />
                    <span>Android (Chrome)</span>
                  </div>
                  <p className="mt-0.5">
                    Tap the <strong>⋮ menu</strong> → <strong>Install app</strong> or{' '}
                    <strong>Add to Home screen</strong>.
                  </p>
                </div>
                <div className={isIOS ? 'order-first sm:order-none' : ''}>
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                    <Share className="h-3.5 w-3.5 text-teal-700" />
                    <span>iPhone / iPad (Safari)</span>
                  </div>
                  <p className="mt-0.5">
                    Tap <strong>Share</strong> → <strong>Add to Home Screen</strong> →{' '}
                    <strong>Add</strong>.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right: Crisp Scannable QR Code Card */}
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-5 text-center">
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <QRCodeCanvas
                  ref={qrCanvasRef}
                  value={websiteUrl}
                  size={188}
                  level="H"
                  bgColor="#FFFFFF"
                  fgColor="#0F172A"
                  marginSize={1}
                />
              </div>
              <div className="mt-3 font-display text-sm font-bold text-slate-900">
                Scan to Open Website
              </div>
              <div className="mt-0.5 max-w-[240px] truncate font-mono text-[11px] text-slate-500">
                {websiteUrl}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
