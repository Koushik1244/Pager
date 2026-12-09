// src\components\feed\BountyCard.tsx

"use client";

import { useState } from "react";
import { formatTimeAgo } from "@/lib/utils";
import { getBountyCategoryLabel } from "@/lib/bounty-categories";
import MediaViewer from "./MediaViewer";
import { useUser } from "@/context/UserContext";
import { Check, Circle, ClipboardList, Clock3, Files, Inbox, MapPin, MessageCircle, RotateCcw, Share2, ThumbsUp, X } from "lucide-react";
import axios from "axios";
import { ethers } from "ethers";
import { ESCROW_ABI, ESCROW_ADDRESS } from "@/lib/contracts";
import { signAction } from "@/lib/signAction";
import Link from "next/link";
import { useToast } from "@/components/ui/Toast";

const REFUND_ABI = [
    ...ESCROW_ABI,
    "function bounties(uint256) view returns (address creator, uint256 amount, bool active, uint256 deadline)",
];

const BOUNTY_FINISHED_MESSAGE = "This bounty is already finished on-chain. Reload to see its current status.";
const REFUND_REVERT_MESSAGES = new Map([
    ["Inactive", BOUNTY_FINISHED_MESSAGE],
    ["Not creator", "Only the bounty creator can request a refund."],
    ["Not expired", "This bounty has not expired yet."],
]);

export type SubmissionStatus = "pending" | "approved" | "rejected";

type Props = {
    bounty: any;
    onAccept?: (bountyId: string) => void;
    submissionCount?: number;
    pendingCount?: number;
    mySubmissionStatus?: SubmissionStatus;
    paidHunterUsername?: string;
};

const mutedBadge = "bg-paper-inset text-paper-muted dark:bg-ink-inset dark:text-ink-muted";
const proofBadges = {
    pending: {
        label: "Your proof: Pending",
        icon: Clock3,
        style: "bg-paper-info text-paper-info-text dark:bg-ink-info dark:text-aqua",
    },
    approved: {
        label: "Your proof: Approved",
        icon: Check,
        style: "bg-paper-paid text-paper-paid-text dark:bg-ink-paid dark:text-mint",
    },
    rejected: {
        label: "Your proof: Not selected",
        icon: X,
        style: mutedBadge,
    },
};

// Format the deadline for display. Transaction and button guards use their existing checks.
function formatTimeRemaining(deadline: string | number | null | undefined) {
    const minutesLeft = Math.ceil((new Date(deadline ?? Number.NaN).getTime() - Date.now()) / 60_000);
    if (!Number.isFinite(minutesLeft)) return "Deadline unavailable";
    if (minutesLeft <= 0) return "Ended";

    const hours = Math.floor(minutesLeft / 60);
    const days = Math.floor(hours / 24);
    if (days > 0) return `${days}d ${hours % 24}h left`;
    if (hours > 0) return `${hours}h ${minutesLeft % 60}m left`;
    return `${minutesLeft}m left`;
}

export default function BountyCard({
    bounty,
    onAccept,
    submissionCount,
    pendingCount = 0,
    mySubmissionStatus,
    paidHunterUsername,
}: Props) {
    const { user } = useUser();
    const showToast = useToast();

    const isCreator = Boolean(user?.walletAddress && user._id === bounty.creator);
    const isCompleted = bounty.status === "completed";
    const isRefunded = bounty.status === "refunded";
    const hasExpiredStatus = bounty.status === "expired";
    const isExpired = bounty.deadline && new Date(bounty.deadline).getTime() < Date.now();
    const canRefund = isCreator && isExpired && (bounty.status === "open" || hasExpiredStatus);
    const isAcceptDisabled = Boolean(isExpired) || bounty.status !== "open";
    const [refundLoading, setRefundLoading] = useState(false);

    const noSubmissions = submissionCount === 0;
    const needsReview = isCreator && pendingCount > 0;
    const ownProofBadge = !isCreator && mySubmissionStatus ? proofBadges[mySubmissionStatus] : undefined;
    const countLabel = noSubmissions
        ? "No submissions"
        : `${submissionCount} ${submissionCount === 1 ? "submission" : "submissions"}`;
    const badgeLabel = needsReview ? `${pendingCount} to review` : ownProofBadge?.label ?? countLabel;
    const badgeDescription = needsReview ? `${countLabel}, ${badgeLabel}` : badgeLabel;
    const BadgeIcon = needsReview ? ClipboardList : ownProofBadge?.icon ?? (noSubmissions ? Inbox : Files);
    const badgeStyle = needsReview
        ? "bg-lime text-ink-canvas hover:bg-lime-hover"
        : ownProofBadge?.style ?? (noSubmissions ? mutedBadge : "bg-paper-inset text-olive dark:bg-ink-inset dark:text-lime");

    const shareBounty = async () => {
        const url = `${window.location.origin}/bounty/${bounty._id}`;
        try {
            if (navigator.share) {
                await navigator.share({
                    title: `Pager bounty: ${bounty.reward} USDC`,
                    text: bounty.description,
                    url,
                });
            } else {
                await navigator.clipboard.writeText(url);
                showToast("Bounty link copied.", "success");
            }
        } catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError")) {
                console.error(error);
                showToast("Could not share the bounty link.", "error");
            }
        }
    };

    const refund = async () => {
        if (!user?.walletAddress || !bounty.onChainId) return;

        try {
            setRefundLoading(true);

            if (!(window as any).ethereum) {
                showToast("No browser wallet was found.", "error");
                return;
            }

            try {
                await (window as any).ethereum.request({
                    method: "wallet_switchEthereumChain",
                    params: [{ chainId: "0x279F" }],
                });
            } catch (switchError: any) {
                if (switchError.code === 4902) {
                    await (window as any).ethereum.request({
                        method: "wallet_addEthereumChain",
                        params: [{
                            chainId: "0x279F",
                            chainName: "Monad Testnet",
                            rpcUrls: [process.env.NEXT_PUBLIC_MONAD_RPC],
                            nativeCurrency: { name: "MON", symbol: "MON", decimals: 18 },
                            blockExplorerUrls: ["https://explorer.monad.xyz"],
                        }],
                    });
                } else {
                    throw switchError;
                }
            }

            const provider = new ethers.BrowserProvider((window as any).ethereum);
            const network = await provider.getNetwork();
            if (network.chainId !== 10143n) {
                showToast("Please switch to Monad Testnet.", "error");
                return;
            }

            const signer = await provider.getSigner();
            const escrow = new ethers.Contract(ESCROW_ADDRESS, REFUND_ABI, signer);

            let isInactive = false;
            try {
                const onChainBounty = await escrow.bounties(bounty.onChainId);
                isInactive = onChainBounty.active === false;
            } catch {
                // If the read fails, let the contract validate the refund.
            }

            if (isInactive) {
                showToast(BOUNTY_FINISHED_MESSAGE, "error");
                return;
            }

            const tx = await escrow.refundExpired(bounty.onChainId);
            await tx.wait();

            const auth = await signAction("bounty/refund", bounty._id);

            await axios.post("/api/bounty/refund", {
                bountyId: bounty._id,
                ...auth,
                txHash: tx.hash,
            });

            showToast("Bounty refunded successfully.", "success");
            window.location.reload();
        } catch (error) {
            console.error(error);
            const message = ethers.isError(error, "CALL_EXCEPTION") && error.reason
                ? REFUND_REVERT_MESSAGES.get(error.reason)
                : undefined;
            showToast(message ?? "Refund failed.", "error");
        } finally {
            setRefundLoading(false);
        }
    };

    return (
        <article className="min-w-0 space-y-4 rounded-panel border border-paper-line bg-paper-surface p-4 text-paper-text dark:border-ink-line dark:bg-ink-surface dark:text-ink-text">
            <header className="grid min-w-0 grid-cols-1 gap-3">
                <div className="min-w-0">
                    <p className="font-display text-xl font-bold leading-tight [overflow-wrap:anywhere]">{bounty.description}</p>
                    {isCompleted && paidHunterUsername && (
                        <p className="mt-1 text-sm text-paper-muted [overflow-wrap:anywhere] dark:text-ink-muted">
                            Paid to {paidHunterUsername}
                        </p>
                    )}
                </div>

                <dl className="flex flex-wrap items-start gap-x-6 gap-y-3 border-b pb-3 border-paper-line dark:border-ink-line">
                    <div className="min-w-0">
                        <dt className="text-sm font-medium text-paper-muted dark:text-ink-muted">Reward</dt>
                        <dd className="break-words font-mono text-xl font-semibold leading-tight tabular-nums text-olive dark:text-lime">
                            {bounty.reward} <span className="font-body text-sm font-semibold text-paper-text dark:text-ink-text">testnet USDC</span>
                        </dd>
                    </div>
                    <div className="min-w-0">
                        <dt className="text-sm font-medium text-paper-muted dark:text-ink-muted">Time remaining</dt>
                        <dd className="break-words font-mono text-sm font-semibold tabular-nums">
                            {isCompleted || isRefunded || hasExpiredStatus ? "Ended" : formatTimeRemaining(bounty.deadline)}
                        </dd>
                    </div>
                    <div className="min-w-0 self-center">
                        <dt className="sr-only">Status</dt>
                        <dd className={`inline-flex items-center gap-1.5 break-words rounded-field text-sm font-semibold ${isCompleted || isRefunded
                            ? "p-0"
                            : hasExpiredStatus || isExpired
                                ? "px-2 py-1 bg-paper-alert text-paper-alert-text dark:bg-ink-alert dark:text-coral"
                                : "px-2 py-1 bg-paper-open text-olive dark:bg-ink-open dark:text-lime"
                        }`}>
                            {isCompleted ? (
                                <span className="inline-flex items-center gap-1.5 rounded-field px-2 py-1 bg-paper-paid text-paper-paid-text dark:bg-ink-paid dark:text-mint">
                                    <Check aria-hidden="true" size={16} /> Completed
                                </span>
                            ) : isRefunded ? (
                                <span className="inline-flex items-center gap-1.5 rounded-field px-2 py-1 bg-paper-inset dark:bg-ink-inset text-paper-muted dark:text-ink-muted">
                                    <RotateCcw aria-hidden="true" size={16} /> Refunded
                                </span>
                            ) : hasExpiredStatus || isExpired ? (
                                <><Clock3 aria-hidden="true" size={16} /> Expired</>
                            ) : (
                                <><Circle aria-hidden="true" size={16} /> Open</>
                            )}
                        </dd>
                    </div>
                    <div className="min-w-0 self-center">
                        <dt className="sr-only">Category</dt>
                        <dd className="bounty-category">{getBountyCategoryLabel(bounty.category)}</dd>
                    </div>
                    {submissionCount !== undefined && (
                        <div className="ml-auto min-w-0 self-center">
                            <dt className="sr-only">Submissions</dt>
                            <dd>
                                <Link
                                    href={`/bounty/${bounty._id}`}
                                    prefetch={false}
                                    aria-label={`${badgeDescription}. Open bounty`}
                                    className={`inline-flex min-h-11 min-w-11 max-w-full items-center gap-2 rounded-control px-3 py-2 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] ${badgeStyle}`}
                                >
                                    <BadgeIcon size={16} className="shrink-0" aria-hidden="true" />
                                    <span className="min-w-0">{badgeLabel}</span>
                                </Link>
                            </dd>
                        </div>
                    )}
                </dl>

                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {canRefund && (
                        <button
                            onClick={refund}
                            disabled={refundLoading}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-paper-control bg-paper-alert px-4 py-3 text-sm font-semibold text-paper-alert-text dark:border-ink-control dark:bg-ink-alert dark:text-coral focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:bg-paper-inset disabled:text-paper-muted dark:disabled:bg-ink-inset dark:disabled:text-ink-muted"
                        >
                            {refundLoading ? "Refunding..." : "Refund"}
                        </button>
                    )}
                    {!isCreator && !isCompleted && !isRefunded && (
                        <button
                            onClick={() => onAccept?.(bounty._id)}
                            disabled={isAcceptDisabled}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:bg-paper-inset disabled:text-paper-muted dark:disabled:bg-ink-inset dark:disabled:text-ink-muted"
                        >
                            {isAcceptDisabled ? "Submission unavailable" : "Submit proof"}
                        </button>
                    )}
                    <Link href={`/bounty/${bounty._id}`} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset text-olive dark:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">
                        View bounty
                    </Link>
                </div>
            </header>

            {bounty.location?.address && (
                <p className="flex min-w-0 items-start gap-2 text-sm leading-normal text-paper-muted dark:text-ink-muted">
                    <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{bounty.location.address}</span>
                </p>
            )}

            <div className="min-w-0 max-w-full">
                <MediaViewer
                    mediaUrl={bounty.mediaUrl}
                    lat={bounty.location?.lat}
                    lng={bounty.location?.lng}
                />
            </div>

            <footer className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-paper-line pt-2 dark:border-ink-line">
                <div className="flex min-w-0 items-center gap-2 text-sm text-paper-muted dark:text-ink-muted">
                    <img
                        src={`https://i.pravatar.cc/40?u=${bounty.username}`}
                        alt=""
                        className="size-8 shrink-0 rounded-full bg-paper-inset object-cover dark:bg-ink-inset"
                    />
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                        <p className="font-semibold text-paper-text dark:text-ink-text">{bounty.username}</p>
                        <p>{formatTimeAgo(bounty.createdAt)}</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                    <button aria-label="Like bounty" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset text-olive dark:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">
                        <ThumbsUp size={18} aria-hidden="true" />
                        <span>0</span>
                    </button>
                    <button aria-label="Bounty comments" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset text-olive dark:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">
                        <MessageCircle size={18} aria-hidden="true" />
                        <span>0</span>
                    </button>
                    <button onClick={shareBounty} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset text-olive dark:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">
                        <Share2 size={18} aria-hidden="true" />
                        Share
                    </button>
                </div>
            </footer>
        </article>
    );
}
