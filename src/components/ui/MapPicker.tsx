"use client";

import mapboxgl from "mapbox-gl";
import { useEffect, useRef } from "react";

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

type Props = {
    latitude: number | null;
    longitude: number | null;
    onLocationSelect: (lat: number, lng: number) => void;
};

export default function MapPicker({ onLocationSelect, latitude, longitude }: Props) {
    const mapContainer = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<mapboxgl.Map | null>(null);
    const markerRef = useRef<mapboxgl.Marker | null>(null);

    useEffect(() => {
        if (!mapboxgl.accessToken || !mapboxgl.supported() || !mapContainer.current) return;

        const isDark = document.documentElement.classList.contains("dark");

        mapRef.current = new mapboxgl.Map({
            container: mapContainer.current,
            style: isDark
                ? "mapbox://styles/mapbox/dark-v11"
                : "mapbox://styles/mapbox/light-v11",
            center: [77.209, 28.6139], // Default: India
            zoom: 3,
        });

        // Click to place marker
        mapRef.current.on("click", (e) => {
            const { lng, lat } = e.lngLat;

            onLocationSelect(lat, lng);
        });
        return () => {
            markerRef.current?.remove();
            markerRef.current = null;
            mapRef.current?.remove();
            mapRef.current = null;
        };
    }, [onLocationSelect]);

    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;
        if (latitude == null || longitude == null || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
            markerRef.current?.remove();
            markerRef.current = null;
            return;
        }
        markerRef.current ??= new mapboxgl.Marker();
        markerRef.current.setLngLat([longitude, latitude]).addTo(map);
        map.panTo([longitude, latitude], { animate: false });
    }, [latitude, longitude]);

    if (!mapboxgl.accessToken) return null;
    return (
        <div role="region" aria-label="Choose bounty location" className="h-48 w-full min-w-0 overflow-hidden rounded-field border border-paper-control dark:border-ink-control bg-paper-inset dark:bg-ink-inset sm:h-56 [&_.mapboxgl-marker_svg_path:first-of-type]:!fill-olive dark:[&_.mapboxgl-marker_svg_path:first-of-type]:!fill-lime [&_canvas:focus-visible]:outline [&_canvas:focus-visible]:outline-2 [&_canvas:focus-visible]:-outline-offset-2 [&_canvas:focus-visible]:outline-olive dark:[&_canvas:focus-visible]:outline-lime">
            <div ref={mapContainer} className="w-full h-full" />
        </div>
    );
}
