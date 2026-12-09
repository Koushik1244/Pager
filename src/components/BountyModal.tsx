// src\components\BountyModal.tsx

"use client";

import { useCallback, useState } from "react";
import GlassModal from "./ui/GlassModal";
import BountyQualityHints from "./BountyQualityHints";
import { validateBountyDraft } from "@/lib/bounty-draft";
import MapPicker from "./ui/MapPicker";
import ImageUploader from "./ui/ImageUploader";
import axios from "axios";
import { useUser } from "@/context/UserContext";
import { ethers, type Log, type LogDescription } from "ethers";
import { ESCROW_V2_ADDRESS, USDC_ADDRESS, getBountyEscrow, ERC20_ABI } from "@/lib/contracts";
import { X } from "lucide-react";
import { signAction } from "@/lib/signAction";
import { useToast } from "@/components/ui/Toast";

type Props = {
    open: boolean;
    onClose: () => void;
};

type ConfirmedBounty = {
    target: string | number;
    txHash: string;
    onChainId: number;
    escrowVersion: number;
    maxWinners: number;
    deadline: number;
    description: string;
    reward: number;
    lat: number | null;
    lng: number | null;
    address: string;
    mediaUrl: string;
};

export default function BountyModal({ open, onClose }: Props) {
    const [attempted, setAttempted] = useState(false);
    const [address, setAddress] = useState("");
    const [lat, setLat] = useState<number | null>(null);
    const [lng, setLng] = useState<number | null>(null);
    const [imageUrl, setImageUrl] = useState("");
    const { user } = useUser();
    const showToast = useToast();
    const [description, setDescription] = useState("");
    const [reward, setReward] = useState("");
    const [deadlineSeconds, setDeadlineSeconds] = useState(86400);
    const [maxWinners, setMaxWinners] = useState(1);
    const [loading, setLoading] = useState(false);
    const [confirmed, setConfirmed] = useState<ConfirmedBounty | null>(null);
    const [syncError, setSyncError] = useState(false);


    const handleLocation = useCallback((lat: number, lng: number) => {
        setLat(lat);
        setLng(lng);
    }, []);
    const errors = validateBountyDraft(description, reward, lat, lng);
    const close = () => {
        if (loading) return;
        setAttempted(false);
        onClose();
    };

    async function syncBounty(record: ConfirmedBounty) {
        setSyncError(false);
        try {
            const { target, ...details } = record;
            const auth = await signAction("bounty/create", target);
            await axios.post("/api/bounty/create", { ...auth, ...details });
            setConfirmed(null);
            setDescription("");
            setReward("");
            setMaxWinners(1);
            setDeadlineSeconds(86400);
            setImageUrl("");
            setAddress("");
            setLat(null);
            setLng(null);
            setAttempted(false);
            onClose();
            window.location.reload();
        } catch {
            setSyncError(true);
        }
    }

    const createBounty = async () => {
        if (!user) {
            showToast("Connect your wallet first.", "info");
            return;
        }

        if (confirmed) {
            setLoading(true);
            try {
                await syncBounty(confirmed);
            } finally {
                setLoading(false);
            }
            return;
        }

        setAttempted(true);
        const firstError = Object.keys(errors)[0];
        if (firstError) {
            document.getElementById("bounty-" + firstError)?.focus();
            return;
        }

        const amount = Number(reward);
        try {
            setLoading(true);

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

            const amountInUnits = ethers.parseUnits(reward, 6);
            const escrowVersion = maxWinners > 1 ? 2 : 1;
            const deployment = getBountyEscrow({ escrowVersion, escrowAddress: ESCROW_V2_ADDRESS });
            const escrow = new ethers.Contract(deployment.address, deployment.abi, signer);
            if (escrowVersion === 2 && ethers.getAddress(await escrow.usdc()) !== ethers.getAddress(USDC_ADDRESS)) {
                throw new Error("The multi-winner escrow is not configured for testnet USDC");
            }
            const usdc = new ethers.Contract(USDC_ADDRESS, ERC20_ABI, signer);
            const approveTx = await usdc.approve(deployment.address, amountInUnits * BigInt(maxWinners));
            await approveTx.wait();
            const deadline = Math.floor(Date.now() / 1000) + deadlineSeconds;
            const tx = escrowVersion === 2
                ? await escrow.createBounty(amountInUnits, deadline, maxWinners)
                : await escrow.createBounty(amountInUnits, deadline);
            const receipt = await tx.wait();
            const bountyCreatedEvent = receipt?.logs
                .filter((log: Log) => log.address.toLowerCase() === deployment.address.toLowerCase())
                .map((log: Log) => escrow.interface.parseLog(log))
                .find((event: LogDescription | null) => event?.name === "BountyCreated");

            if (!bountyCreatedEvent) {
                showToast(`Bounty transaction confirmed, but its BountyCreated event was not found. Transaction: ${tx.hash}. The bounty was not saved to the database.`, "error");
                return;
            }

            const onChainId = Number(bountyCreatedEvent.args.bountyId);

            const target = escrowVersion === 2 ? `v2:${deployment.address}:${onChainId}` : onChainId;
            const locked = {
                target, txHash: tx.hash, onChainId, escrowVersion, maxWinners, deadline,
                description: description.trim(), reward: amount, lat, lng,
                address: address.trim(), mediaUrl: imageUrl,
            };
            setConfirmed(locked);
            await syncBounty(locked);

        } catch (err) {
            console.error(err);
            showToast("Transaction failed.", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <GlassModal open={open} onClose={close} titleId="create-bounty-title" maxWidth="lg:max-w-[45rem]">
            <section className="flex max-h-[calc(100dvh-1rem)] min-w-0 flex-col overflow-hidden lg:max-h-[calc(100dvh-3rem)]">
                <header className="flex shrink-0 items-start justify-between gap-3 border-b px-4 py-4 sm:px-6 border-paper-line dark:border-ink-line">
                    <div className="min-w-0">
                        <h2 id="create-bounty-title" className="font-display text-xl font-bold leading-tight">Create Bounty</h2>
                        <p className="mt-1 text-sm text-paper-muted dark:text-ink-muted">Describe the task, choose its location, and fund a testnet reward.</p>
                    </div>
                    <button
                        onClick={close}
                        disabled={loading}
                        aria-label="Close create bounty dialog"
                        className="shrink-0 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control p-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </header>
                <div inert={confirmed !== null} className="grid min-h-0 min-w-0 gap-6 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 lg:grid-cols-2 lg:gap-8">
                    <div className="min-w-0 space-y-4">
                        <div className="space-y-2">
                            <label htmlFor="bounty-description" className="block text-sm font-semibold">Task description</label>
                            <textarea
                                aria-invalid={attempted && !!errors.description}
                                aria-describedby={attempted && errors.description ? "bounty-description-error" : undefined}
                                id="bounty-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="What should the hunter verify?"
                                rows={4}
                                className="min-h-12 w-full min-w-0 rounded-field border border-paper-control bg-paper-surface px-3 py-2 text-base text-paper-text placeholder:text-paper-muted dark:border-ink-control dark:bg-ink-inset dark:text-ink-text dark:placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime"
                            />
                            {attempted && errors.description && <p id="bounty-description-error" role="alert" className="field-error">{errors.description}</p>}
                            <BountyQualityHints description={description} />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="bounty-reward" className="block text-sm font-semibold">Reward{maxWinners > 1 ? " per hunter" : ""} in testnet USDC</label>
                            <input
                                aria-invalid={attempted && !!errors.reward}
                                aria-describedby={attempted && errors.reward ? "bounty-reward-error" : undefined}
                                id="bounty-reward"
                                min="0.000001" step="0.000001"
                                type="number"
                                placeholder="Enter amount"
                                value={reward}
                                onChange={(e) => setReward(e.target.value)}
                                className="font-mono tabular-nums min-h-12 w-full min-w-0 rounded-field border border-paper-control bg-paper-surface px-3 py-2 text-base text-paper-text placeholder:text-paper-muted dark:border-ink-control dark:bg-ink-inset dark:text-ink-text dark:placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime"
                            />
                            {attempted && errors.reward && <p id="bounty-reward-error" role="alert" className="field-error">{errors.reward}</p>}
                        </div>
                        {ESCROW_V2_ADDRESS && (
                            <div className="space-y-2">
                                <label htmlFor="bounty-winners" className="block text-sm font-semibold">Number of hunters</label>
                                <select id="bounty-winners" value={maxWinners} onChange={(event) => setMaxWinners(Number(event.target.value))}
                                    className="min-h-12 w-full rounded-field border border-paper-control bg-paper-surface px-3 dark:border-ink-control dark:bg-ink-inset">
                                    {[1, 2, 3, 4, 5].map((count) => <option key={count} value={count}>{count}</option>)}
                                </select>
                                {maxWinners > 1 && Number(reward) > 0 && (
                                    <p className="text-sm text-paper-muted dark:text-ink-muted">
                                        Total deposit: {(Number(reward) * maxWinners).toLocaleString(undefined, { maximumFractionDigits: 6 })} testnet USDC
                                    </p>
                                )}
                            </div>
                        )}
                        <div className="space-y-2">
                            <label htmlFor="bounty-deadline" className="block text-sm font-semibold">Deadline</label>
                            <select
                                id="bounty-deadline"
                                value={deadlineSeconds}
                                onChange={(e) => setDeadlineSeconds(Number(e.target.value))}
                                aria-describedby="bounty-end-time"
                                className="min-h-12 w-full min-w-0 rounded-field border border-paper-control bg-paper-surface px-3 py-2 text-base text-paper-text placeholder:text-paper-muted dark:border-ink-control dark:bg-ink-inset dark:text-ink-text dark:placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime"
                            >
                                <option value={3900}>1 hour</option>
                                <option value={21600}>6 hours</option>
                                <option value={86400}>24 hours</option>
                                <option value={259200}>3 days</option>
                                <option value={603000}>7 days</option>
                            </select>
                            <p id="bounty-end-time" className="text-sm font-mono tabular-nums text-paper-muted dark:text-ink-muted">
                                Ends {new Date(Date.now() + deadlineSeconds * 1000).toLocaleString(undefined, {
                                    weekday: "short",
                                    day: "numeric",
                                    month: "short",
                                    hour: "numeric",
                                    minute: "2-digit",
                                })}
                            </p>
                        </div>
                    </div>
                    <div className="min-w-0 space-y-4">
                        <section aria-labelledby="bounty-location-title" className="space-y-2">
                            <h3 id="bounty-location-title" className="text-sm font-semibold">Bounty location</h3>
                            <p className="text-sm text-paper-muted dark:text-ink-muted">Choose a pin or enter coordinates below.</p>
                            <MapPicker onLocationSelect={handleLocation} latitude={lat} longitude={lng} />
                            <div className="grid grid-cols-2 gap-2">
                                <label className="text-sm font-medium">Latitude
                                    <input id="bounty-location" type="number" min={-90} max={90} step="any" className="draft-field"
                                        value={lat ?? ""} aria-invalid={attempted && !!errors.location}
                                        aria-describedby={attempted && errors.location ? "bounty-location-error" : undefined}
                                        onChange={event => setLat(Number.isFinite(event.target.valueAsNumber) ? event.target.valueAsNumber : null)} />
                                </label>
                                <label className="text-sm font-medium">Longitude
                                    <input type="number" min={-180} max={180} step="any" className="draft-field"
                                        value={lng ?? ""} aria-invalid={attempted && !!errors.location}
                                        aria-describedby={attempted && errors.location ? "bounty-location-error" : undefined}
                                        onChange={event => setLng(Number.isFinite(event.target.valueAsNumber) ? event.target.valueAsNumber : null)} />
                                </label>
                            </div>
                            {attempted && errors.location && <p id="bounty-location-error" role="alert" className="field-error">{errors.location}</p>}
                            <label className="block text-sm font-medium">Place name or address (optional)
                                <input className="draft-field" value={address} onChange={event => setAddress(event.target.value)} />
                            </label>
                        </section>
                        <section aria-labelledby="bounty-photo-title" className="space-y-2 [&_button]:!min-h-11 [&_button]:!rounded-control [&_button]:!border-paper-control [&_button]:!bg-paper-inset [&_button]:!text-paper-text [&_button]:!shadow-none [&_button:focus-visible]:outline [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-olive dark:[&_button]:!border-ink-control dark:[&_button]:!bg-ink-inset dark:[&_button]:!text-ink-text dark:[&_button:focus-visible]:outline-lime [&_[role=alert]]:!text-paper-alert-text dark:[&_[role=alert]]:!text-coral">
                            <h3 id="bounty-photo-title" className="text-sm font-semibold">Reference photo (optional)</h3>
                            <ImageUploader active={open} onUpload={(url) => setImageUrl(url)} />
                        </section>
                    </div>
                </div>
                <footer className="sticky bottom-0 shrink-0 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
                    {syncError && confirmed && <p role="alert" className="field-error mb-2 break-all">
                        Funds are locked. Retry saving the confirmed bounty. Transaction {confirmed.txHash}
                    </p>}
                    <button
                        onClick={createBounty}
                        disabled={loading}
                        className="w-full inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:bg-paper-inset disabled:text-paper-muted dark:disabled:bg-ink-inset dark:disabled:text-ink-muted"
                    >
                        {loading ? "Processing…" : confirmed ? "Retry saving bounty" : "Lock Funds & Post"}
                    </button>
                </footer>
            </section>
        </GlassModal>
    );
}
