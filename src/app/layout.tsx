// src\app\layout.tsx

import type { Viewport } from "next";
import { Bricolage_Grotesque, Geist_Mono, Instrument_Sans } from "next/font/google";
import { UserProvider } from "@/context/UserContext";
import MenuBar from "@/components/MenuBar";
import { ToastProvider } from "@/components/ui/Toast";
import "mapbox-gl/dist/mapbox-gl.css";
import "./globals.css";

const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Arial", "sans-serif"],
  variable: "--font-bricolage",
});

const bodyFont = Instrument_Sans({
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Arial", "sans-serif"],
  variable: "--font-instrument",
});

const monoFont = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Consolas", "monospace"],
  variable: "--font-geist-mono",
});

export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const theme = localStorage.getItem('theme');
                  document.documentElement.classList.toggle('dark', theme === null || theme === 'dark');
                } catch (e) {
                  document.documentElement.classList.add('dark');
                }
              })();
            `,
          }}
        />
      </head>

      <body className={`
        ${displayFont.variable} ${bodyFont.variable} ${monoFont.variable}
        min-h-screen font-body motion-safe:transition-colors motion-safe:duration-[120ms]
        [--mobile-tab-bar-height:calc(4rem+1px+env(safe-area-inset-bottom))]
        pb-[var(--mobile-tab-bar-height)] lg:pb-0 lg:pl-60
      `}>
        <ToastProvider>
          <UserProvider>
            <MenuBar />
            {children}
          </UserProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
