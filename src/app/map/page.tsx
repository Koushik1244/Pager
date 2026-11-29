import BountyMap from "@/components/BountyMap";

export default function MapPage() {
    return (
        <main className="mx-auto flex w-full max-w-[80rem] flex-col lg:h-dvh lg:gap-4 lg:px-6 lg:py-6 xl:px-8 2xl:px-12">
            <header className="px-4 py-4 sm:px-6 lg:shrink-0 lg:p-0">
                <h1 className="font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.024em]">Bounty map</h1>
                <p className="mt-1 text-sm text-paper-muted dark:text-ink-muted">Tap a pin to inspect its location and reward.</p>
            </header>
            <BountyMap />
        </main>
    );
}
