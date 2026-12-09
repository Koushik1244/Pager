"use client";

import LoadingSkeleton from "@/components/ui/LoadingSkeleton";

import { useCallback, useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import axios from "axios";
import { Check, Circle, Clock3, MapPin, RotateCcw } from "lucide-react";
import { getBountyCategoryLabel } from "@/lib/bounty-categories";

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

export default function BountyMap() {
    const mapContainer = useRef<HTMLDivElement>(null);
    const mapRef = useRef<mapboxgl.Map | null>(null);
    const markersRef = useRef<mapboxgl.Marker[]>([]);
    const [bounties, setBounties] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch bounties
    const fetchBounties = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await axios.get("/api/bounty/all");
            setBounties(res.data.bounties ?? []);
        } catch (err) {
            console.error("Failed to load bounties:", err);
            setError("We couldn't load map bounties. Check your connection and try again.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchBounties();
    }, [fetchBounties]);

    // Initialize map
    useEffect(() => {
        if (!mapContainer.current || !mapboxgl.accessToken || !mapboxgl.supported()) return;

        mapRef.current = new mapboxgl.Map({
            container: mapContainer.current,
            style: "mapbox://styles/mapbox/dark-v11", // Better for dark mode
            center: [78.9629, 20.5937], // India center
            zoom: 3,
        });

        mapRef.current.addControl(new mapboxgl.NavigationControl(), "top-right");
        return () => {
            markersRef.current.forEach(marker => marker.remove());
            markersRef.current = [];
            mapRef.current?.remove();
            mapRef.current = null;
        };
    }, []);

    // Add markers
    useEffect(() => {
        if (!mapRef.current) return;

        // Remove old markers
        markersRef.current.forEach(marker => marker.remove());
        markersRef.current = [];

        bounties.forEach((bounty) => {
            const lat = bounty.location?.lat;
            const lng = bounty.location?.lng;

            if (lat == null || lng == null) return;

            const el = document.createElement("div");
            el.setAttribute("aria-label", `Show map pin for ${bounty.description}`);

            el.className = `
                h-11 w-11 cursor-pointer rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime after:absolute after:inset-3 after:border-2 after:border-ink-canvas
                ${bounty.status === "completed"
                    ? "after:rounded-field after:bg-mint"
                    : "after:rounded-full after:bg-lime"}
            `;

            const popupContent = document.createElement("div");
            popupContent.className = "grid min-w-0 gap-2 p-3 pr-10 font-body text-sm leading-normal text-paper-text dark:text-ink-text";

            const username = document.createElement("p");
            username.className = "font-semibold [overflow-wrap:anywhere]";
            username.textContent = `@${bounty.username}`;

            const description = document.createElement("p");
            description.className = "[overflow-wrap:anywhere] text-paper-muted dark:text-ink-muted";
            description.textContent = `${bounty.description.slice(0, 80)}...`;

            const reward = document.createElement("p");
            reward.className = "font-mono font-semibold tabular-nums text-olive dark:text-lime";
            reward.textContent = `${bounty.reward} testnet USDC`;

            const status = document.createElement("p");
            status.className = "inline-flex items-center gap-1.5 text-paper-muted dark:text-ink-muted";
            status.textContent = bounty.status === "completed" ? "Completed" : "Bounty location";

            const category = document.createElement("span");
            category.className = "bounty-category";
            category.textContent = getBountyCategoryLabel(bounty.category);

            popupContent.append(username, description, category, reward, status);
            const popup = new mapboxgl.Popup({ offset: 20 }).setDOMContent(popupContent);

            const marker = new mapboxgl.Marker(el)
                .setLngLat([lng, lat])
                .setPopup(popup)
                .addTo(mapRef.current!);

            markersRef.current.push(marker);
        });
    }, [bounties]);


    return (
        <div className="grid min-h-0 min-w-0 grid-rows-[minmax(15rem,1fr)_auto] lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)] lg:grid-rows-1 lg:overflow-hidden lg:rounded-panel lg:border border-paper-line dark:border-ink-line">
            <div className="relative min-h-0 min-w-0">
                <div
                    ref={mapContainer}
                    role="region"
                    aria-label="Interactive bounty map"
                    className="h-[58dvh] min-h-60 w-full bg-ink-inset lg:h-full lg:min-h-0
                        [&_.mapboxgl-ctrl-group_button]:h-11 [&_.mapboxgl-ctrl-group_button]:w-11
                        [&_.mapboxgl-ctrl-group_button:focus-visible]:outline [&_.mapboxgl-ctrl-group_button:focus-visible]:outline-2 [&_.mapboxgl-ctrl-group_button:focus-visible]:outline-olive
                        [&_.mapboxgl-popup-content]:rounded-control [&_.mapboxgl-popup-content]:bg-paper-surface [&_.mapboxgl-popup-content]:p-0 dark:[&_.mapboxgl-popup-content]:bg-ink-surface
                        [&_.mapboxgl-popup-close-button]:min-h-11 [&_.mapboxgl-popup-close-button]:min-w-11 [&_.mapboxgl-popup-close-button]:rounded-control [&_.mapboxgl-popup-close-button]:text-xl [&_.mapboxgl-popup-close-button]:text-olive dark:[&_.mapboxgl-popup-close-button]:text-lime [&_.mapboxgl-popup-close-button:focus-visible]:outline [&_.mapboxgl-popup-close-button:focus-visible]:outline-2 [&_.mapboxgl-popup-close-button:focus-visible]:outline-olive dark:[&_.mapboxgl-popup-close-button:focus-visible]:outline-lime"
                />
                {!loading && !error && !mapboxgl.accessToken && (
                    <p className="absolute inset-x-3 top-3 rounded-control bg-paper-surface p-3 text-sm dark:bg-ink-surface">
                        The interactive map is unavailable. Browse bounty locations in the list.
                    </p>
                )}
                {loading && (
                    <div className="absolute inset-0 z-10 grid place-items-center px-4 bg-paper-surface dark:bg-ink-surface">
                        <div className="w-full max-w-md"><LoadingSkeleton label="Loading map and bounties" /></div>
                    </div>
                )}
                {!loading && error && (
                    <div role="alert" className="absolute inset-x-3 top-3 z-10 max-w-sm space-y-3 rounded-control p-4 bg-paper-alert text-paper-alert-text dark:bg-ink-alert dark:text-coral">
                        <p className="text-sm">{error}</p>
                        <button onClick={() => void fetchBounties()} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">Retry</button>
                    </div>
                )}
                {!loading && !error && bounties.length === 0 && (
                    <div className="absolute left-3 top-3 z-10 w-[calc(100%-5rem)] max-w-sm rounded-control p-4 bg-paper-surface dark:bg-ink-surface">
                        <p className="font-semibold">No bounties to show yet</p>
                        <p className="mt-1 text-sm text-paper-muted dark:text-ink-muted">Posted bounties with locations will appear on the map.</p>
                    </div>
                )}
            </div>

            <section aria-labelledby="map-results-title" className="relative z-10 min-h-0 min-w-0 rounded-t-panel border-t lg:overflow-y-auto lg:rounded-none lg:border-l lg:border-t-0 bg-paper-surface dark:bg-ink-surface border-paper-line dark:border-ink-line">
                <header className="sticky top-0 z-10 space-y-1 border-b px-4 py-4 sm:px-6 border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
                    <h2 id="map-results-title" className="font-display text-xl font-bold leading-tight">Bounties on the map</h2>
                    <p className="text-sm text-paper-muted dark:text-ink-muted">Compare rewards and deadlines, then find the matching pin.</p>
                </header>
                <ul className="divide-y divide-paper-line px-4 dark:divide-ink-line sm:px-6">
                    {bounties.map((bounty) => (
                        <li key={bounty._id} className="min-w-0 space-y-2 py-4">
                            <h3 className="font-semibold [overflow-wrap:anywhere]">{bounty.description}</h3>
                            <p className="flex items-start gap-2 text-sm text-paper-muted dark:text-ink-muted">
                                <MapPin size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                                <span className="min-w-0 [overflow-wrap:anywhere]">{bounty.location?.address || "Address unavailable"}</span>
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-sm font-semibold tabular-nums text-olive dark:text-lime">{bounty.reward} testnet USDC</span>
                                <span className={`inline-flex items-center gap-1.5 rounded-field px-2 py-1 text-sm font-semibold capitalize ${bounty.status === "completed"
                                    ? "bg-paper-paid text-paper-paid-text dark:bg-ink-paid dark:text-mint"
                                    : bounty.status === "expired"
                                        ? "bg-paper-alert text-paper-alert-text dark:bg-ink-alert dark:text-coral"
                                        : bounty.status === "refunded"
                                            ? "bg-paper-inset dark:bg-ink-inset text-paper-muted dark:text-ink-muted"
                                            : "bg-paper-open text-olive dark:bg-ink-open dark:text-lime" }`}>
                                    {bounty.status === "completed" ? <Check size={16} aria-hidden="true" /> : bounty.status === "expired" ? <Clock3 size={16} aria-hidden="true" /> : bounty.status === "refunded" ? <RotateCcw size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
                                    {bounty.status}
                                </span>
                                <span className="bounty-category">
                                    <span className="sr-only">Category: </span>{getBountyCategoryLabel(bounty.category)}
                                </span>
                            </div>
                            <p className="text-sm text-paper-muted dark:text-ink-muted">
                                Ends <time dateTime={bounty.deadline} className="font-mono tabular-nums">{new Date(bounty.deadline).toLocaleString()}</time>
                            </p>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}
