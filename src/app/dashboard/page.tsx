"use client";

import { useState } from "react";
import BountyFeed from "@/components/BountyFeed";
import BountyModal from "@/components/BountyModal";
import FloatingActionButton from "@/components/FloatingActionButton";
import { useUser } from "@/context/UserContext";

export default function DashboardPage() {
  const [open, setOpen] = useState(false);
  const { user } = useUser();

  return (
    <main className="mx-auto w-full min-w-0 max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8 2xl:px-12 text-paper-text dark:text-ink-text">
      <header className="mb-6 flex min-w-0 flex-wrap items-end justify-between gap-4 border-b pb-4 border-paper-line dark:border-ink-line">
        <div className="min-w-0">
          <h1 className="font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.024em]">Local bounties</h1>
          <p className="mt-2 max-w-prose text-base text-paper-muted dark:text-ink-muted">Find a task and submit proof from the location.</p>
        </div>
        {user && (
          <button
            onClick={() => setOpen(true)}
            className="hidden sm:inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
          >
            Post a bounty
          </button>
        )}
      </header>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,45rem)_minmax(15rem,1fr)] xl:grid-cols-[minmax(0,45rem)_minmax(17rem,21.25rem)] xl:gap-8">
        <section aria-label="Bounty feed" className="min-w-0 space-y-4 pb-20 lg:pb-0">
          {!user && (
            <p className="border-b pb-4 text-sm leading-normal border-paper-line dark:border-ink-line text-paper-muted dark:text-ink-muted">
              Connect your wallet to post a bounty or submit proof.
            </p>
          )}
          <BountyFeed />
        </section>

        <aside aria-labelledby="dashboard-guide-title" className="hidden min-w-0 space-y-4 rounded-panel border p-5 lg:sticky lg:top-8 lg:block lg:self-start xl:p-6 border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
          <h2 id="dashboard-guide-title" className="font-display text-xl font-bold">How Pager works</h2>
          <ol className="space-y-3">
            <li className="grid grid-cols-[1.5rem_1fr] gap-2">
              <span aria-hidden="true" className="font-mono text-sm text-olive dark:text-lime">01</span>
              <div>
                <p className="font-semibold">Post a local task</p>
                <p className="text-sm text-paper-muted dark:text-ink-muted">Pin the location and lock a testnet reward.</p>
              </div>
            </li>
            <li className="grid grid-cols-[1.5rem_1fr] gap-2">
              <span aria-hidden="true" className="font-mono text-sm text-olive dark:text-lime">02</span>
              <div>
                <p className="font-semibold">Submit proof from the location</p>
                <p className="text-sm text-paper-muted dark:text-ink-muted">A hunter visits the pin and captures a live photo.</p>
              </div>
            </li>
            <li className="grid grid-cols-[1.5rem_1fr] gap-2">
              <span aria-hidden="true" className="font-mono text-sm text-olive dark:text-lime">03</span>
              <div>
                <p className="font-semibold">Review and approve</p>
                <p className="text-sm text-paper-muted dark:text-ink-muted">The creator selects proof to release the reward.</p>
              </div>
            </li>
          </ol>
          <p className="border-t pt-4 text-sm border-paper-line dark:border-ink-line text-paper-muted dark:text-ink-muted">
            <strong className="text-paper-text dark:text-ink-text">Testnet funds.</strong> Rewards use testnet USDC and have no real-world value.
          </p>
          {user && (
            <button
              onClick={() => setOpen(true)}
              className="w-full inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
            >
              Post a bounty
            </button>
          )}
        </aside>
      </div>

      {user && <FloatingActionButton onClick={() => setOpen(true)} />}
      <BountyModal open={open} onClose={() => setOpen(false)} />
    </main>
  );
}
