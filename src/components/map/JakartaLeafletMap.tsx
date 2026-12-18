import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { JAKARTA_CENTER } from '../../data/mockData';
import {
  AlternativeRoute,
  CommunityReport,
  Demonstration,
  LatLng,
  PublicFacility,
} from '../../types';

export type MapLegendMode = 'default' | 'routes' | 'facilities' | 'none';

export interface JakartaMapProps {
  demonstrations?: Demonstration[];
  reports?: CommunityReport[];
  facilities?: PublicFacility[];
  routes?: AlternativeRoute[];
  selectedRouteId?: string | null;
  selectedId?: string | null;
  focusCoordinates?: LatLng | null;
  userLocation?: { lat: number; lng: number; label?: string } | null;
  heightClass?: string;
  compact?: boolean;
  legendMode?: MapLegendMode;
  onSelectDemonstration?: (demo: Demonstration) => void;
  onSelectReport?: (report: CommunityReport) => void;
  onSelectFacility?: (facility: PublicFacility) => void;
}

// ---------------------------------------------------------------------------
// Peta dasar (tile) asli. Urutan prioritas provider:
//   1. MapTiler  -> jika VITE_MAPTILER_KEY diisi
//   2. CARTO     -> jika VITE_CARTO_KEY diisi (gratis, tanpa akun: carto.com/basemaps/apikey)
//   3. OSM       -> fallback tanpa key (hanya untuk development / trafik kecil)
// Sejak 25 Sep 2026 CARTO wajib memakai key; tanpa key tile akan berwatermark.
// ---------------------------------------------------------------------------
const MAPTILER_KEY = (import.meta.env.VITE_MAPTILER_KEY as string | undefined)?.trim();
const CARTO_KEY = (import.meta.env.VITE_CARTO_KEY as string | undefined)?.trim();

const OSM_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';

const TILE_CONFIG = MAPTILER_KEY
  ? {
      url: `https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`,
      attribution: `&copy; <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noreferrer">MapTiler</a> ${OSM_ATTR}`,
      subdomains: 'abc',
      tileSize: 512,
      zoomOffset: -1,
      maxNativeZoom: 21,
    }
  : CARTO_KEY
    ? {
        url: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${CARTO_KEY}`,
        attribution: `${OSM_ATTR} &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>`,
        subdomains: 'abc',
        tileSize: 256,
        zoomOffset: 0,
        maxNativeZoom: 18,
      }
    : {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: OSM_ATTR,
        subdomains: 'abc',
        tileSize: 256,
        zoomOffset: 0,
        maxNativeZoom: 19,
      };

// Pin gaya teardrop (seperti Gojek/Google Maps). Ujung bawah pin = titik koordinat.
function createPinIcon(
  color: string,
  label: string,
  selected: boolean,
  _shape: 'square' | 'diamond' | 'circle' = 'circle'
): L.DivIcon {
  const w = selected ? 40 : 32;
  const h = Math.round(w * 1.25);
  const fontSize = label.length > 2 ? (selected ? 10 : 8.5) : selected ? 13 : 11;

  return L.divIcon({
    className: 'inforaya-map-pin',
    html: `<div style="position:relative;width:${w}px;height:${h}px;filter:drop-shadow(0 ${selected ? 5 : 3}px ${selected ? 6 : 4}px rgba(0,0,0,0.35));transform-origin:50% 100%;transform:scale(${selected ? 1.05 : 1});transition:transform 150ms ease;">
      <svg viewBox="0 0 32 40" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M16 39 C16 39 3 24.5 3 15.5 C3 8.045 8.82 2 16 2 C23.18 2 29 8.045 29 15.5 C29 24.5 16 39 16 39 Z" fill="${color}" stroke="#FFFFFF" stroke-width="${selected ? 2.5 : 2}" stroke-linejoin="round"/>
        <circle cx="16" cy="15.5" r="9" fill="#FFFFFF" fill-opacity="0.18"/>
      </svg>
      <span style="position:absolute;left:0;right:0;top:${Math.round(h * 0.2)}px;text-align:center;color:#FFFFFF;font-weight:800;font-size:${fontSize}px;line-height:1;letter-spacing:0.01em;font-family:'Plus Jakarta Sans',sans-serif;">${label}</span>
    </div>`,
    iconSize: [w, h],
    iconAnchor: [w / 2, h - 1],
    popupAnchor: [0, -h + 6],
  });
}

export function JakartaLeafletMap({
  demonstrations = [],
  reports = [],
  facilities = [],
  routes = [],
  selectedRouteId = null,
  selectedId = null,
  focusCoordinates = null,
  userLocation = null,
  heightClass = 'h-[520px]',
  compact = false,
  legendMode,
  onSelectDemonstration,
  onSelectReport,
  onSelectFacility,
}: JakartaMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const dynamicLayerRef = useRef<L.LayerGroup | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  const effectiveLegend: MapLegendMode = legendMode ?? (compact ? 'none' : 'default');

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: JAKARTA_CENTER,
      zoom: compact ? 13 : 14,
      minZoom: 10,
      maxZoom: 19,
      zoomControl: !compact,
      attributionControl: false,
      zoomSnap: 0.5,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 90,
    });

    if (!compact) {
      map.zoomControl.setPosition('bottomright');
    }

    L.tileLayer(TILE_CONFIG.url, {
      attribution: TILE_CONFIG.attribution,
      subdomains: TILE_CONFIG.subdomains,
      tileSize: TILE_CONFIG.tileSize,
      zoomOffset: TILE_CONFIG.zoomOffset,
      maxZoom: 19,
      maxNativeZoom: TILE_CONFIG.maxNativeZoom,
      detectRetina: false,
      crossOrigin: true,
    }).addTo(map);

    L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(map);

    // Perbaiki ukuran peta bila container baru selesai layout (mencegah tile terpotong)
    const resizeObserver = new ResizeObserver(() => map.invalidateSize());
    resizeObserver.observe(containerRef.current);
    resizeObserverRef.current = resizeObserver;

    dynamicLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      resizeObserverRef.current?.disconnect();
      resizeObserverRef.current = null;
      map.remove();
      mapRef.current = null;
      dynamicLayerRef.current = null;
    };
  }, [compact]);

  useEffect(() => {
    const group = dynamicLayerRef.current;
    if (!group) return;
    group.clearLayers();

    routes.forEach((route) => {
      const isSelected = route.id === selectedRouteId;
      const line = L.polyline(route.pathCoordinates, {
        color: isSelected ? '#E60012' : '#595959',
        weight: isSelected ? 6 : 3.5,
        opacity: isSelected ? 0.95 : 0.45,
        dashArray: isSelected ? undefined : '8 8',
        lineCap: 'round',
        lineJoin: 'round',
      });
      line.bindPopup(
        `<div><strong>${route.routeName}</strong><br/><span style="color:#595959;">${route.estimatedMinutes} mnt · ${route.distanceKm} km · ${route.roadCondition}</span></div>`
      );
      line.addTo(group);

      if (isSelected && route.pathCoordinates.length >= 2) {
        const start = route.pathCoordinates[0];
        const end = route.pathCoordinates[route.pathCoordinates.length - 1];
        L.marker(start, {
          icon: createPinIcon('#E60012', 'A', true, 'circle'),
          zIndexOffset: 300,
        })
          .bindPopup(`<strong>Asal:</strong> ${route.origin}`)
          .addTo(group);
        L.marker(end, {
          icon: createPinIcon('#171717', 'B', true, 'circle'),
          zIndexOffset: 300,
        })
          .bindPopup(`<strong>Tujuan:</strong> ${route.destination}`)
          .addTo(group);
      }
    });

    demonstrations.forEach((demo) => {
      const isSelected = demo.id === selectedId;
      const zoneColor = demo.severity === 'high' ? '#E60012' : '#9A6700';
      L.circle([demo.coordinates.lat, demo.coordinates.lng], {
        radius: demo.impactRadiusMeters,
        color: zoneColor,
        weight: isSelected ? 2 : 1.25,
        fillColor: zoneColor,
        fillOpacity: isSelected ? 0.18 : 0.1,
      }).addTo(group);

      const marker = L.marker([demo.coordinates.lat, demo.coordinates.lng], {
        icon: createPinIcon(zoneColor, 'A', isSelected, 'diamond'),
        zIndexOffset: isSelected ? 500 : 200,
      });
      marker.bindPopup(
        `<div><strong style="color:#171717;">${demo.locationName}</strong><br/><span style="color:#595959;">${demo.timeWindow} · ${demo.sourceName}</span></div>`
      );
      marker.on('click', () => onSelectDemonstration?.(demo));
      marker.addTo(group);
    });

    reports.forEach((rep) => {
      const isSelected = rep.id === selectedId;
      const marker = L.marker([rep.coordinates.lat, rep.coordinates.lng], {
        icon: createPinIcon('#171717', 'L', isSelected, 'square'),
        zIndexOffset: isSelected ? 500 : 120,
      });
      marker.bindPopup(
        `<div><strong>${rep.locationName}</strong><br/><span style="color:#595959;">@${rep.author.username} · ${rep.areaTag}</span></div>`
      );
      marker.on('click', () => onSelectReport?.(rep));
      marker.addTo(group);
    });

    facilities.forEach((fac) => {
      const isSelected = fac.id === selectedId;
      const color =
        fac.accessStatus === 'normal'
          ? '#157A3D'
          : fac.accessStatus === 'limited'
            ? '#9A6700'
            : '#E60012';
      const code =
        fac.category === 'hospital'
          ? 'RS'
          : fac.category === 'health_center'
            ? 'PKM'
            : fac.category === 'police_station'
              ? 'POL'
              : fac.category === 'fire_station'
                ? 'DMK'
                : fac.category === 'train_station'
                  ? 'KA'
                  : fac.category === 'bus_stop'
                    ? 'TJ'
                    : 'FP';
      const marker = L.marker([fac.coordinates.lat, fac.coordinates.lng], {
        icon: createPinIcon(color, code, isSelected, 'circle'),
        zIndexOffset: isSelected ? 500 : 100,
      });
      marker.bindPopup(
        `<div><strong>${fac.name}</strong><br/><span style="color:#595959;">${fac.district} · ${fac.operatingHours}</span></div>`
      );
      marker.on('click', () => onSelectFacility?.(fac));
      marker.addTo(group);
    });

    if (userLocation) {
      const userPinIcon = L.divIcon({
        className: 'inforaya-user-location-pin',
        html: `<div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
          <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(37,99,235,0.22);border:1.5px solid rgba(37,99,235,0.55);"></span>
          <span style="position:relative;width:13px;height:13px;border-radius:9999px;background:#2563EB;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(23,23,23,0.35);"></span>
        </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      const userMarker = L.marker([userLocation.lat, userLocation.lng], {
        icon: userPinIcon,
        zIndexOffset: 900,
      });
      const coordText = `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}`;
      userMarker.bindPopup(
        `<div><strong>Lokasi Anda Saat Ini</strong><br/><span style="color:#595959;">${userLocation.label ? `${userLocation.label} · ` : ''}${coordText}</span></div>`
      );
      userMarker.addTo(group);
    }
  }, [
    demonstrations,
    reports,
    facilities,
    routes,
    selectedRouteId,
    selectedId,
    userLocation,
    onSelectDemonstration,
    onSelectReport,
    onSelectFacility,
  ]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCoordinates) return;
    map.flyTo([focusCoordinates.lat, focusCoordinates.lng], Math.max(map.getZoom(), 15), {
      animate: true,
      duration: 0.8,
    });
  }, [focusCoordinates]);

  if (compact) {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-sm border border-[#171717]/15 bg-[#ECECEC] ${heightClass}`}
      >
        <div
          ref={containerRef}
          data-testid="jakarta-leaflet-map"
          aria-label="Peta interaktif wilayah DKI Jakarta (data titik simulasi)"
          className="h-full w-full"
        />
      </div>
    );
  }

  return (
    <div className="w-full rounded-sm border border-[#171717]/15 bg-[#FFFFFF] p-2.5 sm:p-3">
      <div
        className={`relative w-full overflow-hidden rounded-sm border border-[#E2E2E2] bg-[#ECECEC] ${heightClass}`}
      >
        <div
          ref={containerRef}
          data-testid="jakarta-leaflet-map"
          aria-label="Peta interaktif wilayah DKI Jakarta (data titik simulasi)"
          className="h-full w-full"
        />
      </div>

      {/* External legend strip placed cleanly below the map canvas — zero overlay clutter */}
      {effectiveLegend !== 'none' && (
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-[#E2E2E2] px-2 pb-1 pt-3 mt-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-bold text-[#171717]">
            {effectiveLegend === 'default' && (
              <>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rotate-45 rounded-[1px] bg-[#E60012]"
                    aria-hidden="true"
                  />
                  Titik Aksi
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-[1px] bg-[#171717]" aria-hidden="true" />
                  Laporan Warga
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#157A3D]" aria-hidden="true" />
                  Fasilitas Publik
                </span>
              </>
            )}

            {effectiveLegend === 'routes' && (
              <>
                <span className="inline-flex items-center gap-2">
                  <span className="h-1 w-5 bg-[#E60012]" aria-hidden="true" />
                  Jalur Terpilih
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-0.5 w-5 border-t-2 border-dashed border-[#595959]"
                    aria-hidden="true"
                  />
                  Opsi Lain
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rotate-45 rounded-[1px] bg-[#E60012]"
                    aria-hidden="true"
                  />
                  Titik Aksi
                </span>
              </>
            )}

            {effectiveLegend === 'facilities' && (
              <>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#157A3D]" aria-hidden="true" />
                  Akses Normal
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#9A6700]" aria-hidden="true" />
                  Akses Terbatas
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E60012]" aria-hidden="true" />
                  Akses Terhambat
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rotate-45 rounded-[1px] bg-[#E60012]"
                    aria-hidden="true"
                  />
                  Titik Aksi
                </span>
              </>
            )}
            {userLocation && (
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full border-2 border-[#FFFFFF] bg-[#2563EB] ring-1 ring-[#2563EB]"
                  aria-hidden="true"
                />
                Lokasi Anda
              </span>
            )}
          </div>

          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#595959]">
            Data Titik Simulasi
          </span>
        </div>
      )}
    </div>
  );
}