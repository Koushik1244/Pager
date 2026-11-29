// src\components\feed\SubmissionCard.tsx

"use client";

import { useState } from "react";
import MediaViewer from "./MediaViewer";
import { useUser } from "@/context/UserContext";
import axios from "axios";
import { ethers } from "ethers";
import { ESCROW_ADDRESS, ESCROW_ABI } from "@/lib/contracts";
import { formatTimeAgo } from "@/lib/utils";
import { signAction } from "@/lib/signAction";
import { useToast } from "@/components/ui/Toast";
import { CircleCheck, CircleX, Clock3, MessageCircle, ThumbsUp } from "lucide-react";

type Props = {
    submission: any;
    bounty: any;
    onApproved?: () => void;
};

const APPROVAL_ABI = [
    ...ESCROW_ABI,
    "function bounties(uint256) view returns (address creator, uint256 amount, bool active, uint256 deadline)",
    "event BountyApproved(uint256 indexed bountyId, address indexed hunter, uint256 amount)",
];
const approvalInterface = new ethers.Interface(APPROVAL_ABI);

export default function SubmissionCard({ submission, bounty, onApproved }: Props) {
    const { user } = useUser();
    const showToast = useToast();

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [approvalLabel, setApprovalLabel] = useState<string | null>(null);
    const [syncLoading, setSyncLoading] = useState(false);
    const [syncError, setSyncError] = useState<string | null>(null);
    const [rejectLoading, setRejectLoading] = useState(false);
    const [approvalTxHash, setApprovalTxHash] = useState<string | null>(null);
    const approvalStorageKey = `pager:approval:${submission._id}`;

    const isCreator = user?.username === bounty.username;
    const isPending = submission.status === "pending";

    const ensureMonadTestnet = async () => {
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
        const confirmedNetwork = await provider.getNetwork();
        if (confirmedNetwork.chainId !== 10143n) {
            showToast("Please switch to Monad Testnet.", "error");
            return null;
        }

        return provider;
    };

    const syncApproval = async (txHash: string) => {
        setSyncLoading(true);
        setSyncError(null);

        try {
            const auth = await signAction("submission/approve", submission._id);
            await axios.post("/api/submission/approve", {
                submissionId: submission._id,
                bountyId: bounty._id,
                ...auth,
                txHash,
            });
            try {
                localStorage.removeItem(approvalStorageKey);
            } catch {
                // The database sync already succeeded.
            }

            setConfirmOpen(false);
            onApproved?.();
            showToast("Funds released successfully.", "success");
        } catch (error) {
            console.error("Approval confirmed on-chain, but database sync failed", error);
            const apiMessage = axios.isAxiosError(error)
                ? error.response?.data?.error
                : null;
            setSyncError(
                typeof apiMessage === "string"
                    ? `Pager could not sync the approval: ${apiMessage}`
                    : "Funds were released on-chain, but Pager could not sync the approval. Retry the database sync."
            );
        } finally {
            setSyncLoading(false);
        }
    };

    const isMatchingApprovalReceipt = (receipt: ethers.TransactionReceipt | null) => {
        if (receipt?.status !== 1) return false;

        const topics = approvalInterface.encodeFilterTopics("BountyApproved", [
            bounty.onChainId,
            submission.hunterWallet.toLowerCase(),
        ]);
        return receipt.logs.some((log) =>
            log.address.toLowerCase() === ESCROW_ADDRESS.toLowerCase() &&
            topics.every((topic, index) => topic === log.topics[index]?.toLowerCase())
        );
    };

    const recoverApprovalHash = async (escrow: ethers.Contract, provider: ethers.BrowserProvider) => {
        const isValidHash = async (hash: string) => {
            if (!ethers.isHexString(hash, 32)) return false;
            try {
                return isMatchingApprovalReceipt(await provider.getTransactionReceipt(hash));
            } catch {
                return false;
            }
        };

        let savedHash: string | null = null;
        try {
            savedHash = localStorage.getItem(approvalStorageKey);
        } catch {
            // Continue with the event log.
        }
        if (savedHash && await isValidHash(savedHash)) return savedHash;
        if (approvalTxHash && approvalTxHash !== savedHash && await isValidHash(approvalTxHash)) {
            return approvalTxHash;
        }

        try {
            const latestBlock = await provider.getBlockNumber();
            const filter = escrow.filters.BountyApproved(bounty.onChainId, submission.hunterWallet.toLowerCase());
            for (const range of [90_000, 10_000, 1_000]) {
                try {
                    const logs = await escrow.queryFilter(filter, Math.max(0, latestBlock - range));
                    const newestFirst = logs.sort((a, b) => b.blockNumber - a.blockNumber || b.index - a.index);
                    for (const log of newestFirst) {
                        if (await isValidHash(log.transactionHash)) return log.transactionHash;
                    }
                    return null;
                } catch {
                    // Retry with a smaller block range when the RPC rejects the query.
                }
            }
        } catch {
            // A missing provider response is reported to the user below.
        }
        return null;
    };

    const retryApprovalSync = async () => {
        try {
            setApprovalLabel("Checking approval...");
            if (!(window as any).ethereum) {
                showToast("No browser wallet was found.", "error");
                return;
            }
            const provider = await ensureMonadTestnet();
            if (!provider) return;
            const signer = await provider.getSigner();
            const escrow = new ethers.Contract(ESCROW_ADDRESS, APPROVAL_ABI, signer);
            const txHash = await recoverApprovalHash(escrow, provider);
            if (!txHash) {
                showToast("Could not verify an on-chain approval for this hunter. Try again.", "error");
                return;
            }
            setApprovalTxHash(txHash);
            await syncApproval(txHash);
        } catch (error) {
            console.error(error);
            showToast("Approval sync failed.", "error");
        } finally {
            setApprovalLabel(null);
        }
    };

    const syncInactiveApproval = async (escrow: ethers.Contract, provider: ethers.BrowserProvider) => {
        setApprovalLabel("Checking approval...");
        const txHash = await recoverApprovalHash(escrow, provider);
        if (!txHash) {
            showToast(
                "This bounty is already finished on-chain, but no approval for this hunter was found. It may have been refunded or paid to someone else. Reload to see its current status.",
                "error"
            );
            return;
        }
        showToast("Already paid on-chain, syncing", "success");
        setApprovalTxHash(txHash);
        await syncApproval(txHash);
    };

    // 🔐 On-chain approval, followed by a retryable database sync
    const approve = async () => {
        let sentHash: string | null = null;
        try {
            setApprovalLabel("Checking bounty...");
            setSyncError(null);

            if (!(window as any).ethereum) {
                showToast("No browser wallet was found.", "error");
                return;
            }

            const provider = await ensureMonadTestnet();
            if (!provider) return;
            const signer = await provider.getSigner();

            const escrow = new ethers.Contract(
                ESCROW_ADDRESS,
                APPROVAL_ABI,
                signer
            );

            let onChainBounty: { active: boolean } | null = null;
            try {
                onChainBounty = await escrow.bounties(bounty.onChainId);
            } catch {
                // Preserve the transaction path if the on-chain read fails.
            }
            if (onChainBounty?.active === false) {
                await syncInactiveApproval(escrow, provider);
                return;
            }

            // Release funds on-chain first so the transaction can be independently verified.
            let tx: ethers.ContractTransactionResponse;
            try {
                setApprovalLabel("Confirm in wallet...");
                tx = await escrow.approveBounty(
                    bounty.onChainId,
                    submission.hunterWallet
                );
            } catch (error) {
                if (ethers.isError(error, "CALL_EXCEPTION") && error.reason === "Inactive") {
                    await syncInactiveApproval(escrow, provider);
                    return;
                }
                throw error;
            }
            sentHash = tx.hash;
            setApprovalTxHash(sentHash);
            setApprovalLabel("Waiting for confirmation...");
            try {
                localStorage.setItem(approvalStorageKey, sentHash);
            } catch {
                // The event log can recover the hash after a reload.
            }

            const receipt = await tx.wait();
            if (!isMatchingApprovalReceipt(receipt)) {
                throw new Error("Approval receipt did not confirm payment for this bounty and hunter");
            }

            await syncApproval(sentHash);

        } catch (err) {
            console.error(err);
            showToast(sentHash
                ? `Approval failed after transaction ${sentHash}`
                : "Approval failed", "error");
        } finally {
            setApprovalLabel(null);
        }
    };

    const reject = async () => {
        try {
            setRejectLoading(true);

            if (!(window as any).ethereum) {
                showToast("No browser wallet was found.", "error");
                return;
            }

            const provider = await ensureMonadTestnet();
            if (!provider) return;
            const signer = await provider.getSigner();

            const escrow = new ethers.Contract(
                ESCROW_ADDRESS,
                ESCROW_ABI,
                signer
            );

            const tx = await escrow.reject(bounty.onChainId, submission.hunterWallet);

            await tx.wait();

            const auth = await signAction("submission/reject", submission._id);

            await axios.post("/api/submission/reject", {
                submissionId: submission._id,
                bountyId: bounty._id,
                ...auth,
            });

            onApproved?.();

            showToast("Submission rejected successfully.", "success");
        } catch (err) {
            console.error(err);
            showToast("Rejection failed.", "error");
        } finally {
            setRejectLoading(false);
        }
    };

    return (
        <>
            <article className="relative mt-3 w-full min-w-0 max-w-full space-y-4 rounded-[16px] border border-borderLight bg-cardLight p-4 text-textMainLight dark:border-dark-divider dark:bg-cardDark dark:text-textMainDark md:ml-10 md:w-auto">
                <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                        <img
                            src={`https://i.pravatar.cc/40?u=${submission.username}`}
                            alt=""
                            className="size-8 shrink-0 rounded-full object-cover"
                        />
                        <div className="min-w-0 [overflow-wrap:anywhere]">
                            <p className="text-sm font-semibold">{submission.username}</p>
                            <p className="text-sm text-light-muted dark:text-dark-muted">
                                {new Date(submission.createdAt).toLocaleString()}
                                {/* {formatTimeAgo(submission.createdAt)} */}
                            </p>
                        </div>
                    </div>

                    {isPending && (
                        <span className="inline-flex min-w-0 items-center gap-2 rounded-full bg-backgroundLight px-2 py-1 text-sm font-semibold text-light-muted dark:bg-backgroundDark dark:text-dark-muted">
                            <Clock3 size={16} aria-hidden="true" />
                            Pending
                        </span>
                    )}
                    {submission.status === "approved" && (
                        <span className="inline-flex min-w-0 items-center gap-2 rounded-full bg-[#E6F5EC] px-2 py-1 text-sm font-semibold text-[#17613C] dark:bg-[#19352B] dark:text-[#9FE3BB]">
                            <CircleCheck size={16} aria-hidden="true" />
                            Approved
                        </span>
                    )}
                    {submission.status === "rejected" && (
                        <span className="inline-flex min-w-0 items-center gap-2 rounded-full bg-backgroundLight px-2 py-1 text-sm font-semibold text-light-muted dark:bg-backgroundDark dark:text-dark-muted">
                            <CircleX size={16} aria-hidden="true" />
                            Not selected
                        </span>
                    )}
                </header>

                {submission.description && (
                    <p className="text-base leading-normal [overflow-wrap:anywhere]">{submission.description}</p>
                )}

                {submission.status === "rejected" && (
                    <p className="text-sm leading-normal text-light-muted dark:text-dark-muted">
                        This submission was not selected for the bounty.
                    </p>
                )}

                {isPending && (bounty.status === "refunded" || bounty.status === "completed") && (
                    <p className="text-sm leading-normal text-light-muted dark:text-dark-muted">
                        Bounty closed. This submission was not selected.
                    </p>
                )}

                <figure className="min-w-0 max-w-full">
                    <figcaption className="sr-only">Proof submitted by {submission.username}</figcaption>
                    <MediaViewer
                        mediaUrl={submission.mediaUrl}
                        lat={bounty.location.lat}
                        lng={bounty.location.lng}
                    />
                </figure>

                <footer className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-borderLight pt-2 dark:border-dark-divider">
                    <div className="flex items-center gap-1">
                        <button aria-label="Like submission" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[12px] px-2 text-sm font-semibold text-light-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:text-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:text-dark-action dark:hover:text-dark-action-hover dark:focus-visible:outline-dark-action">
                            <ThumbsUp size={18} aria-hidden="true" />
                            <span>0</span>
                        </button>
                        <button aria-label="Submission comments" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[12px] px-2 text-sm font-semibold text-light-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:text-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:text-dark-action dark:hover:text-dark-action-hover dark:focus-visible:outline-dark-action">
                            <MessageCircle size={18} aria-hidden="true" />
                            <span>0</span>
                        </button>
                    </div>

                    {isCreator && isPending && (bounty.status === "open" || bounty.status === "expired") && (
                        <div className="flex w-full min-w-0 flex-col gap-2 sm:ml-auto sm:w-auto sm:flex-row">
                            <button
                                onClick={reject}
                                disabled={rejectLoading}
                                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[12px] border border-light-control-border bg-cardLight px-4 py-3 text-sm font-semibold text-light-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-backgroundLight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action disabled:cursor-not-allowed disabled:bg-backgroundLight disabled:text-light-muted dark:border-dark-control-border dark:bg-cardDark dark:text-dark-action dark:hover:bg-backgroundDark dark:focus-visible:outline-dark-action dark:disabled:bg-backgroundDark dark:disabled:text-dark-muted"
                            >
                                {rejectLoading ? "Processing..." : "Reject"}
                            </button>
                            <button
                                onClick={() => setConfirmOpen(true)}
                                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[12px] bg-light-action px-4 py-3 text-sm font-semibold text-light-on-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:bg-dark-action dark:text-dark-on-action dark:hover:bg-dark-action-hover dark:focus-visible:outline-dark-action"
                            >
                                Approve
                            </button>
                        </div>
                    )}
                </footer>
            </article>

            {confirmOpen && (
                <div className="fixed inset-0 z-[1100] flex items-center justify-center overflow-y-auto bg-black/60 p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={`approval-dialog-title-${submission._id}`}
                        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-[16px] bg-cardLight text-textMainLight shadow-[0_8px_24px_rgba(19,15,35,0.14)] dark:bg-cardDark dark:text-textMainDark"
                    >
                        <div className="min-h-0 overflow-y-auto p-6">
                            <h3 id={`approval-dialog-title-${submission._id}`} className="text-xl font-bold leading-[1.3]">
                                Release funds to hunter?
                            </h3>
                            <p className="mt-3 text-sm leading-normal text-light-muted dark:text-dark-muted [overflow-wrap:anywhere]">
                                Approving proof from <span className="font-semibold text-textMainLight dark:text-textMainDark">{submission.username}</span> for {bounty.description}.
                            </p>
                            <dl className="mt-4 divide-y divide-borderLight border-y border-borderLight text-sm dark:divide-dark-divider dark:border-dark-divider">
                                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3">
                                    <dt className="text-light-muted dark:text-dark-muted">Reward</dt>
                                    <dd className="font-semibold tabular-nums [overflow-wrap:anywhere]">{bounty.reward} testnet USDC</dd>
                                </div>
                                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3">
                                    <dt className="text-light-muted dark:text-dark-muted">Hunter share</dt>
                                    <dd className="font-semibold tabular-nums">98%</dd>
                                </div>
                                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3">
                                    <dt className="text-light-muted dark:text-dark-muted">Platform fee</dt>
                                    <dd className="font-semibold tabular-nums">2%</dd>
                                </div>
                            </dl>

                            {approvalTxHash && (
                                <a
                                    href={`https://testnet.monadscan.com/tx/${approvalTxHash}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-3 inline-flex min-h-11 min-w-11 items-center break-all rounded-[12px] text-sm font-semibold text-light-action underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:text-dark-action dark:focus-visible:outline-dark-action"
                                >
                                    Transaction: {approvalTxHash}
                                </a>
                            )}

                            {syncError && (
                                <p role="alert" className="mt-3 rounded-[12px] bg-light-error-surface p-3 text-sm leading-normal text-light-error-text [overflow-wrap:anywhere] dark:bg-dark-error-surface dark:text-dark-error-text">
                                    {syncError}
                                </p>
                            )}
                        </div>

                        <div className="flex shrink-0 gap-3 border-t border-borderLight p-4 dark:border-dark-divider">
                            <button
                                onClick={() => setConfirmOpen(false)}
                                className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-[12px] border border-light-control-border bg-cardLight px-4 py-3 text-sm font-semibold text-light-action motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-backgroundLight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action dark:border-dark-control-border dark:bg-cardDark dark:text-dark-action dark:hover:bg-backgroundDark dark:focus-visible:outline-dark-action"
                            >
                                Cancel
                            </button>

                            {syncError && approvalTxHash ? (
                                <button
                                    onClick={retryApprovalSync}
                                    disabled={approvalLabel !== null || syncLoading}
                                    className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-[12px] bg-light-action px-4 py-3 text-center text-sm font-semibold text-light-on-action [overflow-wrap:anywhere] motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action disabled:cursor-not-allowed disabled:bg-backgroundLight disabled:text-light-muted dark:bg-dark-action dark:text-dark-on-action dark:hover:bg-dark-action-hover dark:focus-visible:outline-dark-action dark:disabled:bg-backgroundDark dark:disabled:text-dark-muted"
                                >
                                    {syncLoading ? "Syncing..." : approvalLabel ?? "Retry sync"}
                                </button>
                            ) : (
                                <button
                                    onClick={approve}
                                    disabled={approvalLabel !== null || syncLoading}
                                    className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-[12px] bg-light-action px-4 py-3 text-center text-sm font-semibold text-light-on-action [overflow-wrap:anywhere] motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-light-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-action disabled:cursor-not-allowed disabled:bg-backgroundLight disabled:text-light-muted dark:bg-dark-action dark:text-dark-on-action dark:hover:bg-dark-action-hover dark:focus-visible:outline-dark-action dark:disabled:bg-backgroundDark dark:disabled:text-dark-muted"
                                >
                                    {syncLoading ? "Syncing..." : approvalLabel ?? "Confirm"}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
