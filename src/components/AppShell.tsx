"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import MenuBar from "./MenuBar";

export default function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();

    if (pathname === "/") return children;

    return (
        <div className="min-h-screen [--mobile-tab-bar-height:calc(4rem+1px+env(safe-area-inset-bottom))] pb-[var(--mobile-tab-bar-height)] lg:pb-0 lg:pl-60">
            <MenuBar />
            <div className="pager-route" key={pathname}>{children}</div>
        </div>
    );
}
