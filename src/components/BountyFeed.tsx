// src\components\BountyFeed.tsx

"use client";

import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useUser } from "@/context/UserContext";
import BountyCard from "./feed/BountyCard";
import SubmissionCard from "./feed/SubmissionCard";
import HunterSubmissionModal from "./modals/HunterSubmissionModal";
import { useToast } from "@/components/ui/Toast";

export default function BountyFeed() {
    const { user } = useUser();

    const [bounties, setBounties] = useState<any[]>([]);
    const [submissionsMap, setSubmissionsMap] = useState<Record<string, any[]>>(
        {}
    );
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const showToast = useToast();

    // Hunter modal
    const [submitBountyId, setSubmitBountyId] = useState<string | null>(null);

    const fetchSubmissions = async (bountyId: string) => {
        const res = await axios.get(`/api/submission/by-bounty/${bountyId}`);
        return res.data.submissions;
    };

    // Optimized feed loading
    const fetchBounties = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const res = await axios.get("/api/bounty/all");
            const bountiesData = res.data.bounties;

            setBounties(bountiesData);

            // Fetch all submissions in parallel
            const results = await Promise.all(
                bountiesData.map(async (bounty: any) => {
                    const subs = await fetchSubmissions(bounty._id);
                    return { id: bounty._id, subs };
                })
            );

            const map: Record<string, any[]> = {};
            results.forEach((r) => {
                map[r.id] = r.subs;
            });

            setSubmissionsMap(map);
        } catch (err) {
            console.error("Feed load failed:", err);
            setError("We couldn't load the bounty feed. Check your connection and try again.");
        } finally {
            setLoading(false);
        }

    }, []);

    useEffect(() => {
        void fetchBounties();
    }, [fetchBounties]);

    if (loading) {
        return (
            <div className="grid gap-4" role="status" aria-label="Loading bounty feed">
                {[0, 1, 2].map((item) => (
                    <div key={item} className="overflow-hidden rounded-panel border border-paper-line bg-paper-surface p-4 motion-safe:animate-pulse dark:border-ink-line dark:bg-ink-surface">
                        <div className="mb-5 flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-paper-inset dark:bg-ink-inset" />
                            <div className="space-y-2"><div className="h-3 w-28 rounded bg-paper-inset dark:bg-ink-inset" /><div className="h-2 w-20 rounded bg-paper-inset dark:bg-ink-inset" /></div>
                        </div>
                        <div className="mb-4 h-4 w-3/4 rounded bg-paper-inset dark:bg-ink-inset" />
                        <div className="aspect-video rounded-control bg-paper-inset dark:bg-ink-inset" />
                    </div>
                ))}
            </div>
        );
    }

    if (error) {
        return (
            <div role="alert" className="rounded-panel bg-paper-alert p-4 text-sm leading-normal text-paper-alert-text dark:bg-ink-alert dark:text-coral">
                <p>{error}</p>
                <button onClick={() => void fetchBounties()} className="mt-3 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">Retry</button>
            </div>
        );
    }

    if (bounties.length === 0) {
        return (
            <div className="rounded-panel border border-paper-line bg-paper-surface p-4 text-paper-text dark:border-ink-line dark:bg-ink-surface dark:text-ink-text">
                <h2 className="font-display text-xl font-bold leading-tight">No bounties yet</h2>
                <p className="mt-2 text-base leading-normal text-paper-muted dark:text-ink-muted">Posted bounties will appear here.</p>
            </div>
        );
    }

    return (
        <div className="grid min-w-0 grid-cols-1 gap-6">
            {bounties.map((bounty) => (
                <div key={bounty._id} className="min-w-0 space-y-3">
                    {/* Bounty */}
                    <BountyCard
                        bounty={bounty}
                        onAccept={(id: string) => {
                            if (!user) {
                                showToast("Connect your wallet to accept a bounty.", "info");
                                return;
                            }
                            setSubmitBountyId(id);
                        }}
                    />

                    {/* Submissions */}
                    {(submissionsMap[bounty._id] ?? []).length === 0 && (
                        <p className="px-4 text-sm leading-normal text-paper-muted dark:text-ink-muted">
                            No submissions yet for this bounty.
                        </p>
                    )}
                    {(submissionsMap[bounty._id] ?? []).map((sub: any) => (
                        <SubmissionCard
                            key={sub._id}
                            submission={sub}
                            bounty={bounty}
                            onApproved={fetchBounties}
                        />
                    ))}
                </div>
            ))}

            {/* Hunter Submission Modal */}
            <HunterSubmissionModal
                open={!!submitBountyId}
                bountyId={submitBountyId}
                bounty={bounties.find((bounty) => bounty._id === submitBountyId) ?? null}
                onClose={() => setSubmitBountyId(null)}
                onSubmitted={fetchBounties}
            />
        </div>
    );
}
