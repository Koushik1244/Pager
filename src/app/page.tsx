"use client";

import Link from "next/link";
import { HiArrowRight, HiCheckBadge, HiMapPin, HiShieldCheck } from "react-icons/hi2";
import LandingBountyPreview from "@/components/LandingBountyPreview";
import GlassmorphismTrustHero from "@/components/ui/glassmorphism-trust-hero";
import ConnectWallet from "@/components/ConnectWallet";

const steps = [
  ["01", "Post a bounty", "Describe the local check you need and set a testnet USDC reward.", HiMapPin],
  ["02", "A local verifies", "Nearby people complete the task and send evidence from the field.", HiCheckBadge],
  ["03", "Release payment", "Review the proof, approve it, and the bounty is paid out.", HiShieldCheck],
];

export default function Home() {
  const scrollToHowItWorks = () => document.getElementById("how-it-works")?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });

  const primaryAction = (
    <Link href="/dashboard" className="w-full sm:w-auto inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-lime px-4 py-3 text-sm font-semibold text-ink-canvas hover:bg-lime-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">
      Open dashboard <HiArrowRight aria-hidden="true" className="size-4" />
    </Link>
  );

  return (
    <>
      <header className="border-b border-paper-line bg-paper-surface dark:border-ink-line dark:bg-ink-surface">
        <div className="mx-auto flex w-full max-w-[80rem] items-center justify-between gap-3 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-6 xl:px-8 2xl:px-12">
          <div className="flex min-h-11 shrink-0 items-center">
            <img src="/pager-logo-light.svg" alt="Pager" width={112} height={35} className="h-auto dark:hidden" />
            <img src="/pager-logo-dark.svg" alt="Pager" width={112} height={35} className="hidden h-auto dark:block" />
          </div>
          <ConnectWallet
            showLoginText={false}
            showLogoutButton={false}
            onboardingRedirect="/dashboard"
            buttonClassName="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-paper-control px-4 py-2 text-sm font-semibold text-paper-text hover:bg-paper-inset focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive disabled:cursor-not-allowed disabled:text-paper-muted dark:border-ink-control dark:text-ink-text dark:hover:bg-ink-inset dark:focus-visible:outline-lime dark:disabled:text-ink-muted"
          />
        </div>
      </header>
      <main className="min-w-0">
        <GlassmorphismTrustHero primaryAction={primaryAction} onSecondaryAction={scrollToHowItWorks} />

        <section id="how-it-works" aria-labelledby="how-it-works-title" className="scroll-mt-6 mx-auto w-full min-w-0 max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8 2xl:px-12">
          <h2 id="how-it-works-title" className="font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.024em]">How Pager works</h2>
          <ol className="mt-6 grid gap-4 lg:grid-cols-3 lg:gap-6">
            {steps.map(([number, title, description, Icon]: any) => (
              <li key={number} className="min-w-0 border-t pt-4 border-paper-line dark:border-ink-line">
                <div className="flex items-center gap-2">
                  <span aria-hidden="true" className="font-mono text-sm text-olive dark:text-lime">{number}</span>
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-olive dark:text-lime" />
                </div>
                <h3 className="mt-3 font-display text-xl font-bold leading-tight">{title}</h3>
                <p className="mt-1 text-base text-paper-muted dark:text-ink-muted">{description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="landing-bounties-title" className="border-y border-paper-line dark:border-ink-line bg-paper-surface dark:bg-ink-surface">
          <div className="mx-auto w-full min-w-0 max-w-[80rem] px-4 py-6 sm:px-6 lg:py-8 xl:px-8 2xl:px-12">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="landing-bounties-title" className="font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.024em]">Explore bounties</h2>
              <Link href="/dashboard" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset text-olive dark:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">See all bounties <HiArrowRight aria-hidden="true" className="size-4" /></Link>
            </div>
            <LandingBountyPreview />
          </div>
        </section>

        <footer className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mx-auto w-full min-w-0 max-w-[80rem] px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 lg:py-8 xl:px-8 2xl:px-12">
          <div className="min-w-0 space-y-2">
            <img src="/pager-logo-light.svg" alt="Pager" width={104} height={33} className="h-auto dark:hidden" />
            <img src="/pager-logo-dark.svg" alt="Pager" width={104} height={33} className="hidden h-auto dark:block" />
            <p className="text-sm text-paper-muted dark:text-ink-muted">Testnet USDC rewards have no real-world value.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-2">
            <Link href="/dashboard" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset text-olive dark:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">Dashboard</Link>
            <a href="#how-it-works" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset text-olive dark:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">How it works</a>
            <a href="https://monad.xyz" target="_blank" rel="noreferrer" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold hover:bg-paper-inset dark:hover:bg-ink-inset text-olive dark:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive dark:focus-visible:outline-lime motion-safe:transition-colors motion-safe:duration-[120ms]">Monad</a>
          </nav>
        </footer>
      </main>
    </>
  );
}
