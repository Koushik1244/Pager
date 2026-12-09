"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

type ToastTone = "success" | "error" | "info";
type ToastValue = { message: string; tone: ToastTone } | null;
type ToastContextValue = (message: string, tone?: ToastTone) => void;

const ToastContext = createContext<ToastContextValue>(() => {});

const ToastMessageContext = createContext<{ toast: ToastValue; dismiss: () => void }>({ toast: null, dismiss: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toast, setToast] = useState<ToastValue>(null);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const showToast = useCallback((message: string, tone: ToastTone = "info") => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        setToast({ message, tone });
        timeoutRef.current = setTimeout(() => setToast(null), 4200);
    }, []);

    useEffect(() => () => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
    }, []);

    return (
        <ToastContext.Provider value={showToast}>
            <ToastMessageContext.Provider value={{ toast, dismiss: () => setToast(null) }}>
                {children}
                <div className="global-toast"><ToastViewport /></div>
            </ToastMessageContext.Provider>
        </ToastContext.Provider>
    );
}

export function ToastViewport() {
    const { toast, dismiss } = useContext(ToastMessageContext);
    const toneClasses = toast?.tone === "error"
        ? "border-paper-alert-text bg-paper-alert text-paper-alert-text dark:border-coral dark:bg-ink-alert dark:text-coral"
        : "border-paper-control bg-paper-surface text-paper-text dark:border-ink-control dark:bg-ink-surface dark:text-ink-text";
    return (
            <div className="pointer-events-none fixed right-4 top-4 z-[10000] w-[min(24rem,calc(100vw-2rem))]" aria-live="polite" aria-atomic="true">
                {toast && (
                    <div
                        role={toast.tone === "error" ? "alert" : "status"}
                        className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-xl backdrop-blur ${toneClasses}`}
                    >
                        <p className="flex-1 text-sm font-medium">{toast.message}</p>
                        <button
                            type="button"
                            aria-label="Dismiss notification"
                            onClick={dismiss}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center text-current"
                        >
                            ×
                        </button>
                    </div>
                )}
            </div>
    );
}

export function useToast() {
    return useContext(ToastContext);
}
