"use client";

import { useState, useSyncExternalStore } from "react";
import axios from "axios";
import { ThumbsUp } from "lucide-react";
import { useUser } from "@/context/UserContext";
import { signAction } from "@/lib/signAction";
import { useToast } from "@/components/ui/Toast";

function subscribe(notify: () => void) {
    window.addEventListener("storage", notify);
    window.addEventListener("pager-like", notify);
    return () => {
        window.removeEventListener("storage", notify);
        window.removeEventListener("pager-like", notify);
    };
}

type Props = { targetType: "bounty" | "submission"; targetId: string; count?: number };

export default function LikeButton({ targetType, targetId, count = 0 }: Props) {
    const { user } = useUser();
    const wallet = user?.walletAddress.toLowerCase();
    const showToast = useToast();
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<{ key: string; liked: boolean; likeCount: number }>();
    const key = `pager-like:${wallet}:${targetType}:${targetId}`;
    const lastChoice = useSyncExternalStore(subscribe, () => {
        try { return wallet ? localStorage.getItem(key) : null; } catch { return null; }
    }, () => null);
    const liked = result?.key === key ? result.liked : lastChoice === null ? undefined : lastChoice === "true";
    const total = result?.key === key ? result.likeCount : count;

    async function toggle() {
        if (!wallet) {
            showToast("Connect your wallet to like this " + targetType + ".", "info");
            return;
        }
        setBusy(true);
        try {
            const auth = await signAction("bounty/like", `${targetType}:${targetId}`);
            if (auth.walletAddress.toLowerCase() !== wallet) throw new Error("Wallet changed");
            const { data } = await axios.post<{ liked: boolean; likeCount: number }>("/api/bounty/like", {
                targetType, targetId, ...auth,
            });
            setResult({ key, ...data });
            try {
                localStorage.setItem(key, String(data.liked));
                window.dispatchEvent(new Event("pager-like"));
            } catch { /* The server saved this interaction. */ }
            showToast(data.liked ? "Like added." : "Like removed.", "success");
        } catch {
            showToast("Could not update your like. Check your connected wallet and try again.", "error");
        } finally {
            setBusy(false);
        }
    }
    return (
        <button type="button" aria-label={`Toggle like on this ${targetType}, ${total} likes`} aria-pressed={liked}
            disabled={busy} aria-busy={busy} onClick={toggle}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold text-olive hover:bg-paper-inset focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive disabled:opacity-60 dark:text-lime dark:hover:bg-ink-inset dark:focus-visible:outline-lime">
            <ThumbsUp size={18} aria-hidden="true" fill={liked ? "currentColor" : "none"} />
            <span>{total}</span>
        </button>
    );
}
