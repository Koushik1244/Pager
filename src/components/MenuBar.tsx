"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { LayoutDashboard, Map, Search, UserRound } from "lucide-react";
import ConnectWallet from "@/components/ConnectWallet";

const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/search", label: "Search", icon: Search },
    { href: "/map", label: "Map", icon: Map },
    { href: "/profile", label: "Profile", icon: UserRound },
];

export default function MenuBar() {
    const pathname = usePathname();
    const router = useRouter();

    const [isDark, setIsDark] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [visible, setVisible] = useState(true);
    const [lastScrollY, setLastScrollY] = useState(0); // ✅ NEW

    const isMapPage = pathname === "/map";
    const isLanding = pathname === "/";

    // Theme init
    useEffect(() => {
        let stored: string | null = null;
        try {
            stored = localStorage.getItem("theme");
        } catch {}

        if (stored === null || stored === "dark") {
            document.documentElement.classList.add("dark");
            setIsDark(true);
        } else {
            document.documentElement.classList.remove("dark");
            setIsDark(false);
        }

        setMounted(true);
    }, []);

    // ✅ NEW: Scroll hide/show (all pages)
    useEffect(() => {
        const handleScroll = () => {
            const currentY = window.scrollY;

            // Scroll down → hide
            if (currentY > lastScrollY && currentY > 80) {
                setVisible(false);
            } else {
                // Scroll up → show
                setVisible(true);
            }

            setLastScrollY(currentY);
        };

        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, [lastScrollY]);

    // ✅ UPDATED: Map page special behavior
    useEffect(() => {
        if (!isMapPage) return;

        setVisible(false); // hidden by default

        const handleMouseMove = (e: MouseEvent) => {
            if (e.clientY < 80) {
                setVisible(true);
            } else if (window.scrollY === 0) {
                setVisible(false);
            }
        };

        window.addEventListener("mousemove", handleMouseMove);
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, [isMapPage]);

    if (!mounted) return null;

    const header = (
        <header
            className={`
                sticky top-0 z-[1000] border-b px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))]
                border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface text-paper-text dark:text-ink-text
                motion-safe:transition-transform motion-safe:duration-[180ms]
                focus-within:transform-none has-[#choose-wallet-title]:!transform-none
                ${visible ? "transform-none" : "-translate-y-full"}
                ${isMapPage ? "max-lg:transform-none" : ""}
                lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:!transform-none lg:border-b-0 lg:border-r lg:p-4
            `}
        >
            <div className="mx-auto flex min-w-0 items-center justify-between gap-2 lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-6">
                <button
                    type="button"
                    onClick={() => router.push("/")}
                    aria-label="Pager home"
                    className="inline-flex min-h-11 shrink-0 items-center rounded-control px-1 lg:self-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime"
                >
                    <div className="relative h-8 w-28 lg:h-10 lg:w-36">
                        <Image src="/pager-logo-light.svg" alt="" fill sizes="(min-width: 1024px) 144px, 112px" className="object-contain dark:hidden" priority />
                        <Image src="/pager-logo-dark.svg" alt="" fill sizes="(min-width: 1024px) 144px, 112px" className="hidden object-contain dark:block" priority />
                    </div>
                </button>

                {isLanding && <a href="#how-it-works" className="hidden min-h-11 items-center rounded-control px-3 text-sm font-semibold sm:inline-flex lg:hidden text-olive dark:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime">How it works</a>}

                <nav aria-label="Desktop navigation" className="hidden space-y-1 lg:block">
                    {navItems.map((item) => {
                        const isActive = pathname.startsWith(item.href);

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={isActive ? "page" : undefined}
                                className={`relative flex min-h-11 min-w-0 items-center gap-3 rounded-control px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] ${isActive
                                    ? "bg-paper-open font-semibold text-olive dark:bg-ink-open dark:text-lime"
                                    : "text-paper-muted dark:text-ink-muted hover:bg-paper-inset dark:hover:bg-ink-inset"
                                }`}
                            >
                                <item.icon aria-hidden="true" size={20} />
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="flex min-w-0 justify-end lg:mt-auto lg:justify-start lg:border-t lg:pt-4 lg:[&_[data-wallet-control]]:w-full border-paper-line dark:border-ink-line">
                    <ConnectWallet
                        showLoginText={false}
                        showUserName={true}
                        showLogoutButton={false}
                        showAvatarDropdown={true}
                    />
                </div>
            </div>
        </header>
    );

    return (
        <>
            {header}
            <nav
                aria-label="Mobile navigation"
                className="fixed inset-x-0 bottom-0 z-40 h-[var(--mobile-tab-bar-height)] border-t pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:hidden border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface"
            >
                <div className="mx-auto grid h-full max-w-lg grid-cols-[minmax(90px,1.1fr)_repeat(3,minmax(0,1fr))] gap-1 px-2 py-1">
                    {navItems.map(({ href, label, icon: Icon }) => {
                        const isActive = pathname.startsWith(href);

                        return (
                            <Link
                                key={href}
                                href={href}
                                aria-current={isActive ? "page" : undefined}
                                className={`flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-control px-1 text-sm leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms] ${isActive
                                    ? "bg-paper-open font-semibold text-olive dark:bg-ink-open dark:text-lime"
                                    : "text-paper-muted dark:text-ink-muted hover:bg-paper-inset dark:hover:bg-ink-inset"
                                }`}
                            >
                                <Icon aria-hidden="true" className="size-5" />
                                <span>{label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </>
    );
}
