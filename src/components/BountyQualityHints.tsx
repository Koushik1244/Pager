"use client";

import { useEffect, useState } from "react";
import { id } from "ethers";
import { localQualityHints, QUALITY_HINTS, type QualityHint } from "@/lib/bounty-draft";
import { signAction } from "@/lib/signAction";

export default function BountyQualityHints({ description }: { description: string }) {
    const [enabled, setEnabled] = useState(false);
    const [checking, setChecking] = useState(false);
    const [reply, setReply] = useState<{ draft: string; hints?: QualityHint[]; message: string } | null>(null);
    const draft = description.trim().slice(0, 2000);
    const current = reply?.draft === draft ? reply : null;
    const hints = current?.hints ?? localQualityHints(draft);

    useEffect(() => {
        const controller = new AbortController();
        fetch("/api/ai/bounty-quality", { signal: controller.signal })
            .then(response => response.ok ? response.json() : null)
            .then(data => setEnabled(data?.enabled === true)).catch(() => {});
        return () => controller.abort();
    }, []);

    async function review() {
        setChecking(true);
        try {
            const auth = await signAction("bounty/quality", id(draft));
            const response = await fetch("/api/ai/bounty-quality", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...auth, description: draft }),
            });
            if (!response.ok) throw new Error("Review unavailable");
            const result = await response.json();
            setReply({ draft, hints: result.hints, message: result.reviewed
                ? (result.hints.length ? "" : "Your description gives the hunter a clear task.")
                : "The wording model is unavailable. You can still post." });
        } catch {
            setReply({ draft, message: "Wording review was skipped. You can still post." });
        } finally {
            setChecking(false);
        }
    }

    if (!draft) return null;
    return (
        <div className="space-y-1 text-sm text-paper-muted dark:text-ink-muted">
            {hints.length > 0 && <ul aria-label="Optional wording suggestions" className="list-disc pl-5">
                {hints.map(hint => <li key={hint}>{QUALITY_HINTS[hint]}</li>)}
            </ul>}
            {enabled && <button type="button" disabled={checking} onClick={review}
                className="min-h-11 rounded-field font-semibold text-olive underline dark:text-lime">
                {checking ? "Reviewing wording…" : "Sign to review wording"}
            </button>}
            <p role="status">{current?.message}</p>
        </div>
    );
}
