"use client";

import LoadingSkeleton from "@/components/ui/LoadingSkeleton";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import BountyCard from "@/components/feed/BountyCard";
import SubmissionCard from "@/components/feed/SubmissionCard";
import HunterSubmissionModal from "@/components/modals/HunterSubmissionModal";
import { useUser } from "@/context/UserContext";

type ProfileUser = { _id: string; username?: string | null; walletAddress: string };
type SubmissionEntry = { submission: any; bounty: any };

export default function PublicProfilePage() {
    const { username } = useParams<{ username: string }>();
    const { user } = useUser();
    const [profile, setProfile] = useState<ProfileUser | null>(null);
    const [createdBounties, setCreatedBounties] = useState<any[]>([]);
    const [submissions, setSubmissions] = useState<SubmissionEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedBounty, setSelectedBounty] = useState<any | null>(null);

    const loadProfile = useCallback(async () => {
        if (!username) return;
        try {
            setLoading(true);
            setError("");
            const rawRouteParam = window.location.pathname.split("/").filter(Boolean).at(-1) ?? username;
            let identifier = rawRouteParam;
            try {
                identifier = decodeURIComponent(rawRouteParam);
            } catch {
                // Keep the raw segment if it contains malformed percent encoding.
            }
            const isWalletAddress = /^0x[0-9a-f]{40}$/i.test(identifier);
            const [userResponse, bountyResponse] = await Promise.all([
                axios.get(`/api/user/search?q=${encodeURIComponent(identifier)}&exact=1`),
                axios.get("/api/bounty/all"),
            ]);

            const returnedUser = userResponse.data.users?.[0] as ProfileUser | undefined;

            if (!returnedUser) {
                setProfile(null);
                setCreatedBounties([]);
                setSubmissions([]);
                setError("Profile not found");
                return;
            }

            const foundUser = isWalletAddress
                ? returnedUser.walletAddress.toLowerCase() === identifier.toLowerCase() ? returnedUser : undefined
                : returnedUser.username?.toLowerCase() === identifier.toLowerCase() ? returnedUser : undefined;

            if (!foundUser) {
                setProfile(null);
                setCreatedBounties([]);
                setSubmissions([]);
                setError("Could not load this profile.");
                return;
            }

            const allBounties = bountyResponse.data.bounties ?? [];
            const ownedBounties = allBounties.filter((bounty: any) =>
                String(bounty.creator?._id ?? bounty.creator) === String(foundUser._id)
            );
            const wallet = foundUser.walletAddress.toLowerCase();
            const submissionGroups = await Promise.all(
                allBounties.map(async (bounty: any) => {
                    const response = await axios.get(`/api/submission/by-bounty/${encodeURIComponent(bounty._id)}`);
                    return (response.data.submissions ?? [])
                        .filter((submission: any) => submission.hunterWallet?.toLowerCase() === wallet)
                        .map((submission: any) => ({ submission, bounty }));
                })
            );

            setProfile(foundUser);
            setCreatedBounties(ownedBounties);
            setSubmissions(submissionGroups.flat());
        } catch (requestError) {
            console.error(requestError);
            setError("Could not load this profile.");
        } finally {
            setLoading(false);
        }
    }, [username]);

    useEffect(() => {
        void loadProfile();
    }, [loadProfile]);

    if (loading) {
        return <main className="mx-auto w-full max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8">
            <LoadingSkeleton variant="profile" label="Loading profile" />
        </main>;
    }

    if (!profile) {
        return <p role="alert" className="mx-auto w-full min-w-0 max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8 2xl:px-12 text-base text-paper-muted dark:text-ink-muted">{error || "Profile not found"}</p>;
    }

    return (
        <main className="space-y-6 mx-auto w-full min-w-0 max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8 2xl:px-12">
            <header className="flex min-w-0 items-center gap-4 rounded-panel border p-4 sm:p-6 border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
                <img
                    src={`https://i.pravatar.cc/150?u=${encodeURIComponent(profile.username?.trim() || profile.walletAddress)}`}
                    alt=""
                    className="size-16 shrink-0 rounded-control object-cover bg-paper-inset dark:bg-ink-inset"
                />
                <div className="min-w-0">
                    <h1 className="[overflow-wrap:anywhere] font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.024em]">{profile.username ? `@${profile.username}` : profile.walletAddress}</h1>
                    <p className="mt-1 break-all font-mono text-sm text-paper-muted dark:text-ink-muted">{profile.walletAddress}</p>
                </div>
            </header>

            {createdBounties.length === 0 && submissions.length === 0 && (
                <section className="border-b pb-4 border-paper-line dark:border-ink-line">
                    <h2 className="font-semibold">No profile activity yet</h2>
                    <p className="mt-1 text-sm text-paper-muted dark:text-ink-muted">This profile has no bounties or submissions yet.</p>
                </section>
            )}

            <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(14rem,18rem)_minmax(0,1fr)] xl:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)] xl:gap-8">
                <aside aria-label="Profile stats" className="min-w-0 space-y-4">
                    <h2 className="font-display text-xl font-bold leading-tight">Activity summary</h2>
                    <dl className="grid grid-cols-2 gap-4 border-y py-4 lg:grid-cols-1 border-paper-line dark:border-ink-line">
                        <div><dt className="text-sm text-paper-muted dark:text-ink-muted">Bounties created</dt><dd className="font-display text-[2rem] font-bold">{createdBounties.length}</dd></div>
                        <div><dt className="text-sm text-paper-muted dark:text-ink-muted">Proof submissions</dt><dd className="font-display text-[2rem] font-bold">{submissions.length}</dd></div>
                    </dl>
                </aside>

                <div className="min-w-0 space-y-6">
                    <section className="space-y-4">
                        <h2 className="font-display text-xl font-bold leading-tight">Bounties created</h2>
                        {createdBounties.length ? (
                            <div className="grid min-w-0 gap-4">
                                {createdBounties.map((bounty) => (
                                    <BountyCard
                                        key={bounty._id}
                                        bounty={bounty}
                                        onAccept={() => user && setSelectedBounty(bounty)}
                                    />
                                ))}
                            </div>
                        ) : <p className="text-sm text-paper-muted dark:text-ink-muted">No bounties created yet.</p>}
                    </section>
                    <section className="space-y-4 border-t pt-4 border-paper-line dark:border-ink-line">
                        <h2 className="font-display text-xl font-bold leading-tight">Submissions</h2>
                        {submissions.length ? (
                            submissions.map(({ submission, bounty }) => (
                                <div key={submission._id} className="min-w-0 space-y-2">
                                    <Link href={`/bounty/${bounty._id}`} className="max-w-full [overflow-wrap:anywhere] inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset text-olive dark:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">
                                        <span className="min-w-0">Proof for {bounty.description}</span>
                                    </Link>
                                    <SubmissionCard submission={submission} bounty={bounty} onApproved={loadProfile} />
                                </div>
                            ))
                        ) : <p className="text-sm text-paper-muted dark:text-ink-muted">No submissions yet.</p>}
                    </section>
                </div>
            </div>

            <HunterSubmissionModal
                open={Boolean(selectedBounty)}
                bountyId={selectedBounty?._id ?? null}
                bounty={selectedBounty}
                onClose={() => setSelectedBounty(null)}
                onSubmitted={loadProfile}
            />
        </main>
    );
}
