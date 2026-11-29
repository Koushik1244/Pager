"use client";

import { useEffect, useState } from "react";
import ModalPortal from "@/components/ModalPortal";

type Props = {
    children: React.ReactNode;
    open: boolean;  // ✅ ADD THIS
    onClose?: () => void;
    maxWidth?: string;
};

export default function GlassModal({
    children,
    open,
    onClose,
    maxWidth = "max-w-md",
}: Props) {
    const [mounted, setMounted] = useState(false);

    // Handle mount/unmount + scroll lock
    useEffect(() => {
        if (typeof window === "undefined") return;

        if (open) {
            setMounted(true);
            document.body.style.overflow = "hidden";
        } else {
            const t = setTimeout(() => setMounted(false), 250);
            document.body.style.overflow = "auto";
            return () => clearTimeout(t);
        }
    }, [open]);

    if (!mounted) return null;

    return (
        <ModalPortal>
            <div className="fixed inset-0 z-[9999] flex items-end justify-center lg:items-center lg:p-6">
                {/* Overlay */}
                <div
                    onClick={onClose}
                    aria-hidden="true"
                    className="absolute inset-0 bg-ink-canvas/70"
                />

                {/* Modal */}
                <div
                    className={`
            relative max-h-[calc(100dvh-1rem)] w-full min-w-0 overflow-y-auto overscroll-contain rounded-t-panel text-paper-text shadow-overlay dark:text-ink-text lg:max-h-[calc(100dvh-3rem)] lg:rounded-panel
            max-lg:!max-w-none ${maxWidth}
            bg-paper-surface dark:bg-ink-surface
            motion-safe:transition-opacity motion-safe:duration-[180ms]
            ${open ? "opacity-100" : "opacity-0"}
          `}
                >
                    {children}
                </div>
            </div>
        </ModalPortal>
    );
}
