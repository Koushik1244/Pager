// src\components\feed\MediaViewer.tsx

"use client";

import { useState } from "react";
import MapPreview from "./MapPreview";
import { Image as ImageIcon, Map as MapIcon } from "lucide-react";

type Props = {
    mediaUrl?: string | null;
    lat?: number | null;
    lng?: number | null;
};

export default function MediaViewer({ mediaUrl, lat, lng }: Props) {
    const imageSrc = typeof mediaUrl === "string" ? mediaUrl.trim() : "";
    const hasCoordinates = typeof lat === "number" && typeof lng === "number"
        && Number.isFinite(lat) && Number.isFinite(lng);
    const [showMap, setShowMap] = useState(!imageSrc);
    const showMapPreview = hasCoordinates && (showMap || !imageSrc);

    if (!imageSrc && !hasCoordinates) return null;

    return (
        <div className="relative aspect-video w-full min-w-0 max-w-full overflow-hidden rounded-control border border-paper-line bg-paper-inset dark:border-ink-line dark:bg-ink-inset">
            {showMapPreview ? (
                <MapPreview lat={lat} lng={lng} />
            ) : (
                <img
                    src={imageSrc}
                    alt="Photo attached to this bounty"
                    className="h-full w-full max-w-full object-cover"
                />
            )}

            {imageSrc && hasCoordinates && (
                <button
                    onClick={() => setShowMap(!showMap)}
                    className="absolute right-2 top-2 bg-paper-surface dark:bg-ink-surface inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control px-4 py-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                >
                    {showMap ? <ImageIcon size={18} aria-hidden="true" /> : <MapIcon size={18} aria-hidden="true" />}
                    {showMap ? "Show image" : "Show map"}
                </button>
            )}
        </div>
    );
}
