"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { ToastViewport } from "./Toast";

type Props = {
    children: ReactNode;
    open: boolean;
    titleId: string;
    onClose?: () => void;
    maxWidth?: string;
};

export default function GlassModal({ children, open, titleId, onClose, maxWidth = "max-w-md" }: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    useLayoutEffect(() => {
        const dialog = ref.current;
        if (!open || !dialog) return;
        const opener = document.activeElement;
        dialog.showModal();
        return () => {
            dialog.close();
            if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
        };
    }, [open]);

    if (!open) return null;
    return (
        <dialog ref={ref} aria-labelledby={titleId}
            onCancel={event => { event.preventDefault(); onClose?.(); }}
            onClick={event => {
                if (event.target !== ref.current) return;
                const bounds = event.currentTarget.getBoundingClientRect();
                if (event.clientX < bounds.left || event.clientX > bounds.right ||
                    event.clientY < bounds.top || event.clientY > bounds.bottom) onClose?.();
            }}
            className={`pager-dialog m-0 mt-auto w-full max-w-none overflow-hidden rounded-t-panel bg-paper-surface p-0 text-paper-text shadow-overlay backdrop:bg-ink-canvas/70 dark:bg-ink-surface dark:text-ink-text lg:m-auto lg:rounded-panel ${maxWidth}`}>
            {children}
            <ToastViewport />
        </dialog>
    );
}
