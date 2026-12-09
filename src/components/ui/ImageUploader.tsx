"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useToast } from "@/components/ui/Toast";

type Props = {
    onUpload: (url: string) => void;
    onBeforeCapture?: () => Promise<boolean>;
    onCaptured?: (timestamp: number | null) => void;
    active?: boolean;
};

export default function ImageUploader({
    onUpload,
    onBeforeCapture,
    onCaptured,
    active = true,
}: Props) {
    const showToast = useToast();
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const activeRef = useRef(active);
    const [cameraOpen, setCameraOpen] = useState(false);
    const [isStartingCamera, setIsStartingCamera] = useState(false);
    const [isCheckingLocation, setIsCheckingLocation] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);
    const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
    const [capturedAt, setCapturedAt] = useState<number | null>(null);
    const [uploading, setUploading] = useState(false);
    const [cameraError, setCameraError] = useState("");

    activeRef.current = active;

    const stopCamera = useCallback(() => {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
        setCameraOpen(false);
    }, []);

    useEffect(() => {
        if (!active) {
            stopCamera();
        }
    }, [active, stopCamera]);

    useEffect(() => {
        return () => {
            activeRef.current = false;
            streamRef.current?.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (cameraOpen && videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
        }
    }, [cameraOpen]);

    const openCamera = async () => {
        setCameraError("");
        setIsStartingCamera(true);
        try {
            if (!activeRef.current) return;

            if (onBeforeCapture) {
                setIsCheckingLocation(true);
                let locationVerified: boolean;
                try {
                    locationVerified = await onBeforeCapture();
                } catch {
                    setCameraError("Could not verify your location. Please try again.");
                    return;
                } finally {
                    setIsCheckingLocation(false);
                }

                if (!locationVerified || !activeRef.current) return;
            }

            if (!window.isSecureContext) {
                const message = "Camera access requires HTTPS or localhost. Open Pager in a secure browser context.";
                setCameraError(message);
                showToast(message, "error");
                return;
            }

            if (!navigator.mediaDevices?.getUserMedia) {
                const message = "Camera access is unavailable in this browser. Use HTTPS or localhost and try a supported browser.";
                setCameraError(message);
                showToast(message, "error");
                return;
            }

            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "environment" },
                audio: false,
            });

            if (!activeRef.current) {
                stream.getTracks().forEach((track) => track.stop());
                return;
            }

            streamRef.current?.getTracks().forEach((track) => track.stop());
            streamRef.current = stream;
            setCameraOpen(true);
        } catch (error) {
            const name = error instanceof DOMException ? error.name : "";
            if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
                const message = "Camera permission was denied. Allow camera access in your browser settings, then try again.";
                setCameraError(message);
                showToast(message, "error");
            } else if (name === "NotFoundError" || name === "DevicesNotFoundError" || name === "OverconstrainedError") {
                const message = "No camera was found on this device.";
                setCameraError(message);
                showToast(message, "error");
            } else {
                const message = "The camera could not be started. Check that it is available and try again.";
                setCameraError(message);
                showToast(message, "error");
            }
        } finally {
            setIsCheckingLocation(false);
            setIsStartingCamera(false);
        }
    };

    const captureFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
            setCameraError("The camera is not ready yet. Please wait a moment and capture again.");
            return;
        }

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext("2d");
        if (!context) {
            setCameraError("Could not capture the camera frame. Please try again.");
            return;
        }

        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
            if (!blob) {
                setCameraError("Could not create a photo from the camera frame. Please try again.");
                return;
            }

            if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
            setCapturedBlob(blob);
            setPreview(URL.createObjectURL(blob));
            const timestamp = Date.now();
            setCapturedAt(timestamp);
            onCaptured?.(timestamp);
            onUpload("");
            setCameraError("");
            stopCamera();
        }, "image/jpeg", 0.92);
    };

    const usePhoto = async () => {
        if (!capturedBlob) return;

        const formData = new FormData();
        formData.append("file", capturedBlob, `pager-proof-${capturedAt ?? Date.now()}.jpg`);

        try {
            setUploading(true);
            setCameraError("");
            const response = await axios.post("/api/upload", formData);
            if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
            setPreview(response.data.url);
            setCapturedBlob(null);
            onUpload(response.data.url);
        } catch (error) {
            console.error(error);
            setCameraError("Photo upload failed. Check your connection and try again.");
            showToast("Photo upload failed. Please try again.", "error");
        } finally {
            setUploading(false);
        }
    };

    const retake = () => {
        if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
        setPreview(null);
        setCapturedBlob(null);
        setCapturedAt(null);
        setCameraError("");
        onUpload("");
        onCaptured?.(null);
        void openCamera();
    };

    return (
        <div className="min-w-0 space-y-3">
            <canvas ref={canvasRef} className="hidden" />

            {cameraOpen && (
                <div className="space-y-3">
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        aria-label="Live camera preview"
                        className="max-h-80 w-full rounded-control bg-ink-canvas object-contain"
                    />
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={captureFrame}
                            className="flex-1 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                        >
                            Capture
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                stopCamera();
                            }}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control px-4 py-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {!cameraOpen && preview && (
                <img src={preview} alt="Photo captured with your camera" className="max-h-80 w-full rounded-control object-contain bg-paper-inset dark:bg-ink-inset" />
            )}

            {!cameraOpen && capturedBlob ? (
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={retake}
                        disabled={uploading}
                        className="flex-1 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control px-4 py-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:bg-paper-inset disabled:text-paper-muted dark:disabled:bg-ink-inset dark:disabled:text-ink-muted"
                    >
                        Retake
                    </button>
                    <button
                        type="button"
                        onClick={usePhoto}
                        disabled={uploading}
                        className="flex-1 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:bg-paper-inset disabled:text-paper-muted dark:disabled:bg-ink-inset dark:disabled:text-ink-muted"
                    >
                        {uploading ? "Uploading..." : "Use photo"}
                    </button>
                </div>
            ) : !cameraOpen && !capturedBlob && (
                <button
                    type="button"
                    onClick={preview ? retake : openCamera}
                    disabled={uploading || isStartingCamera || !active}
                    className="w-full inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control px-4 py-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:bg-paper-inset disabled:text-paper-muted dark:disabled:bg-ink-inset dark:disabled:text-ink-muted"
                >
                    {uploading
                        ? "Uploading photo..."
                        : isStartingCamera
                            ? isCheckingLocation ? "Checking location..." : "Starting camera..."
                            : preview ? "Retake" : "Open camera"}
                </button>
            )}

            {cameraError && <p role="alert" className="rounded-field p-2 text-sm bg-paper-alert text-paper-alert-text dark:bg-ink-alert dark:text-coral">{cameraError}</p>}
        </div>
    );
}
