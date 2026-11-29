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
                  if (theme === 'dark') {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>

      <body className={`
        ${displayFont.variable} ${bodyFont.variable} ${monoFont.variable}
        min-h-screen text-textMainLight dark:text-textMainDark font-body transition-colors duration-300
        [--mobile-tab-bar-height:calc(4rem+1px+env(safe-area-inset-bottom))]
        max-md:pb-[var(--mobile-tab-bar-height)]
        max-md:[&_main>button.fixed.bottom-8.right-8]:bottom-[calc(var(--mobile-tab-bar-height)+2rem)]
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
