"use client";

import LoadingSkeleton from "@/components/ui/LoadingSkeleton";

import { useEffect, useState } from "react";
import axios from "axios";
import { useUser } from "@/context/UserContext";
import Link from "next/link";
import MediaViewer from "@/components/feed/MediaViewer";
import { Check, Circle, Clock3, Pencil, RotateCcw } from "lucide-react";
import { signAction } from "@/lib/signAction";

export default function ProfilePage() {
    const { user, setUser } = useUser();

    const [createdBounties, setCreatedBounties] = useState<any[]>([]);
    const [participatedCount, setParticipatedCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [editOpen, setEditOpen] = useState(false);
    const [newUsername, setNewUsername] = useState("");
    const [usernameError, setUsernameError] = useState("");
    const [savingUsername, setSavingUsername] = useState(false);

    const updateUsername = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const username = newUsername.trim();
        if (!user || !username) return;

        try {
            setSavingUsername(true);
            setUsernameError("");
            const auth = await signAction("user/set-username", username);
            const response = await axios.post("/api/user/set-username", { ...auth, username });
            setUser(response.data.user);
            setEditOpen(false);
            setNewUsername("");
        } catch (error) {
            const message = axios.isAxiosError(error) && typeof error.response?.data?.error === "string"
                ? error.response.data.error
                : "Could not update username. Please try again.";
            setUsernameError(message);
        } finally {
            setSavingUsername(false);
        }
    };

    useEffect(() => {
        if (!user) return;

        const fetchData = async () => {
            try {
                setLoading(true);

                // Fetch all bounties
                const bountyRes = await axios.get("/api/bounty/all");
                const allBounties = bountyRes.data.bounties;

                // Filter created by user
                const mine = allBounties.filter(
                    (b: any) => b.username === user.username
                );

                setCreatedBounties(mine);

                // Count participation (hunter)
                let participation = 0;

                await Promise.all(
                    allBounties.map(async (b: any) => {
                        const res = await axios.get(
                            `/api/submission/by-bounty/${b._id}`
                        );
                        const subs = res.data.submissions;

                        subs.forEach((s: any) => {
                            if (s.hunterWallet === user.walletAddress) {
                                participation++;
                            }
                        });
                    })
                );

                setParticipatedCount(participation);
            } catch (err) {
                console.error(err);
            }

            setLoading(false);
        };

        fetchData();
    }, [user]);

    if (!user) {
        return (
            <main className="mx-auto w-full min-w-0 max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8 2xl:px-12 space-y-2"><h1 className="font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.024em]">Your profile</h1><p className="text-paper-muted dark:text-ink-muted">Connect your wallet to view your profile.</p></main>
        );
    }

    if (loading) {
        return (
            <main className="mx-auto w-full max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8">
            <LoadingSkeleton variant="profile" label="Loading profile" />
        </main>
        );
    }

    return (
        <main className="space-y-6 mx-auto w-full min-w-0 max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8 2xl:px-12">
            <header className="flex min-w-0 items-center gap-4 rounded-panel border p-4 sm:p-6 border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
                <img src={`https://i.pravatar.cc/150?u=${user.username}`} alt="" className="size-16 shrink-0 rounded-control object-cover bg-paper-inset dark:bg-ink-inset" />
                <div className="min-w-0">
                    <h1 className="[overflow-wrap:anywhere] font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.024em]">{user.username}</h1>
                    <p className="mt-1 break-all font-mono text-sm text-paper-muted dark:text-ink-muted">{user.walletAddress}</p>
                </div>
            </header>
            <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(14rem,18rem)_minmax(0,1fr)] xl:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)] xl:gap-8">
                <aside aria-label="Profile details" className="min-w-0 space-y-4">
                    <h2 className="font-display text-xl font-bold leading-tight">Your activity</h2>
                    <dl className="grid grid-cols-2 gap-4 border-y py-4 lg:grid-cols-1 border-paper-line dark:border-ink-line">
                        <div><dt className="text-sm text-paper-muted dark:text-ink-muted">Bounties created</dt><dd className="font-display text-[2rem] font-bold">{createdBounties.length}</dd></div>
                        <div><dt className="text-sm text-paper-muted dark:text-ink-muted">Proof submissions</dt><dd className="font-display text-[2rem] font-bold">{participatedCount}</dd></div>
                    </dl>
                    <button
                        onClick={() => {
                            setNewUsername(user.username);
                            setUsernameError("");
                            setEditOpen((value) => !value);
                        }}
                        className="w-full inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control px-4 py-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                    >
                        <Pencil size={18} aria-hidden="true" /> Edit profile
                    </button>
                    {editOpen && (
                        <form onSubmit={updateUsername} className="space-y-3 border-t pt-4 border-paper-line dark:border-ink-line">
                            <label htmlFor="profile-username" className="block text-sm font-semibold">Username</label>
                            <input
                                id="profile-username"
                                value={newUsername}
                                onChange={(event) => setNewUsername(event.target.value)}
                                maxLength={32}
                                required
                                className="min-h-12 w-full min-w-0 rounded-field border border-paper-control bg-paper-surface px-3 py-2 text-base text-paper-text placeholder:text-paper-muted dark:border-ink-control dark:bg-ink-inset dark:text-ink-text dark:placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime"
                            />
                            {usernameError && <p role="alert" className="rounded-field p-2 text-sm bg-paper-alert text-paper-alert-text dark:bg-ink-alert dark:text-coral">{usernameError}</p>}
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="submit"
                                    disabled={savingUsername || !newUsername.trim() || newUsername.trim() === user.username}
                                    className="flex-1 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:bg-paper-inset disabled:text-paper-muted dark:disabled:bg-ink-inset dark:disabled:text-ink-muted"
                                >
                                    {savingUsername ? "Saving..." : "Save username"}
                                </button>
                                <button type="button" onClick={() => setEditOpen(false)} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control px-4 py-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">Cancel</button>
                            </div>
                        </form>
                    )}
                </aside>

                <section aria-labelledby="your-bounties-title" className="min-w-0 space-y-4">
                    <h2 id="your-bounties-title" className="font-display text-xl font-bold leading-tight">Your bounties</h2>
                    {createdBounties.length === 0 && participatedCount === 0 && (
                        <div className="border-t pt-3 border-paper-line dark:border-ink-line">
                            <h3 className="font-semibold">No profile activity yet</h3>
                            <p className="mt-1 text-sm text-paper-muted dark:text-ink-muted">Post a bounty or submit proof to begin.</p>
                        </div>
                    )}

                    {createdBounties.length === 0 ? (
                        <p className="text-sm text-paper-muted dark:text-ink-muted">No bounties created yet.</p>
                    ) : (
                        <div className="grid gap-4">
                            {createdBounties.map((bounty) => (
                                <article key={bounty._id} className="min-w-0 space-y-3 rounded-panel border p-4 border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
                                    <h3 className="[overflow-wrap:anywhere] font-display text-xl font-bold leading-tight">{bounty.description}</h3>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-sm font-semibold tabular-nums text-olive dark:text-lime">{bounty.reward} testnet USDC</span>
                                        <span className={`inline-flex items-center gap-1.5 rounded-field px-2 py-1 text-sm font-semibold capitalize ${bounty.status === "completed"
                                            ? "bg-paper-paid text-paper-paid-text dark:bg-ink-paid dark:text-mint"
                                            : bounty.status === "expired"
                                                ? "bg-paper-alert text-paper-alert-text dark:bg-ink-alert dark:text-coral"
                                                : bounty.status === "refunded"
                                                    ? "bg-paper-inset dark:bg-ink-inset text-paper-muted dark:text-ink-muted"
                                                    : "bg-paper-open text-olive dark:bg-ink-open dark:text-lime"}`}>
                                            {bounty.status === "completed" ? <Check size={16} aria-hidden="true" /> : bounty.status === "expired" ? <Clock3 size={16} aria-hidden="true" /> : bounty.status === "refunded" ? <RotateCcw size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
                                            {bounty.status === "completed" ? "Completed" : bounty.status}
                                        </span>
                                    </div>
                                    <p className="text-sm text-paper-muted dark:text-ink-muted">Ends <time className="font-mono tabular-nums" dateTime={bounty.deadline}>{new Date(bounty.deadline).toLocaleString()}</time></p>
                                    <MediaViewer
                                        mediaUrl={bounty.mediaUrl}
                                        lat={bounty.location?.lat}
                                        lng={bounty.location?.lng}
                                    />
                                    <Link href={`/bounty/${bounty._id}`} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset text-olive dark:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">View bounty</Link>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
