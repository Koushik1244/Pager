"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Circle, X } from "lucide-react";
import GlassModal from "@/components/ui/GlassModal";
import ImageUploader from "@/components/ui/ImageUploader";
import { useUser } from "@/context/UserContext";
import { signAction } from "@/lib/signAction";
import { distanceMeters } from "@/lib/bountyRules";
import { useToast } from "@/components/ui/Toast";

type Props = {
    open: boolean;
    bountyId: string | null;
    bounty: any | null;
    onClose: () => void;
    onSubmitted?: () => void;
};

export default function HunterSubmissionModal({
    open,
    bountyId,
    bounty,
    onClose,
    onSubmitted,
}: Props) {
    const { user } = useUser();
    const showToast = useToast();

    const [description, setDescription] = useState("");
    const [imageUrl, setImageUrl] = useState("");
    const [loading, setLoading] = useState(false);
    const [visionEnabled, setVisionEnabled] = useState(false);
    const [aiReviewOptIn, setAiReviewOptIn] = useState(false);
    const [captureLocation, setCaptureLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [capturedAt, setCapturedAt] = useState<number | null>(null);
    const [locationMessage, setLocationMessage] = useState("Check your location before opening the camera.");

    useEffect(() => {
        if (open) {
            setImageUrl("");
            setCaptureLocation(null);
            setCapturedAt(null);
            setAiReviewOptIn(false);
            setLocationMessage("Check your location before opening the camera.");
        }
    }, [open, bountyId]);

    useEffect(() => {
        if (!open) return;
        const controller = new AbortController();
        fetch("/api/ai/verify-submission", { signal: controller.signal })
            .then(response => response.ok ? response.json() : null)
            .then(data => setVisionEnabled(data?.enabled === true))
            .catch(() => {});
        return () => controller.abort();
    }, [open]);

    const close = () => {
        setAiReviewOptIn(false);
        onClose();
    };

    const verifyLocationBeforeCapture = async () => {
        const bountyLat = Number(bounty?.location?.lat);
        const bountyLng = Number(bounty?.location?.lng);
        if (!Number.isFinite(bountyLat) || !Number.isFinite(bountyLng)) {
            setLocationMessage("This bounty does not have a valid location, so camera capture is unavailable.");
            showToast("This bounty does not have a valid location, so camera capture is unavailable.", "error");
            return false;
        }

        if (!navigator.geolocation) {
            setLocationMessage("Location access is required to open the camera for this submission.");
            showToast("Location access is required to open the camera for this submission.", "error");
            return false;
        }

        setLocationMessage("Checking your location...");
        return new Promise<boolean>((resolve) => {
            navigator.geolocation.getCurrentPosition(
                ({ coords }) => {
                    const distance = distanceMeters(coords.latitude, coords.longitude, bountyLat, bountyLng);
                    if (distance > 150) {
                        setLocationMessage("You must be at the location (within 150 meters) to open the camera.");
                        showToast(`You are ${Math.round(distance)} m away. Move within 150 m of the bounty.`, "error");
                        resolve(false);
                        return;
                    }

                    setCaptureLocation({ lat: coords.latitude, lng: coords.longitude });
                    setLocationMessage("Location confirmed.");
                    resolve(true);
                },
                (error) => {
                    const message = error.code === error.PERMISSION_DENIED
                        ? "Location permission is required. Allow location access and try again."
                        : "Could not verify your location. Check location services and try again.";
                    setLocationMessage(message);
                    showToast(message, "error");
                    resolve(false);
                },
                { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
            );
        });
    };

    const submit = async () => {
        if (!user) {
            showToast("Connect your wallet first.", "info");
            return;
        }

        if (!bountyId || !imageUrl || !captureLocation || !capturedAt) {
            showToast("Open the camera and capture a photo at the bounty location first.", "error");
            return;
        }

        try {
            setLoading(true);

            const auth = await signAction("submission/create", bountyId!);

            await axios.post("/api/submission/create", {
                ...auth,
                bountyId,
                description,
                mediaUrl: imageUrl,
                captureLat: captureLocation.lat,
                captureLng: captureLocation.lng,
                capturedAt,
                aiReviewOptIn: visionEnabled && aiReviewOptIn,
            });

            setDescription("");
            setImageUrl("");
            setCaptureLocation(null);
            setCapturedAt(null);
            onSubmitted?.();
            close();

        } catch (err) {
            console.error(err);
            const message = axios.isAxiosError(err) && typeof err.response?.data?.error === "string"
                ? err.response.data.error
                : "Submission failed. Please try again.";
            showToast(message, "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <GlassModal titleId="submit-proof-title" open={open} onClose={close} maxWidth="lg:max-w-md">
            <section
                className="flex max-h-[calc(100dvh-1rem)] min-w-0 flex-col overflow-hidden lg:max-h-[calc(100dvh-3rem)]"
            >
                <header className="flex shrink-0 items-start justify-between gap-3 border-b px-4 py-4 sm:px-6 border-paper-line dark:border-ink-line">
                    <div className="min-w-0">
                        <h2 id="submit-proof-title" className="font-display text-xl font-bold leading-tight">Submit proof</h2>
                        <p className="mt-1 text-sm text-paper-muted dark:text-ink-muted">Capture a live photo within 150 m of the bounty.</p>
                    </div>
                    <button
                        type="button"
                        onClick={close}
                        aria-label="Close submit proof dialog"
                        className="shrink-0 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control p-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                    >
                        <X aria-hidden="true" size={20} />
                    </button>
                </header>

                <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
                    {bounty && (
                        <div className="space-y-2 rounded-control p-3 bg-paper-inset dark:bg-ink-inset">
                            <p className="font-semibold [overflow-wrap:anywhere]">{bounty.description}</p>
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="font-mono text-sm font-semibold tabular-nums">{bounty.reward} testnet USDC</p>
                                <span className="inline-flex items-center gap-1.5 rounded-field px-2 py-1 text-sm font-semibold capitalize bg-paper-open text-olive dark:bg-ink-open dark:text-lime">
                                    <Circle aria-hidden="true" size={14} /> {bounty.status}
                                </span>
                            </div>
                            <p className="text-sm text-paper-muted dark:text-ink-muted">
                                Ends <time className="font-mono tabular-nums" dateTime={bounty.deadline}>{new Date(bounty.deadline).toLocaleString()}</time>
                            </p>
                        </div>
                    )}
                    <section aria-labelledby="proof-camera-title" className="space-y-2">
                        <h3 id="proof-camera-title" className="text-sm font-semibold">Live photo</h3>
                        <p role="status" className="rounded-field p-2 text-sm bg-paper-info text-paper-info-text dark:bg-ink-info dark:text-aqua">{locationMessage}</p>
                        <ImageUploader
                            key={`${open}:${bountyId}`}
                            active={open}
                            onUpload={setImageUrl}
                            onBeforeCapture={verifyLocationBeforeCapture}
                            onCaptured={setCapturedAt}
                        />
                    </section>
                    <div className="space-y-2">
                        <label htmlFor="proof-note" className="block text-sm font-semibold">Verification notes</label>
                        <textarea
                            id="proof-note"
                            placeholder="Describe what you verified."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                            className="min-h-12 w-full min-w-0 rounded-field border border-paper-control bg-paper-surface px-3 py-2 text-base text-paper-text placeholder:text-paper-muted dark:border-ink-control dark:bg-ink-inset dark:text-ink-text dark:placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime"
                        />
                    </div>
                    {visionEnabled && (
                        <label className="flex cursor-pointer items-start gap-3 rounded-field py-2 text-sm">
                            <input type="checkbox" checked={aiReviewOptIn}
                                onChange={event => setAiReviewOptIn(event.target.checked)}
                                className="mt-1 size-4 shrink-0 accent-olive dark:accent-lime" />
                            <span>
                                <span className="block font-semibold">Allow AI photo review</span>
                                <span className="text-paper-muted dark:text-ink-muted">
                                    Pager sends this photo and the bounty description to its hosted AI provider. The creator can review the result.
                                </span>
                            </span>
                        </label>
                    )}
                </div>

                <footer className="sticky bottom-0 shrink-0 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
                    <button
                        onClick={submit}
                        disabled={loading || !imageUrl || !captureLocation || !capturedAt}
                        className="w-full inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:bg-paper-inset disabled:text-paper-muted dark:disabled:bg-ink-inset dark:disabled:text-ink-muted"
                    >
                        {loading ? "Submitting..." : "Submit Proof"}
                    </button>
                </footer>
            </section>
        </GlassModal>
    );
}
