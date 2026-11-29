// src\components\BountyModal.tsx

"use client";

import { useEffect, useState } from "react";
import MapPicker from "./ui/MapPicker";
import ImageUploader from "./ui/ImageUploader";
import axios from "axios";
import { useUser } from "@/context/UserContext";
import { ethers, type Log, type LogDescription } from "ethers";
import { ESCROW_ADDRESS, USDC_ADDRESS, ESCROW_ABI, ERC20_ABI } from "@/lib/contracts";
import { X } from "lucide-react";
import { signAction } from "@/lib/signAction";
import { useToast } from "@/components/ui/Toast";

type Props = {
    open: boolean;
    onClose: () => void;
};

export default function BountyModal({ open, onClose }: Props) {
    const [isVisible, setIsVisible] = useState(false);
    const [lat, setLat] = useState<number | null>(null);
    const [lng, setLng] = useState<number | null>(null);
    const [imageUrl, setImageUrl] = useState("");
    const { user } = useUser();
    const showToast = useToast();
    const [description, setDescription] = useState("");
    const [reward, setReward] = useState("");
    const [deadlineSeconds, setDeadlineSeconds] = useState(86400);
    const [loading, setLoading] = useState(false);


    // Handle mount + scroll lock
    useEffect(() => {
        if (open) {
            setIsVisible(true);
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "auto";
            setDeadlineSeconds(86400);
            const timer = setTimeout(() => setIsVisible(false), 250);
            return () => clearTimeout(timer);
        }
    }, [open]);

    if (!isVisible) return null;

    const handleLocation = (lat: number, lng: number) => {
        setLat(lat);
        setLng(lng);
    };

    const createBounty = async () => {
        if (!user) {
            showToast("Connect your wallet first.", "info");
            return;
        }

        if (!lat || !lng) {
            showToast("Please select a location.", "error");
            return;
        }

        const amount = Number(reward);

        if (!amount || amount <= 0) {
            showToast("Enter a valid reward amount.", "error");
            return;
        }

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

            const amountInUnits = ethers.parseUnits(amount.toString(), 6);

            // Approve USDC
            const usdc = new ethers.Contract(USDC_ADDRESS, ERC20_ABI, signer);
            console.log("[BountyModal] before approve", { usdc, ESCROW_ADDRESS, amountInUnits: amountInUnits.toString() });
            let approveTx;
            try {
                approveTx = await usdc.approve(ESCROW_ADDRESS, amountInUnits);
                console.log("[BountyModal] approve tx sent", approveTx);
            } catch (approveErr) {
                console.error("[BountyModal] approve call threw:", approveErr);
                throw approveErr;
            }
            await approveTx.wait();
            console.log("[BountyModal] approve confirmed");

            // Lock funds
            const escrow = new ethers.Contract(
                ESCROW_ADDRESS,
                [
                    ...ESCROW_ABI,
                    "event BountyCreated(uint256 indexed bountyId, address indexed creator, uint256 amount, uint256 deadline)",
                ],
                signer
            );
            const deadline = Math.floor(Date.now() / 1000) + deadlineSeconds;
            const tx = await escrow.createBounty(amountInUnits, deadline);
            const receipt = await tx.wait();
            const bountyCreatedEvent = receipt?.logs
                .filter((log: Log) => log.address.toLowerCase() === ESCROW_ADDRESS.toLowerCase())
                .map((log: Log) => escrow.interface.parseLog(log))
                .find((event: LogDescription | null) => event?.name === "BountyCreated");

            if (!bountyCreatedEvent) {
                showToast(`Bounty transaction confirmed, but its BountyCreated event was not found. Transaction: ${tx.hash}. The bounty was not saved to the database.`, "error");
                return;
            }

            const onChainId = Number(bountyCreatedEvent.args.bountyId);

            const auth = await signAction("bounty/create", onChainId);

            // Save in Mongo
            await axios.post("/api/bounty/create", {
                ...auth,
                description,
                reward: amount,
                deadline,
                lat,
                lng,
                mediaUrl: imageUrl,
                onChainId,
            });

            showToast("Bounty created.", "success");

            // Reset
            setDescription("");
            setReward("");
            setDeadlineSeconds(86400);
            setImageUrl("");
            setLat(null);
            setLng(null);

            onClose();
            window.location.reload(); // refresh feed

        } catch (err) {
            console.error(err);
            showToast("Transaction failed.", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[1100] flex items-end justify-center lg:items-center lg:p-6">
            <div
                onClick={onClose}
                aria-hidden="true"
                className={`absolute inset-0 bg-ink-canvas/70 motion-safe:transition-opacity motion-safe:duration-[180ms] ${open ? "opacity-100" : "opacity-0"}`}
            />
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-bounty-title"
                className={`relative lg:max-w-[45rem] flex max-h-[calc(100dvh-1rem)] w-full min-w-0 flex-col overflow-hidden rounded-t-panel bg-paper-surface text-paper-text shadow-overlay dark:bg-ink-surface dark:text-ink-text lg:max-h-[calc(100dvh-3rem)] lg:rounded-panel motion-safe:transition-opacity motion-safe:duration-[180ms] ${open ? "opacity-100" : "opacity-0"}`}
            >
                <header className="flex shrink-0 items-start justify-between gap-3 border-b px-4 py-4 sm:px-6 border-paper-line dark:border-ink-line">
                    <div className="min-w-0">
                        <h2 id="create-bounty-title" className="font-display text-xl font-bold leading-tight">Create Bounty</h2>
                        <p className="mt-1 text-sm text-paper-muted dark:text-ink-muted">Describe the task, choose its location, and fund a testnet reward.</p>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close create bounty dialog"
                        className="shrink-0 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control p-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </header>
                <div className="grid min-h-0 min-w-0 gap-6 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 lg:grid-cols-2 lg:gap-8">
                    <div className="min-w-0 space-y-4">
                        <div className="space-y-2">
                            <label htmlFor="bounty-description" className="block text-sm font-semibold">Task description</label>
                            <textarea
                                id="bounty-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="What should the hunter verify?"
                                rows={4}
                                className="min-h-12 w-full min-w-0 rounded-field border border-paper-control bg-paper-surface px-3 py-2 text-base text-paper-text placeholder:text-paper-muted dark:border-ink-control dark:bg-ink-inset dark:text-ink-text dark:placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime"
                            />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="bounty-reward" className="block text-sm font-semibold">Reward in testnet USDC</label>
                            <input
                                id="bounty-reward"
                                type="number"
                                placeholder="Enter amount"
                                value={reward}
                                onChange={(e) => setReward(e.target.value)}
                                className="font-mono tabular-nums min-h-12 w-full min-w-0 rounded-field border border-paper-control bg-paper-surface px-3 py-2 text-base text-paper-text placeholder:text-paper-muted dark:border-ink-control dark:bg-ink-inset dark:text-ink-text dark:placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime"
                            />
                        </div>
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
                            <p className="text-sm text-paper-muted dark:text-ink-muted">Tap the map to place a pin.</p>
                            <MapPicker onLocationSelect={handleLocation} />
                            {lat && lng && (
                                <p className="font-mono text-sm tabular-nums text-paper-muted dark:text-ink-muted">
                                    Selected: {lat.toFixed(4)}, {lng.toFixed(4)}
                                </p>
                            )}
                        </section>
                        <section aria-labelledby="bounty-photo-title" className="space-y-2 [&_button]:!min-h-11 [&_button]:!rounded-control [&_button]:!border-paper-control [&_button]:!bg-paper-inset [&_button]:!text-paper-text [&_button]:!shadow-none [&_button:focus-visible]:outline [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-olive dark:[&_button]:!border-ink-control dark:[&_button]:!bg-ink-inset dark:[&_button]:!text-ink-text dark:[&_button:focus-visible]:outline-lime [&_[role=alert]]:!text-paper-alert-text dark:[&_[role=alert]]:!text-coral">
                            <h3 id="bounty-photo-title" className="text-sm font-semibold">Reference photo (optional)</h3>
                            <ImageUploader active={open} onUpload={(url) => setImageUrl(url)} />
                        </section>
                    </div>
                </div>
                <footer className="sticky bottom-0 shrink-0 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
                    <button
                        onClick={createBounty}
                        disabled={loading}
                        className="w-full inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:bg-paper-inset disabled:text-paper-muted dark:disabled:bg-ink-inset dark:disabled:text-ink-muted"
                    >
                        {loading ? "Processing..." : "Lock Funds & Post"}
                    </button>
                </footer>
            </section>
        </div>
    );
}
