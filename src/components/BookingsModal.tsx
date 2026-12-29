import { useEffect } from 'react';
import { CalendarClock, MapPin, Navigation, PackageCheck, Trash2, X } from 'lucide-react';
import { formatINR } from '../data/catalog';
import type { BookingOrder, RiderLocation } from '../types/store';

interface BookingsModalProps {
  isOpen: boolean;
  orders: BookingOrder[];
  riders: RiderLocation[];
  onClose: () => void;
  onDeleteOrder: (orderId: string) => void;
  onTrackRider: (riderId: string) => void;
}

export function BookingsModal({
  isOpen,
  orders,
  riders,
  onClose,
  onDeleteOrder,
  onTrackRider,
}: BookingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookings-modal-title"
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="bookings-modal-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              My Shimla Doorstep Bookings &amp; Live Updates
            </h2>
            <p className="text-xs text-slate-500">
              Live status and assigned Criftix rider tracking for your doorstep orders.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bookings modal"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
                <PackageCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
                No doorstep bookings yet
              </h3>
              <p className="mt-1.5 max-w-sm text-sm text-slate-500">
                Add a phone screen, combo, battery, repair service, or cover to your bag and confirm
                delivery to see your live Shimla rider tracking here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const liveRider =
                  riders.find((r) => r.id === order.assignedRiderId) ??
                  riders.find((r) => r.zoneId === order.zoneId);

                return (
                  <div
                    key={order.orderId}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-900">
                            {order.orderId}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{order.createdAt}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-teal-700">{order.status}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {order.address}, {order.postalCode} ({order.zoneName})
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                            {order.timeSlot}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-mono text-base font-semibold tabular-nums text-slate-900">
                          {formatINR(order.totalAmount)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {order.deliveryCharge === 0
                            ? 'Free delivery'
                            : `Includes ${formatINR(order.deliveryCharge)} delivery`}
                        </div>
                      </div>
                    </div>

                    {liveRider && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2.5 text-xs">
                        <div>
                          <div className="font-medium text-slate-900">
                            Rider: {liveRider.name} ({liveRider.code}) ·{' '}
                            <span className="text-teal-700">{liveRider.status}</span>
                          </div>
                          <div className="mt-0.5 text-slate-600">
                            Near {liveRider.currentLandmark}
                            {liveRider.etaMinutes > 0
                              ? ` · ETA ${liveRider.etaMinutes} min`
                              : ''}
                            {(liveRider.liveUpdateNote || order.liveNote) &&
                              ` — ${liveRider.liveUpdateNote || order.liveNote}`}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onTrackRider(liveRider.id);
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                        >
                          <Navigation className="h-3 w-3" />
                          <span>Track Rider Live</span>
                        </button>
                      </div>
                    )}

                    <div className="mt-3 space-y-1.5">
                      {order.items.map((item) => (
                        <div
                          key={item.cartKey}
                          className="flex items-center justify-between text-xs text-slate-700"
                        >
                          <span>
                            {item.quantity}x {item.title} ({item.selectedModel})
                          </span>
                          <span className="font-mono tabular-nums text-slate-900">
                            {formatINR((item.unitPrice + item.installFee) * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                      <span>
                        {order.customerName} · {order.phone} ·{' '}
                        {order.paymentMethod === 'upi_online'
                          ? `Online UPI${order.paymentStatus ? ` (${order.paymentStatus})` : ''}${
                              order.paymentRef ? ` · Ref ${order.paymentRef}` : ''
                            }`
                          : order.paymentMethod === 'cod'
                          ? 'Cash on Delivery'
                          : 'UPI / Card on Arrival'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteOrder(order.orderId)}
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
