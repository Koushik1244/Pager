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
    <main className="min-h-screen bg-backgroundLight text-textMainLight dark:bg-backgroundDark dark:text-textMainDark">
      <section className="mx-auto grid w-full max-w-xl grid-cols-1 gap-6 px-4 pb-28 pt-6 sm:px-6 sm:pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-borderLight pb-4 dark:border-dark-divider">
          <div className="min-w-0">
            <h1 className="break-words text-[1.75rem] font-bold leading-[1.2] tracking-[-0.02em]">Local bounties</h1>
            <p className="mt-2 text-base leading-normal text-light-muted dark:text-dark-muted">
              Find a task and submit proof from the location.
            </p>
          </div>
          {user && <button onClick={() => setOpen(true)} className="hidden min-h-11 min-w-11 items-center rounded-[12px] bg-light-action px-4 py-3 text-sm font-semibold text-light-on-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:bg-dark-action dark:text-dark-on-action dark:hover:bg-dark-action-hover dark:focus-visible:outline-dark-action sm:inline-flex">Post a bounty</button>}
        </div>
        {!user && (
          <p className="border-b border-borderLight pb-4 text-sm leading-normal text-light-muted dark:border-dark-divider dark:text-dark-muted">
            Connect your wallet to post a bounty or submit proof.
          </p>
        )}
        <BountyFeed />
      </section>
      {user && <FloatingActionButton onClick={() => setOpen(true)} />}
      <BountyModal open={open} onClose={() => setOpen(false)} />
    </main>
  );
}
