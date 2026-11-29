"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import axios from "axios";
import BountyCard from "@/components/feed/BountyCard";
import SubmissionCard from "@/components/feed/SubmissionCard";
import HunterSubmissionModal from "@/components/modals/HunterSubmissionModal";
import { useUser } from "@/context/UserContext";
import { useToast } from "@/components/ui/Toast";

export default function BountyDetailPage() {
    const { id } = useParams<{ id: string }>();
    const { user } = useUser();
    const showToast = useToast();
    const [bounty, setBounty] = useState<any | null>(null);
    const [submissions, setSubmissions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [submissionOpen, setSubmissionOpen] = useState(false);

    const loadBounty = useCallback(async () => {
        if (!id) return;
        try {
            setLoading(true);
            setError("");
            const [bountyResponse, submissionResponse] = await Promise.all([
                axios.get(`/api/bounty/${encodeURIComponent(id)}`),
                axios.get(`/api/submission/by-bounty/${encodeURIComponent(id)}`),
            ]);
            setBounty(bountyResponse.data.bounty);
            setSubmissions(submissionResponse.data.submissions ?? []);
        } catch (requestError) {
            setError(axios.isAxiosError(requestError) && requestError.response?.status === 404
                ? "Bounty not found"
                : "Could not load this bounty.");
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        void loadBounty();
    }, [loadBounty]);

    if (loading) {
        return <p role="status" className="mx-auto w-full min-w-0 max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8 2xl:px-12 text-base text-paper-muted dark:text-ink-muted">Loading bounty...</p>;
    }

    if (error || !bounty) {
        return <p role="alert" className="mx-auto w-full min-w-0 max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8 2xl:px-12 text-base text-paper-muted dark:text-ink-muted">{error || "Bounty not found"}</p>;
    }

    return (
        <main className="mx-auto min-w-0 max-w-[54rem] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
            <section>
                <h1 className="mb-4 font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.024em]">Bounty details</h1>
                <BountyCard
                    bounty={bounty}
                    onAccept={() => {
                        if (!user) {
                            showToast("Connect your wallet to accept a bounty.", "info");
                            return;
                        }
                        setSubmissionOpen(true);
                    }}
                />
            </section>

            <section className="min-w-0 space-y-4 border-t pt-4 border-paper-line dark:border-ink-line">
                <h2 className="font-display text-xl font-bold leading-tight">Submissions ({submissions.length})</h2>
                {submissions.length === 0 ? (
                    <p className="text-sm text-paper-muted dark:text-ink-muted">No submissions yet.</p>
                ) : (
                    submissions.map((submission) => (
                        <SubmissionCard
                            key={submission._id}
                            submission={submission}
                            bounty={bounty}
                            onApproved={loadBounty}
                        />
                    ))
                )}
            </section>

            <HunterSubmissionModal
                open={submissionOpen}
                bountyId={bounty._id}
                bounty={bounty}
                onClose={() => setSubmissionOpen(false)}
                onSubmitted={loadBounty}
            />
        </main>
    );
}
