"use client";

import { Plus } from "lucide-react";

type Props = {
    onClick: () => void;
};

export default function FloatingActionButton({ onClick }: Props) {
    return (
        <button
            onClick={event => { event.currentTarget.focus(); onClick(); }}
            aria-label="Post a bounty"
            className="fixed bottom-[calc(var(--mobile-tab-bar-height)+1rem)] right-[max(1rem,env(safe-area-inset-right))] z-50 flex size-14 items-center justify-center rounded-control bg-lime text-ink-canvas shadow-overlay hover:bg-lime-hover lg:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
        >
            <Plus size={24} aria-hidden="true" />
        </button>
    );
}
