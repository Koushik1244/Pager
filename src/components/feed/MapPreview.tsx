// src\components\feed\MapPreview.tsx

"use client";

import mapboxgl from "mapbox-gl";
import { useEffect, useRef } from "react";

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

type Props = {
    lat: number;
    lng: number;
};

export default function MapPreview({ lat, lng }: Props) {
    const mapRef = useRef<HTMLDivElement | null>(null);
    const mapInstance = useRef<mapboxgl.Map | null>(null);

    useEffect(() => {
        if (!mapRef.current || !mapboxgl.accessToken || !mapboxgl.supported()) return;

        const isDark = document.documentElement.classList.contains("dark");

        mapInstance.current = new mapboxgl.Map({
            container: mapRef.current,
            style: isDark
                ? "mapbox://styles/mapbox/dark-v11"
                : "mapbox://styles/mapbox/light-v11",
            center: [lng, lat],
            zoom: 12,
            interactive: false,
        });

        const marker = new mapboxgl.Marker()
            .setLngLat([lng, lat])
            .addTo(mapInstance.current);
        return () => {
            marker.remove();
            mapInstance.current?.remove();
            mapInstance.current = null;
        };
    }, [lat, lng]);

    return (
        <div role="region" aria-label="Bounty location map" className="h-full w-full min-w-0 overflow-hidden bg-paper-inset dark:bg-ink-inset [&_.mapboxgl-marker_svg_path:first-of-type]:!fill-olive dark:[&_.mapboxgl-marker_svg_path:first-of-type]:!fill-lime">
            <div ref={mapRef} className="w-full h-full" />
        </div>
    );
}
