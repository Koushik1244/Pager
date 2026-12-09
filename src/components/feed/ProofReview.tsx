"use client";

import { useState } from "react";
import { signAction } from "@/lib/signAction";
import type { ProofReview as Review } from "@/lib/submission-review";

const statusText = {
    pending: "The photo is being reviewed. Check again in a moment.",
    unavailable: "A vision model is unavailable. You can still review the photo yourself.",
    "not-requested": "This proof is available for manual review.",
    unsupported: "This photo format or source is unavailable for model review.",
    failed: "The model could not assess this photo. You can try again in a minute.",
};

export default function ProofReview({ submissionId }: { submissionId: string }) {
    const [review, setReview] = useState<Review | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function load() {
        setBusy(true);
        setError("");
        try {
            const signature = await signAction("ai/verify-submission", submissionId);
            const reply = await fetch("/api/ai/verify-submission", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ submissionId, ...signature }),
            });
            if (!reply.ok) throw new Error();
            setReview((await reply.json()).review);
        } catch {
            setError("Could not open the review. Connect the creator wallet and sign the request to try again.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <section aria-label="Advisory photo review" className="space-y-2 border-t border-paper-line pt-2 text-sm dark:border-ink-line">
            {review?.status !== "complete" && review?.status !== "not-requested" && (
                <button type="button" onClick={load} disabled={busy}
                    className="min-h-11 rounded-control px-2 font-semibold text-olive hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 dark:text-lime">
                    {busy ? "Opening photo review…" : review ? "Check photo review again" : "View private photo review"}
                </button>
            )}
            <div aria-live="polite" className="space-y-2">
                {error && <p>{error}</p>}
                {review?.status === "complete" ? (
                    <>
                        <p className="font-semibold">Photo match estimate <span className="font-mono tabular-nums">{review.assessment.aiMatchScore}/100</span></p>
                        <p className="leading-normal [overflow-wrap:anywhere]">{review.assessment.aiReasoning}</p>
                        {review.assessment.fraudFlag && (
                            <p className="rounded-field bg-paper-alert p-2 text-paper-alert-text dark:bg-ink-alert dark:text-coral">
                                <strong>Check the image. </strong>{review.assessment.fraudReason}
                            </p>
                        )}
                        <p className="text-paper-muted dark:text-ink-muted">Model observations can be wrong. Review the photo before deciding on payment.</p>
                    </>
                ) : review && <p>{statusText[review.status]}</p>}
            </div>
        </section>
    );
}
