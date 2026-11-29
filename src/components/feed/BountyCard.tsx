// src\components\feed\BountyCard.tsx

"use client";

import { useState } from "react";
import { formatTimeAgo } from "@/lib/utils";
import MediaViewer from "./MediaViewer";
import { useUser } from "@/context/UserContext";
import { MapPin, MessageCircle, Share2, ThumbsUp } from "lucide-react";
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

type Props = {
    bounty: any;
    onAccept?: (bountyId: string) => void;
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

export default function BountyCard({ bounty, onAccept }: Props) {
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
        <article className="min-w-0 space-y-4 rounded-[16px] border border-borderLight bg-cardLight p-4 text-textMainLight dark:border-dark-divider dark:bg-cardDark dark:text-textMainDark">
            <header className="grid min-w-0 grid-cols-1 gap-3">
                <p className="text-base font-semibold leading-normal [overflow-wrap:anywhere]">{bounty.description}</p>

                <dl className="flex flex-wrap items-start gap-x-6 gap-y-3">
                    <div className="min-w-0">
                        <dt className="text-sm font-medium text-light-muted dark:text-dark-muted">Reward</dt>
                        <dd className="break-words text-xl font-bold leading-[1.3] tabular-nums">
                            {bounty.reward} <span className="text-sm font-semibold">testnet USDC</span>
                        </dd>
                    </div>
                    <div className="min-w-0">
                        <dt className="text-sm font-medium text-light-muted dark:text-dark-muted">Time remaining</dt>
                        <dd className="break-words text-sm font-semibold tabular-nums">
                            {isCompleted || isRefunded || hasExpiredStatus ? "Ended" : formatTimeRemaining(bounty.deadline)}
                        </dd>
                    </div>
                    <div className="min-w-0 self-center">
                        <dt className="sr-only">Status</dt>
                        <dd className={`break-words rounded-full px-2 py-1 text-sm font-semibold ${isCompleted || isRefunded
                            ? "bg-backgroundLight text-light-muted dark:bg-backgroundDark dark:text-dark-muted"
                            : hasExpiredStatus || isExpired
                                ? "bg-light-expired-surface text-light-expired-text dark:bg-dark-expired-surface dark:text-dark-expired-text"
                                : "bg-light-open-surface text-light-open-text dark:bg-dark-open-surface dark:text-dark-open-text"
                        }`}>
                            {isCompleted ? "Completed" : isRefunded ? "Refunded" : hasExpiredStatus || isExpired ? "Expired" : "Open"}
                        </dd>
                    </div>
                </dl>

                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {canRefund && (
                        <button
                            onClick={refund}
                            disabled={refundLoading}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[12px] bg-light-action px-4 py-3 text-sm font-semibold text-light-on-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:focus-visible:outline-dark-action dark:bg-dark-action dark:text-dark-on-action dark:hover:bg-dark-action-hover disabled:cursor-not-allowed disabled:bg-backgroundLight disabled:text-light-muted disabled:hover:bg-backgroundLight dark:disabled:bg-backgroundDark dark:disabled:text-dark-muted dark:disabled:hover:bg-backgroundDark"
                        >
                            {refundLoading ? "Refunding..." : "Refund"}
                        </button>
                    )}
                    {!isCreator && !isCompleted && !isRefunded && (
                        <button
                            onClick={() => onAccept?.(bounty._id)}
                            disabled={isAcceptDisabled}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[12px] bg-light-action px-4 py-3 text-sm font-semibold text-light-on-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:focus-visible:outline-dark-action dark:bg-dark-action dark:text-dark-on-action dark:hover:bg-dark-action-hover disabled:cursor-not-allowed disabled:bg-backgroundLight disabled:text-light-muted disabled:hover:bg-backgroundLight dark:disabled:bg-backgroundDark dark:disabled:text-dark-muted dark:disabled:hover:bg-backgroundDark"
                        >
                            {isAcceptDisabled ? "Submission unavailable" : "Submit proof"}
                        </button>
                    )}
                    <Link href={`/bounty/${bounty._id}`} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[12px] px-2 text-sm font-semibold text-light-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:text-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:focus-visible:outline-dark-action dark:text-dark-action dark:hover:text-dark-action-hover underline underline-offset-4">
                        View bounty
                    </Link>
                </div>
            </header>

            {bounty.location?.address && (
                <p className="flex min-w-0 items-start gap-2 text-sm leading-normal text-light-muted dark:text-dark-muted">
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

            <footer className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-borderLight pt-2 dark:border-dark-divider">
                <div className="flex min-w-0 items-center gap-2 text-sm text-light-muted dark:text-dark-muted">
                    <img
                        src={`https://i.pravatar.cc/40?u=${bounty.username}`}
                        alt=""
                        className="size-8 shrink-0 rounded-full object-cover"
                    />
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                        <p className="font-semibold text-textMainLight dark:text-textMainDark">{bounty.username}</p>
                        <p>{formatTimeAgo(bounty.createdAt)}</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                    <button aria-label="Like bounty" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[12px] px-2 text-sm font-semibold text-light-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:text-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:focus-visible:outline-dark-action dark:text-dark-action dark:hover:text-dark-action-hover">
                        <ThumbsUp size={18} aria-hidden="true" />
                        <span>0</span>
                    </button>
                    <button aria-label="Bounty comments" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[12px] px-2 text-sm font-semibold text-light-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:text-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:focus-visible:outline-dark-action dark:text-dark-action dark:hover:text-dark-action-hover">
                        <MessageCircle size={18} aria-hidden="true" />
                        <span>0</span>
                    </button>
                    <button onClick={shareBounty} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[12px] px-2 text-sm font-semibold text-light-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:text-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:focus-visible:outline-dark-action dark:text-dark-action dark:hover:text-dark-action-hover">
                        <Share2 size={18} aria-hidden="true" />
                        Share
                    </button>
                </div>
            </footer>
        </article>
    );
}
