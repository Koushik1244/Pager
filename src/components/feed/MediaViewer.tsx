// src\components\feed\MediaViewer.tsx

"use client";

import { useState } from "react";
import MapPreview from "./MapPreview";
import { Image as ImageIcon, Map as MapIcon } from "lucide-react";

type Props = {
    mediaUrl?: string;
    lat: number;
    lng: number;
};

export default function MediaViewer({ mediaUrl, lat, lng }: Props) {
    const [showMap, setShowMap] = useState(!mediaUrl);

    return (
        <div className="relative aspect-video w-full min-w-0 max-w-full overflow-hidden rounded-[12px] border border-borderLight bg-backgroundLight dark:border-dark-divider dark:bg-backgroundDark">
            {showMap ? (
                <MapPreview lat={lat} lng={lng} />
            ) : (
                <img
                    src={mediaUrl}
                    alt="Photo attached to this bounty"
                    className="h-full w-full max-w-full object-cover"
                />
            )}

            <button
                onClick={() => setShowMap(!showMap)}
                className="absolute right-2 top-2 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[12px] border border-light-control-border bg-cardLight px-3 text-sm font-semibold text-light-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-backgroundLight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:focus-visible:outline-dark-action dark:border-dark-control-border dark:bg-cardDark dark:text-dark-action dark:hover:bg-backgroundDark"
            >
                {showMap ? <ImageIcon size={18} aria-hidden="true" /> : <MapIcon size={18} aria-hidden="true" />}
                {showMap ? "Show image" : "Show map"}
            </button>
        </div>
    );
}
