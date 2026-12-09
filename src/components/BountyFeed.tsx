// src\components\BountyFeed.tsx

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useUser } from "@/context/UserContext";
import BountyCard, { type SubmissionStatus } from "./feed/BountyCard";
import HunterSubmissionModal from "./modals/HunterSubmissionModal";
import { useToast } from "@/components/ui/Toast";
import { signAction } from "@/lib/signAction";
import { NEARBY_KM } from "@/lib/recommendations";

type FeedSubmission = {
    status: SubmissionStatus;
    hunterWallet?: string;
    username?: string;
};

type SubmissionsMap = Partial<Record<string, FeedSubmission[]>>;
type FeedMode = "for-you" | "nearby" | "recent";
type FeedRequest = { mode: "recent" } | { mode: "nearby"; lat: number; lng: number }
    | ({ mode: "for-you" } & Awaited<ReturnType<typeof signAction>>);
const tabs = [["for-you", "For You"], ["nearby", "Nearby"], ["recent", "Recent"]] as const;

export default function BountyFeed() {
    const { user } = useUser();
    return <FeedViews key={user?.walletAddress ?? ""} wallet={user?.walletAddress} />;
}

function FeedViews({ wallet }: { wallet?: string }) {
    const [mode, setMode] = useState<FeedMode>("recent");
    const [request, setRequest] = useState<FeedRequest | null>({ mode: "recent" });
    const [issue, setIssue] = useState("");
    const selection = useRef(0);

    async function select(next: FeedMode) {
        const current = ++selection.current;
        setMode(next);
        setIssue("");
        setRequest(null);
        let options: FeedRequest;
        try {
            if (next === "nearby") {
                if (!navigator.geolocation) throw new Error("Location unavailable");
                const { coords } = await new Promise<GeolocationPosition>((resolve, reject) =>
                    navigator.geolocation.getCurrentPosition(resolve, reject, { maximumAge: 60_000, timeout: 10_000 })
                );
                options = { mode: next, lat: Number(coords.latitude.toFixed(3)), lng: Number(coords.longitude.toFixed(3)) };
            } else if (next === "for-you") {
                if (!wallet) throw new Error("Wallet required");
                const auth = await signAction("bounty/recommended", "for-you");
                if (auth.walletAddress.toLowerCase() !== wallet.toLowerCase()) throw new Error("Wrong wallet");
                options = { mode: next, ...auth };
            } else {
                options = { mode: next };
            }
            if (current === selection.current) setRequest(options);
        } catch {
            if (current !== selection.current) return;
            setIssue(next === "nearby" ? "Allow location access to find nearby bounties, or browse Recent."
                : wallet ? "Sign with your connected wallet to see personalized bounties." : "Connect your wallet to see personalized bounties.");
        }
    }

    return (
        <div className="grid min-w-0 gap-4">
            <div role="group" aria-label="Bounty feed order" className="flex gap-1 border-b border-paper-line dark:border-ink-line">
                {tabs.map(([value, label]) => <button key={value} type="button" aria-pressed={mode === value} onClick={() => void select(value)}
                    className={`min-h-11 border-b-2 px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-olive dark:focus-visible:outline-lime ${mode === value ? "border-olive text-olive dark:border-lime dark:text-lime" : "border-transparent text-paper-muted hover:text-paper-text dark:text-ink-muted dark:hover:text-ink-text"}`}>
                    {label}
                </button>)}
            </div>
            {issue ? <p role="status" className="text-sm text-paper-muted dark:text-ink-muted">{issue}</p>
                : request ? <FeedResults key={selection.current} request={request} retry={() => void select(mode)} />
                : <p role="status" className="text-sm text-paper-muted dark:text-ink-muted">{mode === "nearby" ? "Finding your location…" : "Waiting for wallet signature…"}</p>}
        </div>
    );
}

function FeedResults({ request, retry }: { request: FeedRequest; retry: () => void }) {
    const { user } = useUser();

    const [bounties, setBounties] = useState<{ _id: string }[]>([]);
    const [submissionsMap, setSubmissionsMap] = useState<SubmissionsMap>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const showToast = useToast();

    // Hunter modal
    const [submitBountyId, setSubmitBountyId] = useState<string | null>(null);

    const fetchSubmissions = async (bountyId: string) => {
        const res = await axios.get<{ submissions: FeedSubmission[] }>(`/api/submission/by-bounty/${bountyId}`);
        const submissions = res.data?.submissions;
        if (!Array.isArray(submissions)) throw new Error("Invalid submissions response");
        return submissions;
    };

    // Optimized feed loading
    const fetchBounties = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const res = request.mode === "recent"
                ? await axios.get<{ bounties: { _id: string }[] }>("/api/bounty/all")
                : await axios.post<{ bounties: { _id: string }[] }>("/api/bounty/recommended", request);
            const bountiesData = res.data.bounties;

            setBounties(bountiesData);

            // A failed submission request should only affect its own badge.
            const results = await Promise.allSettled(
                bountiesData.map(async (bounty) => {
                    const subs = await fetchSubmissions(bounty._id);
                    return { id: bounty._id, subs };
                })
            );

            const map: SubmissionsMap = {};
            results.forEach((result) => {
                if (result.status === "fulfilled") {
                    const { id, subs } = result.value;
                    map[id] = subs;
                }
            });

            setSubmissionsMap(map);
        } catch (err) {
            console.error("Feed load failed:", err);
            setError("We couldn't load the bounty feed. Check your connection and try again.");
        } finally {
            setLoading(false);
        }

    }, [request]);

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

    const retryButton = (
        <button onClick={retry} className="mt-3 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">Retry</button>
    );

    if (error) {
        return (
            <div role="alert" className="rounded-panel bg-paper-alert p-4 text-sm leading-normal text-paper-alert-text dark:bg-ink-alert dark:text-coral">
                <p>{error}</p>
                {retryButton}
            </div>
        );
    }

    if (bounties.length === 0) {
        return (
            <div className="rounded-panel border border-paper-line bg-paper-surface p-4 text-paper-text dark:border-ink-line dark:bg-ink-surface dark:text-ink-text">
                <h2 className="font-display text-xl font-bold leading-tight">{request.mode === "nearby" ? "No bounties nearby" : "No bounties yet"}</h2>
                <p className="mt-2 text-base leading-normal text-paper-muted dark:text-ink-muted">{request.mode === "nearby" ? `No bounties within ${NEARBY_KM} km. Choose Recent to browse other locations.` : "Posted bounties will appear here."}</p>
            </div>
        );
    }

    const wallet = user?.walletAddress?.toLowerCase();
    const username = user?.username;

    return (
        <div className="grid min-w-0 grid-cols-1 gap-6">
            {bounties.some((bounty) => submissionsMap[bounty._id] === undefined) && (
                <div role="status" className="rounded-panel bg-paper-alert p-4 text-sm leading-normal text-paper-alert-text dark:bg-ink-alert dark:text-coral">
                    <p>Some submission details did not load.</p>
                    {retryButton}
                </div>
            )}
            {bounties.map((bounty) => {
                const submissions = submissionsMap[bounty._id];
                const mySubmission = submissions?.find((submission) =>
                    wallet && submission.hunterWallet?.toLowerCase() === wallet
                ) ?? submissions?.find((submission) => username && submission.username === username);

                return (
                    <BountyCard
                        key={bounty._id}
                        bounty={bounty}
                        submissionCount={submissions?.length}
                        pendingCount={submissions?.filter((submission) => submission.status === "pending").length}
                        mySubmissionStatus={mySubmission?.status}
                        paidHunterUsername={submissions?.find((submission) => submission.status === "approved")?.username}
                        onAccept={(id: string) => {
                            if (!user) {
                                showToast("Connect your wallet to accept a bounty.", "info");
                                return;
                            }
                            setSubmitBountyId(id);
                        }}
                    />
                );
            })}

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
