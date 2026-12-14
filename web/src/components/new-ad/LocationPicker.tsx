"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";

/** نقشه برای انتخاب محل؛ با کلیک روی نقشه، سنجاق جابه‌جا می‌شود */
export default function LocationPicker({
  lat,
  lon,
  onChange,
}: {
  lat: number | null;
  lon: number | null;
  onChange: (lat: number, lon: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !box.current || map.current) return;
      const icon = L.divIcon({ html: "📍", className: "text-3xl leading-none", iconSize: [30, 30], iconAnchor: [15, 30] });
      const hasPoint = lat !== null && lon !== null;
      const m = L.map(box.current).setView(hasPoint ? [lat!, lon!] : [32.4, 53.7], hasPoint ? 15 : 5);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      }).addTo(m);
      const place = (la: number, lo: number) => {
        if (marker.current) marker.current.setLatLng([la, lo]);
        else marker.current = L.marker([la, lo], { icon }).addTo(m);
      };
      if (hasPoint) place(lat!, lon!);
      m.on("click", (e) => {
        place(e.latlng.lat, e.latlng.lng);
        onChangeRef.current(e.latlng.lat, e.latlng.lng);
      });
      map.current = m;
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
    // نقشه فقط یک بار ساخته می‌شود
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const useMyLocation = () => {
    navigator.geolocation?.getCurrentPosition((pos) => {
      const { latitude, longitude } = pos.coords;
      map.current?.setView([latitude, longitude], 16);
      map.current?.fire("click", { latlng: { lat: latitude, lng: longitude } });
    });
  };

  return (
    <div>
      <div ref={box} className="z-0 h-72 w-full overflow-hidden rounded-xl border border-stone-200" />
      <div className="mt-2 flex items-center justify-between text-xs text-stone-500">
        <span>{lat !== null ? "✓ محل انتخاب شد" : "روی نقشه بزنید تا محل مشخص شود"}</span>
        <button type="button" onClick={useMyLocation} className="font-bold text-brand-700 hover:underline">
          📍 موقعیت فعلی من
        </button>
      </div>
    </div>
  );
}
