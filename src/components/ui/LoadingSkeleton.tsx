export default function LoadingSkeleton({ label, variant = "list" }: {
    label: string;
    variant?: "list" | "profile";
}) {
    return (
        <div role="status">
            <span className="sr-only">{label}</span>
            <div aria-hidden="true" className="space-y-3 motion-safe:animate-pulse">
                {variant === "profile" && <div className="size-16 rounded-control bg-paper-inset dark:bg-ink-inset" />}
                {[0, 1, 2].map(row => (
                    <div key={row} className="space-y-3 rounded-panel border border-paper-line p-4 dark:border-ink-line">
                        <div className="h-4 w-1/3 rounded-field bg-paper-inset dark:bg-ink-inset" />
                        <div className="h-3 w-2/3 rounded-field bg-paper-inset dark:bg-ink-inset" />
                    </div>
                ))}
            </div>
        </div>
    );
}
