"use client";

import { ArrowRight, Circle, MapPin } from "lucide-react";
import type { ReactNode } from "react";

type TrustHeroProps = {
  onPrimaryAction?: () => void;
  onSecondaryAction: () => void;
  primaryAction?: ReactNode;
};

export default function GlassmorphismTrustHero({ onPrimaryAction, onSecondaryAction, primaryAction }: TrustHeroProps) {
  return (
    <section aria-labelledby="landing-title" className="border-b border-paper-line dark:border-ink-line">
      <div className="grid min-w-0 items-center gap-6 mx-auto w-full min-w-0 max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8 2xl:px-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] xl:gap-12 lg:!py-12 2xl:!py-16">
        <div className="min-w-0 space-y-4">
          <h1 id="landing-title" className="max-w-[16ch] text-balance font-display text-[2.5rem] font-extrabold leading-[1.08] tracking-[-0.032em] xl:text-[3.25rem]">
            Find out what’s happening <span className="text-olive dark:text-lime">on the ground.</span>
          </h1>
          <p className="max-w-[48ch] text-base leading-relaxed text-paper-muted dark:text-ink-muted">
            Post a location bounty with testnet USDC. A nearby hunter goes to the pin and sends live photo proof for you to review.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {primaryAction || (
              <button onClick={onPrimaryAction} className="w-full sm:w-auto inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">
                Start verifying <ArrowRight size={18} aria-hidden="true" />
              </button>
            )}
            <button onClick={onSecondaryAction} className="w-full sm:w-auto inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control px-4 py-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">How Pager works</button>
          </div>
        </div>

        <figure className="min-w-0 overflow-hidden rounded-panel border border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
          <div className="relative aspect-[2/1] overflow-hidden bg-paper-inset dark:bg-ink-inset">
            <img
              src="https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&amp;fit=crop&amp;w=1200&amp;q=80"
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-field px-3 py-2 text-sm font-semibold bg-paper-surface dark:bg-ink-surface">
              <MapPin size={16} aria-hidden="true" className="text-olive dark:text-lime" /> Example location
            </span>
          </div>
          <figcaption className="min-w-0 space-y-3 p-4 sm:p-6">
            <p className="font-display text-xl font-bold leading-tight">Check the opening hours at the market</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="font-mono text-sm font-semibold tabular-nums text-olive dark:text-lime">12 testnet USDC</span>
              <span className="inline-flex items-center gap-1.5 rounded-field px-2 py-1 text-sm font-semibold bg-paper-open text-olive dark:bg-ink-open dark:text-lime"><Circle size={16} aria-hidden="true" /> Open</span>
              <span className="font-mono text-sm tabular-nums text-paper-muted dark:text-ink-muted">3h 20m left</span>
            </div>
            <p className="border-t pt-3 text-sm border-paper-line dark:border-ink-line text-paper-muted dark:text-ink-muted">Next step: visit the market entrance and submit a live photo of the hours.</p>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
