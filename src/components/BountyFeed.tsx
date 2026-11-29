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
                    <div key={item} className="overflow-hidden rounded-[16px] border border-borderLight bg-cardLight p-4 motion-safe:animate-pulse dark:border-dark-divider dark:bg-cardDark">
                        <div className="mb-5 flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-backgroundLight dark:bg-backgroundDark" />
                            <div className="space-y-2"><div className="h-3 w-28 rounded bg-backgroundLight dark:bg-backgroundDark" /><div className="h-2 w-20 rounded bg-backgroundLight dark:bg-backgroundDark" /></div>
                        </div>
                        <div className="mb-4 h-4 w-3/4 rounded bg-backgroundLight dark:bg-backgroundDark" />
                        <div className="aspect-video rounded-[12px] bg-backgroundLight dark:bg-backgroundDark" />
                    </div>
                ))}
            </div>
        );
    }

    if (error) {
        return (
            <div role="alert" className="rounded-[16px] bg-light-error-surface p-4 text-sm leading-normal text-light-error-text dark:bg-dark-error-surface dark:text-dark-error-text">
                <p>{error}</p>
                <button onClick={() => void fetchBounties()} className="mt-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-[12px] bg-light-action px-4 py-3 text-sm font-semibold text-light-on-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:focus-visible:outline-dark-action dark:bg-dark-action dark:text-dark-on-action dark:hover:bg-dark-action-hover">Retry</button>
            </div>
        );
    }

    if (bounties.length === 0) {
        return (
            <div className="rounded-[16px] border border-borderLight bg-cardLight p-4 text-textMainLight dark:border-dark-divider dark:bg-cardDark dark:text-textMainDark">
                <h2 className="text-xl font-bold leading-[1.3]">No bounties yet</h2>
                <p className="mt-2 text-base leading-normal text-light-muted dark:text-dark-muted">New bounties will appear here when they?re posted.</p>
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
                        <p className="px-4 text-sm leading-normal text-light-muted dark:text-dark-muted">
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
