"use client";

import GlassModal from "../ui/GlassModal";
import { X } from "lucide-react";

type Props = {
    open: boolean;
    onClose: () => void;
};

export default function NotificationModal({ open, onClose }: Props) {
    return (
        <GlassModal onClose={onClose} open={open} maxWidth="max-w-md">
            <section role="dialog" aria-modal="true" aria-labelledby="notifications-title" className="flex max-h-[calc(100dvh-1rem)] min-w-0 flex-col overflow-hidden lg:max-h-[calc(100dvh-3rem)]">
                <header className="flex shrink-0 items-start justify-between gap-3 border-b px-4 py-4 sm:px-6 border-paper-line dark:border-ink-line">
                    <h2 id="notifications-title" className="self-center font-display text-xl font-bold leading-tight">Notifications</h2>
                    <button
                        onClick={onClose}
                        aria-label="Close notifications"
                        className="shrink-0 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control p-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </header>
                <div className="min-h-0 overflow-y-auto overscroll-contain px-4 py-6 sm:px-6">
                    <p className="text-base text-paper-muted dark:text-ink-muted">You’re all caught up.</p>
                </div>
            </section>
        </GlassModal>
    );
}
