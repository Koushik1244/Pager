"use client";

import { Plus } from "lucide-react";

type Props = {
    onClick: () => void;
};

export default function FloatingActionButton({ onClick }: Props) {
    return (
        <button
            onClick={onClick}
            aria-label="Post a bounty"
            className="fixed bottom-8 right-8 z-50 flex size-14 items-center justify-center rounded-[12px] bg-light-action text-light-on-action shadow-[0_8px_24px_rgba(19,15,35,0.14)] motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:focus-visible:outline-dark-action dark:bg-dark-action dark:text-dark-on-action dark:hover:bg-dark-action-hover"
        >
            <Plus size={24} aria-hidden="true" />
        </button>
    );
}
