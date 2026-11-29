"use client";

import { useEffect, useState } from "react";
import { Check, Circle, Clock3, MapPin, RotateCcw } from "lucide-react";

type Bounty = { _id: string; username: string; description: string; reward: number; location?: { address?: string }; status: string };

export default function LandingBountyPreview() {
  const [bounties, setBounties] = useState<Bounty[]>([]);
  useEffect(() => {
    fetch("/api/bounty/all").then((r) => r.json()).then((data) => setBounties(data.bounties?.slice(0, 3) || [])).catch(() => setBounties([]));
  }, []);
  const samples = [
    { _id: "sample-1", username: "maya", description: "Verify a new community garden sign is installed.", reward: 12, location: { address: "Downtown" }, status: "open" },
    { _id: "sample-2", username: "pixel", description: "Capture the opening hours at the new café.", reward: 8, location: { address: "Westside" }, status: "open" },
    { _id: "sample-3", username: "leo", description: "Check whether this pedestrian route is accessible.", reward: 15, location: { address: "Riverside" }, status: "open" },
  ];
  const shown = bounties.length ? bounties : samples;
  return (
    <div className="space-y-3">
      <p className="text-sm text-paper-muted dark:text-ink-muted">{bounties.length ? "From the feed" : "Example bounties"}</p>
      <ul className="divide-y divide-paper-line border-t dark:divide-ink-line border-paper-line dark:border-ink-line">
        {shown.map((bounty) => (
          <li key={bounty._id} className="grid min-w-0 gap-2 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(10rem,auto)] lg:items-start lg:gap-6">
            <div className="min-w-0 space-y-1">
              <p className="font-semibold [overflow-wrap:anywhere]">{bounty.description}</p>
              <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-paper-muted dark:text-ink-muted">
                <MapPin size={16} aria-hidden="true" className="shrink-0" />
                <span className="[overflow-wrap:anywhere]">{bounty.location?.address || "Address unavailable"}</span>
                <span className="[overflow-wrap:anywhere]">Posted by @{bounty.username}</span>
              </p>
              {"deadline" in bounty && typeof bounty.deadline === "string" && (
                <p className="text-sm text-paper-muted dark:text-ink-muted">
                  Ends <time dateTime={bounty.deadline} className="font-mono tabular-nums">{new Date(bounty.deadline).toLocaleString()}</time>
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
              <span className="font-mono text-sm font-semibold tabular-nums text-olive dark:text-lime">{bounty.reward} testnet USDC</span>
              <span className={`inline-flex items-center gap-1.5 rounded-field px-2 py-1 text-sm font-semibold capitalize ${bounty.status === "completed"
                ? "bg-paper-paid text-paper-paid-text dark:bg-ink-paid dark:text-mint"
                : bounty.status === "expired"
                  ? "bg-paper-alert text-paper-alert-text dark:bg-ink-alert dark:text-coral"
                  : bounty.status === "refunded"
                    ? "bg-paper-inset dark:bg-ink-inset text-paper-muted dark:text-ink-muted"
                    : "bg-paper-open text-olive dark:bg-ink-open dark:text-lime"}`}>
                {bounty.status === "completed" ? <Check size={16} aria-hidden="true" /> : bounty.status === "expired" ? <Clock3 size={16} aria-hidden="true" /> : bounty.status === "refunded" ? <RotateCcw size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
                {bounty.status}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
