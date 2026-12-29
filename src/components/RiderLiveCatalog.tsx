import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  InfoWindow,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import type { MapCameraChangedEvent, MapCameraProps } from '@vis.gl/react-google-maps';
import {
  CheckCircle2,
  Compass,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { DELIVERY_ZONES, HELPDESK_PHONE } from '../data/catalog';
import type { BookingOrder, RiderLocation, RiderStatus } from '../types/store';

interface RiderLiveCatalogProps {
  riders: RiderLocation[];
  orders: BookingOrder[];
  focusedRiderId?: string | null;
  onRefreshRiders: () => Promise<void>;
  onOpenHelpdesk: () => void;
}

const SHIMLA_CENTER = { lat: 31.1048, lng: 77.1734 };

const STATUS_PIN_COLORS: Record<RiderStatus, { bg: string; border: string }> = {
  'En Route': { bg: '#0F766E', border: '#115E59' },
  'At Customer Doorstep': { bg: '#B45309', border: '#92400E' },
  'Available at Hub': { bg: '#334155', border: '#1E293B' },
};

const ORDER_STEPS: BookingOrder['status'][] = [
  'Confirmed — Preparing Dispatch',
  'Technician Assigned',
  'Out for Delivery',
  'At Customer Doorstep',
  'Delivered & Completed',
];

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const c =
    sinDLat * sinDLat +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * sinDLng * sinDLng;
  return R * (2 * Math.atan2(Math.sqrt(c), Math.sqrt(1 - c)));
}

function RiderMarker({
  rider,
  isSelected,
  onSelect,
  onCloseInfo,
}: {
  rider: RiderLocation;
  isSelected: boolean;
  onSelect: () => void;
  onCloseInfo: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const colors = STATUS_PIN_COLORS[rider.status];

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: rider.lat, lng: rider.lng }}
        onClick={onSelect}
        title={`${rider.code} — ${rider.currentLandmark}`}
      >
        <Pin
          background={colors.bg}
          borderColor={colors.border}
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.25 : 1.05}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onCloseInfo}>
          <div className="space-y-1 p-1 text-slate-900">
            <div className="text-xs font-semibold">
              {rider.code} · {rider.zoneName}
            </div>
            <div className="text-[11px] font-medium text-teal-700">
              {rider.status}
              {rider.etaMinutes > 0 ? ` · ETA ${rider.etaMinutes} min` : ''}
            </div>
            <div className="text-[11px] text-slate-600">{rider.currentLandmark}</div>
            {rider.liveUpdateNote ? (
              <div className="text-[11px] font-medium text-slate-800">{rider.liveUpdateNote}</div>
            ) : (
              <div className="text-[11px] text-slate-500">{rider.activeJob}</div>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function MapStatusNotice() {
  const status = useApiLoadingStatus();
  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        Interactive map tiles could not load right now. Live rider GPS coordinates and landmarks
        below remain active.
      </div>
    );
  }
  return null;
}

export function RiderLiveCatalog({
  riders,
  orders,
  focusedRiderId,
  onRefreshRiders,
  onOpenHelpdesk,
}: RiderLiveCatalogProps) {
  const [selectedZoneFilter, setSelectedZoneFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'all' | RiderStatus>('all');
  const [selectedRiderId, setSelectedRiderId] = useState<string | null>(
    focusedRiderId ?? riders[0]?.id ?? null
  );
  const [orderLookup, setOrderLookup] = useState<string>('');
  const [cameraProps, setCameraProps] = useState<MapCameraProps>({
    center: SHIMLA_CENTER,
    zoom: 12.5,
  });
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoError, setGeoError] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

  // Sync camera if jumped from customer booking
  useEffect(() => {
    if (!focusedRiderId) return;
    const target = riders.find((r) => r.id === focusedRiderId);
    if (target) {
      setSelectedRiderId(target.id);
      setCameraProps({ center: { lat: target.lat, lng: target.lng }, zoom: 14 });
    }
  }, [focusedRiderId, riders]);

  // Auto-poll live rider coordinates and customer order status every 5 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      void onRefreshRiders();
    }, 5000);
    return () => window.clearInterval(id);
  }, [onRefreshRiders]);

  const handleCameraChange = useCallback((ev: MapCameraChangedEvent) => {
    setCameraProps(ev.detail);
  }, []);

  const focusRider = (rider: RiderLocation) => {
    setSelectedRiderId(rider.id);
    setCameraProps({
      center: { lat: rider.lat, lng: rider.lng },
      zoom: 14,
    });
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await onRefreshRiders();
    setIsRefreshing(false);
  };

  const handleRequestUserLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Browser geolocation is unavailable on this device.');
      return;
    }
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        setUserCoords(coords);
        setCameraProps({ center: coords, zoom: 13 });
      },
      () => {
        setGeoError('Location permission denied. You can still browse all Shimla rider pins.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const trackedOrder = useMemo(() => {
    if (orders.length === 0) return null;
    const q = orderLookup.trim().toLowerCase();
    if (!q) {
      return orders.find((o) => o.status !== 'Delivered & Completed') ?? orders[0];
    }
    return (
      orders.find(
        (o) =>
          o.orderId.toLowerCase().includes(q) ||
          o.phone.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q)
      ) ?? null
    );
  }, [orders, orderLookup]);

  const trackedRider = useMemo(() => {
    if (!trackedOrder) return null;
    return (
      riders.find((r) => r.id === trackedOrder.assignedRiderId) ??
      riders.find((r) => r.zoneId === trackedOrder.zoneId) ??
      null
    );
  }, [trackedOrder, riders]);

  const filteredRiders = useMemo(() => {
    return riders.filter((r) => {
      if (selectedZoneFilter !== 'all' && r.zoneId !== selectedZoneFilter) return false;
      if (selectedStatusFilter !== 'all' && r.status !== selectedStatusFilter) return false;
      return true;
    });
  }, [riders, selectedZoneFilter, selectedStatusFilter]);

  const currentStepIdx = trackedOrder ? ORDER_STEPS.indexOf(trackedOrder.status) : -1;

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-10">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Shimla Fleet Telemetry · Live Customer Dispatch Updates (Syncing every 5s)
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900">
            Rider Live Location Catalog
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Track your Criftix doorstep technician in real time across Mall Road, Sanjauli, New
            Shimla, Summer Hill, Dhalli, and Kufri with live arrival updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!userCoords ? (
            <button
              type="button"
              onClick={handleRequestUserLocation}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <Compass className="h-4 w-4 text-teal-700" />
              <span>Share My Location</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setUserCoords(null)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-teal-700 bg-teal-50/70 px-3.5 text-xs font-medium text-teal-900 whitespace-nowrap shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span>Stop Location Sharing</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh Live GPS</span>
          </button>
        </div>
      </div>

      {/* Customer Live Order & Rider Update Tracker */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Customer Live Rider Updates
            </h2>
            <p className="text-xs text-slate-500">
              {orders.length > 0
                ? 'Look up your order reference (SF-xxxx) or mobile number to see your assigned rider’s live ETA and location.'
                : 'Once you place a doorstep order, your assigned Shimla rider’s live route and status updates appear here automatically.'}
            </p>
          </div>

          {orders.length > 0 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={orderLookup}
                onChange={(e) => setOrderLookup(e.target.value)}
                placeholder="Order ID (SF-...) or phone"
                aria-label="Track order by ID or mobile number"
                className="h-10 w-64 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          )}
        </div>

        {trackedOrder ? (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-900">
                    {trackedOrder.orderId}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{trackedOrder.zoneName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-teal-700">{trackedOrder.status}</span>
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {trackedRider
                    ? `Assigned Unit: ${trackedRider.code} — ${trackedRider.currentLandmark}`
                    : trackedOrder.liveNote ?? 'Preparing Shimla dispatch'}
                </div>
                {(trackedOrder.liveNote || trackedRider?.liveUpdateNote) && (
                  <p className="mt-1 text-xs text-slate-600">
                    Live Update: {trackedRider?.liveUpdateNote || trackedOrder.liveNote}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {trackedRider && (
                  <>
                    <div className="text-right">
                      <div className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                        {trackedRider.etaMinutes > 0
                          ? `${trackedRider.etaMinutes} min ETA`
                          : trackedRider.status}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Updated {trackedRider.lastUpdated}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => focusRider(trackedRider)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      <span>Track My Rider</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Step-by-step Customer Delivery Progress */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {ORDER_STEPS.map((step, idx) => {
                const reached = currentStepIdx >= idx;
                return (
                  <div
                    key={step}
                    className={`rounded-lg border px-3 py-2 text-[11px] ${
                      reached
                        ? 'border-teal-200 bg-teal-50/70 font-semibold text-teal-900'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          reached ? 'text-teal-700' : 'text-slate-300'
                        }`}
                      />
                      <span className="truncate">{step.replace('Confirmed — ', '')}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span>
              {orderLookup.trim()
                ? `No booking found matching "${orderLookup}". Check your order ID or call Helpdesk.`
                : 'No active customer order selected — live fleet telemetry is active on the map below.'}
            </span>
            <a
              href={`tel:${HELPDESK_PHONE}`}
              className="inline-flex items-center gap-1.5 font-mono font-semibold text-teal-700 hover:text-teal-800"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>Helpline {HELPDESK_PHONE}</span>
            </a>
          </div>
        )}
      </div>

      {geoError && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          {geoError}
        </div>
      )}

      {/* Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1.5">
          {(['all', 'En Route', 'At Customer Doorstep', 'Available at Hub'] as const).map(
            (status) => {
              const active = selectedStatusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedStatusFilter(status)}
                  className={`h-9 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status === 'all' ? 'All Riders' : status}
                </button>
              );
            }
          )}
        </div>

        <select
          aria-label="Filter riders by Shimla zone"
          value={selectedZoneFilter}
          onChange={(e) => setSelectedZoneFilter(e.target.value)}
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:border-teal-700 focus:outline-none"
        >
          <option value="all">All Shimla Zones</option>
          {DELIVERY_ZONES.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
      </div>

      {/* Live Map + Rider Catalog Split */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Map Container */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                <MapPin className="h-3.5 w-3.5 text-teal-700" />
                Live Shimla Dispatch Map ({filteredRiders.length} active)
              </span>
              <span className="text-slate-500">Click any pin for landmark &amp; ETA</span>
            </div>

            {mapsApiKey ? (
              <APIProvider apiKey={mapsApiKey} libraries={['marker']} language="en" region="IN">
                <MapStatusNotice />
                <div className="h-[460px] w-full">
                  <GoogleMap
                    {...cameraProps}
                    mapId="DEMO_MAP_ID"
                    onCameraChanged={handleCameraChange}
                    gestureHandling="greedy"
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{ width: '100%', height: '100%' }}
                  >
                    {filteredRiders.map((rider) => (
                      <RiderMarker
                        key={rider.id}
                        rider={rider}
                        isSelected={selectedRiderId === rider.id}
                        onSelect={() => setSelectedRiderId(rider.id)}
                        onCloseInfo={() => setSelectedRiderId(null)}
                      />
                    ))}

                    {userCoords && (
                      <AdvancedMarker position={userCoords} title="Your current location">
                        <Pin background="#1D4ED8" borderColor="#1E3A8A" glyphColor="#FFFFFF" />
                      </AdvancedMarker>
                    )}
                  </GoogleMap>
                </div>
              </APIProvider>
            ) : (
              <div className="flex h-[460px] flex-col items-center justify-center bg-slate-50 p-6 text-center">
                <MapPin className="h-8 w-8 text-slate-400" />
                <p className="mt-3 font-display text-sm font-semibold text-slate-900">
                  Google Maps API key not configured
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Live rider coordinates, Shimla landmarks, and ETAs remain active in the directory
                  panel.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Rider Live Location Cards */}
        <div className="space-y-3.5 lg:col-span-5">
          {filteredRiders.map((rider) => {
            const isSelected = selectedRiderId === rider.id;
            const distanceKm = userCoords
              ? haversineKm(userCoords, { lat: rider.lat, lng: rider.lng })
              : null;

            return (
              <article
                key={rider.id}
                className={`rounded-xl border bg-white p-4 transition-colors ${
                  isSelected ? 'border-teal-700 bg-teal-50/30' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-800">{rider.code}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-medium ${
                          rider.status === 'En Route'
                            ? 'text-teal-700'
                            : rider.status === 'At Customer Doorstep'
                            ? 'text-amber-700'
                            : 'text-slate-700'
                        }`}
                      >
                        {rider.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Updated {rider.lastUpdated}</span>
                    </div>
                    <h2 className="mt-1 font-display text-base font-semibold text-slate-900">
                      {rider.specialty}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {rider.vehicle} · {rider.zoneName}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {rider.etaMinutes > 0 ? `${rider.etaMinutes} min ETA` : 'On Site'}
                    </div>
                    {distanceKm !== null && (
                      <div className="font-mono text-[11px] tabular-nums text-teal-700">
                        {distanceKm.toFixed(1)} km away
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                      <Navigation className="h-3.5 w-3.5 text-teal-700" />
                      {rider.currentLandmark}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      {rider.lat.toFixed(4)}, {rider.lng.toFixed(4)}
                    </span>
                  </div>
                  <div className="mt-1 text-slate-500">
                    {rider.zoneName} ({rider.pinCode}) · {rider.activeJob}
                  </div>
                  {rider.liveUpdateNote && (
                    <div className="mt-1 font-medium text-teal-800">
                      Dispatch Note: {rider.liveUpdateNote}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => focusRider(rider)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-900"
                  >
                    <Truck className="h-3.5 w-3.5 text-slate-500" />
                    <span>Focus on Map</span>
                  </button>

                  <div className="flex items-center gap-3">
                    <a
                      href={`tel:${HELPDESK_PHONE}`}
                      className="inline-flex h-9 items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span className="font-mono tabular-nums">{HELPDESK_PHONE}</span>
                    </a>
                    <button
                      type="button"
                      onClick={onOpenHelpdesk}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      Helpdesk
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
