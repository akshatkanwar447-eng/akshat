import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  Minus,
  Plus,
  QrCode,
  Smartphone,
  Trash2,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  DELIVERY_ZONES,
  TIME_SLOTS,
  calculateDeliveryQuote,
  formatINR,
  resolveZoneByPostalCode,
} from '../data/catalog';
import type {
  BookingOrder,
  CartItem,
  CatalogItem,
  DeliverySpeed,
  DeliveryZone,
  PaymentMethod,
  PaymentSettings,
} from '../types/store';

export interface CheckoutOrderPayload {
  customerName: string;
  phone: string;
  address: string;
  postalCode: string;
  zoneId: string;
  deliverySpeed: DeliverySpeed;
  timeSlot: string;
  paymentMethod: PaymentMethod;
  paymentRef?: string;
  items: CartItem[];
}

interface CheckoutDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  catalogItems: CatalogItem[];
  postalCode: string;
  activeZone: DeliveryZone;
  deliverySpeed: DeliverySpeed;
  paymentSettings: PaymentSettings;
  onPostalCodeChange: (postal: string) => void;
  onZoneChange: (zoneId: string) => void;
  onSpeedChange: (speed: DeliverySpeed) => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onConfirmOrder: (payload: CheckoutOrderPayload) => Promise<{ order?: BookingOrder; error?: string }>;
  onClose: () => void;
  onOpenBookings: () => void;
}

export function CheckoutDrawer({
  isOpen,
  items,
  catalogItems,
  postalCode,
  activeZone,
  deliverySpeed,
  paymentSettings,
  onPostalCodeChange,
  onZoneChange,
  onSpeedChange,
  onUpdateQty,
  onRemoveItem,
  onConfirmOrder,
  onClose,
  onOpenBookings,
}: CheckoutDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [paymentRef, setPaymentRef] = useState('');
  const [upiCopied, setUpiCopied] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<BookingOrder | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (items.length > 0 && confirmedOrder) {
      setConfirmedOrder(null);
    }
  }, [items.length, confirmedOrder]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const installTotal = items.reduce((sum, i) => sum + i.installFee * i.quantity, 0);
  const hasDoorstepTechnician = items.some((i) => i.fulfillmentMode !== 'part_only');
  const outOfStockBagItems = items.filter((cartItem) => {
    const live = catalogItems.find((c) => c.id === cartItem.itemId);
    return live ? !live.inStock : false;
  });

  const quote = calculateDeliveryQuote({
    zone: activeZone,
    speed: deliverySpeed,
    partsSubtotal: subtotal,
    hasDoorstepTechnician,
  });

  const totalAmount = subtotal + installTotal + quote.deliveryCharge;
  const normalizedUpiId = paymentSettings.upiId.trim();
  const upiPayeeName = paymentSettings.payeeName.trim() || 'Criftix';
  const upiPayUrl = normalizedUpiId
    ? `upi://pay?${new URLSearchParams({
        pa: normalizedUpiId,
        pn: upiPayeeName,
        am: totalAmount.toFixed(2),
        cu: 'INR',
        tn: 'Criftix Order',
      }).toString()}`
    : '';

  const handleCopyUpiId = async () => {
    if (!normalizedUpiId) return;
    try {
      await navigator.clipboard.writeText(normalizedUpiId);
      setUpiCopied(true);
      window.setTimeout(() => setUpiCopied(false), 2000);
    } catch {
      setFormError('Could not copy automatically. Please select and copy the UPI ID above.');
    }
  };

  const handlePostalInput = (val: string) => {
    onPostalCodeChange(val);
    if (val.trim().length >= 3) {
      const resolved = resolveZoneByPostalCode(val);
      onZoneChange(resolved.id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || isSubmitting) return;

    if (outOfStockBagItems.length > 0) {
      setFormError(
        `${outOfStockBagItems[0].title} is now marked Out of Stock. Please remove it from your bag first.`
      );
      return;
    }

    if (!customerName.trim() || !phone.trim() || !address.trim() || !postalCode.trim()) {
      setFormError('Please fill in your name, phone number, street address, and Shimla PIN code.');
      return;
    }

    const cleanedRef = paymentRef.trim().toUpperCase();
    if (paymentMethod === 'upi_online') {
      if (!normalizedUpiId) {
        setFormError(
          'Online UPI payment is not configured yet. Please choose Cash on Delivery or UPI / Card at Doorstep.'
        );
        return;
      }
      if (!/^[A-Z0-9]{8,32}$/.test(cleanedRef)) {
        setFormError(
          'Please enter a valid 8–32 character UPI Transaction ID / UTR after completing payment.'
        );
        return;
      }
    }

    setFormError('');
    setIsSubmitting(true);
    try {
      const result = await onConfirmOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        postalCode: postalCode.trim(),
        zoneId: activeZone.id,
        deliverySpeed,
        timeSlot: hasDoorstepTechnician ? timeSlot : quote.etaLabel,
        paymentMethod,
        paymentRef: paymentMethod === 'upi_online' ? cleanedRef : undefined,
        items: [...items],
      });
      if (result.error || !result.order) {
        setFormError(result.error ?? 'Could not confirm your order. Please try again.');
        return;
      }
      setConfirmedOrder(result.order);
      setPaymentRef('');
      setUpiCopied(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Your Bag and Shimla Doorstep Checkout"
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {confirmedOrder ? 'Criftix Order Confirmed' : 'Your Bag & Shimla Delivery'}
            </h2>
            <p className="text-xs text-slate-500">
              {confirmedOrder
                ? `Reference ${confirmedOrder.orderId}`
                : `${items.reduce((s, i) => s + i.quantity, 0)} item(s) · ${activeZone.name}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag drawer"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {confirmedOrder ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Order {confirmedOrder.orderId} Confirmed
                    </div>
                    <p className="mt-1 text-xs text-slate-700">
                      {confirmedOrder.status} for {confirmedOrder.customerName} at{' '}
                      {confirmedOrder.address} ({confirmedOrder.postalCode}).
                    </p>
                    <p className="mt-1 text-xs font-medium text-emerald-800">
                      Scheduled window: {confirmedOrder.timeSlot}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="mb-3 text-xs font-medium text-slate-500">
                  Itemized Doorstep Receipt
                </div>
                <div className="space-y-2 border-b border-slate-200 pb-3">
                  {confirmedOrder.items.map((item) => (
                    <div key={item.cartKey} className="flex justify-between gap-3 text-xs">
                      <div>
                        <div className="font-medium text-slate-900">
                          {item.quantity}x {item.title}
                        </div>
                        <div className="text-slate-500">
                          {item.selectedModel} ·{' '}
                          {item.fulfillmentMode === 'part_only'
                            ? 'Part Delivery'
                            : 'Doorstep Technician'}
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatINR((item.unitPrice + item.installFee) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Destination ({confirmedOrder.zoneName})</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {confirmedOrder.deliveryCharge === 0
                        ? 'Free'
                        : formatINR(confirmedOrder.deliveryCharge)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Payment Method</span>
                    <span className="text-slate-900">
                      {confirmedOrder.paymentMethod === 'cod'
                        ? 'Cash on Delivery'
                        : confirmedOrder.paymentMethod === 'upi_online'
                        ? 'Online Payment (UPI)'
                        : 'UPI / Card on Arrival'}
                    </span>
                  </div>
                  {confirmedOrder.paymentMethod === 'upi_online' && (
                    <>
                      <div className="flex justify-between">
                        <span>Payment Status</span>
                        <span className="font-medium text-amber-800">
                          {confirmedOrder.paymentStatus ?? 'Pending Verification'}
                        </span>
                      </div>
                      {confirmedOrder.paymentRef && (
                        <div className="flex justify-between">
                          <span>UTR / Reference</span>
                          <span className="font-mono tabular-nums text-slate-900">
                            {confirmedOrder.paymentRef}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-semibold text-slate-900">
                    <span>
                      {confirmedOrder.paymentMethod === 'upi_online'
                        ? 'Total Amount'
                        : 'Total Payable at Doorstep'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatINR(confirmedOrder.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBookings();
                  }}
                  className="flex-1 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
                >
                  View My Bookings
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
                <Truck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
                Your doorstep bag is empty
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-slate-500">
                Select a phone screen, combo, battery, software update, or accessory to calculate
                exact Shimla doorstep delivery charges.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Browse Parts &amp; Repairs
              </button>
            </div>
          ) : (
            <form id="doorstep-checkout-form" onSubmit={handleSubmit} className="space-y-6">
              {/* Cart Items */}
              <div className="space-y-3">
                {items.map((item) => {
                  const liveEntry = catalogItems.find((c) => c.id === item.itemId);
                  const isOutOfStock = liveEntry ? !liveEntry.inStock : false;
                  return (
                  <div
                    key={item.cartKey}
                    className={`flex items-start justify-between gap-3 rounded-xl border bg-white p-3.5 ${
                      isOutOfStock ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <span>{item.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.selectedModel}</span>
                        {isOutOfStock && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-amber-800">Out of Stock</span>
                          </>
                        )}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-slate-900">
                        {item.title}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                        {item.fulfillmentMode === 'part_only' ? (
                          <Truck className="h-3.5 w-3.5 text-slate-400" />
                        ) : (
                          <Wrench className="h-3.5 w-3.5 text-teal-700" />
                        )}
                        <span>
                          {item.fulfillmentMode === 'part_only'
                            ? 'Doorstep Part Delivery'
                            : item.fulfillmentMode === 'doorstep_install'
                            ? `With Technician Install (+${formatINR(item.installFee)})`
                            : 'Doorstep Technician Visit'}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-3">
                        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.cartKey, -1)}
                            aria-label={`Decrease quantity for ${item.title}`}
                            className="flex h-8 w-8 items-center justify-center text-slate-600 hover:text-slate-900"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center font-mono text-xs font-medium tabular-nums text-slate-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.cartKey, 1)}
                            aria-label={`Increase quantity for ${item.title}`}
                            className="flex h-8 w-8 items-center justify-center text-slate-600 hover:text-slate-900"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.cartKey)}
                          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>

                    <div className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {formatINR((item.unitPrice + item.installFee) * item.quantity)}
                    </div>
                  </div>
                  );
                })}
              </div>

              {/* Destination & Delivery Fee Controls */}
              <div className="space-y-3.5 border-t border-slate-200 pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Shimla Zone &amp; Delivery Charges
                  </h3>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {activeZone.name}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="checkout-postal"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Shimla PIN Code
                    </label>
                    <input
                      id="checkout-postal"
                      type="text"
                      value={postalCode}
                      onChange={(e) => handlePostalInput(e.target.value)}
                      placeholder="e.g. 171001 or 171009"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-zone"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Shimla Delivery Zone
                    </label>
                    <select
                      id="checkout-zone"
                      value={activeZone.id}
                      onChange={(e) => onZoneChange(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    >
                      {DELIVERY_ZONES.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name} ({formatINR(z.standardFee)} std)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Delivery Speed */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSpeedChange('standard')}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      deliverySpeed === 'standard'
                        ? 'border-teal-700 bg-teal-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                      <span>Standard</span>
                      <span className="font-mono tabular-nums">
                        {subtotal >= activeZone.freePartsThreshold
                          ? 'Free Parts'
                          : formatINR(activeZone.standardFee)}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">{activeZone.standardEta}</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSpeedChange('express')}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      deliverySpeed === 'express'
                        ? 'border-teal-700 bg-teal-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                      <span>Express 90m</span>
                      <span className="font-mono tabular-nums">
                        {formatINR(activeZone.expressFee)}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">{activeZone.expressEta}</div>
                  </button>
                </div>

                {hasDoorstepTechnician && (
                  <div>
                    <label
                      htmlFor="checkout-slot"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Preferred Technician Doorstep Window
                    </label>
                    <select
                      id="checkout-slot"
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Customer Contact & Doorstep Address */}
              <div className="space-y-3 border-t border-slate-200 pt-5">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Shimla Doorstep Address &amp; Payment
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Full Name
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter your full name"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Mobile Number
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98160-00142"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-medium text-slate-700"
                  >
                    House / Flat, Building &amp; Locality
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Flat 3, Ridge View, Sanjauli, Shimla"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`h-10 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                      paymentMethod === 'cod'
                        ? 'border-teal-700 bg-teal-50/60 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    Cash on Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card_arrival')}
                    className={`h-10 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                      paymentMethod === 'card_arrival'
                        ? 'border-teal-700 bg-teal-50/60 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    UPI / Card at Door
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi_online')}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                      paymentMethod === 'upi_online'
                        ? 'border-teal-700 bg-teal-50/60 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>Online UPI</span>
                  </button>
                </div>

                {paymentMethod === 'upi_online' && (
                  <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4">
                    {!normalizedUpiId ? (
                      <div className="space-y-1 text-xs text-slate-700">
                        <div className="font-semibold text-slate-900">
                          Online UPI ID not configured yet
                        </div>
                        <p className="text-slate-600">
                          Ask the shop owner to add the store UPI ID under Owner Stock &gt; Customer
                          Orders, or select Cash on Delivery / UPI at Doorstep for now.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                          <div className="shrink-0 rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm">
                            <QRCodeSVG
                              value={upiPayUrl}
                              size={128}
                              level="M"
                              includeMargin={false}
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-2 text-xs">
                            <div>
                              <div className="font-semibold text-slate-900">
                                Scan &amp; Pay {formatINR(totalAmount)}
                              </div>
                              <div className="mt-0.5 text-slate-600">
                                Pay {upiPayeeName} using GPay, PhonePe, Paytm, or any UPI app.
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                              <span className="truncate font-mono text-xs text-slate-900">
                                {normalizedUpiId}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopyUpiId()}
                                className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                              >
                                {upiCopied ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-700" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <a
                              href={upiPayUrl}
                              className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-teal-800 sm:w-auto"
                            >
                              <Smartphone className="h-3.5 w-3.5" />
                              <span>Open UPI App</span>
                            </a>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="checkout-upi-ref"
                            className="block text-xs font-medium text-slate-700"
                          >
                            UPI Transaction ID / UTR Number (Required)
                          </label>
                          <input
                            id="checkout-upi-ref"
                            type="text"
                            value={paymentRef}
                            onChange={(e) => setPaymentRef(e.target.value.toUpperCase())}
                            placeholder="e.g. 432189765412"
                            maxLength={32}
                            autoComplete="off"
                            className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm uppercase text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                            required
                          />
                          <p className="mt-1 text-[11px] text-slate-500">
                            Your order is placed as Pending Verification and our team confirms the
                            payment before dispatch.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {formError && (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {formError}
                  </p>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Sticky Order Breakdown Footer */}
        {!confirmedOrder && items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Parts &amp; Services Subtotal</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatINR(subtotal)}
                </span>
              </div>
              {installTotal > 0 && (
                <div className="flex justify-between">
                  <span>Doorstep Technician Installation</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatINR(installTotal)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>
                  Delivery Charge ({activeZone.name}
                  {hasDoorstepTechnician ? ' + Tech Visit' : ''})
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {quote.deliveryCharge === 0
                    ? 'Free'
                    : formatINR(quote.deliveryCharge)}
                </span>
              </div>
              {!quote.freeDeliveryApplied &&
                deliverySpeed === 'standard' &&
                quote.amountToFreeDelivery > 0 && (
                  <div className="text-[11px] text-teal-700">
                    Add {formatINR(quote.amountToFreeDelivery)} more in parts for free standard
                    parts delivery in {activeZone.name}.
                  </div>
                )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-semibold text-slate-900">
                <span>Total Payable</span>
                <span className="font-mono text-base tabular-nums">
                  {formatINR(totalAmount)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              form="doorstep-checkout-form"
              disabled={
                isSubmitting ||
                outOfStockBagItems.length > 0 ||
                (paymentMethod === 'upi_online' && !normalizedUpiId)
              }
              className="mt-4 flex h-11 w-full items-center justify-center rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
            >
              {isSubmitting
                ? 'Confirming Order...'
                : outOfStockBagItems.length > 0
                ? 'Remove Out-of-Stock Item to Continue'
                : paymentMethod === 'upi_online' && !normalizedUpiId
                ? 'Online UPI Not Configured'
                : paymentMethod === 'upi_online'
                ? `Submit UPI Order · ${formatINR(totalAmount)}`
                : `Confirm Doorstep Order · ${formatINR(totalAmount)}`}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
