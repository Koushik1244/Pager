"use client";

import GlassModal from "../ui/GlassModal";

type Props = {
    open: boolean;
    username: string;
    setUsername: (v: string) => void;
    onSave: () => void;
    onClose?: () => void;
};

export default function CreateUsernameModal({
    open,
    username,
    setUsername,
    onSave,
    onClose,
}: Props) {
    const suggestions = ["pager_0x", "explorer_nyc", "web3_local"];

    return (
        <GlassModal titleId="choose-username-title" onClose={onClose} open={open} maxWidth="lg:max-w-md">
            <section className="flex max-h-[calc(100dvh-1rem)] min-w-0 flex-col overflow-hidden lg:max-h-[calc(100dvh-3rem)]">
                <header className="flex shrink-0 items-start justify-between gap-3 border-b px-4 py-4 sm:px-6 border-paper-line dark:border-ink-line">
                    <div>
                        <h2 id="choose-username-title" className="font-display text-xl font-bold leading-tight">Choose your username</h2>
                        <p className="mt-1 text-sm text-paper-muted dark:text-ink-muted">Other people can find you by this name.</p>
                    </div>
                    <button type="button" onClick={onClose} className="min-h-11 px-2 font-semibold underline">Cancel</button>
                </header>
                <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
                    <div className="space-y-2">
                        <label htmlFor="setup-username" className="block text-sm font-semibold">Username</label>
                        <input
                            id="setup-username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Enter a username"
                            className="min-h-12 w-full min-w-0 rounded-field border border-paper-control bg-paper-surface px-3 py-2 text-base text-paper-text placeholder:text-paper-muted dark:border-ink-control dark:bg-ink-inset dark:text-ink-text dark:placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime"
                        />
                    </div>
                    <div className="space-y-2">
                        <p className="text-sm font-semibold">Suggestions</p>
                        <div className="flex flex-wrap gap-2">
                            {suggestions.map((name) => (
                                <button
                                    key={name}
                                    type="button"
                                    onClick={() => setUsername(name)}
                                    className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control px-4 py-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                                >
                                    {name}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                <footer className="sticky bottom-0 shrink-0 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
                    <button
                        onClick={onSave}
                        disabled={!username.trim()}
                        className="w-full inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:bg-paper-inset disabled:text-paper-muted dark:disabled:bg-ink-inset dark:disabled:text-ink-muted"
                    >
                        Continue to feed
                    </button>
                </footer>
            </section>
        </GlassModal>
    );
}
