    "use client";

    import { useState, useEffect } from "react";
    import { useRouter } from "next/navigation";
    import { ethers } from "ethers";
    import axios from "axios";
    import { Moon, Sun } from "lucide-react";
    import { useUser } from "@/context/UserContext";
    import { signAction } from "@/lib/signAction";
    import { useToast } from "@/components/ui/Toast";

    import GlassModal from "./ui/GlassModal";
    import CreateUsernameModal from "@/components/modals/CreateUsernameModal";
    import NotificationModal from "@/components/modals/NotificationModal";

    type ConnectWalletProps = {
        showLoginText?: boolean;
        showUserName?: boolean;
        showLogoutButton?: boolean;
        showAvatarDropdown?: boolean;
        onboardingRedirect?: string;
        buttonClassName?: string;
    };

    export default function ConnectWallet({
        showLoginText = true,
        showUserName = true,
        showLogoutButton = true,
        showAvatarDropdown = false,
        onboardingRedirect,
        buttonClassName,
    }: ConnectWalletProps) {
        const showToast = useToast();
        const { user, setUser } = useUser();
        const router = useRouter();

        const [username, setUsername] = useState("");
        const [loading, setLoading] = useState(false);
        const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
        const [isDark, setIsDark] = useState(false);
        const [providerOptions, setProviderOptions] = useState<{ label: string; provider: any }[]>([]);
        const [showProviderPicker, setShowProviderPicker] = useState(false);

        // Modal controls
        const [showUsernameModal, setShowUsernameModal] = useState(false);
        const [showNotifications, setShowNotifications] = useState(false);

        // Theme init
        useEffect(() => {
            if (typeof window === "undefined") return;
            setIsDark(document.documentElement.classList.contains("dark"));
        }, []);

        // ---------------------------
        // Wallet Connection
        // ---------------------------
        const getProviderLabel = (provider: any) => {
            if (provider?.isMetaMask) return "MetaMask";
            if (provider?.isPhantom) return "Phantom";
            if (provider?.isCoinbaseWallet) return "Coinbase Wallet";
            if (provider?.isBraveWallet) return "Brave Wallet";
            if (provider?.isTrust) return "Trust Wallet";
            return provider?.name || "Wallet";
        };

        const connectWithProvider = async (providerObject: any) => {
            const browserProvider = new ethers.BrowserProvider(providerObject);
            const accounts = await browserProvider.send("eth_requestAccounts", []);
            const address = accounts[0];

            const res = await axios.post("/api/user/connect", {
                walletAddress: address,
            });

            const userData = res.data.user;
            setUser(userData);

            // Open username modal if not set
            if (!userData.username) {
                setShowUsernameModal(true);
            } else if (onboardingRedirect) {
                router.push(onboardingRedirect);
            }
        };

        const connectWallet = async () => {
            try {
                setLoading(true);

                if (!(window as any).ethereum) {
                    showToast("Install or connect a browser wallet to continue.", "error");
                    return;
                }

                const injectedProviders = Array.isArray((window as any).ethereum.providers)
                    ? (window as any).ethereum.providers
                    : [(window as any).ethereum];

                if (injectedProviders.length > 1) {
                    const options = injectedProviders.map((provider: any) => ({
                        label: getProviderLabel(provider),
                        provider,
                    }));
                    setProviderOptions(options);
                    setShowProviderPicker(true);
                    return;
                }

                await connectWithProvider(injectedProviders[0]);
            } catch (err) {
                console.error(err);
                showToast("Wallet connection failed.", "error");
            } finally {
                setLoading(false);
            }
        };

        // ---------------------------
        // Username Save
        // ---------------------------
        const saveUsername = async () => {
            if (!user || !username.trim()) return;

            try {
                const auth = await signAction("user/set-username", username);
                const res = await axios.post("/api/user/set-username", {
                    ...auth,
                    username,
                });

                setUser(res.data.user);
                setShowUsernameModal(false);
                setUsername("");
                if (onboardingRedirect) router.push(onboardingRedirect);
            } catch (err) {
                console.error(err);
                showToast("Failed to save username.", "error");
            }
        };

        // ---------------------------
        // Logout
        // ---------------------------
        const logout = () => {
            localStorage.removeItem("pagerUser");
            setUser(null);
            setIsAvatarMenuOpen(false);

            // Most injected wallets (MetaMask, Phantom) do not expose a programmatic disconnect API.
            // The reliable fix is to always re-prompt for accounts on the next connect, and the picker above ensures the user can explicitly choose the correct wallet again even if the browser still has a cached connection.
        };

        // ---------------------------
        // Theme Toggle
        // ---------------------------
        const toggleTheme = () => {
            const html = document.documentElement;

            if (isDark) {
                html.classList.remove("dark");
                localStorage.setItem("theme", "light");
                setIsDark(false);
            } else {
                html.classList.add("dark");
                localStorage.setItem("theme", "dark");
                setIsDark(true);
            }
        };

        const openNotifications = () => {
            setShowNotifications(true);
            setIsAvatarMenuOpen(false);
        };

        // ---------------------------
        // UI Helpers
        // ---------------------------
        const displayName =
            user?.username ||
            (user?.walletAddress
                ? `${user.walletAddress.slice(0, 6)}...${user.walletAddress.slice(-4)}`
                : "");

        const hasInlineContent =
            showLoginText || showUserName || showLogoutButton;

        // ===========================
        // RENDER
        // ===========================
        return (
            <>
                {/* ----------------- Modals ----------------- */}

                <CreateUsernameModal
                    open={showUsernameModal}
                    onClose={() => { logout(); setShowUsernameModal(false); }}
                    username={username}
                    setUsername={setUsername}
                    onSave={saveUsername}
                />

                <NotificationModal
                    open={showNotifications}
                    onClose={() => setShowNotifications(false)}
                />

                {showProviderPicker && (
                    <GlassModal open titleId="choose-wallet-title" maxWidth="lg:max-w-sm" onClose={() => setShowProviderPicker(false)}>
                        <section className="relative lg:max-w-sm flex max-h-[calc(100dvh-1rem)] w-full min-w-0 flex-col overflow-hidden rounded-t-panel bg-paper-surface text-paper-text shadow-overlay dark:bg-ink-surface dark:text-ink-text lg:max-h-[calc(100dvh-3rem)] lg:rounded-panel">
                            <header className="shrink-0 space-y-1 border-b px-4 py-4 lg:px-6 border-paper-line dark:border-ink-line">
                                <h3 id="choose-wallet-title" className="font-display text-xl font-bold">
                                    Choose wallet
                                </h3>
                                <p className="text-sm text-paper-muted dark:text-ink-muted">Choose a wallet extension to continue.</p>
                            </header>

                            <div className="min-h-0 space-y-2 overflow-y-auto px-4 py-4 lg:px-6">
                                {providerOptions.map((option) => (
                                    <button
                                        key={option.label}
                                        onClick={async () => {
                                            setShowProviderPicker(false);
                                            await connectWithProvider(option.provider);
                                        }}
                                        className="w-full inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control px-4 py-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>

                            <footer className="sticky bottom-0 shrink-0 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-6 border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
                                <button
                                    onClick={() => setShowProviderPicker(false)}
                                    className="w-full inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control px-4 py-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                                >
                                    Cancel
                                </button>
                            </footer>
                        </section>
                    </GlassModal>
                )}

                {/* ----------------- Main ----------------- */}
                <div data-wallet-control className="flex min-w-0 items-center gap-2">
                    {(!user || !showAvatarDropdown) && (
                        <button type="button" aria-label="Dark mode" aria-pressed={isDark} onClick={toggleTheme}
                            className="inline-flex size-11 shrink-0 items-center justify-center rounded-control border border-paper-control text-paper-text hover:bg-paper-inset focus-visible:outline focus-visible:outline-2 focus-visible:outline-olive dark:border-ink-control dark:text-ink-text dark:hover:bg-ink-inset dark:focus-visible:outline-lime">
                            {isDark ? <Sun aria-hidden="true" size={18} /> : <Moon aria-hidden="true" size={18} />}
                        </button>
                    )}
                    {/* Connect Button */}
                    {!user && (
                        <button
                            onClick={connectWallet}
                            disabled={loading}
                            className={buttonClassName || "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:bg-paper-inset disabled:text-paper-muted dark:disabled:bg-ink-inset dark:disabled:text-ink-muted"}
                        >
                            {loading ? "Connecting..." : "Connect wallet"}
                        </button>
                    )}

                    {/* Logged user info */}
                    {user && hasInlineContent && (
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                            <div className="flex min-w-0 flex-wrap items-center gap-1">
                                {showLoginText && (
                                    <span className="text-sm text-paper-muted dark:text-ink-muted">
                                        Logged in as:
                                    </span>
                                )}

                                {showUserName && (
                                    <span className="max-w-[24vw] truncate text-sm font-semibold lg:max-w-[9rem] text-paper-text dark:text-ink-text">
                                        {displayName}
                                    </span>
                                )}
                            </div>

                            {showLogoutButton && (
                                <button
                                    onClick={logout}
                                    className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-paper-control px-4 py-2 text-sm font-semibold hover:bg-paper-inset dark:border-ink-control dark:hover:bg-ink-inset text-paper-text dark:text-ink-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                                >
                                    Logout
                                </button>
                            )}
                        </div>
                    )}

                    {/* Avatar Dropdown */}
                    {user && showAvatarDropdown && (
                        <div className="relative inline-flex shrink-0">
                            <button
                                type="button"
                                onClick={() =>
                                    setIsAvatarMenuOpen((prev) => !prev)
                                }
                                aria-label="Account options"
                                aria-expanded={isAvatarMenuOpen}
                                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-control border hover:bg-paper-inset dark:hover:bg-ink-inset border-paper-line dark:border-ink-line focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                            >
                                <img
                                    src={`https://i.pravatar.cc/150?u=${user.username}`}
                                    alt=""
                                    className="size-8 rounded-field object-cover bg-paper-inset dark:bg-ink-inset"
                                />
                            </button>

                            {isAvatarMenuOpen && (
                                <div className="absolute right-0 top-full z-50 mt-2 w-[min(16rem,calc(100vw-2rem))] space-y-1 rounded-panel border p-2 shadow-overlay lg:bottom-full lg:top-auto lg:mb-2 lg:mt-0 lg:w-52 border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface text-paper-text dark:text-ink-text">
                                    <div className="border-b px-3 py-2 border-paper-line dark:border-ink-line">
                                        <p className="text-sm text-paper-muted dark:text-ink-muted">
                                            Logged in as
                                        </p>
                                        <p className="break-words text-sm font-semibold text-paper-text dark:text-ink-text">
                                            {displayName}
                                        </p>
                                    </div>

                                    <button
                                        onClick={toggleTheme}
                                        aria-pressed={isDark}
                                        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-control px-3 py-2 text-left text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                                    >
                                        <span>Dark mode</span>
                                        <div aria-hidden="true" className="relative inline-flex h-5 w-10 items-center rounded-full border border-paper-control dark:border-ink-control bg-paper-inset dark:bg-ink-inset">
                                            <span
                                                className={`inline-block size-4 rounded-full bg-olive motion-safe:transition-transform motion-safe:duration-[120ms] dark:bg-lime ${isDark
                                                    ? "translate-x-5"
                                                    : "translate-x-1"
                                                    }`}
                                            />
                                        </div>
                                    </button>

                                    <button
                                        onClick={openNotifications}
                                        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-control px-3 py-2 text-left text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]"
                                    >
                                        Notifications
                                    </button>

                                    <button
                                        onClick={logout}
                                        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-control px-3 py-2 text-left text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] text-paper-alert-text dark:text-coral"
                                    >
                                        Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </>
        );
    }
