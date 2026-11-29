"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";

export default function SearchPage() {
    const [query, setQuery] = useState("");
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const searchUsers = async (value: string) => {
        if (!value.trim()) {
            setUsers([]);
            return;
        }

        setLoading(true);
        try {
            const res = await axios.get(`/api/user/search?q=${value}`);
            setUsers(res.data.users || []);
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    useEffect(() => {
        const delay = setTimeout(() => {
            searchUsers(query);
        }, 400);

        return () => clearTimeout(delay);
    }, [query]);

    return (
        <main className="mx-auto w-full min-w-0 max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8 2xl:px-12">
            <header className="mb-6 border-b pb-4 border-paper-line dark:border-ink-line">
                <h1 className="font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.024em]">Find a Pager user</h1>
                <p className="mt-2 text-base text-paper-muted dark:text-ink-muted">Search by username to view someone’s bounties and proof.</p>
            </header>

            <div className="max-w-3xl space-y-2">
                <label htmlFor="pager-user-search" className="block text-sm font-semibold">Username</label>
                <div className="flex min-w-0 items-center gap-2">
                    <div className="relative min-w-0 flex-1">
                        <Search aria-hidden="true" size={20} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-paper-muted dark:text-ink-muted" />
                        <input
                            id="pager-user-search"
                            type="text"
                            placeholder="Enter a username"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            className="pl-10 min-h-12 w-full min-w-0 rounded-field border border-paper-control bg-paper-surface pr-3 py-2 text-base text-paper-text placeholder:text-paper-muted dark:border-ink-control dark:bg-ink-inset dark:text-ink-text dark:placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime"
                        />
                    </div>
                    {query && (
                        <button
                            onClick={() => setQuery("")}
                            aria-label="Clear username search"
                            className="shrink-0 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control p-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                        >
                            <X aria-hidden="true" size={20} />
                        </button>
                    )}
                </div>
            </div>

            <section aria-labelledby="search-results-title" className="mt-6 space-y-3">
                <h2 id="search-results-title" className="font-display text-xl font-bold leading-tight">People</h2>
                <div role="status" className="text-sm text-paper-muted dark:text-ink-muted">
                    {loading && <p>Searching...</p>}
                    {!loading && query && users.length === 0 && <p>No users found. Try another username.</p>}
                </div>
                <ul className="grid min-w-0 gap-3 lg:grid-cols-2">
                    {users.map((user) => {
                        const profileIdentifier = user.username?.trim() || user.walletAddress;
                        return (
                            <li key={user._id} className="min-w-0">
                                <Link
                                    href={`/profile/${encodeURIComponent(user.walletAddress || user.username)}`}
                                    className="flex min-h-11 min-w-0 items-center gap-3 rounded-control border p-3 hover:bg-paper-inset dark:hover:bg-ink-inset border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                                >
                                    <img
                                        src={`https://i.pravatar.cc/60?u=${encodeURIComponent(profileIdentifier)}`}
                                        alt=""
                                        className="h-11 w-11 shrink-0 rounded-control object-cover bg-paper-inset dark:bg-ink-inset"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold [overflow-wrap:anywhere]">{user.username ? `@${user.username}` : profileIdentifier}</p>
                                        <p className="break-all font-mono text-sm text-paper-muted dark:text-ink-muted">
                                            {user.walletAddress.slice(0, 6)}...
                                            {user.walletAddress.slice(-4)}
                                        </p>
                                    </div>
                                    <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-olive dark:text-lime" />
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </section>
        </main>
    );
}
